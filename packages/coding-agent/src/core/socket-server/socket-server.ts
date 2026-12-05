/**
 * SocketServer - Unix domain socket server for attachable draht sessions
 *
 * Enables tmux-style multi-client attachment:
 * - Multiple readers/writers can connect simultaneously
 * - All clients see the same output
 * - Input from any client is echoed to all others
 * - Clients can join/leave without disrupting the session
 */

import { rmSync } from "node:fs";
import { chmod, lstat, mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { createServer, type Server, type Socket } from "node:net";
import path from "node:path";
import { assertValidSessionId } from "../session-manager.js";
import { getSoakLog, SOAK_EVENTS, type SoakFields } from "../soak/soak-log.js";
import { currentUid, discoverSocketSessions, pidOwnership } from "./discovery.js";
import {
	CLIENT_MODES,
	type ClientMessage,
	type ClientMode,
	type ConnectedClient,
	PERMISSION_RELAY_CAPABILITY,
	type PermissionRequestMessage,
	type PermissionResolvedMessage,
	type PermissionResponseMessage,
	type ServerMessage,
	type ToolCallMessage,
	type ToolResultMessage,
	TRANSCRIPT_CAPABILITY,
	type TranscriptMessage,
} from "./types.js";

/**
 * How long {@link SocketServer.stop} waits for peers to close their end before it
 * forces the remaining sockets down.
 */
const STOP_CLOSE_TIMEOUT_MS = 1000;

/**
 * How long a lock file with no readable PID has to sit untouched before it counts as
 * debris rather than as a claim another starter is in the middle of writing.
 */
const UNWRITTEN_LOCK_STALE_MS = 10_000;

/**
 * How many live attachable sockets one host may hold (R35-ALWAYS.4).
 *
 * There was no cap at all: 500 sockets bound in one process with zero refusals,
 * and `ulimit -n` on the development machine is 1048576, so the fd ceiling never
 * arrives to stop a crash-restart loop. 64 is far above real use — a heavy user
 * runs perhaps 10-20 concurrent sessions — and still low enough that a runaway is
 * caught while the machine is healthy. It is a per-host number, counted from the
 * sockets directory after the start-time sweep, not a per-process one: the point
 * is to bound what accumulates on disk, and a restart loop is a new process each
 * time.
 *
 * Overridable per server via {@link SocketServerOptions.maxLiveSockets}.
 */
export const DEFAULT_MAX_LIVE_SOCKETS = 64;

/**
 * Longest client-supplied string this file will copy into the soak log.
 *
 * A `clientId` and a client `mode` arrive over the socket and are self-asserted.
 * They are recorded because a soak verdict has to be able to name which peer
 * churned — and bounded because the log is append-only for weeks and a peer must
 * not be able to make one line of it megabytes long.
 */
const SOAK_LABEL_MAX = 128;

/**
 * One soak record, and nothing else: no stdout, no stderr, no throw. See the
 * three rules at the head of the same helper in `session-integration.ts`; the
 * helper is kept per-file rather than shared because the only places to share it
 * from are `soak-log.ts` (a finished file this task may not edit) or a fourth
 * module that would exist solely to hold six lines.
 *
 * `sessionId` is passed through as an ordinary field: the writer stamps its own
 * over it whenever it has one — which it does for every session process, set at
 * bind — and honours this one otherwise, so a `SocketServer` used outside a
 * session still records under the id it was refused for.
 */
function soakRecord(event: string, fields: SoakFields, level: "info" | "warn" | "error" = "info"): void {
	try {
		getSoakLog().record(event, fields, level);
	} catch {
		// Deliberately empty, and deliberately not logged anywhere.
	}
}

/** A client-supplied value, made safe to put in a record: a bounded string, always. */
function soakLabel(value: unknown): string {
	const text = typeof value === "string" ? value : JSON.stringify(value);
	return (text ?? String(value)).slice(0, SOAK_LABEL_MAX);
}

export interface SocketServerOptions {
	/** Session ID (used for socket filename) */
	sessionId: string;
	/** Directory for socket files (default: ~/.draht/agent/sockets) */
	socketDir: string;
	/** Current working directory (included in metadata) */
	cwd: string;
	/** Maximum number of concurrent clients */
	maxClients?: number;
	/**
	 * Maximum number of live attachable sockets this host may hold, counted after
	 * the start-time sweep (default: {@link DEFAULT_MAX_LIVE_SOCKETS}).
	 */
	maxLiveSockets?: number;
	/** Whether to echo input to all clients (tmux-style) */
	broadcastInputEcho?: boolean;
}

/**
 * Thrown when another live process already owns the socket for this session id.
 *
 * Taking the socket over would silently steal attachments from a running session,
 * so the second process refuses to bind instead.
 */
export class SocketSessionBusyError extends Error {
	readonly sessionId: string;
	/** PID of the owning process, or null when the lock exists but names no readable PID. */
	readonly ownerPid: number | null;
	readonly socketPath: string;

	constructor(sessionId: string, ownerPid: number | null, socketPath: string) {
		// Two genuinely different situations - do not describe them the same way. A
		// readable PID means a live process really does own this session. An
		// unreadable lock usually means another process is claiming it right now, but
		// it is equally a lock left truncated by a process killed mid-claim, in which
		// case nothing is running and the claim clears itself shortly.
		super(
			ownerPid === null
				? `Session "${sessionId}" has an attachable lock that names no readable PID. ` +
						`Another process is probably claiming it right now; it can also be debris from a ` +
						`process killed mid-claim, in which case it clears itself within ` +
						`${Math.round(UNWRITTEN_LOCK_STALE_MS / 1000)}s. Retry shortly. Socket: ${socketPath}`
				: `Session "${sessionId}" is already attachable from a running process (PID ${ownerPid}). ` +
						`Attach to it instead, or stop that process. Socket: ${socketPath}`,
		);
		this.name = "SocketSessionBusyError";
		this.sessionId = sessionId;
		this.ownerPid = ownerPid;
		this.socketPath = socketPath;
	}
}

/**
 * Thrown when this host already holds as many live attachable sockets as it may.
 *
 * Names both the cap and the count that hit it, so an operator can tell a cap
 * from a bug without reading the source. Exported deliberately and by name: the
 * default-on start path branches on `error instanceof SocketCapReachedError` to
 * pick the one refusal message that must never be confused with a broken sockets
 * directory. A cap-hit is not a reason to refuse to START a session — that
 * decision belongs to the caller, and this class exists so the caller can make it.
 */
export class SocketCapReachedError extends Error {
	readonly sessionId: string;
	/** The cap that was enforced. */
	readonly cap: number;
	/** Live sockets counted, after debris was reaped. */
	readonly liveCount: number;
	readonly socketDir: string;

	constructor(sessionId: string, cap: number, liveCount: number, socketDir: string) {
		super(
			`This machine already holds ${liveCount} live attachable sessions and the cap is ${cap}. ` +
				`Session "${sessionId}" was not registered. Stop a session you are no longer using, or raise ` +
				`the cap. Sockets: ${socketDir}`,
		);
		this.name = "SocketCapReachedError";
		this.sessionId = sessionId;
		this.cap = cap;
		this.liveCount = liveCount;
		this.socketDir = socketDir;
	}
}

/**
 * Thrown when the sockets directory is not a directory this user owns privately.
 *
 * The 0700 mode was the ONLY same-owner protection that existed, and nothing
 * asserted it: there is not one `getuid()` call in the whole of coding-agent,
 * geist-core or the gateway. A world-writable directory holding a 0666 socket and
 * a lock naming root's pid 1 was listed as a live attachable session and would
 * have been dialled. Refusing is the point — silently `chmod`ing a directory this
 * process does not own would either fail with EPERM or, worse, succeed on a
 * directory somebody else planted.
 */
export class SocketDirectoryUnsafeError extends Error {
	readonly socketDir: string;

	constructor(socketDir: string, reason: string) {
		super(`Refusing to publish an attachable session in ${socketDir}: ${reason}`);
		this.name = "SocketDirectoryUnsafeError";
		this.socketDir = socketDir;
	}
}

/**
 * SocketServer manages a Unix domain socket for a single draht session.
 *
 * Clients connect, send input, and receive output in real-time.
 * All communication uses JSON-over-socket with newline framing.
 */
export class SocketServer {
	readonly #sessionId: string;
	readonly #socketPath: string;
	readonly #lockPath: string;
	readonly #cwd: string;
	readonly #socketDir: string;
	readonly #maxClients: number;
	readonly #maxLiveSockets: number;
	readonly #broadcastInputEcho: boolean;

	#server: Server | null = null;
	#clients = new Map<string, ConnectedClient>();
	/**
	 * Every accepted connection, including ones that never sent an `attach` frame.
	 * `#clients` only holds attached peers, and shutdown has to reach the others too.
	 */
	#sockets = new Set<Socket>();
	#createdAt = new Date();
	#stopped = false;
	/**
	 * Whether THIS instance won the exclusive lock create. Only an owner may remove
	 * the socket/lock files; an instance whose start() was refused must never delete
	 * the live owner's files.
	 */
	#ownsLock = false;
	#rejectListen: ((error: Error) => void) | null = null;

	/** Callback for input received from any client */
	#onInput: ((data: string, clientId: string) => void) | null = null;

	/**
	 * Callback for a permission answer from a client. Nothing here decides
	 * anything: this class is plumbing, and the pending-ask registry that owns
	 * validation, first-answer-wins and expiry lives on the session side.
	 *
	 * With no callback registered, an answer is refused with a targeted
	 * `PERMISSION_UNKNOWN_REQUEST` error rather than swallowed — a phone must be
	 * able to tell "answered" from "this draht is too old to have asked".
	 */
	#onPermissionResponse: ((message: PermissionResponseMessage, clientId: string) => void) | null = null;

	/**
	 * Fired immediately after a newly attached client has been sent
	 * `session_metadata`, so whatever holds unanswered asks can replay them to a
	 * client that arrived after they were raised.
	 */
	#onAttachReplay: ((clientId: string) => void) | null = null;

	/**
	 * What a client that declared {@link TRANSCRIPT_CAPABILITY} is sent right after
	 * `session_metadata`: the conversation so far. Asked on every such attach, never
	 * cached, so a reattaching client is shown the session as it is now.
	 */
	#transcriptSource: (() => TranscriptMessage) | null = null;

	/**
	 * Fired when an attached client's connection ends. Everything that keeps
	 * per-connection state outside this class resets it here.
	 */
	#onClientDisconnect: ((clientId: string) => void) | null = null;

	constructor(options: SocketServerOptions) {
		// The id becomes a path component of the .sock and .lock files, and it arrives here
		// straight from a session file on disk, so it is untrusted input. Reject anything
		// that is not a plain session id rather than trying to sanitize it.
		assertValidSessionId(options.sessionId);
		this.#sessionId = options.sessionId;
		this.#cwd = options.cwd;
		this.#maxClients = options.maxClients ?? 10;
		this.#maxLiveSockets = options.maxLiveSockets ?? DEFAULT_MAX_LIVE_SOCKETS;
		this.#broadcastInputEcho = options.broadcastInputEcho ?? true;

		this.#socketDir = options.socketDir;
		this.#socketPath = path.join(options.socketDir, `${options.sessionId}.sock`);
		this.#lockPath = path.join(options.socketDir, `${options.sessionId}.lock`);
	}

	/**
	 * Start the socket server.
	 * Creates socket directory, claims the session lock, binds the Unix socket, and listens.
	 *
	 * @throws {SocketSessionBusyError} When another live process already owns this session's socket.
	 * @throws {SocketDirectoryUnsafeError} When the sockets directory is not a private directory of ours.
	 * @throws {SocketCapReachedError} When this host already holds the maximum number of live sockets.
	 */
	async start(): Promise<void> {
		// Ensure socket directory exists and is owner-only. `mkdir` applies its mode only
		// when it creates the directory, and masks it with the umask, so re-assert it on
		// the path that created it.
		const socketDir = path.dirname(this.#socketPath);
		const created = await mkdir(socketDir, { recursive: true, mode: 0o700 });
		if (created !== undefined) await chmod(socketDir, 0o700);

		// Then assert it, every time, before anything is written into it.
		await this.#assertSocketDirIsOurs(socketDir);

		// REAP ON START (R35-ALWAYS.4). Before this, start() touched only this session's
		// two paths and reaping happened ONLY inside discovery — so on a machine where no
		// phone and no daemon ever asks for the fleet, the directory grew without bound.
		// Measured: 25 start/SIGKILL cycles of the emitted binary left exactly 50 files,
		// strictly linear, zero reaped. A full sweep here is what makes "N crash cycles
		// leave nothing behind" true without a second process having to come along.
		//
		// Not sampled and not bounded: measured cost is 12-32 ms to scan 1000 live pairs
		// and 106 ms to reap 1000 dead ones, once per session start, against the cap
		// below. Sampling would trade a bounded, once-per-start cost for an unbounded
		// on-disk one.
		const live = await discoverSocketSessions(socketDir);

		// THE CAP, counted after the sweep so debris can never be what refuses a session.
		// Our own id does not count against it: re-binding a session id we already hold
		// replaces one socket, it does not add one.
		const others = live.filter((session) => session.sessionId !== this.#sessionId).length;
		if (others >= this.#maxLiveSockets) {
			// A refusal is the most interesting thing that can happen at a bind, and it is
			// the one outcome that leaves NO socket behind for anything else to notice.
			soakRecord(
				SOAK_EVENTS.CLIENT_REJECTED,
				{
					reason: "socket_cap_reached",
					sessionId: this.#sessionId,
					cap: this.#maxLiveSockets,
					liveSockets: others,
				},
				"warn",
			);
			throw new SocketCapReachedError(this.#sessionId, this.#maxLiveSockets, others, socketDir);
		}

		// Take ownership of the session id before touching the socket path.
		try {
			await this.#claimLock();
		} catch (error) {
			// The busy twin (`draht -c` in a second terminal) is the commonest default-on
			// refusal there is and it is not environmental, so a soak that could not count
			// them would mistake the phase's most likely papercut for silence.
			if (error instanceof SocketSessionBusyError) {
				soakRecord(
					SOAK_EVENTS.CLIENT_REJECTED,
					{ reason: "session_busy", sessionId: this.#sessionId, ownerPid: error.ownerPid },
					"warn",
				);
			}
			throw error;
		}

		try {
			this.#server = createServer((socket) => this.#handleConnection(socket));
			const server = this.#server;

			// One long-lived error listener: it rejects the pending listen() and swallows
			// post-startup server errors, which must not become uncaught exceptions.
			server.on("error", (error: Error) => {
				const reject = this.#rejectListen;
				this.#rejectListen = null;
				reject?.(error);
			});

			await new Promise<void>((resolve, reject) => {
				this.#rejectListen = reject;
				server.listen(this.#socketPath, () => {
					this.#rejectListen = null;
					resolve();
				});
			});

			// bind(2) applies the process umask, so tighten the socket explicitly. Between
			// bind and this chmod the socket is still unreachable for other users: it can
			// only be named through the 0700 directory above, and Unix-domain permissions
			// are enforced at connect(2) time. Mutating the process-global umask instead
			// would leak into every unrelated file this process creates concurrently.
			await chmod(this.#socketPath, 0o600);
		} catch (error) {
			// Never leave a lock behind that advertises a socket which was never bound.
			this.#server = null;
			this.#rejectListen = null;
			await rm(this.#lockPath, { force: true }).catch(() => {});
			await rm(this.#socketPath, { force: true }).catch(() => {});
			throw error;
		}
	}

	/**
	 * Stop the socket server and clean up.
	 */
	async stop(): Promise<void> {
		if (this.#stopped) return;
		this.#stopped = true;

		// Half-close every accepted connection, not just the attached clients: a peer that
		// connected and never sent an `attach` frame is not in #clients, and leaving it open
		// would keep server.close() from ever calling back.
		for (const socket of this.#sockets) {
			try {
				socket.end();
			} catch {}
		}
		this.#clients.clear();

		// Close server
		if (this.#server) {
			const server = this.#server;
			this.#server = null;
			await new Promise<void>((resolve) => {
				// A peer that never closes its own half - a non-Node bridge, say - must not be
				// able to wedge shutdown forever. Force the stragglers down after a grace
				// period and carry on; the .sock/.lock cleanup below then runs either way.
				const timer = setTimeout(() => {
					for (const socket of this.#sockets) {
						try {
							socket.destroy();
						} catch {}
					}
					this.#sockets.clear();
					resolve();
				}, STOP_CLOSE_TIMEOUT_MS);
				server.close(() => {
					clearTimeout(timer);
					resolve();
				});
			});
		}
		this.#sockets.clear();

		// Clean up socket and lock files — but only if this instance owns them. A
		// server whose start() was refused with SocketSessionBusyError never claimed
		// the lock; deleting these paths would destroy the LIVE owner's files and let
		// a third process steal the session id.
		if (this.#ownsLock) {
			this.#ownsLock = false;
			await rm(this.#socketPath, { force: true });
			await rm(this.#lockPath, { force: true });
		}
	}

	/**
	 * Stop the socket server from a synchronous exit path.
	 *
	 * `process.on("exit")` and signal handlers cannot await, so this does the same
	 * teardown as {@link stop} without yielding to the event loop.
	 */
	stopSync(): void {
		if (this.#stopped) return;
		this.#stopped = true;

		for (const socket of this.#sockets) {
			try {
				socket.destroy();
			} catch {}
		}
		this.#sockets.clear();
		this.#clients.clear();

		if (this.#server) {
			const server = this.#server;
			this.#server = null;
			try {
				server.close();
			} catch {}
		}

		// Only remove files this instance actually claimed — see stop().
		if (this.#ownsLock) {
			this.#ownsLock = false;
			try {
				rmSync(this.#socketPath, { force: true });
			} catch {}
			try {
				rmSync(this.#lockPath, { force: true });
			} catch {}
		}
	}

	/**
	 * Broadcast output to all connected clients.
	 *
	 * @param data - Output text
	 * @param stream - Output stream (stdout or stderr)
	 */
	broadcastOutput(data: string, stream: "stdout" | "stderr" = "stdout"): void {
		const message: ServerMessage = {
			type: "output",
			data,
			stream,
		};
		this.#broadcast(message);
	}

	/**
	 * Broadcast a tool call that started: as a `tool_call` frame to every client
	 * that declared {@link TRANSCRIPT_CAPABILITY}, and as `fallback` output text to
	 * every other client, which is what all of them were sent before geist/0.6. An
	 * empty `fallback` sends those clients nothing.
	 */
	broadcastToolCall(message: ToolCallMessage, fallback: string): void {
		this.#broadcastSplit(message, fallback);
	}

	/** Broadcast how a tool call ended, split by capability exactly as {@link broadcastToolCall}. */
	broadcastToolResult(message: ToolResultMessage, fallback: string): void {
		this.#broadcastSplit(message, fallback);
	}

	#broadcastSplit(message: ToolCallMessage | ToolResultMessage, fallback: string): void {
		const fallbackMessage: ServerMessage = { type: "output", data: fallback, stream: "stdout" };
		for (const client of this.#clients.values()) {
			if (this.#mayReceiveTranscriptFrames(client)) this.#send(client.socket, message);
			else if (fallback !== "") this.#send(client.socket, fallbackMessage);
		}
	}

	/**
	 * Broadcast an error to all connected clients.
	 */
	broadcastError(message: string, code?: string): void {
		const error: ServerMessage = { type: "error", message, code };
		this.#broadcast(error);
	}

	/**
	 * Send an error to one specific client, if it is still connected.
	 */
	sendErrorToClient(clientId: string, message: string, code?: string): void {
		const client = this.#clients.get(clientId);
		if (!client) return;
		this.#sendError(client.socket, message, code);
	}

	/**
	 * Send a permission ask to one client, if it is still connected and may have it.
	 *
	 * Silently does nothing for a client that is gone, read-only, or never
	 * declared {@link PERMISSION_RELAY_CAPABILITY}: not being asked is the
	 * correct outcome for all three, and none of them is an error the asker can
	 * act on.
	 */
	sendPermissionRequest(clientId: string, message: PermissionRequestMessage): void {
		const client = this.#clients.get(clientId);
		if (!client || !this.#mayReceivePermissionFrames(client)) return;
		this.#send(client.socket, message);
	}

	/**
	 * Broadcast a permission ask to every client that may answer it.
	 *
	 * @returns the ids that were actually sent the ask — the asker needs to know
	 *          whether anybody at all can answer, and an empty result is the
	 *          honest answer "nobody remote is listening".
	 */
	broadcastPermissionRequest(message: PermissionRequestMessage): string[] {
		const reached: string[] = [];
		for (const client of this.#clients.values()) {
			if (!this.#mayReceivePermissionFrames(client)) continue;
			this.#send(client.socket, message);
			reached.push(client.id);
		}
		return reached;
	}

	/**
	 * Broadcast the outcome of a permission ask.
	 *
	 * Gated exactly like the ask itself: a client that could not have been asked
	 * is not told how somebody else's ask ended, and a client that never declared
	 * the capability is never sent a frame it cannot decode.
	 */
	broadcastPermissionResolved(message: PermissionResolvedMessage): void {
		for (const client of this.#clients.values()) {
			if (!this.#mayReceivePermissionFrames(client)) continue;
			this.#send(client.socket, message);
		}
	}

	/**
	 * How many attached clients could answer a permission ask RIGHT NOW.
	 *
	 * Gated by exactly the predicate emission is gated by, so the count and the
	 * fan-out can never disagree. This is what `ExtensionRunner.hasUI()` becomes
	 * for a headless attachable session, and it must therefore stay honest in
	 * both directions: reporting a client that cannot be asked turns today's loud
	 * "no UI available to request approval" block into an instant `false` that
	 * the permission gate reports as "User denied approval" — a user action in
	 * the transcript that no user took.
	 */
	get permissionCapableClientCount(): number {
		let count = 0;
		for (const client of this.#clients.values()) {
			if (this.#mayReceivePermissionFrames(client)) count++;
		}
		return count;
	}

	/**
	 * Whether this client is eligible for permission frames at all: read-write
	 * (a read-only peer may watch but never decide) and capability-declaring.
	 */
	#mayReceivePermissionFrames(client: ConnectedClient): boolean {
		return client.mode !== "read-only" && client.capabilities.includes(PERMISSION_RELAY_CAPABILITY);
	}

	/**
	 * Whether this client renders the conversation itself (geist/0.6). Read-only
	 * clients included: watching is what the transcript is for.
	 */
	#mayReceiveTranscriptFrames(client: ConnectedClient): boolean {
		return client.capabilities.includes(TRANSCRIPT_CAPABILITY);
	}

	/**
	 * Set callback for input received from clients.
	 */
	onInput(callback: (data: string, clientId: string) => void): void {
		this.#onInput = callback;
	}

	/**
	 * Set callback for a permission answer received from a client.
	 */
	onPermissionResponse(callback: (message: PermissionResponseMessage, clientId: string) => void): void {
		this.#onPermissionResponse = callback;
	}

	/**
	 * Set callback fired right after a client has been sent `session_metadata`,
	 * for the clients that could actually be sent a permission frame.
	 *
	 * See the attach case for the gate and for what does — and does not —
	 * authenticate the peer being replayed to.
	 */
	onAttachReplay(callback: (clientId: string) => void): void {
		this.#onAttachReplay = callback;
	}

	/**
	 * Set what a client that declared {@link TRANSCRIPT_CAPABILITY} is sent right
	 * after `session_metadata` and before any replayed permission ask: the
	 * `transcript` frame of the conversation so far. Called once per such attach.
	 * Without a source, such a client is sent no `transcript` frame.
	 */
	onTranscriptReplay(source: () => TranscriptMessage): void {
		this.#transcriptSource = source;
	}

	/**
	 * Send the transcript from the {@link onTranscriptReplay} source again, to every
	 * client that declared {@link TRANSCRIPT_CAPABILITY}. For a host that publishes
	 * its socket before it has read its conversation: a client that attached in
	 * between was sent an empty transcript, and this replaces it. Nothing without a
	 * source.
	 *
	 * A renderer redraws the session from a transcript and drops what it showed,
	 * pending permission asks included, so each client sent one is offered the
	 * permission replay again, as after an attach.
	 */
	broadcastTranscript(): void {
		if (this.#transcriptSource === null) return;
		const transcript = this.#transcriptSource();
		for (const [clientId, client] of this.#clients) {
			if (!this.#mayReceiveTranscriptFrames(client)) continue;
			this.#send(client.socket, transcript);
			if (this.#mayReceivePermissionFrames(client)) this.#onAttachReplay?.(clientId);
		}
	}

	/**
	 * Set callback fired when an attached client's connection ends, however it
	 * ended — a graceful `detach`, a closed socket, or a socket error.
	 *
	 * Per-connection bookkeeping outside this class needs the same signal the
	 * `client_left` broadcast carries, and it needs it for the same reason: a
	 * client that reconnects under the same id is a NEW connection with nothing
	 * on its screen. Whatever tracked what that client had already been shown has
	 * to forget it here, or the reconnecting peer is never shown it again.
	 */
	onClientDisconnect(callback: (clientId: string) => void): void {
		this.#onClientDisconnect = callback;
	}

	/**
	 * Get socket path for this session.
	 */
	get socketPath(): string {
		return this.#socketPath;
	}

	/**
	 * Get the session id this socket is bound to.
	 */
	get sessionId(): string {
		return this.#sessionId;
	}

	/**
	 * Get number of connected clients.
	 */
	get clientCount(): number {
		return this.#clients.size;
	}

	/**
	 * Assert the sockets directory is a real directory, owned by this user, with no
	 * group or other permission bits (R35-ALWAYS.3).
	 *
	 * `lstat`, not `stat`: a symlink pointing at a directory somebody else controls
	 * would otherwise pass every check that follows.
	 *
	 * The one thing this does silently is re-tighten a loose mode on a directory that
	 * IS ours — that is not a trust decision, it is the same `chmod` this method has
	 * always done, and refusing there would strand every user whose directory predates
	 * the mode being enforced. A directory owned by somebody else is refused outright:
	 * `chmod`ing it would either fail with EPERM or succeed on a directory planted for
	 * us to publish into.
	 *
	 * Off POSIX there are no uids and file modes do not mean this; the assertion is
	 * skipped rather than faked.
	 */
	async #assertSocketDirIsOurs(socketDir: string): Promise<void> {
		const uid = currentUid();
		if (uid === null) return;

		let info = await lstat(socketDir).catch((error: NodeJS.ErrnoException) => {
			throw new SocketDirectoryUnsafeError(socketDir, `it cannot be inspected (${error?.code ?? "unknown"})`);
		});
		if (!info.isDirectory()) {
			throw new SocketDirectoryUnsafeError(socketDir, "it is not a directory (a symlink is not one either)");
		}
		if (info.uid !== uid) {
			throw new SocketDirectoryUnsafeError(socketDir, `it belongs to uid ${info.uid}, not to uid ${uid}`);
		}
		if ((info.mode & 0o077) !== 0) {
			await chmod(socketDir, 0o700).catch(() => {});
			info = await lstat(socketDir).catch(() => info);
			if ((info.mode & 0o077) !== 0) {
				throw new SocketDirectoryUnsafeError(
					socketDir,
					`it is readable or writable by other users (mode ${(info.mode & 0o777).toString(8)})`,
				);
			}
		}
	}

	/**
	 * Claim the session lock, or refuse when a live process already holds it.
	 *
	 * The lock file is created exclusively so two processes racing for the same session id
	 * cannot both believe they won. An existing lock is only reaped when its PID is dead
	 * (or is our own leftover, e.g. re-binding after a session switch). A lock that exists
	 * but names no readable PID counts as held, not as dead: the exclusive create and the
	 * PID write are two steps, and reaping in between would steal a live owner's session.
	 */
	async #claimLock(): Promise<void> {
		// Four lines. The first three are the published contract (pid, cwd, ISO creation
		// time) and both readers still accept exactly three, so locks written by older
		// builds — and the ones already on disk — keep parsing. The 4th is the OWNING
		// PROCESS's start time in epoch milliseconds, which is what lets a reader retire a
		// lock whose pid was recycled by a reboot instead of letting it poison the session
		// id forever. See `lockIsPreBootDebris` in discovery.ts for why that comparison,
		// and not a blanket age bound on readable-pid locks.
		const processStartedAtMs = Math.round(Date.now() - process.uptime() * 1000);
		const contents = `${process.pid}\n${this.#cwd}\n${this.#createdAt.toISOString()}\n${processStartedAtMs}`;

		for (let attempt = 0; attempt < 2; attempt++) {
			try {
				await writeFile(this.#lockPath, contents, { flag: "wx", mode: 0o600 });
				// A leftover socket from a dead owner cannot be connected to; remove it so
				// listen() can bind the path.
				await rm(this.#socketPath, { force: true });
				this.#ownsLock = true;
				return;
			} catch (error) {
				if ((error as NodeJS.ErrnoException)?.code !== "EEXIST") throw error;
			}

			// A lock file that is not ours is not a claim on our session id. It can only
			// exist here because somebody with more privilege wrote it into a directory
			// start() has already asserted is ours and 0700, so it is debris — and treating
			// it as a live owner is exactly how a session id gets refused forever.
			const foreignLock = await this.#lockIsForeign();
			const ownerPid = foreignLock ? null : await this.#readLockPid();
			if (!foreignLock) {
				if (ownerPid === null) {
					// The lock exists but names no readable PID. The likely cause is a starter that
					// won the exclusive create microseconds ago and has not written its PID yet;
					// reaping it here would hand the same session id to two live processes. Only a
					// lock that has sat unwritten far longer than any write takes counts as debris.
					if (!(await this.#lockIsAbandoned())) {
						throw new SocketSessionBusyError(this.#sessionId, null, this.#socketPath);
					}
				} else if (ownerPid !== process.pid && pidOwnership(ownerPid) === "ours") {
					// "ours" and not "alive": a pid we cannot signal is alive but belongs to
					// another user, so it cannot be a draht of ours holding this id — the file is
					// ours and only this uid could have written it. Reading EPERM as a live owner
					// is what made a lock naming root's pid 1 refuse a session id forever,
					// regardless of age. EPERM still means the PROCESS is alive (discovery never
					// reaps another user's session); it just stops meaning the LOCK is live.
					throw new SocketSessionBusyError(this.#sessionId, ownerPid, this.#socketPath);
				}
			}

			// Dead owner, our own leftover, or abandoned debris: reap and retry the create.
			await rm(this.#lockPath, { force: true });
			await rm(this.#socketPath, { force: true });
		}

		throw new Error(`Could not claim the attachable-session lock at ${this.#lockPath}`);
	}

	/**
	 * Whether an existing lock with no readable PID is old enough to count as debris
	 * rather than as a claim another process is in the middle of writing.
	 */
	async #lockIsAbandoned(): Promise<boolean> {
		try {
			const info = await stat(this.#lockPath);
			return Date.now() - info.mtimeMs > UNWRITTEN_LOCK_STALE_MS;
		} catch {
			// It vanished while we looked at it: the session id is free again.
			return true;
		}
	}

	/**
	 * Whether an existing lock file belongs to another uid, or is not a plain file.
	 *
	 * Either way it is not a claim this process may honour: see {@link #claimLock}.
	 * Off POSIX, where there are no uids, nothing is foreign.
	 */
	async #lockIsForeign(): Promise<boolean> {
		const uid = currentUid();
		try {
			const info = await lstat(this.#lockPath);
			if (!info.isFile()) return true;
			return uid !== null && info.uid !== uid;
		} catch {
			// It vanished while we looked at it; the retry re-creates it.
			return false;
		}
	}

	/**
	 * Read the PID recorded in an existing lock file, or null when it is unreadable.
	 */
	async #readLockPid(): Promise<number | null> {
		try {
			const contents = await readFile(this.#lockPath, "utf-8");
			const pid = Number.parseInt(contents.trim().split("\n")[0], 10);
			return Number.isInteger(pid) ? pid : null;
		} catch {
			return null;
		}
	}

	/**
	 * Handle new client connection.
	 */
	#handleConnection(socket: Socket): void {
		this.#sockets.add(socket);
		let clientId: string | null = null;
		let _mode: ClientMode = "read-write";
		let buffer = "";

		// Handle incoming data (JSON messages)
		socket.on("data", (data) => {
			buffer += data.toString();
			const lines = buffer.split("\n");
			buffer = lines.pop() || "";

			for (const line of lines) {
				if (!line.trim()) continue;

				try {
					const message = JSON.parse(line) as ClientMessage;
					this.#handleClientMessage(message, socket, (id, m) => {
						clientId = id;
						_mode = m;
					});
				} catch (_err) {
					this.#sendError(socket, "Invalid JSON message");
				}
			}
		});

		// Handle client disconnect
		socket.on("close", () => {
			this.#sockets.delete(socket);
			if (clientId) {
				this.#handleClientDisconnect(clientId);
			}
		});

		socket.on("error", () => {
			if (clientId) {
				this.#handleClientDisconnect(clientId);
			}
		});
	}

	/**
	 * Handle a client message.
	 */
	#handleClientMessage(
		message: ClientMessage,
		socket: Socket,
		onAttach: (id: string, mode: ClientMode) => void,
	): void {
		switch (message.type) {
			case "attach": {
				// Check max clients
				if (this.#clients.size >= this.#maxClients) {
					this.#sendError(socket, "Maximum clients reached");
					soakRecord(
						SOAK_EVENTS.CLIENT_REJECTED,
						{
							reason: "max_clients",
							sessionId: this.#sessionId,
							clientId: soakLabel(message.clientId),
							maxClients: this.#maxClients,
							clientCount: this.#clients.size,
						},
						"warn",
					);
					socket.end();
					return;
				}

				// The mode decides whether this peer's keystrokes reach the session, so
				// it is validated against the closed set rather than tested for one
				// value. A negative `=== "read-only"` check would let `mode: "banana"`
				// attach with full write access on the strength of not being the one
				// string that is refused.
				if (!CLIENT_MODES.includes(message.mode)) {
					this.#sendError(socket, `Unknown client mode ${JSON.stringify(message.mode)}`, "UNKNOWN_CLIENT_MODE");
					soakRecord(
						SOAK_EVENTS.CLIENT_REJECTED,
						{
							reason: "unknown_client_mode",
							sessionId: this.#sessionId,
							clientId: soakLabel(message.clientId),
							code: "UNKNOWN_CLIENT_MODE",
							mode: soakLabel(message.mode),
						},
						"warn",
					);
					socket.end();
					return;
				}

				// Check for duplicate client ID
				if (this.#clients.has(message.clientId)) {
					this.#sendError(socket, "Client ID already connected");
					soakRecord(
						SOAK_EVENTS.CLIENT_REJECTED,
						{
							reason: "duplicate_client_id",
							sessionId: this.#sessionId,
							clientId: soakLabel(message.clientId),
							clientCount: this.#clients.size,
						},
						"warn",
					);
					socket.end();
					return;
				}

				// Register client
				const client: ConnectedClient = {
					id: message.clientId,
					mode: message.mode,
					socket,
					connectedAt: new Date(),
					// Only strings, and only what was actually declared. An absent
					// `capabilities` is an older client, which is exactly the case the
					// gating exists for.
					capabilities: Array.isArray(message.capabilities)
						? message.capabilities.filter((entry): entry is string => typeof entry === "string")
						: [],
				};
				this.#clients.set(message.clientId, client);
				onAttach(message.clientId, message.mode);

				// THE `client_attach` SEAM (R35-ALWAYS.11). Here, and not at the
				// `onAttachReplay` hook one layer up, because this line is reached by EVERY
				// client while that hook is gated on the permission capability — see the note
				// at that callback in `session-integration.ts`. Recorded before the metadata
				// goes out, so an attach that dies mid-write is still counted.
				soakRecord(SOAK_EVENTS.CLIENT_ATTACH, {
					clientId: soakLabel(message.clientId),
					sessionId: this.#sessionId,
					mode: soakLabel(message.mode),
					capabilities: client.capabilities.map(soakLabel),
					clientCount: this.#clients.size,
				});

				// Send session metadata
				const metadata: ServerMessage = {
					type: "session_metadata",
					sessionId: this.#sessionId,
					cwd: this.#cwd,
					createdAt: this.#createdAt.toISOString(),
				};
				this.#send(socket, metadata);

				// ── transcript (geist/0.6) ────────────────────────────────────────────
				//
				// Before the permission replay below, so an ask the agent is parked on is
				// shown after the conversation that led to it, as it was live. Built in the
				// same turn of the event loop as the frames after it, so nothing the session
				// broadcasts can fall between the transcript and the live stream.
				if (this.#transcriptSource !== null && this.#mayReceiveTranscriptFrames(client)) {
					let transcript: TranscriptMessage | undefined;
					try {
						transcript = this.#transcriptSource();
					} catch (error) {
						this.#sendError(
							socket,
							`The conversation so far could not be sent: ${error instanceof Error ? error.message : String(error)}`,
							"TRANSCRIPT_UNAVAILABLE",
						);
					}
					if (transcript !== undefined) this.#send(socket, transcript);
				}

				// ── replay (R34-PERM.6) ───────────────────────────────────────────────
				//
				// Whatever holds unanswered asks gets its chance now: the client is
				// registered and has its metadata, so a replayed ask lands on a surface
				// that already knows which session it is looking at. This fires on EVERY
				// attach, including a reattach under a clientId this server has seen
				// before — a reconnecting peer is a new connection with nothing on its
				// screen, and it may be a whole new process.
				//
				// Gated by exactly the predicate emission is gated by, so a client that
				// could not have been sent an ask is not offered a backlog of them
				// either: a read-only peer may watch but never decide, and a client that
				// never declared PERMISSION_RELAY_CAPABILITY cannot render the dialog.
				//
				// WHAT AUTHENTICATES THE CLIENT BEING REPLAYED TO, stated rather than
				// invented: on this socket, nothing beyond the filesystem. The socket dir
				// is 0700 and the socket itself 0600 (see start()), so reaching this line
				// already means the peer runs as this user; `clientId` is SELF-ASSERTED
				// and is an addressing label, not a credential. The device credential
				// lives one hop up, at the gateway's `/attach`. A replay therefore hands
				// a local peer nothing it could not have had by attaching a moment
				// earlier and receiving the same ask in the ordinary broadcast.
				if (this.#mayReceivePermissionFrames(client)) {
					this.#onAttachReplay?.(message.clientId);
				}

				// Notify other clients
				const joined: ServerMessage = {
					type: "client_joined",
					clientId: message.clientId,
					mode: message.mode,
				};
				this.#broadcast(joined, message.clientId);
				break;
			}

			case "input": {
				// Check if client is in read-write mode
				const client = this.#clients.get(message.clientId);
				if (!client || client.mode === "read-only") {
					this.#sendError(socket, "Read-only clients cannot send input");
					return;
				}

				// Forward input to session
				if (this.#onInput) {
					this.#onInput(message.data, message.clientId);
				}

				// Echo input to all other clients (tmux-style)
				if (this.#broadcastInputEcho) {
					const echo: ServerMessage = {
						type: "input_echo",
						data: message.data,
						clientId: message.clientId,
					};
					this.#broadcast(echo, message.clientId);
				}
				break;
			}

			case "detach": {
				this.#handleClientDisconnect(message.clientId);
				socket.end();
				break;
			}

			case "permission_response": {
				const client = this.#clients.get(message.clientId);
				if (!client || client.socket !== socket) {
					// Either nobody attached under this id, or somebody else did. Both are
					// "you are not that client", said the same way so neither answer is an
					// oracle for which.
					this.#sendError(socket, "Unknown client", "PERMISSION_NOT_ATTACHED");
					this.#recordPermissionRefusal("permission_not_attached", "PERMISSION_NOT_ATTACHED", message);
					return;
				}
				if (client.mode === "read-only") {
					this.#sendError(socket, "Read-only clients cannot answer permissions", "PERMISSION_READ_ONLY");
					this.#recordPermissionRefusal("permission_read_only", "PERMISSION_READ_ONLY", message);
					return;
				}
				if (!client.capabilities.includes(PERMISSION_RELAY_CAPABILITY)) {
					// It was never sent an ask, so it cannot be answering one it saw.
					this.#sendError(
						socket,
						`Client did not declare the ${PERMISSION_RELAY_CAPABILITY} capability on attach`,
						"PERMISSION_NOT_CAPABLE",
					);
					this.#recordPermissionRefusal("permission_not_capable", "PERMISSION_NOT_CAPABLE", message);
					return;
				}
				if (!this.#onPermissionResponse) {
					// Nothing in this process is holding permission asks. Saying so is the
					// point: silence here is indistinguishable from "accepted", and a phone
					// would sit forever on a dialog nobody is going to resolve.
					this.#sendError(
						socket,
						`No permission ask ${JSON.stringify(message.requestId)} is pending`,
						"PERMISSION_UNKNOWN_REQUEST",
					);
					this.#recordPermissionRefusal("permission_unknown_request", "PERMISSION_UNKNOWN_REQUEST", message);
					return;
				}
				this.#onPermissionResponse(message, message.clientId);
				break;
			}

			default: {
				// A client message type this build does not know. Answering is what makes
				// version skew visible in the client→server direction: without this case
				// an unknown frame vanished with no reply at all, so a newer renderer
				// could not tell a draht that had handled its frame from one that had
				// never heard of it.
				const unknown = (message as { type?: unknown }).type;
				this.#sendError(socket, `Unknown message type ${JSON.stringify(unknown)}`, "UNKNOWN_MESSAGE_TYPE");
				// Version skew, counted. A week of these from one peer is a renderer that
				// needs upgrading, not a session that is misbehaving.
				soakRecord(
					SOAK_EVENTS.CLIENT_REJECTED,
					{
						reason: "unknown_message_type",
						sessionId: this.#sessionId,
						code: "UNKNOWN_MESSAGE_TYPE",
						messageType: soakLabel(unknown),
					},
					"warn",
				);
				break;
			}
		}
	}

	/**
	 * A permission ANSWER that was refused before anything could decide anything.
	 *
	 * These are the records that carry a `requestId`, which is what lets a verdict
	 * join this stream against the durable `permission_resolution` rows the session
	 * writes: an ask that has a refused answer here and no resolution there is a
	 * decision that never reached the agent. Nothing about the decision itself is
	 * duplicated into this log — the session store owns that.
	 */
	#recordPermissionRefusal(reason: string, code: string, message: PermissionResponseMessage): void {
		soakRecord(
			SOAK_EVENTS.CLIENT_REJECTED,
			{
				reason,
				code,
				sessionId: this.#sessionId,
				clientId: soakLabel(message.clientId),
				requestId: soakLabel(message.requestId),
			},
			"warn",
		);
	}

	/**
	 * Handle client disconnect.
	 *
	 * R34-PERM.6 — DO NOT MAKE THIS TOUCH A PENDING PERMISSION ASK. It removes a
	 * CONNECTION and resets what that connection had been shown; it must never
	 * drop, resolve, expire or cancel a registry entry. A client that was shown
	 * an ask and then died would otherwise take the ask with it: the agent stays
	 * parked in `beforeToolCall` forever with no surface left that can answer,
	 * which is the wedge documented at `modes/rpc/rpc-mode.ts`. The ask stays
	 * PENDING and is replayed to whoever attaches next, including this same
	 * client coming back under the same id.
	 *
	 * Tidying this up so that "leaving cleans up after itself" is exactly the
	 * regression this comment exists to stop.
	 */
	#handleClientDisconnect(clientId: string): void {
		const client = this.#clients.get(clientId);
		if (!client) return;

		this.#clients.delete(clientId);

		// THE `client_detach` SEAM, symmetric with `client_attach` above: one record per
		// connection that was ever registered, whatever ended it — a `detach` frame, a
		// closed socket, or a peer that died. `#clients.get` guards re-entry, so a socket
		// that both errors and closes is recorded once.
		soakRecord(SOAK_EVENTS.CLIENT_DETACH, {
			clientId: soakLabel(clientId),
			sessionId: this.#sessionId,
			mode: soakLabel(client.mode),
			connectedMs: Date.now() - client.connectedAt.getTime(),
			clientCount: this.#clients.size,
		});

		// Per-connection state ONLY — see the note above. Before the other clients
		// are told, because a listener that keeps per-connection state has to have
		// dropped it by the time anything observable about this session changes.
		this.#onClientDisconnect?.(clientId);

		// Notify other clients
		const left: ServerMessage = {
			type: "client_left",
			clientId,
		};
		this.#broadcast(left);
	}

	/**
	 * Broadcast a message to all clients (or all except one).
	 */
	#broadcast(message: ServerMessage, excludeClientId?: string): void {
		const json = `${JSON.stringify(message)}\n`;
		for (const client of this.#clients.values()) {
			if (client.id !== excludeClientId) {
				client.socket.write(json);
			}
		}
	}

	/**
	 * Send a message to a specific socket.
	 */
	#send(socket: Socket, message: ServerMessage): void {
		const json = `${JSON.stringify(message)}\n`;
		socket.write(json);
	}

	/**
	 * Send an error message to a specific socket.
	 */
	#sendError(socket: Socket, message: string, code?: string): void {
		const error: ServerMessage = {
			type: "error",
			message,
			code,
		};
		this.#send(socket, error);
	}
}

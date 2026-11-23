/**
 * Shared contract for @draht/factory. Every module codes against these types.
 *
 * State lives in `<repo>/<stateDir>` (default `.draht/factory`), untracked, outside
 * the worktrees agent sessions run in, so a session cannot edit markers, checks or
 * its own limits.
 */

// ---------------------------------------------------------------------------
// Owner-edited inputs
// ---------------------------------------------------------------------------

export type MarkerKind = "engineering" | "business";
export type Direction = "up" | "down";

export interface Marker {
	id: string;
	kind: MarkerKind;
	/** Shell command; the last non-empty stdout line must parse as a finite number. Business markers use a read-only query. */
	measure: string;
	direction: Direction;
	target?: number;
	unit?: string;
	/** Business markers: days before a change can show in the number. */
	lagDays?: number;
	/** Owner-supplied typical period-to-period movement; |delta| below it is reported as noise. */
	noiseBand?: number;
	/** Marker ids that must not get worse while this one is pursued. */
	guards?: string[];
	timeoutMs?: number;
}

export interface Hypothesis {
	marker: string;
	direction: Direction;
	/** Expected absolute change in the marker's unit. */
	size?: number;
}

export interface BeatSpec {
	id: string;
	title: string;
	task: string;
	/** Shell command; exit 0 = pass. Must fail on the base commit (non-vacuous). */
	check: string;
	/** Files the check depends on. Written in a separate red step if absent; the green step must not touch them. */
	checkFiles: string[];
	deps: string[];
	hypothesis?: Hypothesis;
	/** Proposed by the factory and not yet approved by the owner. */
	proposed?: boolean;
}

export interface ExecutorConfig {
	/**
	 * Which program `command` starts. "draht" (default): `draht --mode json`, whose session is lost when it is cut
	 * off. "durable": `draht-durable`, whose session lives in a store, so a beat session cut off by a crash of the
	 * factory is continued by the next cycle instead of starting over.
	 */
	harness?: "draht" | "durable";
	/** argv prefix, e.g. ["draht"] or ["node", "/abs/cli.js"]; for the durable harness, e.g. ["draht-durable"]. */
	command: string[];
	provider?: string;
	model?: string;
	thinking?: string;
	timeoutMs: number;
	/** Env vars removed from every session, check and marker run, in addition to all channels' secretEnv. */
	envDeny?: string[];
	/** Cost charged against the spend cap for a session that reports no cost (default 1.0). */
	assumedSessionCostUsd?: number;
	/**
	 * argv prefix that runs sessions, checks and marker measures as a different OS user or in a sandbox,
	 * e.g. ["sudo", "-n", "-u", "factory-worker", "--"] or ["systemd-run", "--user", "--scope", "--quiet", "--"].
	 * Without it, sessions run as the daemon's user and the tamper guard only detects naive edits.
	 */
	isolationPrefix?: string[];
	/** Refuse to start sessions unless isolationPrefix is set. */
	requireIsolation?: boolean;
}

export type ChannelKind = "file" | "command" | "telegram" | "slack-webhook";
export type MessageKind = "report" | "decision" | "alert";

export interface ChannelConfig {
	id: string;
	type: ChannelKind;
	receives: MessageKind[];
	/** May this channel answer decisions and send control commands. */
	mayAnswer: boolean;
	/** file: output directory. */
	path?: string;
	/** command: argv; the message JSON is written to stdin. */
	argv?: string[];
	/** telegram / slack-webhook: name of the env var holding the secret (token or webhook URL). Never the secret itself. */
	secretEnv?: string;
	/** telegram: the only chat id accepted for sending and receiving. */
	chatId?: string;
	/** telegram: user ids allowed to send commands or press buttons. Required when chatId is a group (negative id). */
	allowedUserIds?: string[];
}

export interface FactoryConfig {
	/** Branch the factory owns and merges verified beats into. Never main. */
	integrationBranch: string;
	/** Branches the factory must never write to. */
	protectedBranches: string[];
	/** Cron expression for cycles. */
	cycleSchedule: string;
	/** Cron expression for reports. */
	reportSchedule: string;
	/** Cron expression for the library maintenance pass (retire, promote by replay, held-out confirmation). */
	improveSchedule: string;
	/** Directory for agent worktrees. Must be outside the repository and the state dir. Default: $XDG_STATE_HOME/draht-factory/<repo hash>/worktrees. */
	worktreesDir?: string;
	timezone: string;
	maxBeatsPerCycle: number;
	maxAttemptsPerBeat: number;
	/** Spend cap in USD per UTC day. Sessions that report no cost count against maxSessionsPerDay instead. */
	spendCapUsdPerDay: number;
	maxSessionsPerDay: number;
	/** Every Nth completed beat is held out from reflection and used only for replay confirmation. */
	heldOutEvery: number;
	/** Byte budget for always-loaded library text appended to the system prompt. */
	alwaysLoadedBudgetBytes: number;
	executor: ExecutorConfig;
	channels: ChannelConfig[];
}

// ---------------------------------------------------------------------------
// Factory-maintained state
// ---------------------------------------------------------------------------

export type BeatStatus = "proposed" | "pending" | "red" | "leased" | "done" | "parked" | "rejected";

export interface BeatState {
	id: string;
	status: BeatStatus;
	attempts: number;
	branch?: string;
	/** Integration-branch commit the beat started from (after any red commit). */
	baseCommit?: string;
	/** The red commit (check files only), re-applied onto the current integration head on every attempt. */
	redCommit?: string;
	/** Integration head the attempt was verified against; used to detect a merge that already happened before a crash. */
	verifiedCommit?: string;
	/** Set while an attempt runs under a resumable executor; still there at the next cycle only after a crash. */
	resume?: BeatResume;
	/** Commit on the integration branch after merging the beat. */
	mergedCommit?: string;
	parkedBy?: string;
	heldOut?: boolean;
	completedAt?: string;
	/** Marker values when the beat merged, for later hypothesis scoring. */
	markersAtCompletion?: Record<string, number | null>;
	hypothesisOutcome?: "hit" | "miss" | "inconclusive" | "pending";
	updatedAt: string;
}

/** Where a crashed attempt can be picked up: its worktree, and how far it had come. */
export interface BeatResume {
	/** The attempt's worktree, a direct child of the worktrees directory. Its session stores sit next to it. */
	worktree: string;
	/** Integration head the attempt started from; a moved head means the attempt starts over. */
	head: string;
	attempt: number;
	/** The step whose session was, or was about to be, running. */
	phase: "red" | "green";
	/** The worktree's head before the red step, which its commit is squashed onto. */
	redBase?: string;
}

export type AutonomyLevel = "ask" | "propose" | "act" | "silent";

/** Classes that can never rise above "ask". */
export const NEVER_PROMOTABLE_CLASSES = [
	"beat-approval",
	"guard-breach",
	"tamper",
	"spend",
	"merge-protected",
	"deploy",
	"publish",
	"markers",
	"checks",
	"limits",
	"permissions",
	"policy",
	"pricing",
	"legal",
	"outbound",
] as const;

export interface DecisionOption {
	id: string;
	label: string;
}

export interface DecisionAnswer {
	option: string;
	channel: string;
	at: string;
	note?: string;
	/** True when the factory applied its own choice under a policy. */
	byPolicy?: boolean;
}

export interface Decision {
	id: string;
	class: string;
	question: string;
	context: string;
	options: DecisionOption[];
	recommendation?: string;
	/** What the factory would choose, recorded before the owner answers. */
	factoryChoice?: string;
	/** Beat ids parked until this is answered. */
	parks: string[];
	createdAt: string;
	/** "propose" level: apply factoryChoice after this time if unanswered. */
	defaultAt?: string;
	answer?: DecisionAnswer;
	/** Set when the owner later reverses an answered decision. */
	reversedAt?: string;
	/** Structured data for the class handler, e.g. { targetClass, option } for a policy proposal. */
	meta?: Record<string, string>;
}

export interface Policy {
	class: string;
	level: AutonomyLevel;
	/** Option applied automatically at act/silent level. */
	option?: string;
	approvedAt?: string;
	history: Array<{ at: string; from: AutonomyLevel; to: AutonomyLevel; reason: string }>;
}

export interface Control {
	paused: boolean;
	pausedBy?: string;
	runNowRequestedAt?: string;
}

export interface Usage {
	inputTokens?: number | null;
	outputTokens?: number | null;
	costUsd?: number | null;
	/** False when the session's stream was incomplete, so costUsd is only a lower bound. */
	complete?: boolean;
}

export type LedgerRow =
	| { type: "cycle-start"; at: string; cycleId: string }
	| { type: "marker"; at: string; cycleId: string; marker: string; value: number | null; error?: string }
	| {
			type: "attempt";
			at: string;
			cycleId: string;
			beat: string;
			phase: "red" | "green" | "plan" | "reflect" | "replay";
			attempt: number;
			ok: boolean;
			/** Short normalised failure signature for repeat detection, e.g. "check:exit1:<first error line>". */
			failure?: string;
			usage: Usage;
			toolCalls?: number | null;
			durationMs: number;
			libraryLoaded: string[];
			/** The session had been started by an earlier process and was continued, or its stored answer returned. */
			resumed?: boolean;
	  }
	| {
			type: "check";
			at: string;
			cycleId: string;
			beat: string;
			command: string;
			exitCode: number | null;
			timedOut: boolean;
			stage: "base" | "after" | "regression";
	  }
	| {
			type: "beat-status";
			at: string;
			cycleId: string;
			beat: string;
			from: BeatStatus;
			to: BeatStatus;
			reason: string;
	  }
	| {
			type: "decision";
			at: string;
			decision: string;
			event: "created" | "answered" | "defaulted" | "reversed";
			option?: string;
			channel?: string;
	  }
	| {
			type: "library";
			at: string;
			entry: string;
			event: "added" | "rejected" | "promoted" | "retired" | "adopted" | "replay";
			detail: string;
	  }
	| {
			type: "hypothesis";
			at: string;
			beat: string;
			marker: string;
			outcome: "hit" | "miss" | "inconclusive";
			before: number | null;
			after: number | null;
	  }
	| { type: "cycle-end"; at: string; cycleId: string; summary: string }
	| { type: "command"; at: string; origin: string; command: string; reply: string };

// ---------------------------------------------------------------------------
// Library (compounding)
// ---------------------------------------------------------------------------

export type Rung = "lesson" | "skill" | "script" | "check";
export type EvidenceKind = "check-flip" | "repeat" | "owner-correction";

export interface Evidence {
	kind: EvidenceKind;
	beats: string[];
	/** check-flip: the failure signature that was fixed. repeat: the shared signature. owner-correction: the decision id. */
	signature: string;
	detail: string;
}

export interface LibraryEntry {
	id: string;
	rung: Rung;
	/** Lowercase keywords; the entry loads for a beat whose title/task contains any of them. Empty = always loaded (budgeted). */
	trigger: string[];
	advice: string;
	evidence: Evidence[];
	confidence: "low" | "medium" | "high";
	createdAt: string;
	retiredAt?: string;
	/** Path (relative to library dir) of a SKILL.md or script for rungs above lesson. */
	artifact?: string;
	/** loads/passes/failures count attempts; beats lists the distinct beat ids the entry was loaded for. */
	stats: { loads: number; passes: number; failures: number; lastLoadedAt?: string; beats?: string[] };
	replay?: ReplayResult;
	/** Held-out confirmation replay; promotion requires both replay and confirmation to adopt. */
	confirmation?: ReplayResult;
}

export interface ReplayResult {
	at: string;
	beats: string[];
	withEntry: { passes: number; runs: number; costUsd: number | null; attempts: number };
	without: { passes: number; runs: number; costUsd: number | null; attempts: number };
	adopted: boolean;
}

// ---------------------------------------------------------------------------
// Execution
// ---------------------------------------------------------------------------

export interface CommandResult {
	exitCode: number | null;
	stdout: string;
	stderr: string;
	timedOut: boolean;
	durationMs: number;
	/** True when stdout or stderr exceeded the output limit and was cut. */
	truncated?: boolean;
}

export interface ExecRequest {
	workdir: string;
	task: string;
	/** Absolute paths of SKILL.md files or skill directories to load. */
	skills: string[];
	/** Text appended to the system prompt (always-loaded library entries, beat context). */
	appendSystemPrompt: string;
	timeoutMs: number;
	/** Aborting kills the session's whole process group. */
	signal?: AbortSignal;
	/**
	 * Names the session for an executor that can continue one: the store it lives in and the id of this task in it.
	 * A later run with the same store and id continues the session, or returns the answer it already gave, and does
	 * not start the task again. Executors that cannot resume ignore it.
	 */
	session?: SessionRef;
}

export interface SessionRef {
	/** Absolute path of the session's store file. Its directory exists and the session's user can write to it. */
	store: string;
	requestId: string;
}

export interface ExecResult {
	exitCode: number | null;
	finalText: string;
	usage: Usage;
	toolCalls: number | null;
	error?: string;
	durationMs: number;
	/** False when the stream was cut off (timeout, kill, overflow). usage.costUsd is then the cost of completed turns only, a lower bound. */
	complete: boolean;
	/** The session named by `ExecRequest.session` had been started by an earlier process. */
	resumed?: boolean;
}

/** Runs one agent session. Default implementation spawns draht headless; tests inject fakes. */
export interface Executor {
	run(req: ExecRequest): Promise<ExecResult>;
	/** True when a session named by `ExecRequest.session` survives the death of the process that ran it. */
	readonly resumable?: boolean;
}

// ---------------------------------------------------------------------------
// Channels
// ---------------------------------------------------------------------------

export interface OutboundMessage {
	kind: MessageKind;
	title: string;
	/** Markdown body. */
	body: string;
	decision?: Decision;
}

export type InboundCommand =
	| {
			type: "answer";
			decision: string;
			option: string;
			note?: string /** Decision createdAt (epoch seconds) stamped into buttons; must match when present. */;
			createdAt?: number;
	  }
	| { type: "reverse"; decision: string; note?: string }
	| { type: "pause" }
	| { type: "resume" }
	| { type: "run-now" }
	| { type: "status" }
	| { type: "decisions" };

export interface InboundMessage {
	channel: string;
	command: InboundCommand;
}

export interface Channel {
	readonly id: string;
	readonly config: ChannelConfig;
	send(msg: OutboundMessage): Promise<void>;
	/** Starts receiving if the channel supports it; returns a stop function. */
	listen?(onMessage: (msg: InboundMessage) => void): () => void;
}

// ---------------------------------------------------------------------------
// Cycle and report
// ---------------------------------------------------------------------------

export interface CycleResult {
	cycleId: string;
	skipped?: "paused" | "locked" | "spend-cap" | "session-cap";
	markers: Record<string, number | null>;
	beatsAttempted: string[];
	beatsDone: string[];
	beatsParked: string[];
	decisionsCreated: string[];
}

export interface Clock {
	now(): Date;
}

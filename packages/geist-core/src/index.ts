export type {
	AttachBridgeOptions,
	AttachIdentity,
	AuthorizationRequest,
	AuthorizationVerdict,
	DeviceAuthenticator,
	DeviceAuthResult,
	PresentedCredential,
	RendererConnection,
	ResumeSessionPort,
	SessionResumeOutcome,
} from "./attach/attach-bridge.js";
export { AttachBridge, DEFAULT_AUTH_DEADLINE_MS } from "./attach/attach-bridge.js";
export type {
	FleetObserverOptions,
	FleetSource,
	FleetUpdate,
	FleetUpdateListener,
} from "./attach/fleet-observer.js";
export {
	DEFAULT_FLEET_COALESCE_MS,
	DEFAULT_FLEET_HISTORY_REFRESH_MS,
	DEFAULT_FLEET_POLL_MS,
	FleetObserver,
	MAX_FLEET_DELTA_CHANGES,
} from "./attach/fleet-observer.js";
export type {
	HistoryIndexOptions,
	HistoryPage,
	HistoryPageQuery,
	HistoryScanCounters,
	HistorySession,
} from "./attach/history-sessions.js";
export {
	DEFAULT_HISTORY_LIMIT,
	DURABLE_HARNESS_ID,
	DURABLE_HEADER_SUFFIX,
	DURABLE_SESSIONS_DIR_NAME,
	HISTORY_HEADER_READ_BYTES,
	HistoryCursorError,
	HistoryIndex,
	MAX_HISTORY_LIMIT,
	resolveSessionsDir,
	SESSIONS_DIR_NAME,
} from "./attach/history-sessions.js";
export type { FleetProjectionOptions } from "./attach/socket-sessions.js";
export {
	AGENT_DIR_ENV,
	buildFleetFrame,
	buildFleetFrameWithStatus,
	listAttachableSessions,
	resolveSocketDir,
	SOCKETS_DIR_NAME,
} from "./attach/socket-sessions.js";
export type {
	FleetStatusReading,
	FleetStatusSource,
	GitStatusProbeResult,
	ProbeFailure,
} from "./attach/status-probe.js";
export { DEFAULT_STATUS_PROBE_DEADLINE_MS, GitStatusProbe, probeGitStatus } from "./attach/status-probe.js";
export type {
	ComposeElementContextInput,
	ElementBoundingRect,
	ElementContext,
	ElementContextPage,
	ElementDescriptor,
	SessionId,
} from "./composer/element-context.js";
export { buildCropPath, composeElementContext } from "./composer/element-context.js";
export type {
	SituationPrompt,
	SituationPromptBlock,
	SituationPromptImageBlock,
	SituationPromptPathReferenceBlock,
	SituationPromptTextBlock,
} from "./composer/situation-prompt.js";
export { composeSituationPrompt } from "./composer/situation-prompt.js";
export type { FleetEntry } from "./fleet-registry.js";
export { FleetCapacityError, FleetRegistry, MAX_FLEET_SESSIONS, UnknownSessionError } from "./fleet-registry.js";
export type {
	AdvertisedCommand,
	ReservedVerb,
	ResolutionContext,
	ResolvedBoardNew,
	ResolvedBoardVariants,
	ResolvedCommand,
	ResolvedMessage,
	ResolvedPermission,
	ResolvedUtterance,
} from "./grammar/resolve-utterance.js";
export { resolveUtterance } from "./grammar/resolve-utterance.js";
export type { HarnessCapabilities, HarnessSession, HarnessSessionStatus } from "./harness-session.js";
export type {
	GenericPlanEntry,
	GenericPlanUpdateEvent,
	GenericToolCallEvent,
	GenericToolLane,
	Lane,
	PlanLane,
	SubagentLane,
	ToolLaneBase,
} from "./lanes/lane.js";
export { toLane, toPlanLane, toToolLaneBase } from "./lanes/lane.js";
export type { LoopContext } from "./lanes/loop-context.js";
export { readLoopContext } from "./lanes/loop-context.js";
export type { SubagentRecognizer } from "./lanes/subagent-recognizer.js";
export { recognizeSubagentLane, SUBAGENT_RECOGNIZERS } from "./lanes/subagent-recognizer.js";
export type {
	ShaLedgerApproveResult,
	ShaLedgerEntry,
	ShaLedgerRecordResult,
	ShaLedgerUndoResult,
	WorktreeReviewState,
} from "./ledger/sha-ledger.js";
export { ShaLedger, ShaLedgerError, worktreeReviewState } from "./ledger/sha-ledger.js";
export type {
	BootstrapToken,
	DeviceMeta,
	DeviceRegistryEvent,
	DeviceRegistryOptions,
	DeviceSummary,
	ExchangeResult,
	RevokeResult,
	RotateResult,
	VerifyResult,
} from "./pairing/device-registry.js";
export {
	DEFAULT_BOOTSTRAP_TTL_MS,
	DEVICE_REGISTRY_PATH_ENV,
	DeviceRegistry,
	DeviceRegistryError,
	resolveDeviceRegistryPath,
} from "./pairing/device-registry.js";
export type {
	PairingAttemptResult,
	PairingStateOptions,
	PairingStatus,
	ReconnectAttemptResult,
} from "./pairing/pairing-state.js";
export { DEFAULT_RECONNECT_GRACE_MS, generatePairingToken, PairingState } from "./pairing/pairing-state.js";
export type { Project } from "./project.js";
export { buildFleetState } from "./registry/fleet-state-view.js";
export type { ProjectRegistryConfig, ProjectRegistryOptions } from "./registry/project-registry.js";
export { ProjectRegistry } from "./registry/project-registry.js";
export type { RecentsStore } from "./registry/recents-store.js";
export {
	DEFAULT_RECENTS_PATH,
	FileRecentsStore,
	InMemoryRecentsStore,
	RECENTS_CAP,
	touchRecents,
} from "./registry/recents-store.js";
export { discoverWorkspaceProjects, slugify } from "./registry/workspace-discovery.js";
export type { Variant, VariantStatus } from "./variants/index.js";
export {
	assignHarnessesRoundRobin,
	EmptyVariantSetError,
	NotAVariantError,
	VariantSet,
	VariantSetResolvedError,
} from "./variants/index.js";

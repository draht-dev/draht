# Changelog

## [Unreleased]

## [2027.1.1-1] - 2027-01-01

### Changed

- fix(coding-agent): replace delisted Moonshot default and test references
- fix(ai): use listed Moonshot models in reasoning tests
- feat(ai): add Grok 5 Beta support

### Fixed

- remove pi references leaked by upstream sync

## [2026.12.30-1] - 2026-12-30

### Changed

- test(ai): Copilot's Grok routing is checked on grok-4.7, as Copilot no longer lists grok-4.5

## [2026.12.25-1] - 2026-12-25

### Changed

- fix(chord): what the review of the removal found
- feat(ai): a device-code login tells the address with the code filled in
- feat(pi-roam): sign in with the Google AI Ultra plan
- feat(ai): expose preferred provider ordering
- fix(ai): test image limits across Bedrock models

## [2026.12.22-1] - 2026-12-22

### Changed

- fix(ai,coding-agent): send the User-Agent client token to first-party services only
- fix(ai): handle Claude 5.6 strict tool rejections and schema_enforcement_failed
- feat(ai): add Claude Opus 5.6 and Sonnet 5.6
- feat(agent): honor the Radius model default

## [2026.12.21-1] - 2026-12-21

### Changed

- feat(agent): support provider model defaults
- fix(ai,coding-agent): fix main CI (removed OpenRouter model, flaky MCP OAuth port test) (badlogic/pi-mono#13359)
- test(ai): fail when the catalog generator loads another workspace package
- fix(ai): keep the catalog generator off the Google API runtime
- fix(ai,coding-agent): take Gemini rolling aliases from their own models.dev entries
- fix(ai,coding-agent): set Gemini API flags in the catalog, not from the model ID
- feat(ai,coding-agent): add Gemini Helium to Google AI Ultra and make it the default
- feat(ai): name the app's product on Radius sign-in

### Fixed

- apply the Gemini catalog changes to the committed catalog data

## [2026.12.17-1] - 2026-12-17

### Changed

- feat(ai): one Pi-themed OAuth landing page for every p4 sign-in return

### Fixed

- remove pi references leaked by upstream sync

## [2026.12.16-1] - 2026-12-16

### Changed

- feat(p4): the model provider interface's version 5 binds a request to its model's definition; built-in kinds 8 are configurable (Configure, Sign in), their models composed with their configuration, the worker's requests bound at dispatch (ERNDL-1422)
- feat: append client token to User-Agent
- feat(coding-agent): decision and image models in models.json (badlogic/pi-mono#13224)
- fix(ai): drop catalog corrections for models upstream no longer lists (badlogic/pi-mono#13223)
- feat(ai): add Cloudflare's Clef 2 decision model to Workers AI (badlogic/pi-mono#13222)
- test(ai): the Cloudflare AI Gateway's Anthropic BYOK case takes the gateway's cheapest anthropic-messages model with thinking from the catalog, not claude-sonnet-4-5 by name, which a regenerated catalog drops
- feat(ai,p4): OpenRouter and Radius logins show their account's own model list, and Refresh (ERNDL-1730)
- feat(ai): built-in model data's generation time from its manifest alone (ERNDL-1730)
- fix(ai,coding-agent): drop the unreachable Radius legacy catalog import and update its tests (main CI red since a777bd5ff)
- houskape@gmail.com
- feat(ai): login flows can let the app catch the browser's redirect, name a default choice, and bind Radius credentials and catalogs to their gateway
- feat(ai): add GPT-6.3 Astra
- fix(ai): z.ai tests use the GLM models models.dev still lists
- fix(ai,coding-agent): fix CI after upstream catalog and settings changes (badlogic/pi-mono#13058)
- fix(ai): allow thinking off and cap toggle-only thinking on Qwen Token Plan (badlogic/pi-mono#13023)
- fix(env,ai,coding-agent): four tests that failed CI at random, one of them a daemon bug
- feat(ai): let Anthropic OAuth requests keep tool names (badlogic/pi-mono#13015)

### Fixed

- add Cloudflare's Clef 2 and the per-model Clef image limits to the committed catalog data
- apply the Qwen Token Plan thinking rules to the committed catalog data

## [2026.12.11-1] - 2026-12-11

### Changed

- fix(ai): drop GitHub Copilot kimi-k3 from catalog tests
- fix(ai,coding-agent): fix CI after upstream catalog and settings changes
- chore(radius): default to deepseek-v4.1-flash
- Google AI Ultra plan (badlogic/pi-mono#12614)
- Revert "feat(ai): enforce supportsTemperature across chat APIs and gateways"
- fix(coding-agent): follow-ups to model rank and label (badlogic/pi-mono#12926)
- fix(ai): test an OpenCode Claude model that upstream still lists (claude-sonnet-4-5 is gone)
- feat(ai,tui,coding-agent): rank and label models; list llama.cpp presets above cache copies and drafts (badlogic/pi-mono#12926)

### Fixed

- remove pi references leaked by upstream sync

## [2026.12.8-1] - 2026-12-08

### Changed

- feat(ai): enforce supportsTemperature across chat APIs and gateways

### Fixed

- apply the new temperature and none-effort rules to the committed catalog data

## [2026.12.7-1] - 2026-12-07

### Changed

- feat(ai,coding-agent): add Baseten decision models
- feat(ai,coding-agent): add OpenCode Zen and Go decision models
- fix(ai): the context overflow test names OpenRouter's mistralai/mistral-large-2512 (ERNDL-1537)
- fix(ai): reject a custom fetch in the Bedrock adapter instead of ignoring it (badlogic/pi-mono#12822)
- fix(ai): drop Qwen Token Plan models models.dev now marks deprecated from test expectations

## [2026.12.6-1] - 2026-12-06

### Changed

- fix(ai): send DeepSeek mid-conversation system messages in place for Flash, not V4 Pro
- fix(ai): send non-strict tools to Groq (badlogic/pi-mono#12782)
- fix(ai): update glm-5.4 Coding Plan price in test

### Fixed

- Groq gets non-strict tools, DeepSeek Flash mid-conversation system messages and GLM-5.4 its Coding Plan price in the committed catalog

## [2026.12.3-1] - 2026-12-03

### Changed

- fix(ai,mcp,p2): close browser connections left open when loopback servers close (badlogic/pi-mono#12744)
- test(ai): replace retired google/gemini-2.5-flash in OpenRouter tests
- feat(ai): add openrouter-images API for POST /images
- feat(ai): rename chat image API to openrouter-chat-images
- refactor(ai): extract shared OpenRouter image helpers
- refactor(ai): use postJsonRequest in openrouter-images
- fix(ai): retry Bedrock "Too many tokens" throttling (badlogic/pi-mono#12574)
- fix(ai): detect OpenCode Go body size limit as context overflow (badlogic/pi-mono#12700)
- fix(ai): narrow OpenRouter empty-stop retries to MALFORMED_RESPONSE
- fix(ai): retry native Google MALFORMED_RESPONSE stops
- fix(ai): keep URL-safe base64 Google thought signatures on replay (badlogic/pi-mono#12689)
- fix(ai): retry "upstream SSE stream failed" gateway errors (badlogic/pi-mono#12688)
- refactor(ai): simplify reasoning_details merging
- fix(ai): preserve reasoning_details signatures
- fix(codemode): pass sessionId to classifier and image model calls
- fix(ai): keep Codex WebSocket continuation when max output tokens change
- fix(ai): image models test allows image models of other providers (Radius) beside OpenRouter's
- fix(ai): preserve the deprecated Ant Ling thinking format
- fix(ai): price image output tokens at the image rate
- feat(ai): add Radius decision and image models to static catalog
- feat(ai): report image output tokens in usage
- fix(ai): report reasoning tokens in image and decision usage
- fix(ai): check finish_reason and cost in openrouter-images
- feat(ai): add image model support to Radius provider
- feat(ai): add pi-image API (badlogic/pi-mono#12535)
- fix(ai): replay GitHub Copilot reasoning_opaque in openai-completions (badlogic/pi-mono#12505)
- feat(ai,coding-agent): add image generation options
- fix(ai,coding-agent): update tests and defaults for removed catalog models
- fix(ai): Together models removed from the upstream catalog
- fix(ai): Qwen Token Plan test expects low effort on DeepSeek V4 Flash 0731 and V4 Pro 0813
- fix(ai): Baseten test no longer names GLM-5.2-Fast, which the live model listing dropped
- refresh the model catalog from live sources
- docs(ai): record why OpenAI models have no prompt cache warming (badlogic/pi-mono#12558)
- fix(ai): stop sending earlier reasoning to Bedrock Kimi K3 models (badlogic/pi-mono#12555)
- feat(ai): keep the prompt cache across effort and tool changes on GitHub Copilot (badlogic/pi-mono#12539)
- fix(ai): send models.dev reasoning effort for Bedrock flat reasoning_effort models (badlogic/pi-mono#12551)
- feat(ai,coding-agent): load Ant Ling models from models.dev
- fix(ai,coding-agent): replace models removed from the upstream catalog (badlogic/pi-mono#12552)
- docs(ai): explain which OpenRouter stops are retried
- feat(ai): post pi-decision requests to /decision
- feat(ai): rename pi-classifier API to pi-decision
- fix(ai): retry OpenRouter empty stops with a failing native_finish_reason
- fix(ai): avoid overflow matches inside longer identifiers (badlogic/pi-mono#12438)
- fix(mcp,ai,agent,coding-agent,tui): read large streamed lines and events in linear time (badlogic/pi-mono#12451)
- fix(ai,coding-agent): report HTTP error responses to onResponse (badlogic/pi-mono#12502)
- fix(ai): take Claude thinking off support from Anthropic's models.dev entry (badlogic/pi-mono#12489)
- fix(ai,coding-agent): add Copilot gpt-6-luna-decisions and filter classifiers by account (badlogic/pi-mono#12495)
- fix(ai): replace models removed from the upstream catalog in tests (badlogic/pi-mono#12492)
- feat(ai): expose OpenRouter classifier responseId and reported cost
- fix(ai): record OpenRouter native_finish_reason
- fix(ai): support xhigh thinking on Gemini 4 Hydrogen and Neon
- remove leftover Google Gemini CLI and Antigravity login support

### Fixed

- OpenRouter chat image models use the openrouter-chat-images API in the committed catalog
- remove pi references leaked by upstream sync

## [2026.11.27-1] - 2026-11-27

### Changed

- fix(ai): classify finish_reason "error" in the retry classifier, not in provider messages (badlogic/pi-mono#12455)
- fix(ai): drop shut down Groq models and undocumented mistral-medium-3.5 (badlogic/pi-mono#12453)
- fix(ai): drop shut down gpt-5-chat-latest from the OpenAI catalog (badlogic/pi-mono#12450)
- fix(ai,coding-agent): replace retired Mistral models devstral-medium-latest and pixtral-12b (badlogic/pi-mono#12449)
- fix(ai): pin Codex request effort to the initial selection (badlogic/pi-mono#12437)
- docs(coding-agent): clarify xhigh and max in thinkingLevelMap (badlogic/pi-mono#12435)
- fix(ai): retry "request rate increased too quickly" errors (badlogic/pi-mono#12434)
- feat(ai): add classifier model support to Radius provider
- feat(ai): add pi-classifier API (badlogic/pi-mono#12421)
- fix(ai): preserve declared dialect in non-strict Anthropic tools
- fix(ai): send empty assistant content for affected Workers AI models
- fix(ai): distinguish Google prompt blocks from incomplete streams (badlogic/pi-mono#12357)
- fix(ai): replay Responses tool calls with status "completed"

### Fixed

- send non-null assistant content to Workers AI models that require it
- remove pi references leaked by upstream sync

## [2026.11.21-1] - 2026-11-21

### Changed

- regenerate model catalog for the upstream sync
- fix(ai): Gemini 3+ detection for prefixed Google model IDs, add compat.supportsStrictMode (badlogic/pi-mono#12371)
- fix(ai): resolve Bedrock SSO credentials through HTTPS_PROXY (badlogic/pi-mono#12365)
- fix(ai): merge createProvider model catalog once per publish, not per read (badlogic/pi-mono#12366)
- fix(ai): report OpenAI Decisions cache read and write tokens (badlogic/pi-mono#12358)
- fix(ai): retry more temporary provider failures
- fix(ai): retry gateway provider-unavailable and partial-response errors (badlogic/pi-mono#12352)
- fix(ai): retry Cloudflare 525 errors
- fix(ai): remove abort listeners after retry backoff (badlogic/pi-mono#12348)
- feat(ai,coding-agent): report reasoning items OpenAI drops from requests
- fix(ai,coding-agent): make system the default instruction role in openai-completions (badlogic/pi-mono#12134)
- fix(ai,coding-agent): keep Codex prompt cache across thinking level changes
- fix(ai): send Codex system prompt as leading developer item
- feat(ai): send strict tools to Claude on GitHub Copilot (badlogic/pi-mono#12332)
- fix(ai): send strict on GitHub Copilot Responses tools (badlogic/pi-mono#12329)
- fix(ai): add qwen4-max-preview to qwen-token-plan-individual models (badlogic/pi-mono#12313)
- fix(ai): use Codex's context windows for GPT-6.2 (500K Sol, 272K Astra)
- feat(ai,coding-agent): add GPT-6.2 Astra and GPT-6.2 Sol
- fix(ai): recover from the Codex websocket 60-minute connection limit (badlogic/pi-mono#12229)
- fix(ai): send Mistral tools non-strict unless compat.supportsStrictMode is set
- fix(ai): Together Kimi K3 test expects the upstream 1M output limit

## [2026.11.14-1] - 2026-11-14

### Changed

- fix(ai): send reasoning_effort and read reasoning tokens for GitHub Copilot (badlogic/pi-mono#12110)
- fix(ai): retry provider errors that report only a Node socket error code (badlogic/pi-mono#12136)
- fix(ai): move Qwen Token Plan to current gateways and model lists (badlogic/pi-mono#12112)
- fix(ai): Google custom fetch follow-ups (badlogic/pi-mono#12108)
- fix(ai): pass custom fetch to the Google GenAI SDK adapters (badlogic/pi-mono#12103)
- fix(ai): keep root additionalProperties in non-strict Anthropic tool schemas (badlogic/pi-mono#12100)
- fix(ai): retry provider errors reading "Connection closed." (badlogic/pi-mono#12093)
- fix(ai): fall back from strict tool schemas with untyped nodes
- fix llama.cpp default port (badlogic/pi-mono#12001)
- fix(ai): default Anthropic message threads by endpoint, not provider id
- fix(durable): clean up provider resources when a harness closes (badlogic/pi-mono#11961)
- fix(ai): update reported Claude Code version
- fix(ai,coding-agent): warn instead of failing when a provider is signed out during model refresh
- feat(ai): add Claude Fable 5.2
- fix(ai): keep long-context price tier for Azure OpenAI models (badlogic/pi-mono#11949)
- fix(ai): remember strict tool limit rejections per session
- feat: prompt cache warming in p2 (badlogic/pi-mono#11857)
- fix(ai): replace removed Fireworks Nemotron model in providers test
- fix(ai): update Fireworks tests for removed Nemotron model
- fix(ai): omit empty tools array for tool history on openai-completions (badlogic/pi-mono#11891)
- fix(ai): retry streams cut short after the reply had begun (badlogic/pi-mono#11885)
- fix(ai,coding-agent): remove "(legacy)" marker from OpenAI Codex provider name
- feat(schema): TypeBox parity for extra types (badlogic/pi-mono#11833)
- feat(ai): lazy OAuth flow and Bedrock loaders for code-split Node bundles
- fix(ai): resolve variable lazy imports against the module URL

### Fixed

- refresh the model catalog for current Qwen Token Plan and GitHub Copilot models
- remove pi references leaked by upstream sync

## [2026.11.5-1] - 2026-11-05

### Changed

- feat(ai,agent,coding-agent): validate tool arguments with pi-schema, drop TypeBox
- fix(ai): allow prompt cache keys for compatible proxies (badlogic/pi-mono#9442)
- feat(ai): add Qwen Token Plan Individual CN provider (badlogic/pi-mono#7989)
- feat(ai): add requiresNonNullAssistantContent compat flag (badlogic/pi-mono#8118)
- fix(ai): mark Claude Sonnet 5 as not supporting temperature (badlogic/pi-mono#7961)
- fix(ai): send session-id instead of session_id on OpenAI Responses (badlogic/pi-mono#11793)
- fix(ai): preserve aborted stop reason during lazy setup (badlogic/pi-mono#8635)
- fix(ai): add glm-5.3 to qwen-token-plan-individual models (badlogic/pi-mono#11785)
- fix(ai): keep the underlying cause in connection error messages (badlogic/pi-mono#11783)
- fix(ai): use Azure Foundry 1.05M context window for GPT-6 models (badlogic/pi-mono#11781)
- Anthropic message threads (badlogic/pi-mono#11545)
- fix(ai): remove Codex SSE retry abort listener after backoff (badlogic/pi-mono#11725)
- fix(ai): leave room for OpenRouter's input overcount when clamping max tokens (badlogic/pi-mono#11712)
- regenerate OpenCode catalog data for drop_block
- feat(ai): add Microsoft-Decision-1 classifier to GitHub Copilot (badlogic/pi-mono#11679)
- fix(ai): keep root $defs in Anthropic non-strict tool schemas
- fix(ai): send drop_block for OpenCode Zen and Go Claude models
- fix: remove vulnerable dependency chains
- fix(ai): do not retry Zhipu usage limit errors (code 1308) (badlogic/pi-mono#11572)
- feat(ai): refactor provider definitions (badlogic/pi-mono#11368)
- fix(ai): remove adaptive thinking metadata test that duplicated generator logic
- fix(ai): use Anthropic Messages for OpenRouter ~anthropic latest aliases
- fix(ai): detect LiteLLM ContextWindowExceededError as context overflow (badlogic/pi-mono#11494)
- fix(ai): fall back on Bedrock strict tool limits
- fix(ai): declare GPT-5.4 and GPT-5.5 tools at the top level
- fix(ai): use OpenCode protocol-specific endpoints (badlogic/pi-mono#11434)
- fix(ai): remove unused root bedrock-provider shims
- feat(ai): add GPT-6.1 Terra
- fix: harden handling of untrusted URLs, terminal text, and streamed data
- fix(ai): treat Kimi K3.1 Pro models as Kimi K3 family
- fix(ai,chord,durable,coding-agent): parse streamed tool-call arguments incrementally (fixes badlogic/pi-mono#9265)
- fix(ai): preserve literal data in Gemini tool schemas
- fix(ai): send const as enum in Gemini tool schemas
- fix(ai): do not count faux cache writes as input tokens
- fix(ai): send fixed low top-level effort with Anthropic per-message effort
- feat(ai): carry responseModel on pi-messages terminal events (badlogic/pi-mono#11265)
- feat(coding-agent): confirm device-code browser and clipboard actions
- fix(ai): hold Anthropic system updates past dropped assistant messages
- fix(ai): use OpenRouter-reported total cost (badlogic/pi-mono#10286)
- feat(ai): add totalFromProvider flag to usage cost (badlogic/pi-mono#11178)
- fix(ai): expect compat on OpenRouter decision models in catalog test
- feat(ai,coding-agent): image input for System One classifiers

### Fixed

- rebrand pi references left by the 2026-11-01 upstream sync
- rebrand pi references left by the 2026-10-31 upstream sync

## [2026.10.23-1] - 2026-10-23

### Added

- add copy code login method to Anthropic OAuth (badlogic/pi-mono#10194)
- validate hybrid prompts with confined model comparisons

### Changed

- feat(coding-agent): default NVIDIA to Nemotron 3.5 Super VL (badlogic/pi-mono#10910)
- refresh the model catalog from live provider listings
- fix(ai,agent,coding-agent,durable): client identity follow-ups
- feat(ai,agent,coding-agent): move client identity and provider attribution into pi-ai
- fix(ai): match retryable status codes only as standalone numbers
- fix(ai): retry Codex CLI stream disconnect errors relayed by proxies
- fix(ai): handle ChatGPT Business workspace usage limit errors
- fix(ai,coding-agent): drop models retired upstream
- fix(ai): drop Codex models rejected for ChatGPT accounts (badlogic/pi-mono#11173)
- fix(ai): expect xhigh thinking for Grok 4.3 and Grok 4.5
- fix(ai): keep the prompt cache across tool changes on Responses (badlogic/pi-mono#11142)
- fix(ai): recover from Copilot request-size overflow
- feat(ai): add MiniMax-M3.1-Flash and hide only old MiniMax models
- feat: Durable and pi-ai telemetry; Context.telemetry is always a span
- fix(ai): update GLM-4.6V Coding Plan cache read price in test
- docs(ai,coding-agent): generate models.json reference from schemas (badlogic/pi-mono#11038)
- fix(ai): retry more gateway upstream failure errors
- fix(ai): treat whitespace-only tool output as empty
- fix(ai): retry node-fetch 'request to ... failed' errors
- fix(ai): drop thinking from other models instead of sending it as text (badlogic/pi-mono#11000)
- fix(ai): keep images of error tool results for Anthropic and Bedrock Claude
- feat(ai): use Chat Completions for the kimi-coding provider
- fix(ai): support off thinking level on Claude Haiku 5.5 and Opus 5
- fix(ai): retry "The service is temporarily unavailable" errors
- fix(ai): report malformed final tool-call arguments instead of keeping the parsed prefix (badlogic/pi-mono#10944)
- fix(ai): use 500K context window for Codex GPT-6.1 Sol
- feat(ai): remove unused assistant-message frame API
- fix(ai): send only thinking on/off toggle for Xiaomi MiMo models
- fix(ai): send thinkingLevel for Gemini 4 models
- fix(ai): order thinking before text when a completions chunk has both
- fix(ai): retry gateway 'Unable to forward upstream stream' errors
- feat(ai): keep the prompt cache when changing thinking level on OpenAI GPT-6 (badlogic/pi-mono#10930)
- fix(ai): move OpenCode providers to inference endpoints
- fix(ai): repair invalid \u escapes in tool-call arguments
- fix(ai): retry "The upstream provider returned an error"
- fix(ai): fall back on Anthropic strict tool limits
- feat(ai,coding-agent): list only the OpenRouter models a key may use (badlogic/pi-mono#10672)
- test(ai): e2e repro for radius dropping replayed Claude thinking
- fix(ai): use models.dev metadata for Claude 5.5 models
- fix(ai): apply Mistral request timeout only to response headers
- feat(coding-agent): publish configuration schemas (badlogic/pi-mono#9880)
- fix(ai): pin Kimi K3 Moonshot pricing and expect Haiku 5.5 adaptive thinking
- fix(ai): keep prompt-length pricing tiers from all model catalogs
- feat(ai): add Claude Haiku 5.5
- fix(ai): retry Mistral finish_reason error
- fix(ai): fall back to a free port for Anthropic OAuth callback
- fix(ai): type empty OpenAI classifier catalogs
- feat(ai,coding-agent): add OpenAI Decisions classifier and classifier images
- fix(ai): compare faux prompt-cache usage per message
- fix(ai): keep AssistantMessageEventStream assignable from plain event streams
- fix(ai): replace bundled Radius catalog with gateway catalog
- feat: record response, tool execution, and durable task times
- fix(ai): update output limit assertions for token estimate
- fix(ai): estimate request context at 3.5 characters per token
- fix(ai): retry transient server-busy provider errors
- fix(ai): let caller headers override Codex originator and User-Agent (badlogic/pi-mono#10429)
- feat(ai): let apps name themselves in OpenAI logins (badlogic/pi-mono#10433)
- fix(ai): retry HTTP/2 pending stream cancellation
- feat(ai): support Azure Foundry Chat Completions deployments (badlogic/pi-mono#9714)
- fix(ai,coding-agent): persist rotated OAuth tokens when a refresh is cancelled
- feat(ai): add per-thinking-level sampling parameters (badlogic/pi-mono#9776)
- fix(coding-agent): default NVIDIA to Nemotron 3 Ultra
- fix(ai): drop stale thinking blocks on Bedrock Claude replays
- fix(ai): keep models.dev pricing tiers for Amazon Bedrock models
- fix(ai): fail Sign in with ChatGPT when the callback port is taken
- feat(ai): add Cloudflare Clef classifiers to Workers AI (badlogic/pi-mono#10316)
- fix(ai): use dashed Claude model IDs for Cloudflare AI Gateway
- feat(ai): define Anthropic mid-conversation tools inline
- fix(ai): retry "Selected model is at capacity" provider errors
- fix(ai): update Together DeepSeek V4 Pro model ID (badlogic/pi-mono#10336)
- fix(ai): drop mismatched item ids when replaying grammar tool calls
- bump Node.js for Oct 2026 security releases

### Fixed

- send an originator OpenAI accepts on the Codex browser login
- identify as draht in the Bedrock user agent
- stamp DRAHT_AI_VERSION from packages/ai/package.json
- only list announced removals as still unavailable
- OpenRouter reasoning test uses deepseek-r1-0528, deepseek-r1 left the catalog
- use mimo-v2.6 models in Xiaomi tests
- use claude-sonnet-4.5 in OpenRouter tests
- update Xiaomi replay test for removed reasoning_effort
- send reasoning effort to OpenAI models on Bedrock Converse (badlogic/pi-mono#10142)
- enforce patched Node versions per release line

## [2026.10.8-1] - 2026-10-08

### Changed

- refresh model ids to Opus 5.5, Sonnet 5, Fable 5.1 and GPT-6

### Fixed

- show draht logo on OAuth callback pages

## [2026.10.4-1] - 2026-10-04

### Added

- Anthropic workload identity federation (badlogic/pi-mono#10242)
- add alternative sign in for the openai provider
- report token usage and cost for System One classify results
- Discount jev (badlogic/pi-mono#10119)
- add image input limits (closes badlogic/pi-mono#9631)
- refresh generated image model catalog
- refresh generated image model catalog
- move service wire semantics into Chord
- add deepseek-v4-flash-vision-exp
- add simple tool choice option
- add assistant message frame reducer
- add strict tool schema conversion
- AI Gateway transport over the Cloudflare AI binding (badlogic/pi-mono#7901)
- preserve Codex end_turn for debugging (badlogic/pi-mono#7766)
- preserve structured metadata for Bedrock provider errors (badlogic/pi-mono#7286)

### Changed

- changelog coverage for the v0.99.2 upstream sync
- convert inline type-position import() to top-level import type
- rebrand remaining pi prose and TUI env wording
- advance the Copilot login clock only after the device code
- drop the stale Fireworks tool-references assertion
- regenerate model catalog from live data
- feat(ai,durable): add lightweight pi-ai/models entry and avoid TypeBox in durable
- feat(ai,coding-agent): add GPT-6.1 Sol and make it the Codex default
- feat(ai): expose Jev on Vercel AI Gateway and OpenCode Zen
- feat(ai,coding-agent): share OAuth callback server and sign-in page
- feat(coding-agent): codemode and MCP
- feat(coding-agent): Virtual models (badlogic/pi-mono#10035)
- feat(ai,coding-agent): add Claude Sonnet 5.5 support
- fix(ai,coding-agent): update Fireworks tests and default for removed models
- fix(ai): upgrade openai SDK to 7.19.0 (badlogic/pi-mono#10044)
- fix(ai): ignore empty Mistral content deltas
- feat(tui,coding-agent): add color values and theme styling (badlogic/pi-mono#8398)
- feat(ai): serve Jev classifier through OpenRouter and Cloudflare Workers AI
- feat(ai,coding-agent): unify image and classifier model infrastructure (badlogic/pi-mono#9948)
- feat: expose provider stream events to extensions (badlogic/pi-mono#9901)
- feat(ai,coding-agent): add new Copilot models
- feat(ai,coding-agent): add GPT-6 Sol and Luna support
- feat(ai,coding-agent): add Claude Opus 5.5 support
- feat(ai,coding-agent): add Grok 4.7 support
- fix(ai): exclude Cerebras from supportsStrictMode (badlogic/pi-mono#9804)
- feat(ai,coding-agent): add Meta provider with Muse subscription OAuth (badlogic/pi-mono#9096)
- feat(coding-agent): add prompt cache warming (badlogic/pi-mono#9668)
- feat(ai): ship Radius model catalog
- feat(agent): add Pico storage foundation
- fix(ai): preserve DeepSeek V4 effort metadata
- fix(ai): update tests for current model catalogs
- fix(ai): derive Google thinking levels from models.dev
- Mid conversation system messages (badlogic/pi-mono#9548)
- fix(coding-agent): export extension event hook types (badlogic/pi-mono#9642)
- feat(ai): enable Fireworks Messages deferred tool loading
- fix(ai): update DeepSeek Flash catalog
- fix(ai): preserve Fireworks thinking and native effort levels
- fix: cap agent retry backoff
- fix(coding-agent): update runtime dependencies (badlogic/pi-mono#9341)
- fix(ai): route Copilot GPT models through Responses (badlogic/pi-mono#9253)
- feat(ai): add GPT-6 Astra support
- fix(ai): remove unnecessary Chord dependency
- feat(ai): preserve Anthropic per-turn thinking effort
- feat(ai): add vllmPriority compat flag for vLLM scheduler priority (badlogic/pi-mono#9004)
- feat: add delta-backed replicated state
- feat: isolate Chord context API
- feat: consolidate Chord public API
- feat: move facet services into Chord
- correct Unreleased CHANGELOG classification errors
- feat(agent,ai): add narrow subpath exports so clients skip the barrel
- fix(ai): keep cloudflare ai gateway workers-ai models when models.dev drops them
- fix(ai): retain reasoning details in thinking signature
- feat(ai): opeani completions reasoning details (badlogic/pi-mono#8246)
- feat(ai): generalize openai-completions thinking token budget fields (badlogic/pi-mono#8275)
- fix(ai): remove unused opentelemetry dependency
- fix(ai): update cloudflare gateway sonnet test id (badlogic/pi-mono#8260)
- fix(ai): use Chinese ZAI Coding Plan catalog
- feat(ai): route xAI models through Responses and default to Grok 4.6 (badlogic/pi-mono#8124)
- feat(ai): support UUIDv7 follower timestamps
- fix(ai): replace Mistral SDK with native transport
- feat(ai): use additional_tools for deferred tools
- replace sync placeholder catalog entries with models.dev data
- feat(ai): add Qwen Token Plan Individual provider (badlogic/pi-mono#7659)
- feat: extract telemetry package
- feat(ai): support thinking_token_budget on openai-completions (badlogic/pi-mono#7638)
- feat: add typed telemetry contracts
- fix(ai): update Groq Qwen reasoning override
- fix(ai): separate deferred request options
- fix(ai): route Copilot Grok 4.5 through Responses, closes badlogic/pi-mono#7560
- fix(ai): remove OAuth refresh lock test
- fix(ai): bound OAuth refresh duration
- add openai background mode responses (badlogic/pi-mono#7339)
- fix(coding-agent): make model refresh cancellation caller-owned
- feat(ai): add Baseten provider
- fix(ai): support streams without finish reasons
- feat: search index sqlite

### Fixed

- send the draht originator on the Codex OAuth authorize URL
- use exponential backoff when Retry-After is unparseable
- send Anthropic tools non-strict when schema has rejected keywords
- detect Z.AI CN endpoint context overflow errors
- brand the openai-chatgpt sign-in flow for draht
- replace removed Together Kimi K2.6 with Kimi K3
- reject unfinished Responses tool calls instead of running them
- allow empty thinking signatures for OpenCode qwen3.8-flash
- send requested thinking level to Mistral reasoning models
- update tests for removed OpenCode Go Kimi K2.6
- price OpenAI Fast mode service tier like priority
- apply model samplingParams in direct stream()/complete() calls
- price Vercel AI Gateway 1-hour cache writes correctly
- stabilize Copilot Claude Opus 5.5 effort levels
- stabilize Claude Opus 5.5 effort levels
- update reported Claude Code version
- omit empty text parts from multimodal user messages
- update strict mode test expectations
- default unknown providers to non-strict tools (closes badlogic/pi-mono#9816)
- detect z.ai prompt-too-long errors
- mock Radius in model generation tests
- scope bodyless overflow errors to Cerebras
- preserve Vercel AI Gateway unsigned thinking
- retry Azure peak-load capacity errors
- retry Cloudflare 520 responses
- preserve thinking replay through renamed Anthropic models
- avoid unsupported Gemini thinking levels
- send Baseten session affinity headers
- price Bedrock one-hour cache writes
- identify Responses error providers
- enable GLM-5.2 reasoning on Mistral
- remove retired GPT-5.4 Codex models
- send OpenRouter session affinity headers by default
- accept Fireworks models in adaptive thinking metadata test
- send Codex Off reasoning effort
- send OpenCode session header
- use reasoning_effort for reasoning-capable mistral-medium-* models
- optimize EventStream queue
- keep Copilot tests aligned with current model catalog
- remove Grok Build 0.1 from built-in xAI model catalog (badlogic/pi-mono#9093)
- preserve provider thinking level in frames
- restore stream compatibility
- add Qwen3.8 Flash to individual token plan
- repair Baseten and coding-agent test checks
- process unterminated Codex SSE terminal events
- keep Baseten GLM-5.2 text-only (badlogic/pi-mono#8293)
- use completions API for all Fireworks GLM models
- route GitHub Copilot Fable 5 through Anthropic Messages
- bump claude code user agent version
- add supportsMaxOutputTokens compat flag for openai-responses (badlogic/pi-mono#8941)
- match subdomains and root domains in NO_PROXY (badlogic/pi-mono#8737)
- splice live PAYG cost for zai glm-4.7 and glm-5-turbo
- rename PI_* env vars and rebrand user-agent/originator header to draht
- rebuild model data manifest after catalog reconciliation
- set supportsStrictMode for Cloudflare AI Gateway Responses models
- set supportsAdditionalTools for OpenAI/Codex tool-search models
- route Fireworks Kimi K3 through openai-completions
- fix Z.ai GLM-5.2/5.3 reasoning effort and GLM-5.3 pricing
- restore Qwen Token Plan deepseek-v4-pro-0813 and qwen3.8-max
- add DeepSeek V4 Flash Vision Exp and fix low thinking level
- enable low thinking level for OpenCode DeepSeek V4 Flash
- drop deprecated Xiaomi MiMo V2 models from tracked catalog
- refresh generated image model catalog
- merge indexed Mistral tool call chunks
- remove retired Fireworks turbo router test
- serialize thinking signature once (badlogic/pi-mono#8671)
- omit tool_choice without tools closes badlogic/pi-mono#8607
- derive OpenRouter reasoning controls (badlogic/pi-mono#8614)
- concatenate openai completions reasoning deltas (badlogic/pi-mono#8605)
- update glm 5.3 price
- cloudflare gateway type, include workers
- derive Z.AI reasoning effort metadata
- round-trip Bedrock redacted reasoning (badlogic/pi-mono#8314)
- fallback cost not via stream options (badlogic/pi-mono#8352)
- prevent copilot policy login rate limits (badlogic/pi-mono#8254)
- anthropic fallback usage (badlogic/pi-mono#8319)
- anthropic fallback usage (badlogic/pi-mono#8308)
- update Baseten GLM input modalities
- forward Azure Responses tool choice
- anthropic refusal error and fallbacks (badlogic/pi-mono#8258)
- add Qwen Token Plan Individual DeepSeek V4 Pro 0813
- remove deprecated Xiaomi models
- bedrock response to include smithy headers (badlogic/pi-mono#8243)
- honor Google thinking level maps
- expose low thinking level for DeepSeek V4 Flash on opencode/opencode-go (badlogic/pi-mono#8181)
- track kimi cached tokens (badlogic/pi-mono#8119)
- retry Copilot GET /models once on 429 during login
- enable Copilot model policies sequentially during login
- preserve Google length stops with tool calls
- use pi user agent for Kimi Coding requests
- bound Copilot policy update concurrency
- expose low reasoning effort for native DeepSeek V4 Flash (badlogic/pi-mono#7807)
- detect DeepSeek base URLs case-insensitively (badlogic/pi-mono#7933)
- declare Cloudflare Responses strict tools (badlogic/pi-mono#7934)
- sanitize empty Bedrock tool argument keys (badlogic/pi-mono#7882)
- update stale Gemini test model
- send max_tokens to DeepSeek APIs
- preserve Responses tool-call namespaces
- retry upstream request buffer failures
- update OpenCode completions fixture
- stop Google OAuth login when cancelled during discovery
- honour refresh cancellation in draht's Google OAuth providers
- lift brace-expansion and ai's undici out of advisory ranges
- update Kimi model catalog source
- correct Fireworks GLM prompt caching, closes badlogic/pi-mono#7676
- remove stale adaptive thinking model expectation
- update Anthropic abort test model
- replace qwen3.8-max-preview with qwen3.8-max on token plan (badlogic/pi-mono#7670)
- restore Copilot models from account policy (badlogic/pi-mono#7672)
- test composite OAuth refresh cancellation
- avoid stale Copilot model in overflow test
- validateToolArguments() coerces nullable union (badlogic/pi-mono#7373)
- preserve Gemini 3 tool call IDs (badlogic/pi-mono#7494)
- retry transient provider errors in Google adapters (badlogic/pi-mono#7471)
- update Z.AI model test references
- route Fireworks Kimi K3 through OpenAI compatibility
- scope Codex sockets to accounts
- preserve Anthropic initial stream block content (badlogic/pi-mono#7358)
- keep signed empty text/thinking blocks in google history (badlogic/pi-mono#7362)
- treat only plain objects as provider error bodies (badlogic/pi-mono#7205)
- update GPT-5.6 pricing

## [2026.9.5-1] - 2026-09-05

### Added

- geist/0.5 — session_spawn, registry_resync, and the corpus
- add @draht/x-markdown package for X post conversion

### Changed

- guard the optional refresh signal in the stalled-OAuth test
- feat(ai): add simple tool choice option
- fix(ai): prevent copilot policy login rate limits (#8254)
- fix(ai): retry Copilot GET /models once on 429 during login
- fix(ai): enable Copilot model policies sequentially during login
- fix(ai): bound Copilot policy update concurrency
- fix(ai): restore Copilot models from account policy (#7672)
- fix(ai): process unterminated Codex SSE terminal events
- fix(ai): route GitHub Copilot Fable 5 through Anthropic Messages
- fix(ai): bump claude code user agent version
- fix(ai): match subdomains and root domains in NO_PROXY (#8737)
- fix(ai): omit tool_choice without tools closes #8607
- fix: track kimi cached tokens (#8119)
- fix(ai): preserve Google length stops with tool calls
- fix(ai): sanitize empty Bedrock tool argument keys (#7882)
- fix(ai): send max_tokens to DeepSeek APIs
- fix(ai): retry upstream request buffer failures
- fix(ai): bound OAuth refresh duration
- fix(ai): preserve Gemini 3 tool call IDs (#7494)
- fix(ai): retry transient provider errors in Google adapters (#7471)
- fix(ai): scope Codex sockets to accounts
- fix(ai): preserve Anthropic initial stream block content (#7358)
- fix(ai): keep signed empty text/thinking blocks in google history (#7362)
- fix(ai): treat only plain objects as provider error bodies (#7205)
- fix: validateToolArguments() coerces nullable union (#7373)
- sync model catalog overrides and test references

### Fixed

- restore sharded model catalog aggregator

## [2026.7.30] - 2026-07-30

### Added

- auth print (#7168)
- add manual redirect URL fallback to OpenRouter OAuth login (#7114)
- update generated image models
- add new Gemini generated models
- update generated image models
- regenerate models
- synchronize provider model catalogs
- incorporate upstream ai package changes

### Changed

- regenerate model catalog after Qwen token-plan generator update
- fix(ai): correct OpenCode Go provider display name from 'OpenCode Zen Go' to 'OpenCode Go'
- fix(ai): update TypeBox nullable array validation (#7243)
- regenerate model catalog after generator updates landed
- feat(ai): add per-request fetch injection
- feat(ai): expose pending stop reason while streaming (#7151)
- feat(ai): add GitHub Copilot Claude Opus 5 support (#7158)
- fix(ai): keep the underlying cause in ModelsError messages
- feat(coding-agent): revalidate remote model catalogs with ETag
- refresh generated model catalog data
- feat(ai): support Claude Opus 5 on Bedrock (#7081)
- fix(ai): route Radius OAuth through gateway
- fix(ai): support Anthropic bearer token env (#6148)
- feat(ai): support constrained sampling (#6341)
- fix(agent,ai): don't cache write compaction or branch summaries (#6618)
- fix(ai): make provider retries abortable (#6980)
- feat(ai): add OpenRouter OAuth support (#6927)
- feat(ai): derive generated model types from JSON
- fix(ai): enable cache control for OpenRouter aliases
- feat(ai): add Kimi Code subscription OAuth login (#6935)
- fix(ai): validate generated model data before builds
- feat(ai): add Qwen Token Plan as built-in provider (#6858)
- fix: gpt 5.6 context window (#6853)
- add low,high to k3 and remove k2p7 references
- fix(pi-ai): normalize bin path to avoid consumer lockfile churn (#6812)
- feat(ai): add shared contentText utility (#6840)
- fix(ai): support responses API for OpenCode Go
- fix(ai,agent,coding-agent): share UUIDv7 and use for Codex (#6834)
- fix(ai): replace generic record checks
- fix(ai): preserve GitHub Copilot long-context pricing tiers, closes #6668
- feat(ai): separate generated model data (#6765)
- fix(coding-agent): retry OpenAI Responses early EOF
- fix(ai): show implied Kimi Coding subscription costs
- feat(ai): make model generation explicit (#6742)

### Fixed

- preserve function arguments with empty custom payloads
- use Qwen thinking controls for token plan reasoning models
- preserve raw Mistral stop reasons
- preserve raw OpenAI response statuses
- preserve raw OpenAI completion stop reasons
- preserve raw Bedrock stop reasons
- preserve raw Anthropic stop reasons
- preserve google providers raw stop reason
- prefer configured Bedrock profile over ambient AWS keys (#7176)
- declare supportsOpenAIGrammarTools in deepseek compat fixture
- send max_tokens for Z.AI providers (#7174)
- cache OpenRouter tool results
- retry DNS transport failures (#6946)
- drop openrouter declaration absent from generated catalog data
- env section ignored (#6864)
- normalize Kimi K2.7 to the canonical coding model
- tool_call_id error when switching (#6854)
- restore opencode-go OAuth provider wiring

## [2026.7.12] - 2026-07-12

### Added

- add x ai oauth

### Changed

- refresh OpenRouter model pricing
- migrate workspace checks to TypeScript 7
- update openrouter openai-completions pricing and context window

## [2026.7.11] - 2026-07-11

### Added

- incorporate upstream ai package changes

### Changed

- refresh model catalog data
- refresh model catalog data
- refresh openrouter and fireworks model catalog data

### Fixed

- preserve max reasoning level and forward transport in OpenAI-family adapters

## [2026.7.7] - 2026-07-06

### Added

- incorporate upstream ai package changes
- incorporate upstream ai package changes

### Changed

- sync model catalog from upstream

### Fixed

- restore DeepSeek reasoning_content replay dropped in upstream sync

## [2026.6.11] - 2026-06-11

### Added

- incorporate upstream ai package changes
- incorporate upstream ai package changes

### Changed

- drop stale openrouter kimi-k2.6:free model ref
- regenerate model definitions and fix stale model refs in tests
- regenerate model definitions and fix stale model refs in tests
- regenerate model definitions and fix stale model refs in tests
- regenerate model definitions and fix stale xai model refs in tests

### Fixed

- add missing @smithy/node-http-handler dependency
- fix piConfig/drahtConfig and PI_ env var leaks from upstream merge
- restore supportsMax and max thinking level, harden branding guard

## [2026.5.12] - 2026-05-12

### Changed

- regenerate models and align github-copilot test references
- update model registry

### Fixed

- preserve reasoning_content on assistant messages with only thinking blocks

## [2026.4.25] - 2026-04-25

### Added

- add OpenCode Go OAuth login flow
- add "max" thinking level and new models

### Changed

- bump workspace version to 2026.4.25
- regenerate models and align zai test references
- emit reasoning_content on every replayed DeepSeek turn
- reproduce DeepSeek reasoning_content replay failure
- rebrand all package READMEs from pi to draht

## [2026.4.23] - 2026-04-23

### Added

- mirror Claude Code 2.1.100 billing header and tool names
- add faux provider and ModelRegistry factories
- add google-vertex gemini-3.1-pro-preview-customtools (#2610)
- add requestMetadata support to BedrockOptions for cost allocation tagging (#2511)
- add openai-codex gpt-5.4-mini (#2334)
- lazy-load provider modules for faster startup fixes #2297
- allow injecting pre-built Anthropic client
- add claude-sonnet-4-6 to Antigravity, fix Claude thinking header detection, bump UA to 1.18.4
- add github-copilot gpt-5.3-codex fallback closes #1853

### Changed

- regenerate models registry
- regenerate models registry
- rebrand and fix after upstream sync
- update generated model catalog
- update generated models
- format openai completions test
- normalize MiMo V2 Pro model name
- drop anthropic client injection test closes #2057
- refresh generated models
- clarify non-throwing stream and hook contracts
- migrate mistral provider to conversations sdk

### Fixed

- restore @smithy/node-http-handler direct dep for bedrock proxy
- bump antigravity User-Agent header version (#2901)
- update google provider to handle gemma 4 thinking levels and route between MINIMAL and HIGH (#2903)
- correct thinking budget for 2.5-flash-lite models (#2861)
- use node:readline import prefix for Deno compatibility
- update zai processing logic (#2855)
- preserve cache_write_tokens in completions stream usage closes #2802
- emit missing responses toolcall delta closes #2745
- detect anthropic request_too_large overflow closes #2734
- fix bedrock throttling misidentification (#2699)
- detect Ollama overflow errors closes #2626
- restore main syntax and apply biome formatting
- prune deprecated direct minimax models
- subtract cached tokens from input in Google and Vertex cost calculation (#2588)
- omit copilot responses reasoning default closes #2567
- handle explicit thinking off across providers closes #2490
- explicitly disable Anthropic thinking when off closes #2022
- hash foreign responses tool item ids
- align minimax and zai defaults (#2445)
- ignore placeholder vertex api keys closes #2335
- use OpenRouter reasoning payload (#2298)
- support prompt caching for Bedrock application inference profiles (#2346)
- normalize replayed responses tool call ids closes #2328
- restore antigravity context override block
- correct Bedrock Claude 4.6 context window to 200k
- restore Bun binary lazy provider loading closes #2314
- align oauth callback flows closes #2316
- resolve codex oauth callback immediately closes #2316
- expose provider response ids on assistant messages fixes #2245
- correct Claude 4.6 context overrides closes #2286
- fix anthropic oauth manual callback and refresh flow closes #2169
- align codex websocket headers and terminate SSE closes #1961
- limit Bedrock prompt caching to Claude models\n\ncloses #2053
- add qwen-chat-template compat mode closes #2020
- support xhigh for opus 4.6 by model id closes #2040
- handle unknown finish_reason in openai-completions gracefully
- replace curl with fetch in Anthropic OAuth token exchange
- send tool result images in function_call_output closes #2104
- improve anthropic oauth flow fixes #2119
- capture usage from choice.usage for non-standard OpenAI-compatible providers
- send assistant content as string in openai-completions provider (#2008)
- support GOOGLE_CLOUD_API_KEY for google-vertex (#1948) (#1976)
- improve error details in response.failed handler (#1956)
- detect z.ai context overflow
- omit empty OpenAI Responses thinking blocks on replay
- restore OpenAI Responses reasoning replay closes #1878
- keep mistral browser-safe
- preserve mistral thinking replay
- simplify oauth subpath exports closes #1856
- cap gpt-5.4 context windows to 272k
- preserve OpenAI Responses assistant phase across turns closes #1819
- correct model IDs and name capitalization

## [2026.4.5] - 2026-04-05

### Added

- add requestMetadata support to BedrockOptions for cost allocation tagging (#2511)
- add openai-codex gpt-5.4-mini (#2334)
- lazy-load provider modules for faster startup fixes #2297
- allow injecting pre-built Anthropic client

### Changed

- refactor(coding-agent): add runtime host for session switching closes #2024
- feat(ai,coding-agent): add faux provider and ModelRegistry factories
- fix(ai): emit missing responses toolcall delta closes #2745
- fix(ai): detect anthropic request_too_large overflow closes #2734
- enable tool streaming for newer Z.ai models (#2732)
- sync generated models from upstream
- format openai completions test
- drop anthropic client injection test closes #2057
- clarify compat flags for openai-compatible local servers closes #2177
- clarify non-throwing stream and hook contracts
- migrate mistral provider to conversations sdk

### Fixed

- branding sweep for upstream cherry-picks
- update test model refs to match pruned minimax models
- resolve upstream sync conflicts and fix branding
- omit copilot responses reasoning default closes #2567
- handle explicit thinking off across providers closes #2490
- explicitly disable Anthropic thinking when off closes #2022
- hash foreign responses tool item ids
- align minimax and zai defaults (#2445)
- skip AJV validation in restricted runtimes closes #2395
- ignore placeholder vertex api keys closes #2335
- use OpenRouter reasoning payload (#2298)
- support prompt caching for Bedrock application inference profiles (#2346)
- normalize replayed responses tool call ids closes #2328
- keep image tool results inline for gemini 3+ and antigravity closes #2052
- restore antigravity context override block
- correct Bedrock Claude 4.6 context window to 200k
- restore Bun binary lazy provider loading closes #2314
- align oauth callback flows closes #2316
- resolve codex oauth callback immediately closes #2316
- expose provider response ids on assistant messages fixes #2245
- correct Claude 4.6 context overrides closes #2286
- fix anthropic oauth manual callback and refresh flow closes #2169
- align codex websocket headers and terminate SSE closes #1961
- limit Bedrock prompt caching to Claude models\n\ncloses #2053
- add qwen-chat-template compat mode closes #2020
- harden Bedrock unsigned thinking replay closes #2063
- support xhigh for opus 4.6 by model id closes #2040
- handle unknown finish_reason in openai-completions gracefully
- replace curl with fetch in Anthropic OAuth token exchange
- send tool result images in function_call_output closes #2104
- improve anthropic oauth flow fixes #2119
- keep mistral browser-safe
- preserve OpenAI Responses assistant phase across turns closes #1819

## [2026.3.14] - 2026-03-14

### Changed

- regenerate model definitions

### Fixed

- restore phase 21 verification baseline

## [2026.3.11] - 2026-03-11

### Added

- add claude-sonnet-4-6 to Antigravity, fix Claude thinking header detection, bump UA to 1.18.4
- add github-copilot gpt-5.3-codex fallback closes #1853

### Changed

- regenerate models
- migrate mistral provider to conversations sdk
- regenerate models with pricing and naming updates
- add @smithy/node-http-handler dependency

### Fixed

- capture usage from choice.usage and send assistant content as string
- improve GitHub Copilot OAuth polling (#1994)
- support GOOGLE_CLOUD_API_KEY for google-vertex (#1948) (#1976)
- improve error details in response.failed handler (#1956)
- detect z.ai context overflow
- restore OpenAI Responses reasoning replay closes #1878
- keep mistral browser-safe
- preserve mistral thinking replay
- simplify oauth subpath exports closes #1856
- cap gpt-5.4 context windows to 272k
- use skip_thought_signature_validator for unsigned Gemini 3 tool calls
- antigravity endpoint cascade on 403/404, add autopush fallback, strip extra headers
- omit empty OpenAI Responses thinking blocks on replay
- preserve OpenAI Responses assistant phase across turns closes #1819

## [2026.3.6] - 2026-03-06

### Added

- add gpt-5.3-codex-spark, openai/gpt-5.4-pro and update model pricing

### Changed

- bump @google/genai to ^1.44.0

## [2026.3.5] - 2026-03-05

### Changed

- update generated models data
- update author field across all packages

## [2026.3.4] - 2026-03-04

### Added

- rename pi CLI to draht, update env vars, scaffold landing page
- rebrand to @draht/ namespace

### Changed

- update repo URLs from draht-dev/draht to draht-dev/draht
- rebrand all READMEs to draht naming and conventions
- add publishConfig for public npm access
- switch from npm to bun, replace tsx with bun runtime, add tsgo

### Fixed

- align package versions to daily versioning and use workspace:* for internal deps
- bun release

## [2026.3.3] - 2026-03-03

### Changed

- update generated models

## [2026.3.2-9] - 2026-03-02

### Changed

- update repo URLs from draht-dev/draht to draht-dev/draht

## [2026.3.2-8] - 2026-03-02

### Changed

- rebrand all READMEs to draht naming and conventions

## [2026.3.2-4] - 2026-03-02

### Added

- rename pi CLI to draht, update env vars, scaffold landing page
- rebrand to @draht/ namespace

## [0.56.0] - 2026-03-04

### Breaking Changes

- Moved Node OAuth runtime exports off the top-level package entry. Import OAuth login/refresh functions from `@draht/ai/oauth` instead of `@draht/ai` ([#1814](https://github.com/draht-dev/draht/issues/1814))

### Added

- Added `gemini-3.1-flash-lite-preview` fallback model entry for the `google` provider so it remains selectable until upstream model catalogs include it ([#1785](https://github.com/draht-dev/draht/issues/1785), thanks [@n-WN](https://github.com/n-WN)).
- Added OpenCode Go provider support with `opencode-go` model catalog entries and `OPENCODE_API_KEY` environment variable support ([#1757](https://github.com/draht-dev/draht/issues/1757)).

### Changed

- Updated Antigravity Gemini 3.1 model metadata and request headers to match current upstream behavior.

### Fixed

- Fixed Gemini 3.1 thinking-level detection in `google` and `google-vertex` providers so `gemini-3.1-*` models use Gemini 3 level-based thinking config instead of budget fallback ([#1785](https://github.com/draht-dev/draht/issues/1785), thanks [@n-WN](https://github.com/n-WN)).
- Fixed browser bundling failures by lazy-loading the Bedrock provider and removing Node-only side effects from the default browser import graph ([#1814](https://github.com/draht-dev/draht/issues/1814)).
- Fixed `ERR_VM_DYNAMIC_IMPORT_CALLBACK_MISSING` failures by replacing `Function`-based dynamic imports with module dynamic imports in browser-safe provider loading paths ([#1814](https://github.com/draht-dev/draht/issues/1814)).
- Fixed Bedrock region resolution for `AWS_PROFILE` by honoring `region` from the selected profile when present ([#1800](https://github.com/draht-dev/draht/issues/1800)).
- Fixed Groq Qwen3 reasoning effort mapping by translating unsupported effort values to provider-supported values ([#1745](https://github.com/draht-dev/draht/issues/1745)).

## [0.55.2] - 2026-02-27

### Fixed

- Restored built-in OAuth providers when unregistering dynamically registered provider IDs and added `resetOAuthProviders()` for registry reset flows.
- Fixed Z.ai thinking control using wrong parameter name (`thinking` instead of `enable_thinking`), causing thinking to always be enabled and wasting tokens/latency ([#1674](https://github.com/draht-dev/draht/pull/1674) by [@okuyam2y](https://github.com/okuyam2y))
- Fixed `redacted_thinking` blocks being silently dropped during Anthropic streaming. They are now captured as `ThinkingContent` with `redacted: true`, passed back to the API in multi-turn conversations, and handled in cross-model message transformation ([#1665](https://github.com/draht-dev/draht/pull/1665) by [@tctev](https://github.com/tctev))
- Fixed `interleaved-thinking-2025-05-14` beta header being sent for adaptive thinking models (Opus 4.6, Sonnet 4.6) where the header is deprecated or redundant ([#1665](https://github.com/draht-dev/draht/pull/1665) by [@tctev](https://github.com/tctev))
- Fixed temperature being sent alongside extended thinking, which is incompatible with both adaptive and budget-based thinking modes ([#1665](https://github.com/draht-dev/draht/pull/1665) by [@tctev](https://github.com/tctev))
- Fixed `(external, cli)` user-agent flag causing 401 errors on Anthropic setup-token endpoint ([#1677](https://github.com/draht-dev/draht/pull/1677) by [@LazerLance777](https://github.com/LazerLance777))
- Fixed crash when OpenAI-compatible provider returns a chunk with no `choices` array by adding optional chaining ([#1671](https://github.com/draht-dev/draht/issues/1671))

## [0.55.1] - 2026-02-26

### Added

- Added `gemini-3.1-pro-preview` model support to the `google-gemini-cli` provider ([#1599](https://github.com/draht-dev/draht/pull/1599) by [@audichuang](https://github.com/audichuang))

### Fixed

- Fixed adaptive thinking for Claude Sonnet 4.6 in Anthropic and Bedrock providers, and clamped unsupported `xhigh` effort values to supported levels ([#1548](https://github.com/draht-dev/draht/pull/1548) by [@tctev](https://github.com/tctev))
- Fixed Vertex ADC credential detection race by avoiding caching a false negative during async import initialization ([#1550](https://github.com/draht-dev/draht/pull/1550) by [@jeremiahgaylord-web](https://github.com/jeremiahgaylord-web))

## [0.53.0] - 2026-02-17

### Added

- Added Anthropic `claude-sonnet-4-6` fallback model entry to generated model definitions.

## [0.52.12] - 2026-02-13

### Added

- Added `transport` to `StreamOptions` with values `"sse"`, `"websocket"`, and `"auto"` (currently supported by `openai-codex-responses`).
- Added WebSocket transport support for OpenAI Codex Responses (`openai-codex-responses`).

### Changed

- OpenAI Codex Responses now defaults to SSE transport unless `transport` is explicitly set.
- OpenAI Codex Responses WebSocket connections are cached per `sessionId` and expire after 5 minutes of inactivity.

## [0.52.11] - 2026-02-13

### Added

- Added MiniMax M2.5 model entries for `minimax`, `minimax-cn`, `openrouter`, and `vercel-ai-gateway` providers, plus `minimax-m2.5-free` for `opencode`.

## [0.52.10] - 2026-02-12

### Added

- Added optional `metadata` field to `StreamOptions` for passing provider-specific metadata (e.g. Anthropic `user_id` for abuse tracking/rate limiting) ([#1384](https://github.com/draht-dev/draht/pull/1384) by [@7Sageer](https://github.com/7Sageer))
- Added `gpt-5.3-codex-spark` model definition for OpenAI and OpenAI Codex providers (128k context, text-only, research preview). Not yet functional, may become available in the next few hours or days.

### Changed

- Routed GitHub Copilot Claude 4.x models through Anthropic Messages API, centralized Copilot dynamic header handling, and added Copilot Claude Anthropic stream coverage ([#1353](https://github.com/draht-dev/draht/pull/1353) by [@NateSmyth](https://github.com/NateSmyth))

### Fixed

- Fixed OpenAI completions and responses streams to tolerate malformed trailing tool-call JSON without failing parsing ([#1424](https://github.com/draht-dev/draht/issues/1424))

## [0.52.9] - 2026-02-08

### Changed

- Updated the Antigravity system instruction to a more compact version for Google Gemini CLI compatibility

### Fixed

- Use `parametersJsonSchema` for Google provider tool declarations to support full JSON Schema (anyOf, oneOf, const, etc.) ([#1398](https://github.com/draht-dev/draht/issues/1398) by [@jarib](https://github.com/jarib))
- Reverted incorrect Antigravity model change: `claude-opus-4-6-thinking` back to `claude-opus-4-5-thinking` (model doesn't exist on Antigravity endpoint)
- Corrected opencode context windows for Claude Sonnet 4 and 4.5 ([#1383](https://github.com/draht-dev/draht/issues/1383))

## [0.52.8] - 2026-02-07

### Added

- Added OpenRouter `auto` model alias for automatic model routing ([#1361](https://github.com/draht-dev/draht/pull/1361) by [@yogasanas](https://github.com/yogasanas))

### Changed

- Replaced Claude Opus 4.5 with Opus 4.6 in model definitions ([#1345](https://github.com/draht-dev/draht/pull/1345) by [@calvin-hpnet](https://github.com/calvin-hpnet))

## [0.52.7] - 2026-02-06

### Added

- Added `AWS_BEDROCK_SKIP_AUTH` and `AWS_BEDROCK_FORCE_HTTP1` environment variables for connecting to unauthenticated Bedrock proxies ([#1320](https://github.com/draht-dev/draht/pull/1320) by [@virtuald](https://github.com/virtuald))

### Fixed

- Set OpenAI Responses API requests to `store: false` by default to avoid server-side history logging ([#1308](https://github.com/draht-dev/draht/issues/1308))
- Re-exported TypeBox `Type`, `Static`, and `TSchema` from `@draht/ai` to match documentation and avoid duplicate TypeBox type identity issues in pnpm setups ([#1338](https://github.com/draht-dev/draht/issues/1338))
- Fixed Bedrock adaptive thinking handling for Claude Opus 4.6 with interleaved thinking beta responses ([#1323](https://github.com/draht-dev/draht/pull/1323) by [@markusylisiurunen](https://github.com/markusylisiurunen))
- Fixed `AWS_BEDROCK_SKIP_AUTH` environment detection to avoid `process` access in non-Node.js environments

## [0.52.5] - 2026-02-05

### Fixed

- Fixed `supportsXhigh()` to treat Anthropic Messages Opus 4.6 models as xhigh-capable so `streamSimple` can map `xhigh` to adaptive effort `max`

## [0.52.3] - 2026-02-05

### Fixed

- Fixed Bedrock Opus 4.6 model IDs (removed `:0` suffix) and cache pricing for `us.*` and `eu.*` variants
- Added missing `eu.anthropic.claude-opus-4-6-v1` inference profile to model catalog
- Fixed Claude Opus 4.6 context window metadata to 200000 for Anthropic and OpenCode providers

## [0.52.1] - 2026-02-05

### Added

- Added adaptive thinking support for Claude Opus 4.6 with effort levels (`low`, `medium`, `high`, `max`)
- Added `effort` option to `AnthropicOptions` for controlling adaptive thinking depth
- `thinkingEnabled` now automatically uses adaptive thinking for Opus 4.6+ models and budget-based thinking for older models
- `streamSimple`/`completeSimple` automatically map `ThinkingLevel` to effort levels for Opus 4.6

### Changed

- Updated `@anthropic-ai/sdk` to 0.73.0
- Updated `@aws-sdk/client-bedrock-runtime` to 3.983.0
- Updated `@google/genai` to 1.40.0
- Removed `fast-xml-parser` override (no longer needed)

## [0.52.0] - 2026-02-05

### Added

- Added Claude Opus 4.6 model to the generated model catalog
- Added GPT-5.3 Codex model to the generated model catalog (OpenAI Codex provider only)

## [0.51.6] - 2026-02-04

### Fixed

- Fixed OpenAI Codex Responses provider to respect configured baseUrl ([#1244](https://github.com/draht-dev/draht/issues/1244))

## [0.51.5] - 2026-02-04

### Changed

- Changed Bedrock model generation to drop legacy workarounds now handled upstream ([#1239](https://github.com/draht-dev/draht/pull/1239) by [@unexge](https://github.com/unexge))

## [0.51.3] - 2026-02-03

### Fixed

- Fixed xhigh thinking level support check to accept gpt-5.2 model IDs ([#1209](https://github.com/draht-dev/draht/issues/1209))

## [0.51.1] - 2026-02-02

### Fixed

- Fixed `cache_control` not being applied to string-format user messages in Anthropic provider

## [0.51.0] - 2026-02-01

### Fixed

- Fixed `cacheRetention` option not being passed through in `buildBaseOptions` ([#1154](https://github.com/draht-dev/draht/issues/1154))
- Fixed OAuth login/refresh not using HTTP proxy settings (`HTTP_PROXY`, `HTTPS_PROXY` env vars) ([#1132](https://github.com/draht-dev/draht/issues/1132))
- Fixed OpenAI-compatible completions to omit unsupported `strict` tool fields for providers that reject them ([#1172](https://github.com/draht-dev/draht/issues/1172))

## [0.50.9] - 2026-02-01

### Added

- Added `PI_AI_ANTIGRAVITY_VERSION` environment variable to override the Antigravity User-Agent version when Google updates their version requirements ([#1129](https://github.com/draht-dev/draht/issues/1129))
- Added `cacheRetention` stream option with provider-specific mappings for prompt cache controls, defaulting to short retention ([#1134](https://github.com/draht-dev/draht/issues/1134))

## [0.50.8] - 2026-02-01

### Added

- Added `maxRetryDelayMs` option to `StreamOptions` to cap server-requested retry delays. When a provider (e.g., Google Gemini CLI) requests a delay longer than this value, the request fails immediately with an informative error instead of waiting silently. Default: 60000ms (60 seconds). Set to 0 to disable the cap. ([#1123](https://github.com/draht-dev/draht/issues/1123))
- Added Qwen thinking format support for OpenAI-compatible completions via `enable_thinking`. ([#940](https://github.com/draht-dev/draht/pull/940) by [@4h9fbZ](https://github.com/4h9fbZ))

## [0.50.4] - 2026-01-30

### Added

- Added Vercel AI Gateway routing support via `vercelGatewayRouting` option in model config ([#1051](https://github.com/draht-dev/draht/pull/1051) by [@ben-vargas](https://github.com/ben-vargas))

### Fixed

- Updated Antigravity User-Agent from 1.11.5 to 1.15.8 to fix rejected requests ([#1079](https://github.com/draht-dev/draht/issues/1079))
- Fixed tool call argument defaults for Anthropic and Google history conversion when providers omit inputs ([#1065](https://github.com/draht-dev/draht/issues/1065))

## [0.50.3] - 2026-01-29

### Added

- Added Kimi For Coding provider support (Moonshot AI's Anthropic-compatible coding API)

## [0.50.2] - 2026-01-29

### Added

- Added Hugging Face provider support via OpenAI-compatible Inference Router ([#994](https://github.com/draht-dev/draht/issues/994))
- Added `PI_CACHE_RETENTION` environment variable to control cache TTL for Anthropic (5m vs 1h) and OpenAI (in-memory vs 24h). Set to `long` for extended retention. Only applies to direct API calls (api.anthropic.com, api.openai.com). ([#967](https://github.com/draht-dev/draht/issues/967))

### Fixed

- Fixed OpenAI completions `toolChoice` handling to correctly set `type: "function"` wrapper ([#998](https://github.com/draht-dev/draht/pull/998) by [@williamtwomey](https://github.com/williamtwomey))
- Fixed cross-provider handoff failing when switching from OpenAI Responses API providers (github-copilot, openai-codex) to other providers due to pipe-separated tool call IDs not being normalized, and trailing underscores in truncated IDs being rejected by OpenAI Codex ([#1022](https://github.com/draht-dev/draht/issues/1022))
- Fixed 429 rate limit errors incorrectly triggering auto-compaction instead of retry with backoff ([#1038](https://github.com/draht-dev/draht/issues/1038))
- Fixed Anthropic provider to handle `sensitive` stop_reason returned by API ([#978](https://github.com/draht-dev/draht/issues/978))
- Fixed DeepSeek API compatibility by detecting `deepseek.com` URLs and disabling unsupported `developer` role ([#1048](https://github.com/draht-dev/draht/issues/1048))
- Fixed Anthropic provider to preserve input token counts when proxies omit them in `message_delta` events ([#1045](https://github.com/draht-dev/draht/issues/1045))

## [0.50.1] - 2026-01-26

### Fixed

- Fixed OpenCode Zen model generation to exclude deprecated models ([#970](https://github.com/draht-dev/draht/pull/970) by [@DanielTatarkin](https://github.com/DanielTatarkin))

## [0.50.0] - 2026-01-26

### Added

- Added OpenRouter provider routing support for custom models via `openRouterRouting` compat field ([#859](https://github.com/draht-dev/draht/pull/859) by [@v01dpr1mr0s3](https://github.com/v01dpr1mr0s3))
- Added `azure-openai-responses` provider support for Azure OpenAI Responses API. ([#890](https://github.com/draht-dev/draht/pull/890) by [@markusylisiurunen](https://github.com/markusylisiurunen))
- Added HTTP proxy environment variable support for API requests ([#942](https://github.com/draht-dev/draht/pull/942) by [@haoqixu](https://github.com/haoqixu))
- Added `createAssistantMessageEventStream()` factory function for use in extensions.
- Added `resetApiProviders()` to clear and re-register built-in API providers.

### Changed

- Refactored API streaming dispatch to use an API registry with provider-owned `streamSimple` mapping.
- Moved environment API key resolution to `env-api-keys.ts` and re-exported it from the package entrypoint.
- Azure OpenAI Responses provider now uses base URL configuration with deployment-aware model mapping and no longer includes service tier handling.

### Fixed

- Fixed Bun runtime detection for dynamic imports in browser-compatible modules (stream.ts, openai-codex-responses.ts, openai-codex.ts) ([#922](https://github.com/draht-dev/draht/pull/922) by [@dannote](https://github.com/dannote))
- Fixed streaming functions to use `model.api` instead of hardcoded API types
- Fixed Google providers to default tool call arguments to an empty object when omitted
- Fixed OpenAI Responses streaming to handle `arguments.done` events on OpenAI-compatible endpoints ([#917](https://github.com/draht-dev/draht/pull/917) by [@williballenthin](https://github.com/williballenthin))
- Fixed OpenAI Codex Responses tool strictness handling after the shared responses refactor
- Fixed Azure OpenAI Responses streaming to guard deltas before content parts and correct metadata and handoff gating
- Fixed OpenAI completions tool-result image batching after consecutive tool results ([#902](https://github.com/draht-dev/draht/pull/902) by [@terrorobe](https://github.com/terrorobe))

## [0.49.3] - 2026-01-22

### Added

- Added `headers` option to `StreamOptions` for custom HTTP headers in API requests. Supported by all providers except Amazon Bedrock (which uses AWS SDK auth). Headers are merged with provider defaults and `model.headers`, with `options.headers` taking precedence.
- Added `originator` option to `loginOpenAICodex()` for custom OAuth client identification
- Browser compatibility for draht-ai: replaced top-level Node.js imports with dynamic imports for browser environments ([#873](https://github.com/draht-dev/draht/issues/873))

### Fixed

- Fixed OpenAI Responses API 400 error "function_call without required reasoning item" when switching between models (same provider, different model). The fix omits the `id` field for function_calls from different models to avoid triggering OpenAI's reasoning/function_call pairing validation ([#886](https://github.com/draht-dev/draht/issues/886))

## [0.49.2] - 2026-01-19

### Added

- Added AWS credential detection for ECS/Kubernetes environments: `AWS_CONTAINER_CREDENTIALS_RELATIVE_URI`, `AWS_CONTAINER_CREDENTIALS_FULL_URI`, `AWS_WEB_IDENTITY_TOKEN_FILE` ([#848](https://github.com/draht-dev/draht/issues/848))

### Fixed

- Fixed OpenAI Responses 400 error "reasoning without following item" by skipping errored/aborted assistant messages entirely in transform-messages.ts ([#838](https://github.com/draht-dev/draht/pull/838))

### Removed

- Removed `strictResponsesPairing` compat option (no longer needed after the transform-messages fix)

## [0.49.1] - 2026-01-18

### Added

- Added `OpenAIResponsesCompat` interface with `strictResponsesPairing` option for Azure OpenAI Responses API, which requires strict reasoning/message pairing in history replay ([#768](https://github.com/draht-dev/draht/pull/768) by [@prateekmedia](https://github.com/prateekmedia))

### Changed

- Split `OpenAICompat` into `OpenAICompletionsCompat` and `OpenAIResponsesCompat` for type-safe API-specific compat settings

### Fixed

- Fixed tool call ID normalization for cross-provider handoffs (e.g., Codex to Antigravity Claude) ([#821](https://github.com/draht-dev/draht/issues/821))

## [0.49.0] - 2026-01-17

### Changed

- OpenAI Codex responses now use the context system prompt directly in the instructions field.

### Fixed

- Fixed orphaned tool results after errored assistant messages causing Codex API errors. When an assistant message has `stopReason: "error"`, its tool calls are now excluded from pending tool tracking, preventing synthetic tool results from being generated for calls that will be dropped by provider-specific converters. ([#812](https://github.com/draht-dev/draht/issues/812))
- Fixed Bedrock Claude max_tokens handling to always exceed thinking budget tokens, preventing compaction failures. ([#797](https://github.com/draht-dev/draht/pull/797) by [@pjtf93](https://github.com/pjtf93))
- Fixed Claude Code tool name normalization to match the Claude Code tool list case-insensitively and remove invalid mappings.

## [0.48.0] - 2026-01-16

### Fixed

- Fixed OpenAI-compatible provider feature detection to use `model.provider` in addition to URL, allowing custom base URLs (e.g., proxies) to work correctly with provider-specific settings ([#774](https://github.com/draht-dev/draht/issues/774))
- Fixed Gemini 3 context loss when switching from providers without thought signatures: unsigned tool calls are now converted to text with anti-mimicry notes instead of being skipped
- Fixed string numbers in tool arguments not being coerced to numbers during validation ([#786](https://github.com/draht-dev/draht/pull/786) by [@dannote](https://github.com/dannote))
- Fixed Bedrock tool call IDs to use only alphanumeric characters, avoiding API errors from invalid characters ([#781](https://github.com/draht-dev/draht/pull/781) by [@pjtf93](https://github.com/pjtf93))
- Fixed empty error assistant messages (from 429/500 errors) breaking the tool_use to tool_result chain by filtering them in `transformMessages`

## [0.47.0] - 2026-01-16

### Fixed

- Fixed OpenCode provider's `/v1` endpoint to use `system` role instead of `developer` role, fixing `400 Incorrect role information` error for models using `openai-completions` API ([#755](https://github.com/draht-dev/draht/pull/755) by [@melihmucuk](https://github.com/melihmucuk))
- Added retry logic to OpenAI Codex provider for transient errors (429, 5xx, connection failures). Uses exponential backoff with up to 3 retries. ([#733](https://github.com/draht-dev/draht/issues/733))

## [0.46.0] - 2026-01-15

### Added

- Added MiniMax China (`minimax-cn`) provider support ([#725](https://github.com/draht-dev/draht/pull/725) by [@tallshort](https://github.com/tallshort))
- Added `gpt-5.2-codex` models for GitHub Copilot and OpenCode Zen providers ([#734](https://github.com/draht-dev/draht/pull/734) by [@aadishv](https://github.com/aadishv))

### Fixed

- Avoid unsigned Gemini 3 tool calls ([#741](https://github.com/draht-dev/draht/pull/741) by [@roshanasingh4](https://github.com/roshanasingh4))
- Fixed signature support for non-Anthropic models in Amazon Bedrock provider ([#727](https://github.com/draht-dev/draht/pull/727) by [@unexge](https://github.com/unexge))

## [0.45.7] - 2026-01-13

### Fixed

- Fixed OpenAI Responses timeout option handling ([#706](https://github.com/draht-dev/draht/pull/706) by [@markusylisiurunen](https://github.com/markusylisiurunen))
- Fixed Bedrock tool call conversion to apply message transforms ([#707](https://github.com/draht-dev/draht/pull/707) by [@pjtf93](https://github.com/pjtf93))

## [0.45.6] - 2026-01-13

### Fixed

- Export `parseStreamingJson` from main package for tsx dev mode compatibility

## [0.45.4] - 2026-01-13

### Added

- Added Vercel AI Gateway provider with model discovery and `AI_GATEWAY_API_KEY` env support ([#689](https://github.com/draht-dev/draht/pull/689) by [@timolins](https://github.com/timolins))

### Fixed

- Fixed z.ai thinking/reasoning: z.ai uses `thinking: { type: "enabled" }` instead of OpenAI's `reasoning_effort`. Added `thinkingFormat` compat flag to handle this. ([#688](https://github.com/draht-dev/draht/issues/688))

## [0.45.0] - 2026-01-13

### Added

- MiniMax provider support with M2 and M2.1 models via Anthropic-compatible API ([#656](https://github.com/draht-dev/draht/pull/656) by [@dannote](https://github.com/dannote))
- Add Amazon Bedrock provider with prompt caching for Claude models (experimental, tested with Anthropic Claude models only) ([#494](https://github.com/draht-dev/draht/pull/494) by [@unexge](https://github.com/unexge))
- Added `serviceTier` option for OpenAI Responses requests ([#672](https://github.com/draht-dev/draht/pull/672) by [@markusylisiurunen](https://github.com/markusylisiurunen))
- **Anthropic caching on OpenRouter**: Interactions with Anthropic models via OpenRouter now set a 5-minute cache point using Anthropic-style `cache_control` breakpoints on the last assistant or user message. ([#584](https://github.com/draht-dev/draht/pull/584) by [@nathyong](https://github.com/nathyong))
- **Google Gemini CLI provider improvements**: Added Antigravity endpoint fallback (tries daily sandbox then prod when `baseUrl` is unset), header-based retry delay parsing (`Retry-After`, `x-ratelimit-reset`, `x-ratelimit-reset-after`), stable `sessionId` derivation from first user message for cache affinity, empty SSE stream retry with backoff, and `anthropic-beta` header for Claude thinking models ([#670](https://github.com/draht-dev/draht/pull/670) by [@kim0](https://github.com/kim0))

## [0.43.0] - 2026-01-11

### Fixed

- Fixed Google provider thinking detection: `isThinkingPart()` now only checks `thought === true`, not `thoughtSignature`. Per Google docs, `thoughtSignature` is for context replay and can appear on any part type. Also removed `id` field from `functionCall`/`functionResponse` (rejected by Vertex AI and Cloud Code Assist), and added `textSignature` round-trip for multi-turn reasoning context. ([#631](https://github.com/draht-dev/draht/pull/631) by [@theBucky](https://github.com/theBucky))

## [0.42.3] - 2026-01-10

### Changed

- OpenAI Codex: switched to bundled system prompt matching opencode, changed originator to "draht", simplified prompt handling

## [0.42.2] - 2026-01-10

### Added

- Added `GOOGLE_APPLICATION_CREDENTIALS` env var support for Vertex AI credential detection (standard for CI/production).
- Added `supportsUsageInStreaming` compatibility flag for OpenAI-compatible providers that reject `stream_options: { include_usage: true }`. Defaults to `true`. Set to `false` in model config for providers like gatewayz.ai. ([#596](https://github.com/draht-dev/draht/pull/596) by [@XesGaDeus](https://github.com/XesGaDeus))
- Improved Google model pricing info ([#588](https://github.com/draht-dev/draht/pull/588) by [@aadishv](https://github.com/aadishv))

### Fixed

- Fixed `os.homedir()` calls at module load time; now resolved lazily when needed.
- Fixed OpenAI Responses tool strict flag to use a boolean for LM Studio compatibility ([#598](https://github.com/draht-dev/draht/pull/598) by [@gnattu](https://github.com/gnattu))
- Fixed Google Cloud Code Assist OAuth for paid subscriptions: properly handles long-running operations for project provisioning, supports `GOOGLE_CLOUD_PROJECT` / `GOOGLE_CLOUD_PROJECT_ID` env vars for paid tiers, and handles VPC-SC affected users ([#582](https://github.com/draht-dev/draht/pull/582) by [@cmf](https://github.com/cmf))

## [0.42.0] - 2026-01-09

### Added

- Added OpenCode Zen provider support with 26 models (Claude, GPT, Gemini, Grok, Kimi, GLM, Qwen, etc.). Set `OPENCODE_API_KEY` env var to use.

## [0.39.0] - 2026-01-08

### Fixed

- Fixed Gemini CLI abort handling: detect native `AbortError` in retry catch block, cancel SSE reader when abort signal fires ([#568](https://github.com/draht-dev/draht/pull/568) by [@tmustier](https://github.com/tmustier))
- Fixed Antigravity provider 429 errors by aligning request payload with CLIProxyAPI v6.6.89: inject Antigravity system instruction with `role: "user"`, set `requestType: "agent"`, and use `antigravity` userAgent. Added bridge prompt to override Antigravity behavior (identity, paths, web dev guidelines) with Pi defaults. ([#571](https://github.com/draht-dev/draht/pull/571) by [@ben-vargas](https://github.com/ben-vargas))
- Fixed thinking block handling for cross-model conversations: thinking blocks are now converted to plain text (no `<thinking>` tags) when switching models. Previously, `<thinking>` tags caused models to mimic the pattern and output literal tags. Also fixed empty thinking blocks causing API errors. ([#561](https://github.com/draht-dev/draht/issues/561))

## [0.38.0] - 2026-01-08

### Added

- `thinkingBudgets` option in `SimpleStreamOptions` for customizing token budgets per thinking level on token-based providers ([#529](https://github.com/draht-dev/draht/pull/529) by [@melihmucuk](https://github.com/melihmucuk))

### Breaking Changes

- Removed OpenAI Codex model aliases (`gpt-5`, `gpt-5-mini`, `gpt-5-nano`, `codex-mini-latest`, `gpt-5-codex`, `gpt-5.1-codex`, `gpt-5.1-chat-latest`). Use canonical model IDs: `gpt-5.1`, `gpt-5.1-codex-max`, `gpt-5.1-codex-mini`, `gpt-5.2`, `gpt-5.2-codex`. ([#536](https://github.com/draht-dev/draht/pull/536) by [@ghoulr](https://github.com/ghoulr))

### Fixed

- Fixed OpenAI Codex context window from 400,000 to 272,000 tokens to match Codex CLI defaults and prevent 400 errors. ([#536](https://github.com/draht-dev/draht/pull/536) by [@ghoulr](https://github.com/ghoulr))
- Fixed Codex SSE error events to surface message, code, and status. ([#551](https://github.com/draht-dev/draht/pull/551) by [@tmustier](https://github.com/tmustier))
- Fixed context overflow detection for `context_length_exceeded` error codes.

## [0.37.6] - 2026-01-06

### Added

- Exported OpenAI Codex utilities: `CacheMetadata`, `getCodexInstructions`, `getModelFamily`, `ModelFamily`, `buildCodexPiBridge`, `buildCodexSystemPrompt`, `CodexSystemPrompt` ([#510](https://github.com/draht-dev/draht/pull/510) by [@mitsuhiko](https://github.com/mitsuhiko))

## [0.37.3] - 2026-01-06

### Added

- `sessionId` option in `StreamOptions` for providers that support session-based caching. OpenAI Codex provider uses this to set `prompt_cache_key` and routing headers.

## [0.37.2] - 2026-01-05

### Fixed

- Codex provider now always includes `reasoning.encrypted_content` even when custom `include` options are passed ([#484](https://github.com/draht-dev/draht/pull/484) by [@kim0](https://github.com/kim0))

## [0.37.0] - 2026-01-05

### Breaking Changes

- OpenAI Codex models no longer have per-thinking-level variants (e.g., `gpt-5.2-codex-high`). Use the base model ID and set thinking level separately. The Codex provider clamps reasoning effort to what each model supports internally. (initial implementation by [@ben-vargas](https://github.com/ben-vargas) in [#472](https://github.com/draht-dev/draht/pull/472))

### Added

- Headless OAuth support for all callback-server providers (Google Gemini CLI, Antigravity, OpenAI Codex): paste redirect URL when browser callback is unreachable ([#428](https://github.com/draht-dev/draht/pull/428) by [@ben-vargas](https://github.com/ben-vargas), [#468](https://github.com/draht-dev/draht/pull/468) by [@crcatala](https://github.com/crcatala))
- Cancellable GitHub Copilot device code polling via AbortSignal

### Fixed

- Codex requests now omit the `reasoning` field entirely when thinking is off, letting the backend use its default instead of forcing a value. ([#472](https://github.com/draht-dev/draht/pull/472))

## [0.36.0] - 2026-01-05

### Added

- OpenAI Codex OAuth provider with Responses API streaming support: `openai-codex-responses` streaming provider with SSE parsing, tool-call handling, usage/cost tracking, and PKCE OAuth flow ([#451](https://github.com/draht-dev/draht/pull/451) by [@kim0](https://github.com/kim0))

### Fixed

- Vertex AI dummy value for `getEnvApiKey()`: Returns `"<authenticated>"` when Application Default Credentials are configured (`~/.config/gcloud/application_default_credentials.json` exists) and both `GOOGLE_CLOUD_PROJECT` (or `GCLOUD_PROJECT`) and `GOOGLE_CLOUD_LOCATION` are set. This allows `streamSimple()` to work with Vertex AI without explicit `apiKey` option. The ADC credentials file existence check is cached per-process to avoid repeated filesystem access.

## [0.32.3] - 2026-01-03

### Fixed

- Google Vertex AI models no longer appear in available models list without explicit authentication. Previously, `getEnvApiKey()` returned a dummy value for `google-vertex`, causing models to show up even when Google Cloud ADC was not configured.

## [0.32.0] - 2026-01-03

### Added

- Vertex AI provider with ADC (Application Default Credentials) support. Authenticate with `gcloud auth application-default login`, set `GOOGLE_CLOUD_PROJECT` and `GOOGLE_CLOUD_LOCATION`, and access Gemini models via Vertex AI. ([#300](https://github.com/draht-dev/draht/pull/300) by [@default-anton](https://github.com/default-anton))

### Fixed

- **Gemini CLI rate limit handling**: Added automatic retry with server-provided delay for 429 errors. Parses delay from error messages like "Your quota will reset after 39s" and waits accordingly. Falls back to exponential backoff for other transient errors. ([#370](https://github.com/draht-dev/draht/issues/370))

## [0.31.0] - 2026-01-02

### Breaking Changes

- **Agent API moved**: All agent functionality (`agentLoop`, `agentLoopContinue`, `AgentContext`, `AgentEvent`, `AgentTool`, `AgentToolResult`, etc.) has moved to `@draht/agent-core`. Import from that package instead of `@draht/ai`.

### Added

- **`GoogleThinkingLevel` type**: Exported type that mirrors Google's `ThinkingLevel` enum values (`"THINKING_LEVEL_UNSPECIFIED" | "MINIMAL" | "LOW" | "MEDIUM" | "HIGH"`). Allows configuring Gemini thinking levels without importing from `@google/genai`.
- **`ANTHROPIC_OAUTH_TOKEN` env var**: Now checked before `ANTHROPIC_API_KEY` in `getEnvApiKey()`, allowing OAuth tokens to take precedence.
- **`event-stream.js` export**: `AssistantMessageEventStream` utility now exported from package index.

### Changed

- **OAuth uses Web Crypto API**: PKCE generation and OAuth flows now use Web Crypto API (`crypto.subtle`) instead of Node.js `crypto` module. This improves browser compatibility while still working in Node.js 20+.
- **Deterministic model generation**: `generate-models.ts` now sorts providers and models alphabetically for consistent output across runs. ([#332](https://github.com/draht-dev/draht/pull/332) by [@mrexodia](https://github.com/mrexodia))

### Fixed

- **OpenAI completions empty content blocks**: Empty text or thinking blocks in assistant messages are now filtered out before sending to the OpenAI completions API, preventing validation errors. ([#344](https://github.com/draht-dev/draht/pull/344) by [@default-anton](https://github.com/default-anton))
- **Thinking token duplication**: Fixed thinking content duplication with chutes.ai provider. The provider was returning thinking content in both `reasoning_content` and `reasoning` fields, causing each chunk to be processed twice. Now only the first non-empty reasoning field is used.
- **zAi provider API mapping**: Fixed zAi models to use `openai-completions` API with correct base URL (`https://api.z.ai/api/coding/paas/v4`) instead of incorrect Anthropic API mapping. ([#344](https://github.com/draht-dev/draht/pull/344), [#358](https://github.com/draht-dev/draht/pull/358) by [@default-anton](https://github.com/default-anton))

## [0.28.0] - 2025-12-25

### Breaking Changes

- **OAuth storage removed** ([#296](https://github.com/draht-dev/draht/issues/296)): All storage functions (`loadOAuthCredentials`, `saveOAuthCredentials`, `setOAuthStorage`, etc.) removed. Callers are responsible for storing credentials.
- **OAuth login functions**: `loginAnthropic`, `loginGitHubCopilot`, `loginGeminiCli`, `loginAntigravity` now return `OAuthCredentials` instead of saving to disk.
- **refreshOAuthToken**: Now takes `(provider, credentials)` and returns new `OAuthCredentials` instead of saving.
- **getOAuthApiKey**: Now takes `(provider, credentials)` and returns `{ newCredentials, apiKey }` or null.
- **OAuthCredentials type**: No longer includes `type: "oauth"` discriminator. Callers add discriminator when storing.
- **setApiKey, resolveApiKey**: Removed. Callers must manage their own API key storage/resolution.
- **getApiKey**: Renamed to `getEnvApiKey`. Only checks environment variables for known providers.

## [0.27.7] - 2025-12-24

### Fixed

- **Thinking tag leakage**: Fixed Claude mimicking literal `</thinking>` tags in responses. Unsigned thinking blocks (from aborted streams) are now converted to plain text without `<thinking>` tags. The TUI still displays them as thinking blocks. ([#302](https://github.com/draht-dev/draht/pull/302) by [@nicobailon](https://github.com/nicobailon))

## [0.25.1] - 2025-12-21

### Added

- **xhigh thinking level support**: Added `supportsXhigh()` function to check if a model supports xhigh reasoning level. Also clamps xhigh to high for OpenAI models that don't support it. ([#236](https://github.com/draht-dev/draht/pull/236) by [@theBucky](https://github.com/theBucky))

### Fixed

- **Gemini multimodal tool results**: Fixed images in tool results causing flaky/broken responses with Gemini models. For Gemini 3, images are now nested inside `functionResponse.parts` per the [docs](https://ai.google.dev/gemini-api/docs/function-calling#multimodal). For older models (which don't support multimodal function responses), images are sent in a separate user message.

- **Queued message steering**: When `getQueuedMessages` is provided, the agent loop now checks for queued user messages after each tool call and skips remaining tool calls in the current assistant message when a queued message arrives (emitting error tool results).

- **Double API version path in Google provider URL**: Fixed Gemini API calls returning 404 after baseUrl support was added. The SDK was appending its default apiVersion to baseUrl which already included the version path. ([#251](https://github.com/draht-dev/draht/pull/251) by [@shellfyred](https://github.com/shellfyred))

- **Anthropic SDK retries disabled**: Re-enabled SDK-level retries (default 2) for transient HTTP failures. ([#252](https://github.com/draht-dev/draht/issues/252))

## [0.23.5] - 2025-12-19

### Added

- **Gemini 3 Flash thinking support**: Extended thinking level support for Gemini 3 Flash models (MINIMAL, LOW, MEDIUM, HIGH) to match Pro models' capabilities. ([#212](https://github.com/draht-dev/draht/pull/212) by [@markusylisiurunen](https://github.com/markusylisiurunen))

- **GitHub Copilot thinking models**: Added thinking support for additional Copilot models (o3-mini, o1-mini, o1-preview). ([#234](https://github.com/draht-dev/draht/pull/234) by [@aadishv](https://github.com/aadishv))

### Fixed

- **Gemini tool result format**: Fixed tool result format for Gemini 3 Flash Preview which strictly requires `{ output: value }` for success and `{ error: value }` for errors. Previous format using `{ result, isError }` was rejected by newer Gemini models. Also improved type safety by removing `as any` casts. ([#213](https://github.com/draht-dev/draht/issues/213), [#220](https://github.com/draht-dev/draht/pull/220))

- **Google baseUrl configuration**: Google provider now respects `baseUrl` configuration for custom endpoints or API proxies. ([#216](https://github.com/draht-dev/draht/issues/216), [#221](https://github.com/draht-dev/draht/pull/221) by [@theBucky](https://github.com/theBucky))

- **GitHub Copilot vision requests**: Added `Copilot-Vision-Request` header when sending images to GitHub Copilot models. ([#222](https://github.com/draht-dev/draht/issues/222))

- **GitHub Copilot X-Initiator header**: Fixed X-Initiator logic to check last message role instead of any message in history. This ensures proper billing when users send follow-up messages. ([#209](https://github.com/draht-dev/draht/issues/209))

## [0.22.3] - 2025-12-16

### Added

- **Image limits test suite**: Added comprehensive tests for provider-specific image limitations (max images, max size, max dimensions). Discovered actual limits: Anthropic (100 images, 5MB, 8000px), OpenAI (500 images, ≥25MB), Gemini (~2500 images, ≥40MB), Mistral (8 images, ~15MB), OpenRouter (~40 images context-limited, ~15MB). ([#120](https://github.com/draht-dev/draht/pull/120))

- **Tool result streaming**: Added `tool_execution_update` event and optional `onUpdate` callback to `AgentTool.execute()` for streaming tool output during execution. Tools can now emit partial results (e.g., bash stdout) that are forwarded to subscribers. ([#44](https://github.com/draht-dev/draht/issues/44))

- **X-Initiator header for GitHub Copilot**: Added X-Initiator header handling for GitHub Copilot provider to ensure correct call accounting (agent calls are not deducted from quota). Sets initiator based on last message role. ([#200](https://github.com/draht-dev/draht/pull/200) by [@kim0](https://github.com/kim0))

### Changed

- **Normalized tool_execution_end result**: `tool_execution_end` event now always contains `AgentToolResult` (no longer `AgentToolResult | string`). Errors are wrapped in the standard result format.

### Fixed

- **Reasoning disabled by default**: When `reasoning` option is not specified, thinking is now explicitly disabled for all providers. Previously, some providers like Gemini with "dynamic thinking" would use their default (thinking ON), causing unexpected token usage. This was the original intended behavior. ([#180](https://github.com/draht-dev/draht/pull/180) by [@markusylisiurunen](https://github.com/markusylisiurunen))

## [0.22.2] - 2025-12-15

### Added

- **Interleaved thinking for Anthropic**: Added `interleavedThinking` option to `AnthropicOptions`. When enabled, Claude 4 models can think between tool calls and reason after receiving tool results. Enabled by default (no extra token cost, just unlocks the capability). Set `interleavedThinking: false` to disable.

## [0.22.1] - 2025-12-15

_Dedicated to Peter's shoulder ([@steipete](https://twitter.com/steipete))_

### Added

- **Interleaved thinking for Anthropic**: Enabled interleaved thinking in the Anthropic provider, allowing Claude models to output thinking blocks interspersed with text responses.

## [0.22.0] - 2025-12-15

### Added

- **GitHub Copilot provider**: Added `github-copilot` as a known provider with models sourced from models.dev. Includes Claude, GPT, Gemini, Grok, and other models available through GitHub Copilot. ([#191](https://github.com/draht-dev/draht/pull/191) by [@cau1k](https://github.com/cau1k))

### Fixed

- **GitHub Copilot gpt-5 models**: Fixed API selection for gpt-5 models to use `openai-responses` instead of `openai-completions` (gpt-5 models are not accessible via completions endpoint)

- **GitHub Copilot cross-model context handoff**: Fixed context handoff failing when switching between GitHub Copilot models using different APIs (e.g., gpt-5 to claude-sonnet-4). Tool call IDs from OpenAI Responses API were incompatible with other models. ([#198](https://github.com/draht-dev/draht/issues/198))

- **Gemini 3 Pro thinking levels**: Thinking level configuration now works correctly for Gemini 3 Pro models. Previously all levels mapped to -1 (minimal thinking). Now LOW/MEDIUM/HIGH properly control test-time computation. ([#176](https://github.com/draht-dev/draht/pull/176) by [@markusylisiurunen](https://github.com/markusylisiurunen))

## [0.18.2] - 2025-12-11

### Changed

- **Anthropic SDK retries disabled**: Set `maxRetries: 0` on Anthropic client to allow application-level retry handling. The SDK's built-in retries were interfering with coding-agent's retry logic. ([#157](https://github.com/draht-dev/draht/issues/157))

## [0.18.1] - 2025-12-10

### Added

- **Mistral provider**: Added support for Mistral AI models via the OpenAI-compatible API. Includes automatic handling of Mistral-specific requirements (tool call ID format). Set `MISTRAL_API_KEY` environment variable to use.

### Fixed

- Fixed Mistral 400 errors after aborted assistant messages by skipping empty assistant messages (no content, no tool calls) ([#165](https://github.com/draht-dev/draht/issues/165))

- Removed synthetic assistant bridge message after tool results for Mistral (no longer required as of Dec 2025) ([#165](https://github.com/draht-dev/draht/issues/165))

- Fixed bug where `ANTHROPIC_API_KEY` environment variable was deleted globally after first OAuth token usage, causing subsequent prompts to fail ([#164](https://github.com/draht-dev/draht/pull/164))

## [0.17.0] - 2025-12-09

### Added

- **`agentLoopContinue` function**: Continue an agent loop from existing context without adding a new user message. Validates that the last message is `user` or `toolResult`. Useful for retry after context overflow or resuming from manually-added tool results.

### Breaking Changes

- Removed provider-level tool argument validation. Validation now happens in `agentLoop` via `executeToolCalls`, allowing models to retry on validation errors. For manual tool execution, use `validateToolCall(tools, toolCall)` or `validateToolArguments(tool, toolCall)`.

### Added

- Added `validateToolCall(tools, toolCall)` helper that finds the tool by name and validates arguments.

- **OpenAI compatibility overrides**: Added `compat` field to `Model` for `openai-completions` API, allowing explicit configuration of provider quirks (`supportsStore`, `supportsDeveloperRole`, `supportsReasoningEffort`, `maxTokensField`). Falls back to URL-based detection if not set. Useful for LiteLLM, custom proxies, and other non-standard endpoints. ([#133](https://github.com/draht-dev/draht/issues/133), thanks @fink-andreas for the initial idea and PR)

- **xhigh reasoning level**: Added `xhigh` to `ReasoningEffort` type for OpenAI codex-max models. For non-OpenAI providers (Anthropic, Google), `xhigh` is automatically mapped to `high`. ([#143](https://github.com/draht-dev/draht/issues/143))

### Changed

- **Updated SDK versions**: OpenAI SDK 5.21.0 → 6.10.0, Anthropic SDK 0.61.0 → 0.71.2, Google GenAI SDK 1.30.0 → 1.31.0

## [0.13.0] - 2025-12-06

### Breaking Changes

- **Added `totalTokens` field to `Usage` type**: All code that constructs `Usage` objects must now include the `totalTokens` field. This field represents the total tokens processed by the LLM (input + output + cache). For OpenAI and Google, this uses native API values (`total_tokens`, `totalTokenCount`). For Anthropic, it's computed as `input + output + cacheRead + cacheWrite`.

## [0.12.10] - 2025-12-04

### Added

- Added `gpt-5.1-codex-max` model support

### Fixed

- **OpenAI Token Counting**: Fixed `usage.input` to exclude cached tokens for OpenAI providers. Previously, `input` included cached tokens, causing double-counting when calculating total context size via `input + cacheRead`. Now `input` represents non-cached input tokens across all providers, making `input + output + cacheRead + cacheWrite` the correct formula for total context size.

- **Fixed Claude Opus 4.5 cache pricing** (was 3x too expensive)
  - Corrected cache_read: $1.50 → $0.50 per MTok
  - Corrected cache_write: $18.75 → $6.25 per MTok
  - Added manual override in `scripts/generate-models.ts` until upstream fix is merged
  - Submitted PR to models.dev: https://github.com/sst/models.dev/pull/439

## [0.9.4] - 2025-11-26

Initial release with multi-provider LLM support.

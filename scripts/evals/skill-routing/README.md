# Skill-routing eval

Measures whether a Claude Code session loads the right draht skill for a prompt, or correctly loads none.

- `cases.jsonl`: 81 prompts. `expected` is the one skill that should load, or `null`. Labels follow a lean policy: a skill should load only when the prompt squarely asks for what the skill is for; ordinary edits, small fixes and questions load nothing.
- `fixture.mjs`: the small repository every session starts in.
- `run.mjs`: starts one `claude -p` session per (case, repeat) with only this checkout's `packages/draht-claude` plugin loaded, reads the `Skill` tool calls from the stream, and grades by code.

```bash
node scripts/evals/skill-routing/run.mjs --mock oracle                 # grader self-check, no model calls
node scripts/evals/skill-routing/run.mjs --model claude-sonnet-5-5     # 81 cases x 3 repeats, spends tokens
node scripts/evals/skill-routing/run.mjs --model claude-sonnet-5-5 --variant v1   # after editing skills
```

Results land in `.claude/hillclimb/skill-routing-<model>/<variant>/` (`results.jsonl`, `traces/`, `errors.jsonl`), the layout the `/claude-api hillclimb` guide and its report builder read. Runs resume by (case, repeat).

A case is routed right when the set of draht skills loaded in the first turns equals `{expected}`, or is empty for `null`. The runner also prints recall on positives and specificity on negatives. Three self-checks hold by construction: `--mock oracle` scores 100%, `--mock null` (never load) scores 37%, `--mock all` scores 0%.

Limits: one host (Claude Code) and one fixture repository; other installed plugins are excluded, so competition from them is not measured; only the first four turns are observed; command skills are user-invoked and out of scope. With 81 cases and 3 repeats the noise floor is about 6 points, so smaller differences between variants are not evidence.

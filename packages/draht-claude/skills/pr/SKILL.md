---
name: pr
description: Write a pull request body as Summary, before/after Evidence, and Merge Danger, under the repo's own PR template when it has one. Use when opening or editing a PR, or when a workflow hands a branch to a human to merge.
---

# PR

A PR body serves the person deciding whether to merge. Give them the change at a glance, proof that it works, and the cost of being wrong.

If the repo has a PR template (`.github/pull_request_template.md`, `.github/PULL_REQUEST_TEMPLATE/`, `docs/pull_request_template.md`), the template wins: fill it, and put these sections under its headings where they fit. Otherwise use:

```markdown
## Summary

<the smallest picture of the change>

## Evidence

- **Before:** <failing check output, screenshot, or observed behaviour>
- **After:** <the same check passing, or the new screenshot>

## Merge Danger

**Door:** <one-way | two-way>. **Blast radius:** <what else this can break>
```

- **Summary**: the change, not the story of the work. One or two sentences in the project's domain terms; a diagram, diff sketch, or file tree when the change has structure, built per `explainers`. No preamble.
- **Evidence**: the same check before and after. A screenshot for a visual change when the environment can take one; otherwise the exact command with its failing output before and its passing output after, trimmed to the lines that prove the point. A new feature's before is its new test failing without the implementation. Label anything you did not run, per `verification-gate`.
- **Merge Danger**: a two-way door reverts cheaply; a one-way door does not (data migrations, deletions, published APIs or packages, messages sent to people). Name the blast radius: the consumers, packages, configs, or screens this can break. When it reaches past the diff, trace it per `blast-radius`.

Write the body to a file and pass it with `--body-file`; never pass multi-line markdown through `--body`.

Done when a reviewer can decide to merge from the body alone: every Evidence line is quoted output or labelled as not run, and the door is named.

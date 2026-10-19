---
name: unslop
description: Edit prose deliverables (docs, reports, handoffs, commit bodies, PR text) to cut AI tells and keep a voice; includes the STE-lite register. Not for code, comments, quoted evidence, machine-parsed formats, or draht's skill files.
---

# Unslop

Apply this while a prose deliverable is being written, or to text the user asks you to edit — never as a sweep over a repository.

## Scope

Unslop governs prose draht produces: docs, READMEs, reports, UAT reports, summaries, handoff documents, specs, commit bodies, PR descriptions, client-facing text.

It never applies to code, identifiers, or code comments, and never to user-authored text uninvited. Draht's own prompts and skills are not a target: the corpus legitimately uses em dashes and bold lead-ins as house style. This skill governs work products, not the toolchain's instruction files.

Edit only text you are producing or were asked to edit, and keep its meaning and register. Never rewrite quoted command output, error messages, evidence, or the user's own words. Fixed formats stay fixed: conventional-commit subject lines, red:/green:/refactor: prefixes, STATUS: lines, frontmatter, verdict-first report ordering.

## Tells

- Cut words that carry no fact: promotional adjectives, filler phrases, stacked hedges, chatbot pleasantries and praise, disclaimers, closing lines that restate the body.
- Name the source of every claim. In a report that is the command, file, or test that shows it, not "tests suggest"; a claim with no source goes.
- Repeat the established name instead of cycling synonyms; repetition is precision, not monotony.
- A term defined in `.planning/DOMAIN.md` or established in the project's vocabulary is never slop; the ubiquitous-language rule wins over every rule here.
- Name the mechanism, not the feeling ("a column rename fails the build", not "the database stays close at hand"). A sentence that could appear unchanged in another project's docs says nothing about this one; replace it with the concrete fact, instruction, or measured number, or cut it.
- One idea per sentence. If the reader has to backtrack to parse it, split it instead of chaining clauses with dashes or colons.
- Headings in sentence case (English), straight quotes, no decorative emojis.

Format by content: prose by default, a list for three or more parallel items, a table for comparisons, bold only for terms the reader must find again.

## Voice

Sterile prose is as recognizable as slop. Register decides how much voice the text carries:

- **Docs and READMEs**: have opinions and react to facts instead of neutrally listing pros and cons; vary rhythm (short sentences, then longer ones that take their time); use "I" when it fits; be specific.
- **Reports, UAT reports, handoffs, client-facing text**: stay factual and concrete. Specificity is the voice there — name the file, the count, the command. No filler warmth, no manufactured mess.

## Controlled Register (STE-lite)

STE-lite applies most of ASD-STE100 (Simplified Technical English) so that a tired or non-native reader can act on the text without rereading.

Use it for procedures, runbooks, setup and fix steps, warnings, and the "next steps" of a handoff. Also use it when the user asks for "STE", "ASD-STE100", "Simplified Technical English", or "make it easier to follow". Do not use it for docs and READMEs that need voice.

- **Sentence length.** At most 20 words in a procedure, at most 25 in a description.
- **One instruction per sentence.** Use the imperative: "Run `npm run check`." not "You should run the check."
- **Numbered steps, one action each.** Put the condition first: "If the check fails, read the first error."
- **Warnings before the step they protect.** Start with the instruction, then give the reason: "Do not delete `bun.lock`. The install is no longer reproducible."
- **One word, one meaning.** Pick one term for one thing and keep it. Terms from `.planning/DOMAIN.md` win.
- **Active voice, present tense** for descriptions.
- **Keep the articles.** "Open the file", not "Open file". Telegraphic style is not STE.
- **Paragraphs** have one topic and at most six sentences.
- **Technical names stay exact.** Commands, identifiers, paths, and error text are quoted verbatim even when they break the rules above.

STE is defined for English. For German text, apply the same limits by analogy: kurze Sätze, Imperativ in Anleitungen, ein Begriff pro Sache, Warnung vor dem Schritt.

## German Prose

- Cut Füllwörter, Werbesprache, and Anglizismen where a German word exists; the other tells apply unchanged.
- German headings follow German orthography, not the sentence-case rule.

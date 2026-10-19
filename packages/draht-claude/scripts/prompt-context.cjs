#!/usr/bin/env node
"use strict";

/**
 * UserPromptSubmit Hook
 * Injects minimal draht planning context before each user prompt is sent to the model.
 * Only activates in projects with .planning/ and adds at most a short reminder line.
 * Keep output tiny — this runs on every prompt.
 */

const fs = require("node:fs");
const path = require("node:path");

const cwd = process.cwd();
const PLANNING = path.join(cwd, ".planning");

if (!fs.existsSync(PLANNING)) {
	process.exit(0);
}

const statePath = path.join(PLANNING, "STATE.md");
if (!fs.existsSync(statePath)) {
	process.exit(0);
}

// The status cut at its first sentence or ~100 characters, whichever is shorter. A sentence
// ends at . ! or ? before a non-lowercase word, so "e.g. the" does not end one.
function shortStatus(status) {
	const text = status.trim();
	const sentenceEnd = text.search(/[.!?](?=\s+[^\sa-z]|$)/);
	let short = sentenceEnd === -1 ? text : text.slice(0, sentenceEnd + 1);
	if (short.length > 100) {
		const space = short.lastIndexOf(" ", 100);
		short = short.slice(0, space > 0 ? space : 100);
	}
	return short.length < text.length ? `${short.replace(/[\s.,;:!?—–-]+$/, "")}…` : short;
}

try {
	const state = fs.readFileSync(statePath, "utf-8");
	const phaseMatch = state.match(/## Current Phase: (.+)/);
	const statusMatch = state.match(/## Status: (.+)/);
	if (phaseMatch && statusMatch) {
		// Print a single-line reminder. Claude Code prepends stdout to the prompt context.
		console.log(`[draht] ${phaseMatch[1].trim()} — ${shortStatus(statusMatch[1])}`);
	}
} catch {}

process.exit(0);

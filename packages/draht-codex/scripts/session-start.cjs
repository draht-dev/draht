#!/usr/bin/env node
"use strict";

/**
 * Session Start Hook
 * Surfaces draht planning state when a Claude Code session starts in a project.
 * - Reports current phase and a short status from .planning/STATE.md
 * - Rereads the standing spec: vision + constraints from .planning/PROJECT.md
 *   (goal-drift guard — the spec reaches every session, not just milestones)
 * - Surfaces the most recent lessons from STATE.md ## Lessons
 * - Flags CONTINUE-HERE.md, with its date, if a session was paused
 * - Silent in projects without .planning/
 */

const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const cwd = process.cwd();
const PLANNING = path.join(cwd, ".planning");

if (!fs.existsSync(PLANNING)) {
	// No draht planning — silent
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

// Date the handoff last changed. Checkouts reset mtime, so a tracked file without local
// changes is dated by its last commit; anything else by its mtime.
function handoffDate(file) {
	try {
		const git = (args) =>
			execFileSync("git", args, { cwd, encoding: "utf-8", stdio: ["ignore", "pipe", "ignore"], timeout: 2000 }).trim();
		if (git(["status", "--porcelain", "--", file]) === "") {
			const committed = git(["log", "-1", "--format=%cs", "--", file]);
			if (committed) return committed;
		}
	} catch {}
	try {
		return fs.statSync(file).mtime.toISOString().slice(0, 10);
	} catch {
		return null;
	}
}

const lines = [];

// STATE.md — current phase + status
const statePath = path.join(PLANNING, "STATE.md");
if (fs.existsSync(statePath)) {
	try {
		const state = fs.readFileSync(statePath, "utf-8");
		const phaseMatch = state.match(/## Current Phase: (.+)/);
		const statusMatch = state.match(/## Status: (.+)/);
		if (phaseMatch) lines.push(`Phase: ${phaseMatch[1].trim()}`);
		if (statusMatch) lines.push(`Status: ${shortStatus(statusMatch[1])}`);
	} catch {}
}

// PROJECT.md — standing spec digest (vision + constraints), reread every session
const projectPath = path.join(PLANNING, "PROJECT.md");
if (fs.existsSync(projectPath)) {
	try {
		const project = fs.readFileSync(projectPath, "utf-8");
		const visionMatch = project.match(/## Vision\s*\n([^\n#]+)/);
		if (visionMatch) {
			lines.push("");
			lines.push(`Vision: ${visionMatch[1].trim()}`);
		}
		const constraintsMatch = project.match(/## Constraints\s*\n([\s\S]*?)(?:\n## |$)/);
		if (constraintsMatch) {
			const constraints = constraintsMatch[1]
				.split("\n")
				.filter((l) => /^\s*[-*]\s/.test(l))
				.slice(0, 6);
			if (constraints.length > 0) {
				lines.push("Constraints:");
				for (const c of constraints) lines.push(c.trim());
			}
		}
	} catch {}
}

// STATE.md ## Lessons — most recent lessons, so past failures aren't repeated
if (fs.existsSync(statePath)) {
	try {
		const state = fs.readFileSync(statePath, "utf-8");
		const lessonsMatch = state.match(/## Lessons\s*\n([\s\S]*?)(?:\n## |$)/);
		if (lessonsMatch) {
			const lessons = lessonsMatch[1]
				.split("\n")
				.filter((l) => /^\s*[-*]\s/.test(l))
				.slice(-3);
			if (lessons.length > 0) {
				lines.push("");
				lines.push("Recent lessons:");
				for (const l of lessons) lines.push(l.trim());
			}
		}
	} catch {}
}

// CONTINUE-HERE.md — resume marker
const continuePath = path.join(PLANNING, "CONTINUE-HERE.md");
if (fs.existsSync(continuePath)) {
	const date = handoffDate(continuePath);
	lines.push("");
	lines.push(`CONTINUE-HERE.md present${date ? `, last changed ${date}` : ""} — a previous session was paused.`);
	lines.push("Run /resume-work to continue, or read .planning/CONTINUE-HERE.md for the handoff.");
}

if (lines.length > 0) {
	console.log("━ Draht planning state ━");
	for (const line of lines) console.log(line);
}

process.exit(0);

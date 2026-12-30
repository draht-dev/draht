/**
 * Structural introspection of the geist wire, used by both the drift gate and
 * the corpus generator (R32-FLEET.4, R32-FLEET.5).
 *
 * Three jobs:
 *   - `describeSchema` turns a zod schema into a canonical, order-stable
 *     descriptor. The hash of every wire schema's descriptor is the fingerprint
 *     committed alongside the corpus, so a field-level change to any schema is
 *     detectable without diffing source.
 *   - `mirrorShape` reduces that descriptor to the vocabulary the socket wire
 *     can also be expressed in (name, optionality, literal/enum/primitive), so
 *     the two can be compared field for field.
 *   - `parseSocketWireTypes` reads the socket wire's TypeScript declarations
 *     into the same vocabulary. It parses rather than imports because the point
 *     is to compare against what `types.ts` *says*, including the union
 *     membership a runtime import would erase.
 */

import { readFileSync } from "node:fs";

/** Canonical, order-stable structural descriptor of a zod schema. */
export function describeSchema(schema) {
	const { def } = schema;
	switch (schema.type) {
		case "string":
		case "number":
			return { kind: schema.type, checks: describeChecks(def) };
		case "boolean":
			return { kind: "boolean" };
		case "literal":
			return { kind: "literal", value: schema.value };
		case "enum":
			return { kind: "enum", values: schema.options };
		case "array":
			return { kind: "array", element: describeSchema(schema.element) };
		case "optional":
		case "nullable":
			return { kind: schema.type, inner: describeSchema(schema.unwrap()) };
		case "record":
			return { kind: "record", key: describeSchema(def.keyType), value: describeSchema(def.valueType) };
		case "object": {
			const fields = {};
			for (const name of Object.keys(schema.shape).sort()) fields[name] = describeSchema(schema.shape[name]);
			return { kind: "object", fields };
		}
		case "union": {
			const options = schema.options.map(describeSchema);
			return def.discriminator === undefined
				? { kind: "union", options }
				: { kind: "discriminatedUnion", discriminator: def.discriminator, options };
		}
		default:
			return { kind: schema.type };
	}
}

// In Zod 4 a format such as z.int() is itself a check. Chained bounds live
// in def.checks. Both contribute to the published wire fingerprint.
function describeChecks(def) {
	const checks = (def.checks ?? []).map((check) => describeCheck(check._zod.def));
	if (def.check) checks.push(describeCheck(def));
	return checks.sort();
}

/**
 * Map Zod's checks to the vocabulary in the frozen corpus. The wire's
 * RegExp subclass keeps its grapheme bound in an enumerable property.
 * Include that alongside the character ranges and flags.
 */
function describeCheck(check) {
	if (check.check === "min_length") return `min:${check.minimum}`;
	if (check.check === "max_length") return `max:${check.maximum}`;
	if (check.check === "greater_than") return `min:${check.value}`;
	if (check.check === "less_than") return `max:${check.value}`;
	if (check.check === "number_format" && check.format === "safeint") return "int";
	if (check.check === "string_format" && check.format === "regex") {
		const { pattern } = check;
		const parameters = Object.keys(pattern)
			.sort()
			.map((key) => ` ${key}=${JSON.stringify(pattern[key])}`)
			.join("");
		return `regex:/${pattern.source}/${pattern.flags}${parameters}`;
	}
	throw new Error(`Unsupported wire check: ${check.format ?? check.check}`);
}

/** True when the value is a zod schema rather than a constant or a function. */
export function isZodSchema(value) {
	return typeof value?.def?.type === "string" && typeof value.safeParse === "function";
}

/**
 * Reduce a descriptor to the vocabulary the socket wire also speaks. String and
 * number refinements (`.min(1)`) are dropped on purpose: they tighten a field,
 * they do not move it, and the socket wire has no way to express them. The
 * fingerprint still carries them, so loosening one is a version-bump change
 * even though it is not a mirror break.
 */
export function mirrorShape(descriptor) {
	switch (descriptor.kind) {
		case "optional":
			return { ...mirrorShape(descriptor.inner), optional: true };
		case "string":
			return { type: "string", optional: false };
		case "number":
			return { type: "number", optional: false };
		case "boolean":
			return { type: "boolean", optional: false };
		case "literal":
			return { type: "literal", value: descriptor.value, optional: false };
		case "enum":
			return { type: "enum", values: [...descriptor.values].sort(), optional: false };
		default:
			return { type: `opaque:${descriptor.kind}`, optional: false };
	}
}

/** Field-for-field mirror view of a zod object schema. */
export function mirrorFields(schema) {
	const described = describeSchema(schema);
	if (described.kind !== "object") throw new Error(`expected an object schema, got ${described.kind}`);
	const fields = {};
	for (const [name, field] of Object.entries(described.fields)) fields[name] = mirrorShape(field);
	return fields;
}

function stripComments(source) {
	return source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");
}

/**
 * Parse the socket wire's `types.ts` into `{ interfaces, aliases, unions }`.
 *
 * `interfaces` maps an interface name to its fields in `mirrorShape`
 * vocabulary; `aliases` maps a string-union type alias (e.g. `ClientMode`) to
 * its members; `unions` maps a type alias over other named types (e.g.
 * `ServerMessage`) to its members, which is what makes "a socket message type
 * was added and nothing mirrors it" detectable.
 */
export function parseSocketWireTypes(path) {
	const source = stripComments(readFileSync(path, "utf8"));
	const interfaces = {};
	const aliases = {};
	const unions = {};

	for (const match of source.matchAll(/export\s+interface\s+([A-Za-z0-9_$]+)\s*\{([\s\S]*?)\n\}/g)) {
		const [, name, body] = match;
		const fields = {};
		for (const line of body.split("\n")) {
			const field = line.match(/^\s*(?:readonly\s+)?([A-Za-z0-9_$]+)(\??)\s*:\s*(.+?);\s*$/);
			if (!field) continue;
			fields[field[1]] = { raw: field[3].trim(), optional: field[2] === "?" };
		}
		interfaces[name] = fields;
	}

	for (const match of source.matchAll(/export\s+type\s+([A-Za-z0-9_$]+)\s*=\s*([\s\S]*?);/g)) {
		const [, name, rhs] = match;
		const members = rhs
			.split("|")
			.map((member) => member.trim())
			.filter(Boolean);
		if (members.every((member) => /^"[^"]*"$/.test(member))) {
			aliases[name] = members.map((member) => member.slice(1, -1));
		} else if (members.every((member) => /^[A-Za-z0-9_$]+$/.test(member))) {
			unions[name] = members;
		}
	}

	// Resolve each interface field's declared TypeScript type into the shared
	// vocabulary, following string-union aliases one level (`mode: ClientMode`).
	const resolved = {};
	for (const [name, fields] of Object.entries(interfaces)) {
		resolved[name] = {};
		for (const [field, { raw, optional }] of Object.entries(fields)) {
			resolved[name][field] = { ...resolveTsType(raw, aliases), optional };
		}
	}
	return { interfaces: resolved, aliases, unions };
}

function resolveTsType(raw, aliases) {
	const members = raw
		.split("|")
		.map((member) => member.trim())
		.filter(Boolean);
	if (members.length === 1) {
		const only = members[0];
		if (/^"[^"]*"$/.test(only)) return { type: "literal", value: only.slice(1, -1) };
		if (only === "string") return { type: "string" };
		if (only === "number") return { type: "number" };
		if (only === "boolean") return { type: "boolean" };
		if (aliases[only]) return { type: "enum", values: [...aliases[only]].sort() };
		return { type: `opaque:${only}` };
	}
	if (members.every((member) => /^"[^"]*"$/.test(member))) {
		return { type: "enum", values: members.map((member) => member.slice(1, -1)).sort() };
	}
	return { type: `opaque:${raw}` };
}

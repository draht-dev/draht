export type ModelAllowlist = ReadonlySet<string> | undefined;

/**
 * Optional operator policy for unattended surfaces. References are exact
 * `provider/model` pairs; omitted policy preserves existing interactive choice.
 */
export function parseModelAllowlist(value: string | undefined): ModelAllowlist {
	if (!value?.trim()) return undefined;
	const entries = value
		.split(",")
		.map((entry) => entry.trim())
		.filter(Boolean);
	for (const entry of entries) {
		const slash = entry.indexOf("/");
		if (slash <= 0 || slash === entry.length - 1 || entry.indexOf("/", slash + 1) !== -1) {
			throw new Error(`DRAHT_ALLOWED_MODELS entry must use provider/model: ${entry}`);
		}
	}
	return new Set(entries);
}

export function allowsModel(policy: ModelAllowlist, provider: string, modelId: string): boolean {
	return policy === undefined || policy.has(`${provider}/${modelId}`);
}

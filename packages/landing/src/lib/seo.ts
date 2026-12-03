// Site facts and schema.org builders for draht.dev. Search and answer engines
// read these as JSON-LD; llms.txt and the RSS feed reuse the same constants.

export const SITE_URL = "https://draht.dev";
export const SITE_NAME = "Draht";
export const REPO_URL = "https://github.com/draht-dev/draht";
export const NPM_URL = "https://www.npmjs.com/package/@draht/coding-agent";

const AUTHOR = {
	"@type": "Person",
	"@id": `${SITE_URL}/#author`,
	name: "Oskar Freye",
	url: "https://freye.tech",
	sameAs: ["https://x.com/freyedev"],
} as const;

const ORGANIZATION = {
	"@type": "Organization",
	"@id": `${SITE_URL}/#organization`,
	name: SITE_NAME,
	url: `${SITE_URL}/`,
	logo: `${SITE_URL}/icon-512.png`,
	founder: { "@id": AUTHOR["@id"] },
	sameAs: [REPO_URL, NPM_URL, "https://uni.draht.dev/"],
} as const;

const WEBSITE = {
	"@type": "WebSite",
	"@id": `${SITE_URL}/#website`,
	name: SITE_NAME,
	url: `${SITE_URL}/`,
	inLanguage: "en",
	publisher: { "@id": ORGANIZATION["@id"] },
} as const;

/** Absolute URL of a site path, with the trailing slash the canonical tags use. */
export function absoluteUrl(path: string): string {
	return new URL(path, SITE_URL).toString();
}

/** Publisher, author and site nodes every page shares. */
export function siteGraph(): object[] {
	return [ORGANIZATION, AUTHOR, WEBSITE];
}

export function softwareSchema(description: string): object {
	return {
		"@type": "SoftwareApplication",
		"@id": `${SITE_URL}/#software`,
		name: "draht",
		alternateName: "@draht/coding-agent",
		description,
		url: `${SITE_URL}/`,
		applicationCategory: "DeveloperApplication",
		applicationSubCategory: "AI coding agent",
		operatingSystem: "macOS, Linux, Windows",
		license: "https://opensource.org/licenses/MIT",
		isAccessibleForFree: true,
		offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
		downloadUrl: NPM_URL,
		installUrl: NPM_URL,
		softwareHelp: { "@type": "CreativeWork", url: `${SITE_URL}/docs/` },
		codeRepository: REPO_URL,
		author: { "@id": AUTHOR["@id"] },
		publisher: { "@id": ORGANIZATION["@id"] },
	};
}

export interface Crumb {
	name: string;
	path: string;
}

export function breadcrumbSchema(crumbs: readonly Crumb[]): object {
	return {
		"@type": "BreadcrumbList",
		itemListElement: crumbs.map((crumb, i) => ({
			"@type": "ListItem",
			position: i + 1,
			name: crumb.name,
			item: absoluteUrl(crumb.path),
		})),
	};
}

export interface ArticleMeta {
	title: string;
	description: string;
	path: string;
	/** ISO date, e.g. 2026-10-12. */
	date: string;
	tags?: readonly string[];
	image: string;
}

export function blogPostingSchema(post: ArticleMeta): object {
	const url = absoluteUrl(post.path);
	return {
		"@type": "BlogPosting",
		"@id": `${url}#article`,
		headline: post.title,
		description: post.description,
		url,
		mainEntityOfPage: url,
		datePublished: post.date,
		dateModified: post.date,
		inLanguage: "en",
		image: absoluteUrl(post.image),
		keywords: post.tags?.join(", "),
		author: { "@id": AUTHOR["@id"] },
		publisher: { "@id": ORGANIZATION["@id"] },
		isPartOf: { "@id": WEBSITE["@id"] },
	};
}

export function techArticleSchema(page: { title: string; description: string; path: string }): object {
	const url = absoluteUrl(page.path);
	return {
		"@type": "TechArticle",
		"@id": `${url}#article`,
		headline: page.title,
		description: page.description,
		url,
		mainEntityOfPage: url,
		inLanguage: "en",
		about: { "@id": `${SITE_URL}/#software` },
		author: { "@id": AUTHOR["@id"] },
		publisher: { "@id": ORGANIZATION["@id"] },
		isPartOf: { "@id": WEBSITE["@id"] },
	};
}

/** JSON for a `<script type="application/ld+json">`: `<` escaped so no text can close the tag. */
export function jsonLd(nodes: readonly object[]): string {
	return JSON.stringify({ "@context": "https://schema.org", "@graph": nodes }).replaceAll("<", "\\u003c");
}

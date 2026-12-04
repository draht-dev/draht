import { readdirSync, readFileSync } from "node:fs";
import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import aws from "astro-sst";

// Blog post dates for the sitemap's <lastmod>, read from each post's frontmatter.
const blogDir = new URL("./src/content/blog/", import.meta.url);
const postDates = new Map(
	readdirSync(blogDir)
		.filter((file) => file.endsWith(".md"))
		.map((file) => {
			const date = /^date:\s*"?(\d{4}-\d{2}-\d{2})"?\s*$/m.exec(readFileSync(new URL(file, blogDir), "utf8"));
			return [`/blog/${file.replace(/\.md$/, "")}/`, date?.[1]];
		}),
);
const latestPost = [...postDates.values()].filter(Boolean).sort().at(-1);

export default defineConfig({
	site: "https://draht.dev",
	outDir: "./dist",
	adapter: aws(),
	// Astro 7 defaults to JSX whitespace rules, which drop the line break between an
	// element and the text after it ("</span>\n· built in Dortmund" lost its space).
	// `true` keeps the lossless compression the templates were written against.
	compressHTML: true,
	integrations: [
		sitemap({
			// The redirect has no content of its own.
			filter: (page) => !page.endsWith("/domain/"),
			serialize(item) {
				const path = new URL(item.url).pathname;
				// The blog index changes when a post is added.
				const date = path === "/blog/" ? latestPost : postDates.get(path);
				return date ? { ...item, lastmod: new Date(date).toISOString() } : item;
			},
		}),
	],
	redirects: {
		"/domain": "https://spaceship.sjv.io/c/7450244/1794549/21274",
	},
});

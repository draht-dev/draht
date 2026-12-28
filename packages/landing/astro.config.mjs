import { readdirSync, readFileSync } from "node:fs";
import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import aws from "astro-sst";

// The sitemap needs each post's date (<lastmod>) and category, read from its frontmatter.
const blogDir = new URL("./src/content/blog/", import.meta.url);
const posts = readdirSync(blogDir)
	.filter((file) => file.endsWith(".md"))
	.map((file) => {
		const source = readFileSync(new URL(file, blogDir), "utf8");
		return {
			path: `/blog/${file.replace(/\.md$/, "")}/`,
			date: /^date:\s*"?(\d{4}-\d{2}-\d{2})"?\s*$/m.exec(source)?.[1],
			episode: /^category:\s*"?episode"?\s*$/m.test(source) && !/^draft:\s*true\s*$/m.test(source),
		};
	});
const postDates = new Map(posts.map((post) => [post.path, post.date]));
const latestPost = [...postDates.values()].filter(Boolean).sort().at(-1);

const redirects = {
	"/domain": "https://spaceship.sjv.io/c/7450244/1794549/21274",
	// The waitlist page's successor: the courses are open there.
	"/uni": "https://uni.draht.dev/",
};
// Redirects have no content of their own. /episodes/ is noindex until the first episode is published.
const unlisted = new Set([
	...Object.keys(redirects).map((path) => `${path}/`),
	...(posts.some((post) => post.episode) ? [] : ["/episodes/"]),
]);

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
			filter: (page) => !unlisted.has(new URL(page).pathname),
			serialize(item) {
				const path = new URL(item.url).pathname;
				// The blog index changes when a post is added.
				const date = path === "/blog/" ? latestPost : postDates.get(path);
				return date ? { ...item, lastmod: new Date(date).toISOString() } : item;
			},
		}),
	],
	redirects,
});

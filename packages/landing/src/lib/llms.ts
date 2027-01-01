// llms.txt for draht.dev: the repository's llms.txt (the product facts, kept
// next to the README) plus the pages and posts this site adds.
import repoLlms from "../../../../llms.txt?raw";
import { publishedPosts } from "./posts";
import { absoluteUrl } from "./seo";

const SITE_PAGES = [
	{
		path: "/",
		title: "draht.dev",
		note: "What draht does: model routing, test-first changes, sub-agents, the packages",
	},
	{
		path: "/docs/",
		title: "Documentation",
		note: "Install, providers, sessions, skills, extensions, SDK, MCP, workflows",
	},
	{ path: "/blog/", title: "Blog", note: "Release notes and the engineering decisions behind draht" },
	{ path: "/rss.xml", title: "RSS feed", note: "New blog posts" },
] as const;

export async function llmsIndex(): Promise<string> {
	const posts = await publishedPosts();
	const pages = SITE_PAGES.map((page) => `- [${page.title}](${absoluteUrl(page.path)}): ${page.note}`);
	const blog = posts.map(
		(post) =>
			`- [${post.data.title}](${absoluteUrl(`/blog/${post.id}.md`)}): ${post.data.description} (${post.data.date})`,
	);
	return [
		repoLlms.trimEnd(),
		"",
		"## Website",
		"",
		...pages,
		`- [draht uni](https://uni.draht.dev/): Hands-on courses by the author of draht`,
		`- [Working with draht](https://uni.draht.dev/courses/draht/): Free course on the agent, nine modules with a lab each`,
		`- [Sim to real](https://uni.draht.dev/courses/sim2real/): Free robotics course in two volumes, a robot arm and a drone, from a simulator you write to hardware you build`,
		`- [Rattle by example](https://uni.draht.dev/courses/rattle/): Free course on the Rattle language, six modules in the browser`,
		"",
		"## Blog",
		"",
		...blog,
		"",
	].join("\n");
}

/** One post as Markdown: title, summary, source URL, then the body as written. */
export function postMarkdown(post: Awaited<ReturnType<typeof publishedPosts>>[number]): string {
	const byline = [post.data.date, post.data.author].filter(Boolean).join(" · ");
	return [
		`# ${post.data.title}`,
		"",
		`> ${post.data.description}`,
		"",
		`${byline} · ${absoluteUrl(`/blog/${post.id}/`)}`,
		"",
		(post.body ?? "").trim(),
		"",
	].join("\n");
}

export async function llmsFull(): Promise<string> {
	const posts = await publishedPosts();
	return [await llmsIndex(), ...posts.map((post) => `---\n\n${postMarkdown(post)}`)].join("\n");
}

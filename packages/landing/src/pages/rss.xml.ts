import type { APIRoute } from "astro";
import { publishedPosts } from "../lib/posts";
import { absoluteUrl, SITE_URL } from "../lib/seo";

const escapeXml = (text: string): string =>
	text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

export const GET: APIRoute = async () => {
	const posts = await publishedPosts();
	const items = posts
		.map((post) => {
			const url = absoluteUrl(`/blog/${post.id}/`);
			const categories = (post.data.tags ?? []).map((tag) => `<category>${escapeXml(tag)}</category>`).join("");
			return `<item><title>${escapeXml(post.data.title)}</title><link>${url}</link><guid isPermaLink="true">${url}</guid><pubDate>${new Date(post.data.date).toUTCString()}</pubDate><description>${escapeXml(post.data.description)}</description>${categories}</item>`;
		})
		.join("");
	const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>Draht Blog</title><link>${SITE_URL}/blog/</link><description>Notes on coding agents, TDD, DDD, and the engineering decisions behind Draht.</description><language>en</language><atom:link href="${SITE_URL}/rss.xml" rel="self" type="application/rss+xml"/>${items}</channel></rss>`;
	return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
};

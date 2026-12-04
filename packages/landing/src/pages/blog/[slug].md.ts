import type { APIRoute, GetStaticPaths } from "astro";
import { postMarkdown } from "../../lib/llms";
import { publishedPosts } from "../../lib/posts";

// Each post as plain Markdown next to its HTML page, for readers that want the
// text without the layout (llms.txt links here).
export const getStaticPaths: GetStaticPaths = async () =>
	(await publishedPosts()).map((post) => ({ params: { slug: post.id }, props: { post } }));

export const GET: APIRoute = ({ props }) =>
	new Response(postMarkdown(props.post), { headers: { "Content-Type": "text/markdown; charset=utf-8" } });

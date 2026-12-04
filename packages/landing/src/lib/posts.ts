import { getCollection } from "astro:content";

/** Published blog posts, newest first. */
export async function publishedPosts() {
	const posts = await getCollection("blog", ({ data }) => !data.draft);
	return posts.sort((a, b) => new Date(b.data.date).getTime() - new Date(a.data.date).getTime());
}

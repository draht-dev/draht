# @draht/landing

Landing page for [draht.dev](https://draht.dev), built with Astro and deployed via SST.

## Development

[Bun](https://bun.sh) is recommended but any package manager works (npm, pnpm, etc.).

```bash
cd packages/landing
bun install
bun run dev      # Start dev server
bun run build    # Build static site
bun run preview  # Preview production build
```

## Deployment target

The internal site is configured for AWS (S3 + CloudFront) through SST; see
`sst.config.ts`. Source configuration is not evidence that a production site is
active. Deployment ownership and active-state evidence are tracked through the
[product support map](../../.planning/PRODUCT-MAP.md).

`.github/workflows/deploy-landing.yml` deploys the site to production on every push to `main` that changes `packages/landing/` or the repository's `llms.txt`; run it from the Actions tab to redeploy. Do not run `sst deploy` locally.

## Search and answer engines

- `src/components/SeoHead.astro` writes every page's title, canonical, Open Graph, RSS link and JSON-LD; `src/lib/seo.ts` holds the schema.org builders (Organization, WebSite, SoftwareApplication, BlogPosting, TechArticle, BreadcrumbList).
- `/llms.txt` is the repository's `llms.txt` plus this site's pages and posts; `/llms-full.txt` adds every post's text, and each post is also served as Markdown at `/blog/<slug>.md`.
- `/rss.xml` lists the blog posts. The sitemap takes `<lastmod>` from each post's `date`.
- Link to pages with the trailing slash (`/docs/`), the form the canonical tags and the sitemap use.
- `/uni` redirects to uni.draht.dev. `/episodes/` is noindex and missing from the sitemap until a published post has `category: "episode"`.
- Unknown URLs are answered with `404.html` and status 200 (SST serves static Astro sites that way), so the 404 page carries `noindex`.

import { rss } from "@/content/blog"
import { publishedPosts } from "@/lib/blog"
import { siteConfig } from "@/lib/config"

// Built once at build time. Published posts only, even with SHOW_DRAFTS set.
export const dynamic = "force-static"

const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
const rfc822 = (date: string) => new Date(`${date}T00:00:00Z`).toUTCString()

export function GET() {
  const posts = publishedPosts()
  // Nothing published yet: no feed either.
  if (posts.length === 0) return new Response("Not found", { status: 404 })

  const base = siteConfig.siteUrl
  const items = posts
    .map((post) => {
      const url = `${base}/blog/${post.slug}`
      return [
        "    <item>",
        `      <title>${escape(post.title)}</title>`,
        `      <link>${url}</link>`,
        `      <guid isPermaLink="true">${url}</guid>`,
        `      <description>${escape(post.description)}</description>`,
        `      <pubDate>${rfc822(post.date)}</pubDate>`,
        `      <dc:creator>${escape(post.author)}</dc:creator>`,
        ...post.tags.map((tag) => `      <category>${escape(tag)}</category>`),
        "    </item>",
      ].join("\n")
    })
    .join("\n")

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>${escape(rss.title)}</title>
    <link>${base}/blog</link>
    <description>${escape(rss.description)}</description>
    <language>en</language>
    <lastBuildDate>${rfc822(posts[0].date)}</lastBuildDate>
    <atom:link href="${base}/blog/rss.xml" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>
`
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } })
}

import type { MetadataRoute } from "next"
import { publishedPosts } from "@/lib/blog"
import { siteConfig } from "@/lib/config"

// Built once at build time. Drafts never appear here, even with SHOW_DRAFTS set.
export const dynamic = "force-static"

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteConfig.siteUrl
  const posts = publishedPosts()
  return [
    { url: `${base}/`, changeFrequency: "weekly", priority: 1 },
    ...(posts.length
      ? [
          { url: `${base}/blog`, lastModified: posts[0].date, changeFrequency: "weekly" as const, priority: 0.7 },
          ...posts.map((post) => ({ url: `${base}/blog/${post.slug}`, lastModified: post.date, changeFrequency: "monthly" as const, priority: 0.6 })),
        ]
      : []),
  ]
}

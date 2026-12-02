import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { PostMeta } from "@/components/blog/PostMeta"
import { gutter } from "@/components/ui/Frame"
import { Marker } from "@/components/ui/Marker"
import { blogIndex, shareImages } from "@/content/blog"
import { formatDate, visiblePosts } from "@/lib/blog"
import { cn } from "@/lib/utils"

// Prerendered at build time, like the landing page.
export const dynamic = "force-static"

export const metadata: Metadata = {
  title: blogIndex.title,
  description: blogIndex.description,
  alternates: { canonical: "/blog", types: { "application/rss+xml": "/blog/rss.xml" } },
  openGraph: { type: "website", url: "/blog", siteName: "VaultKit", title: blogIndex.title, description: blogIndex.description, images: shareImages.openGraph },
  twitter: { card: "summary_large_image", title: blogIndex.title, description: blogIndex.description, images: shareImages.twitter },
}

export default function BlogIndexPage() {
  const posts = visiblePosts()
  // Nothing published yet: no blog page at all, so the live site doesn't change.
  if (posts.length === 0) notFound()

  return (
    <>
      <section aria-labelledby="blog-heading" className={cn("flex flex-col gap-[18px] border-b border-rule pt-12 pb-10 sm:pt-16 sm:pb-12", gutter)}>
        <Marker>{blogIndex.marker}</Marker>
        <h1 id="blog-heading" className="m-0 font-serif text-heading font-medium text-balance sm:text-display-sm">
          {blogIndex.heading}
        </h1>
        <p className="m-0 max-w-[560px] text-lead text-ink-soft">{blogIndex.lead}</p>
      </section>
      <ol aria-label="Posts" className="m-0 list-none p-0">
        {posts.map((post) => (
          <li key={post.slug} className={cn("border-b border-rule py-8 last:border-b-0 sm:py-10", gutter)}>
            <article className="flex max-w-[760px] flex-col gap-2.5">
              <p className="m-0 font-mono text-label text-muted">
                <time dateTime={post.date}>{formatDate(post.date)}</time>
              </p>
              <h2 className="m-0 font-serif text-title font-medium text-balance sm:text-heading-sm">
                <Link href={`/blog/${post.slug}`} className="text-ink no-underline hover:underline">
                  {post.title}
                </Link>
              </h2>
              <p className="m-0 max-w-[70ch] text-body text-ink-soft">{post.description}</p>
              <PostMeta post={post} />
            </article>
          </li>
        ))}
      </ol>
    </>
  )
}

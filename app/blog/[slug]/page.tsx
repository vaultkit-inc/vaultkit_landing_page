import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Markdown } from "@/components/blog/Markdown"
import { PostMeta } from "@/components/blog/PostMeta"
import { Button } from "@/components/ui/Button"
import { gutter } from "@/components/ui/Frame"
import { Marker } from "@/components/ui/Marker"
import { blogPost, shareImages } from "@/content/blog"
import { visiblePosts } from "@/lib/blog"
import { siteConfig } from "@/lib/config"
import { cn } from "@/lib/utils"

type Params = { slug: string }

// One static HTML page per post, built at build time. Any other slug (drafts included) is a 404.
export const dynamic = "force-static"
export const dynamicParams = false

export function generateStaticParams(): Params[] {
  return visiblePosts().map((post) => ({ slug: post.slug }))
}

function findPost(slug: string) {
  const posts = visiblePosts()
  const index = posts.findIndex((p) => p.slug === slug)
  if (index === -1) return null
  // Posts are newest first, so the next one down the index is the next older post.
  return { post: posts[index], next: posts[index + 1] ?? null }
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const found = findPost((await params).slug)
  if (!found) return {}
  const { post } = found
  const url = `/blog/${post.slug}`
  return {
    title: `${post.title} · VaultKit`,
    description: post.description,
    authors: [{ name: post.author }],
    keywords: post.tags,
    alternates: { canonical: url, types: { "application/rss+xml": "/blog/rss.xml" } },
    openGraph: {
      type: "article",
      url,
      siteName: "VaultKit",
      title: post.title,
      description: post.description,
      publishedTime: post.date,
      authors: [post.author],
      tags: post.tags,
      images: shareImages.openGraph,
    },
    twitter: { card: "summary_large_image", title: post.title, description: post.description, images: shareImages.twitter },
    ...(post.draft ? { robots: { index: false, follow: false } } : {}),
  }
}

export default async function PostPage({ params }: { params: Promise<Params> }) {
  const found = findPost((await params).slug)
  if (!found) notFound()
  const { post, next } = found
  const url = `${siteConfig.siteUrl}/blog/${post.slug}`

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.description,
    author: { "@type": "Person", name: post.author },
    datePublished: post.date,
    dateModified: post.date,
    keywords: post.tags.join(", "),
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    url,
    publisher: { "@type": "Organization", name: "VaultKit", url: siteConfig.siteUrl },
  }

  return (
    <article aria-labelledby="post-title" className={cn("flex flex-col gap-10 pt-8 pb-14 sm:pt-10 sm:pb-16", gutter)}>
      <script
        type="application/ld+json"
        // JSON in a script tag: escape "<" so a title can never close the tag.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <header className="flex max-w-[760px] flex-col gap-[18px]">
        <Link href="/blog" className="self-start font-mono text-spec text-ink no-underline hover:underline">
          {blogPost.backLabel}
        </Link>
        <Marker className="mt-4">{blogPost.marker}</Marker>
        <h1 id="post-title" className="m-0 font-serif text-heading-sm font-medium text-balance sm:text-display-sm">
          {post.title}
        </h1>
        <PostMeta post={post} withDate />
      </header>

      <div className="flex max-w-[760px] min-w-0 flex-col gap-5">
        <Markdown source={post.body} />
      </div>

      <footer className="flex max-w-[760px] flex-col gap-8">
        <aside aria-label="About VaultKit" className="flex flex-col items-start gap-4 border border-rule bg-paper-raised p-5 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
          <p className="m-0 text-body text-ink">{blogPost.cta.body}</p>
          <Button href={siteConfig.docsUrl} variant="ink">
            {blogPost.cta.button}
          </Button>
        </aside>
        {next && (
          <nav aria-label="Next post" className="flex flex-col gap-1.5 border-t border-rule pt-6">
            <span className="font-mono text-label text-muted">{blogPost.nextLabel} →</span>
            <Link href={`/blog/${next.slug}`} className="font-serif text-title font-medium text-ink no-underline hover:underline">
              {next.title}
            </Link>
          </nav>
        )}
      </footer>
    </article>
  )
}

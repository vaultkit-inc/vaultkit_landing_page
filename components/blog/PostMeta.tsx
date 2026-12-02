import type { ReactNode } from "react"
import { blogPost } from "@/content/blog"
import { formatDate, type Post } from "@/lib/blog"
import { cn } from "@/lib/utils"

/** The mono line under a title: [date ·] author · read time · tags. */
export function PostMeta({ post, withDate, className }: { post: Post; withDate?: boolean; className?: string }) {
  const parts: ReactNode[] = [
    ...(withDate ? [<time key="date" dateTime={post.date}>{formatDate(post.date)}</time>] : []),
    post.author, blogPost.readTime(post.readMinutes), ...(post.tags.length ? [post.tags.join(", ")] : []),
    ...(post.draft ? [<span key="draft" className="text-accent">{blogPost.draftLabel}</span>] : []),
  ]
  return (
    <p className={cn("m-0 flex flex-wrap gap-x-2 gap-y-1 font-mono text-label text-muted", className)}>
      {parts.map((part, i) => (
        <span key={i}>
          {i > 0 && <span aria-hidden="true">· </span>}
          {part}
        </span>
      ))}
    </p>
  )
}

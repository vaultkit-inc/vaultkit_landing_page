import { blogPost } from "@/content/blog"
import { CodeBlock } from "@/components/ui/CodeBlock"
import { CopyButton } from "@/components/ui/CopyButton"

/** A fenced code block in a post: the shared dark CodeBlock under a bar with the language and a copy button. */
export function PostCodeBlock({ code, lang }: { code: string; lang: string }) {
  return (
    <figure className="m-0 w-full min-w-0 bg-code">
      <figcaption className="flex items-center justify-between border-b border-ink-soft">
        <span className="px-3.5 font-mono text-label text-code-comment">{lang || "text"}</span>
        <CopyButton
          text={code}
          label={blogPost.copyLabel}
          copiedLabel={blogPost.copiedLabel}
          description={lang ? `Copy the ${lang} code` : "Copy the code"}
          className="min-h-9 border-l border-ink-soft px-3.5 text-label"
        />
      </figcaption>
      <CodeBlock code={code} label={blogPost.codeLabel(lang)} className="py-3.5 text-small" />
    </figure>
  )
}

import { Fragment } from "react"
import { cn } from "@/lib/utils"

type CodeBlockProps = {
  code: string
  /** Describes the snippet for screen readers. */
  label: string
  /** Wrap long lines instead of scrolling. For prose people read or copy whole, like a prompt. */
  wrap?: boolean
  className?: string
}

/**
 * Dark, square code block. Lines keep their layout and scroll sideways inside
 * the block on narrow screens; it is focusable so the keyboard can scroll it.
 * Lines starting with "#" render as comments. Wrapped blocks may break a URL
 * after a "/" (a <wbr>, so copied text stays intact).
 */
/** "a/b/c" → a/<wbr>b/<wbr>c, so a long URL wraps at a path boundary rather than mid-word. */
function withSlashBreaks(line: string) {
  const parts = line.split(/(?<=\/)(?!\/)/)
  return parts.map((part, i) => (
    <Fragment key={i}>
      {part}
      {i < parts.length - 1 && <wbr />}
    </Fragment>
  ))
}

export function CodeBlock({ code, label, wrap, className }: CodeBlockProps) {
  return (
    <pre
      role="region"
      aria-label={label}
      tabIndex={0}
      className={cn(
        "m-0 overflow-x-auto bg-code px-3.5 py-3 font-mono text-snippet text-code-text",
        wrap && "wrap-anywhere whitespace-pre-wrap",
        className,
      )}
    >
      <code>
        {code.split("\n").map((line, i) => (
          <span key={i} className={cn("block", line.startsWith("#") && "text-code-comment")}>
            {line ? (wrap ? withSlashBreaks(line) : line) : " "}
          </span>
        ))}
      </code>
    </pre>
  )
}

"use client"

import { useEffect, useState } from "react"
import { cn } from "@/lib/utils"

type CopyButtonProps = {
  text: string
  label: string
  copiedLabel: string
  /** What is copied, for screen readers: "Copy the setup prompt". */
  description: string
  className?: string
}

/** Copies `text` to the clipboard and says so for two seconds. Server-rendered as a plain button. */
export function CopyButton({ text, label, copiedLabel, description, className }: CopyButtonProps) {
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(false), 2000)
    return () => clearTimeout(timer)
  }, [copied])

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
    } catch {
      // Clipboard blocked (no permission, insecure context): the text is still on the page to select.
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      aria-label={description}
      className={cn(
        "inline-flex min-h-12 shrink-0 cursor-pointer items-center justify-center bg-ink px-[18px] font-mono text-small text-paper transition-colors hover:bg-ink-soft",
        className,
      )}
    >
      <span aria-live="polite">{copied ? copiedLabel : label}</span>
    </button>
  )
}

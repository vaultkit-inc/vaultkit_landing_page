import type { SpecRow } from "@/content/landing"
import { cn } from "@/lib/utils"

/** The hero's term/value spec sheet. Values wrap rather than overflow on narrow screens; a step smaller on phones so each value keeps to one line. */
export function SpecTable({ rows, label, className }: { rows: SpecRow[]; label: string; className?: string }) {
  return (
    <dl
      aria-label={label}
      className={cn(
        "m-0 grid min-w-0 grid-cols-[80px_minmax(0,1fr)] content-start gap-x-3 gap-y-3.5 font-mono text-label sm:grid-cols-[120px_minmax(0,1fr)] sm:gap-x-4 sm:text-spec",
        className,
      )}
    >
      {rows.map((row) => (
        <div key={row.term} className="contents">
          <dt className="text-muted">{row.term}</dt>
          <dd className="m-0 break-words">{row.value}</dd>
        </div>
      ))}
    </dl>
  )
}

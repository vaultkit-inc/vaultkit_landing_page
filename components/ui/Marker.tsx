import { cn } from "@/lib/utils"

/** The mono "§n · TITLE" label above each section heading. */
export function Marker({ children, className }: { children: string; className?: string }) {
  return <p className={cn("m-0 font-mono text-label font-medium text-accent uppercase", className)}>{children}</p>
}

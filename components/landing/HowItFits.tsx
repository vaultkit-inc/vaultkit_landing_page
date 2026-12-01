import { howItFits, type Step } from "@/content/landing"
import { resolveLinks } from "@/lib/links"
import { cn } from "@/lib/utils"
import { CodeBlock } from "@/components/ui/CodeBlock"
import { gutter } from "@/components/ui/Frame"
import { SectionHeading } from "@/components/ui/SectionHeading"

/**
 * One step: what and why on the left, the command or config on the right
 * (stacked below lg). A row rather than a column of three cards, so the code
 * has room at a readable mono size without scrolling sideways on desktop.
 */
function StepCard({ step }: { step: Step }) {
  return (
    <li className="grid min-w-0 gap-x-10 gap-y-3 p-[22px] sm:p-7 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <div className="flex min-w-0 flex-col gap-2.5">
        <span aria-hidden="true" className="font-mono text-label font-medium text-muted">
          {step.n}
        </span>
        <h3 className="m-0 text-lead font-semibold">
          <span className="sr-only">Step {Number(step.n)}: </span>
          {step.title}
        </h3>
        <p className="m-0 text-small text-ink-soft">{step.note}</p>
      </div>
      <div className="flex min-w-0 flex-col gap-2.5 lg:pt-[30px]">
        <CodeBlock code={step.code} label={step.codeLabel} wrap={Boolean(step.alternatives)} />
        {step.alternatives && (
          <>
            <p className="m-0 mt-2 text-small text-ink-soft">{step.alternatives.note}</p>
            <CodeBlock code={step.alternatives.code} label={step.alternatives.codeLabel} />
            <p className="m-0 flex flex-wrap gap-x-[18px] gap-y-2 font-mono text-label text-muted">
              <span>docs:</span>
              {resolveLinks(step.alternatives.links).map((link) => (
                <a key={link.label} href={link.href} className="text-ink no-underline hover:underline">
                  {link.label}
                </a>
              ))}
            </p>
          </>
        )}
      </div>
    </li>
  )
}

/** §3: three steps, each with the command or config it takes. */
export function HowItFits() {
  const { id, steps } = howItFits
  return (
    <section id={id} aria-labelledby={`${id}-heading`} className={cn("flex scroll-mt-4 flex-col gap-7 border-b border-rule py-section-sm sm:py-section", gutter)}>
      <SectionHeading id={id} marker={howItFits.marker} className="max-w-[640px]">
        {howItFits.heading}
      </SectionHeading>
      <ol className="m-0 grid list-none divide-y divide-rule border border-rule p-0">
        {steps.map((step) => (
          <StepCard key={step.n} step={step} />
        ))}
      </ol>
    </section>
  )
}

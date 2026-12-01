import { agentSetup, agentSetupPrompt } from "@/content/landing"
import { siteConfig } from "@/lib/config"
import { cn } from "@/lib/utils"
import { CodeBlock } from "@/components/ui/CodeBlock"
import { CopyButton } from "@/components/ui/CopyButton"
import { gutter } from "@/components/ui/Frame"
import { SectionHeading } from "@/components/ui/SectionHeading"

/** §1: the one line that sets VaultKit up through a coding agent. First thing after the hero. */
export function AgentSetup() {
  const { id } = agentSetup
  return (
    <section id={id} aria-labelledby={`${id}-heading`} className={cn("flex scroll-mt-4 flex-col gap-5 border-b border-rule bg-paper-raised py-12 sm:py-14", gutter)}>
      <SectionHeading id={id} marker={agentSetup.marker}>
        {agentSetup.heading}
      </SectionHeading>
      <div className="flex max-w-[880px] flex-col sm:flex-row">
        <CodeBlock code={agentSetupPrompt} label={agentSetup.codeLabel} wrap className="flex min-h-12 flex-1 items-center py-3.5" />
        <CopyButton
          text={agentSetupPrompt}
          label={agentSetup.copyLabel}
          copiedLabel={agentSetup.copiedLabel}
          description="Copy the setup prompt"
          className="border-t border-ink-soft sm:border-t-0 sm:border-l"
        />
      </div>
      <p className="m-0 max-w-[720px] text-small text-ink-soft">{agentSetup.note}</p>
      <p className="m-0 flex flex-wrap gap-x-[18px] gap-y-2 font-mono text-label text-muted">
        <span>{agentSetup.versions}</span>
        <a href={siteConfig.agentSetupUrl} className="text-ink no-underline hover:underline">
          {agentSetup.guideLabel}
        </a>
      </p>
    </section>
  )
}

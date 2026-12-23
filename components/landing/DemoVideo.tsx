import { demoVideo } from "@/content/landing"
import { cn } from "@/lib/utils"
import { gutter } from "@/components/ui/Frame"
import { SectionHeading } from "@/components/ui/SectionHeading"

/** The product demo, right after the hero. Never autoplays; only its metadata and poster load with the page. */
export function DemoVideo() {
  const { id } = demoVideo
  return (
    <section id={id} aria-labelledby={`${id}-heading`} className={cn("flex scroll-mt-4 flex-col gap-7 border-b border-rule py-section-sm sm:py-section", gutter)}>
      <div className="flex flex-col gap-3.5">
        <SectionHeading id={id} marker={demoVideo.marker}>
          {demoVideo.heading}
        </SectionHeading>
        <p className="m-0 text-body text-muted">{demoVideo.body}</p>
      </div>
      <video
        src={demoVideo.src}
        poster={demoVideo.poster}
        width={1920}
        height={1080}
        controls
        playsInline
        muted
        preload="metadata"
        aria-label={demoVideo.label}
        className="block aspect-video h-auto w-full border border-rule-strong bg-code"
      />
    </section>
  )
}

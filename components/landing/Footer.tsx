import { blogNavLink } from "@/content/blog"
import { footer } from "@/content/landing"
import { hasVisiblePosts } from "@/lib/blog"
import { siteConfig } from "@/lib/config"
import { resolveLinks } from "@/lib/links"
import { cn } from "@/lib/utils"
import { gutter } from "@/components/ui/Frame"

const link = "text-ink no-underline hover:underline"

export function Footer() {
  const { contactEmail } = siteConfig
  const links = [...footer.links, ...(hasVisiblePosts() ? [blogNavLink] : [])]
  return (
    <footer className={cn("flex flex-wrap justify-between gap-5 pt-5 pb-10 font-mono text-label text-muted", gutter)}>
      <p className="m-0 basis-full">
        {footer.license.lead}{" "}
        <a href={footer.license.cli.href} className={link}>
          {footer.license.cli.label}
        </a>{" "}
        {footer.license.and}{" "}
        <a href={footer.license.sdk.href} className={link}>
          {footer.license.sdk.label}
        </a>{" "}
        {footer.license.rest}
      </p>
      <p className="m-0">
        {footer.brand}
        {contactEmail && (
          <>
            {" · "}
            <a href={`mailto:${contactEmail}`} className={link}>
              {contactEmail}
            </a>
          </>
        )}
      </p>
      <nav aria-label="Footer" className="flex flex-wrap gap-x-[18px] gap-y-2">
        {resolveLinks(links).map((item) => (
          <a key={item.label} href={item.href} className={link}>
            {item.label}
          </a>
        ))}
      </nav>
    </footer>
  )
}

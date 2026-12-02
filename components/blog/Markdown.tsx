import { Fragment, type ReactNode } from "react"
import { Lexer, type Token, type Tokens } from "marked"
import { siteConfig } from "@/lib/config"
import { blogPost } from "@/content/blog"
import { cn } from "@/lib/utils"
import { PostCodeBlock } from "./PostCodeBlock"

/**
 * Renders a post's Markdown as React on the server. marked only tokenizes; the
 * elements come from here, so posts get the site's own type and the shared
 * code block, and raw HTML in a post is shown as text, never injected.
 */
export function Markdown({ source }: { source: string }) {
  return <>{blocks(Lexer.lex(source, { gfm: true }))}</>
}

/** "Option 1: a read replica" → "option-1-a-read-replica", for #anchors on headings. */
export function slugify(text: string) {
  return text
    .toLowerCase()
    .replace(/<[^>]+>/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
}

const siteHosts = new Set(["www.vaultkit.io", "vaultkit.io"])

/**
 * An absolute http(s) link to any host but www.vaultkit.io or vaultkit.io.
 * Relative links, #anchors and mailto: stay in the same tab. docs.vaultkit.io
 * is a different host, so it counts as external.
 */
export function isExternal(href: string) {
  try {
    const url = new URL(href, siteConfig.siteUrl)
    return (url.protocol === "http:" || url.protocol === "https:") && !siteHosts.has(url.hostname)
  } catch {
    return false
  }
}

const prose = "m-0 max-w-[70ch] text-body text-ink"
const link = "text-ink underline decoration-accent underline-offset-2 hover:text-accent-strong"

function blocks(tokens: Token[]): ReactNode[] {
  return tokens.map((token, i) => <Fragment key={i}>{block(token)}</Fragment>)
}

function block(token: Token): ReactNode {
  switch (token.type) {
    case "space":
      return null
    case "heading": {
      const t = token as Tokens.Heading
      const id = slugify(t.text)
      const children = inline(t.tokens)
      if (t.depth <= 2) {
        return (
          <h2 id={id} className="m-0 mt-6 max-w-[70ch] scroll-mt-4 font-serif text-title font-medium text-balance sm:text-heading-sm">
            {children}
          </h2>
        )
      }
      if (t.depth === 3) {
        return (
          <h3 id={id} className="m-0 mt-2 max-w-[70ch] scroll-mt-4 font-serif text-lead font-medium">
            {children}
          </h3>
        )
      }
      return <h4 className="m-0 max-w-[70ch] font-sans text-body font-semibold">{children}</h4>
    }
    case "paragraph":
      return <p className={prose}>{inline((token as Tokens.Paragraph).tokens)}</p>
    case "text": {
      const t = token as Tokens.Text
      return <p className={prose}>{t.tokens ? inline(t.tokens) : t.text}</p>
    }
    case "code": {
      const t = token as Tokens.Code
      return <PostCodeBlock code={t.text} lang={(t.lang ?? "").split(/\s/)[0]} />
    }
    case "blockquote":
      return (
        <blockquote className="m-0 flex max-w-[70ch] flex-col gap-4 border-l-2 border-accent pl-4 text-ink-soft">
          {blocks((token as Tokens.Blockquote).tokens)}
        </blockquote>
      )
    case "list": {
      const t = token as Tokens.List
      const Tag = t.ordered ? "ol" : "ul"
      return (
        <Tag
          start={t.ordered && t.start !== "" && t.start !== 1 ? Number(t.start) : undefined}
          className={cn("m-0 flex max-w-[70ch] flex-col gap-1.5 pl-6 text-body text-ink", t.ordered ? "list-decimal" : "list-disc", "marker:text-muted")}
        >
          {t.items.map((item, i) => (
            <li key={i} className="pl-1">
              {listItem(item)}
            </li>
          ))}
        </Tag>
      )
    }
    case "table":
      return <Table token={token as Tokens.Table} />
    case "hr":
      return <hr className="m-0 w-full border-0 border-t border-rule" />
    case "html":
      // Raw HTML stays text: posts are Markdown only.
      return <p className={prose}>{(token as Tokens.HTML).text}</p>
    default:
      return "raw" in token ? <p className={prose}>{token.raw}</p> : null
  }
}

/** Tight list items hold text tokens; loose ones hold paragraphs. Either way, no extra margins. */
function listItem(item: Tokens.ListItem): ReactNode {
  return item.tokens.map((t, i) => {
    if (t.type === "text") {
      const text = t as Tokens.Text
      return <Fragment key={i}>{text.tokens ? inline(text.tokens) : text.text}</Fragment>
    }
    if (t.type === "paragraph") {
      return (
        <p key={i} className="m-0">
          {inline((t as Tokens.Paragraph).tokens)}
        </p>
      )
    }
    return <Fragment key={i}>{block(t)}</Fragment>
  })
}

function Table({ token }: { token: Tokens.Table }) {
  const align = (a: Tokens.TableCell["align"]) => (a === "center" ? "text-center" : a === "right" ? "text-right" : "text-left")
  const cell = "border border-rule px-3 py-2 align-top"
  return (
    // Wide tables scroll inside this box so the page itself never scrolls sideways.
    <div role="region" aria-label="Table" tabIndex={0} className="w-full overflow-x-auto">
      <table className="w-full min-w-[560px] border-collapse bg-paper-raised text-small text-ink">
        <thead>
          <tr>
            {token.header.map((h, i) => (
              <th key={i} scope="col" className={cn(cell, align(h.align), "font-mono text-label font-medium text-muted uppercase")}>
                {inline(h.tokens)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {token.rows.map((row, r) => (
            <tr key={r}>
              {row.map((c, i) => (
                <td key={i} className={cn(cell, align(c.align))}>
                  {inline(c.tokens)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function inline(tokens: Token[] | undefined): ReactNode[] {
  if (!tokens) return []
  return tokens.map((token, i) => <Fragment key={i}>{inlineToken(token)}</Fragment>)
}

function inlineToken(token: Token): ReactNode {
  switch (token.type) {
    case "text": {
      const t = token as Tokens.Text
      return t.tokens ? inline(t.tokens) : t.text
    }
    case "escape":
      return (token as Tokens.Escape).text
    case "strong":
      return <strong className="font-semibold">{inline((token as Tokens.Strong).tokens)}</strong>
    case "em":
      return <em>{inline((token as Tokens.Em).tokens)}</em>
    case "del":
      return <del>{inline((token as Tokens.Del).tokens)}</del>
    case "codespan":
      return <code className="bg-rule/60 px-1 py-px font-mono text-[0.875em] text-ink">{(token as Tokens.Codespan).text}</code>
    case "br":
      return <br />
    case "link": {
      const t = token as Tokens.Link
      const external = isExternal(t.href)
      return (
        <a
          href={t.href}
          title={t.title ?? undefined}
          className={link}
          {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        >
          {inline(t.tokens)}
          {external && (
            <>
              {/* inline-block so the link underline doesn't run under the arrow */}
              <span aria-hidden="true" className="ml-0.5 inline-block text-muted no-underline">
                ↗
              </span>
              <span className="sr-only"> {blogPost.newTabLabel}</span>
            </>
          )}
        </a>
      )
    }
    case "image": {
      const t = token as Tokens.Image
      // eslint-disable-next-line @next/next/no-img-element -- static Markdown images; no loader needed
      return <img src={t.href} alt={t.text} title={t.title ?? undefined} className="h-auto max-w-full border border-rule" loading="lazy" />
    }
    case "html":
      return (token as Tokens.HTML).text
    default:
      return "raw" in token ? token.raw : null
  }
}


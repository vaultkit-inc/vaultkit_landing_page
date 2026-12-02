/**
 * Copy for the blog pages. Posts themselves are Markdown in content/blog/.
 */
import { meta, type NavLink } from "./landing"

/** Added to the header and footer nav only while at least one post is published. */
export const blogNavLink = { label: "blog", href: "/blog" } satisfies NavLink

export const blogIndex = {
  marker: "§ Blog",
  heading: "Notes on agents and data access",
  lead: "What we've learned letting AI agents query production data.",
  /** <title> and meta description for /blog. */
  title: "Blog · VaultKit",
  description: "Notes from VaultKit on giving AI agents safe, audited access to production databases.",
}

export const blogPost = {
  marker: "§ Blog",
  backLabel: "← all posts",
  draftLabel: "draft · not published",
  readTime: (minutes: number) => `${minutes} min read`,
  codeLabel: (lang: string) => (lang ? `${lang} code` : "Code"),
  copyLabel: "copy",
  copiedLabel: "copied",
  cta: {
    body: "VaultKit decides each agent query before it runs: allow, mask, require a person's approval, or deny.",
    button: "Read the docs",
  },
  nextLabel: "Next post",
  /** Screen-reader text after an external link in a post body; sighted readers see "↗". */
  newTabLabel: "(opens in a new tab)",
}

export const rss = {
  title: "VaultKit blog",
  description: blogIndex.description,
}

/** Blog pages share the site's OG and Twitter cards (app/opengraph-image.tsx, app/twitter-image.tsx). */
export const shareImages = {
  openGraph: [{ url: "/opengraph-image", width: 1200, height: 630, alt: meta.ogAlt }],
  twitter: [{ url: "/twitter-image", width: 1200, height: 630, alt: meta.ogAlt }],
}

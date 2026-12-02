/**
 * Blog posts: Markdown files in content/blog/<slug>.md, read from disk at build
 * time. Every blog route is static, so this only ever runs during `next build`
 * (or `next dev`), never per request.
 *
 * Drafts (frontmatter `draft: true`) are left out of everything: no page, no
 * index entry, no sitemap or RSS entry, and they don't count towards showing
 * the "blog" nav link. Set SHOW_DRAFTS=1 to preview them locally; the sitemap
 * and RSS feed leave them out even then.
 */
import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"

export type Post = {
  slug: string
  title: string
  description: string
  /** YYYY-MM-DD */
  date: string
  author: string
  tags: string[]
  draft: boolean
  /** Markdown, without the frontmatter. */
  body: string
  readMinutes: number
}

const postsDir = join(process.cwd(), "content/blog")

/** Words per minute for the read-time estimate. */
const WORDS_PER_MINUTE = 220

export function showDrafts() {
  return process.env.SHOW_DRAFTS === "1" || process.env.SHOW_DRAFTS === "true"
}

/** Every post on disk, drafts included, newest first. */
export function allPosts(): Post[] {
  let files: string[]
  try {
    files = readdirSync(postsDir).filter((f) => f.endsWith(".md"))
  } catch {
    return []
  }
  return files
    .map((file) => parsePost(file.replace(/\.md$/, ""), readFileSync(join(postsDir, file), "utf8")))
    .sort((a, b) => (a.date === b.date ? a.slug.localeCompare(b.slug) : b.date.localeCompare(a.date)))
}

/** Posts that are live: what the sitemap, RSS feed and nav link go by. */
export function publishedPosts(): Post[] {
  return allPosts().filter((p) => !p.draft)
}

/** Posts that get a page and an index entry: published ones, plus drafts when SHOW_DRAFTS is set. */
export function visiblePosts(): Post[] {
  return showDrafts() ? allPosts() : publishedPosts()
}

export function hasVisiblePosts() {
  return visiblePosts().length > 0
}

export function readMinutes(markdown: string) {
  const words = markdown.split(/\s+/).filter(Boolean).length
  return Math.max(1, Math.ceil(words / WORDS_PER_MINUTE))
}

/** "2026-12-02" → "2 Dec 2026". Parsed as UTC so the day never shifts with the build machine's zone. */
export function formatDate(date: string) {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })
}

export function parsePost(slug: string, source: string): Post {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(source)
  if (!match) throw new Error(`content/blog/${slug}.md: missing the --- frontmatter --- block`)
  const fm = parseFrontmatter(match[1], slug)
  const body = match[2].trim()

  const need = (key: string) => {
    const value = fm[key]
    if (typeof value !== "string" || !value) throw new Error(`content/blog/${slug}.md: frontmatter needs "${key}"`)
    return value
  }
  const date = need("date")
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error(`content/blog/${slug}.md: date must be YYYY-MM-DD, got "${date}"`)
  const tags = fm.tags ?? []
  if (!Array.isArray(tags)) throw new Error(`content/blog/${slug}.md: tags must be a list, like [postgres, agents]`)
  if (typeof fm.draft !== "boolean") throw new Error(`content/blog/${slug}.md: frontmatter needs "draft: true" or "draft: false"`)

  return {
    slug,
    title: need("title"),
    description: need("description"),
    date,
    author: need("author"),
    tags,
    draft: fm.draft,
    body,
    readMinutes: readMinutes(body),
  }
}

type FrontmatterValue = string | boolean | string[]

/**
 * The small subset of YAML the frontmatter uses: `key: value` lines, quoted or
 * bare strings, true/false, and lists as `[a, b]` or as `- item` lines.
 */
export function parseFrontmatter(text: string, slug = "post"): Record<string, FrontmatterValue> {
  const out: Record<string, FrontmatterValue> = {}
  let listKey: string | null = null
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/\s+$/, "")
    if (!line.trim() || line.trim().startsWith("#")) continue
    const item = /^\s+-\s+(.*)$/.exec(line) ?? /^-\s+(.*)$/.exec(line)
    if (item && listKey) {
      ;(out[listKey] as string[]).push(unquote(item[1]))
      continue
    }
    const pair = /^([A-Za-z_][\w-]*):\s*(.*)$/.exec(line)
    if (!pair) throw new Error(`content/blog/${slug}.md: can't read frontmatter line "${line}"`)
    const [, key, value] = pair
    listKey = null
    if (value === "") {
      out[key] = []
      listKey = key
    } else if (value.startsWith("[") && value.endsWith("]")) {
      out[key] = value
        .slice(1, -1)
        .split(",")
        .map((s) => unquote(s.trim()))
        .filter(Boolean)
    } else if (value === "true" || value === "false") {
      out[key] = value === "true"
    } else {
      out[key] = unquote(value)
    }
  }
  return out
}

function unquote(value: string) {
  const v = value.trim()
  if (v.length >= 2 && ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'")))) {
    return v.slice(1, -1).replace(/\\"/g, '"')
  }
  return v
}

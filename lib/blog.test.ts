import { describe, expect, it } from "vitest"
import { formatDate, parseFrontmatter, parsePost, readMinutes } from "./blog"

const post = (frontmatter: string, body = "Hello.") => `---\n${frontmatter}\n---\n\n${body}\n`

const valid = [
  'title: "A title: with a colon"',
  "description: Short and plain",
  "date: 2026-12-02",
  "author: Someone",
  "tags: [postgres, ai-agents]",
  "draft: false",
].join("\n")

describe("parseFrontmatter", () => {
  it("reads strings, booleans and both list styles", () => {
    expect(parseFrontmatter('a: "x: y"\nb: true\nc: [one, "two"]\nd:\n  - three\n  - four')).toEqual({
      a: "x: y",
      b: true,
      c: ["one", "two"],
      d: ["three", "four"],
    })
  })

  it("fails loudly on a line it can't read", () => {
    expect(() => parseFrontmatter("not a pair")).toThrow(/can't read/)
  })
})

describe("parsePost", () => {
  it("returns the post with its body and read time", () => {
    const p = parsePost("hello", post(valid, "## Heading\n\nSome words."))
    expect(p).toMatchObject({ slug: "hello", title: "A title: with a colon", draft: false, tags: ["postgres", "ai-agents"], readMinutes: 1 })
    expect(p.body).toBe("## Heading\n\nSome words.")
  })

  it("requires draft to be set explicitly", () => {
    expect(() => parsePost("x", post(valid.replace("draft: false", "")))).toThrow(/draft/)
  })

  it("requires a YYYY-MM-DD date", () => {
    expect(() => parsePost("x", post(valid.replace("2026-12-02", "Dec 2")))).toThrow(/YYYY-MM-DD/)
  })
})

describe("readMinutes", () => {
  it("rounds up and is never zero", () => {
    expect(readMinutes("")).toBe(1)
    expect(readMinutes(Array(221).fill("word").join(" "))).toBe(2)
  })
})

describe("formatDate", () => {
  it("formats in UTC so the day never shifts", () => {
    expect(formatDate("2026-12-02")).toBe("2 Dec 2026")
  })
})

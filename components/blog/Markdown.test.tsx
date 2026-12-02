import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { Markdown, isExternal } from "./Markdown"

describe("isExternal", () => {
  it("is true only for http(s) links to other hosts", () => {
    expect(isExternal("https://www.postgresql.org/docs/")).toBe(true)
    expect(isExternal("https://docs.vaultkit.io/cli.html")).toBe(true)
    expect(isExternal("http://github.com/x")).toBe(true)
    expect(isExternal("https://www.vaultkit.io/blog")).toBe(false)
    expect(isExternal("https://vaultkit.io/")).toBe(false)
    expect(isExternal("/blog/other-post")).toBe(false)
    expect(isExternal("#option-1")).toBe(false)
    expect(isExternal("mailto:founders@vaultkit.io")).toBe(false)
  })
})

describe("Markdown links", () => {
  it("opens external links in a new tab with a hidden arrow and screen-reader text", () => {
    render(<Markdown source="See [Postgres](https://www.postgresql.org/docs/) and [the blog](/blog)." />)
    const ext = screen.getByRole("link", { name: "Postgres (opens in a new tab)" })
    expect(ext).toHaveAttribute("target", "_blank")
    expect(ext).toHaveAttribute("rel", "noopener noreferrer")
    expect(ext.querySelector('[aria-hidden="true"]')).toHaveTextContent("↗")

    const internal = screen.getByRole("link", { name: "the blog" })
    expect(internal).not.toHaveAttribute("target")
    expect(internal).not.toHaveAttribute("rel")
  })
})

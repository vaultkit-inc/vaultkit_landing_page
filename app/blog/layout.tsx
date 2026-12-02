import type { ReactNode } from "react"
import { Footer } from "@/components/landing/Footer"
import { Header } from "@/components/landing/Header"
import { Frame } from "@/components/ui/Frame"

/** The landing page's frame, header and footer around every blog page. */
export default function BlogLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:bg-ink focus:px-4 focus:py-2 focus:text-paper">
        Skip to content
      </a>
      <Frame>
        <Header onLanding={false} />
        <main id="main" className="border-b border-rule">
          {children}
        </main>
        <Footer />
      </Frame>
    </>
  )
}

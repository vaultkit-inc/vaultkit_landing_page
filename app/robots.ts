import type { MetadataRoute } from "next"
import { siteConfig } from "@/lib/config"

export const dynamic = "force-static"

/** Everything is crawlable; this only points crawlers at the sitemap. */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/" }, sitemap: `${siteConfig.siteUrl}/sitemap.xml` }
}

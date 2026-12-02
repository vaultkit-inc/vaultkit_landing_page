# vaultkit.io

The VaultKit landing page. Next.js (App Router), TypeScript and Tailwind CSS v4.
The page is prerendered to static HTML at build time; only the design partner
CTAs and dialog hydrate. Deployed on Vercel.

## Develop

```bash
npm install
cp .env.example .env.local   # then fill in the values you need
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm run build` | Production build (prerenders `/`, the blog, the sitemap, robots.txt, the RSS feed, the OG image and the Twitter image) |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Vitest component and route tests |
| `npm run icons` | Regenerates the favicon and touch icon from `docs/redesign/logo/` |

## Where things live

- `content/` — all copy. Edit text here, not in components.
- `lib/config.ts` — external links from env. An unset link hides its CTA.
- `app/tokens.css` — design tokens (colors, fonts, type scale, spacing) for direction B. Tailwind turns them into utilities and plain `--color-*` / `--text-*` CSS variables. Spec: `docs/design/landing-direction-b/`.
- `components/ui/` — primitives: Button, Frame, Marker, SectionHeading, CodeBlock, Logo, Field.
- `content/blog/` — blog posts, one Markdown file per post. See [Blog](#blog).
- `components/landing/` — page sections (Header, Hero, DecisionTable, RoleVsGrant, HowItFits, PartnerSection, Footer) and the design partner dialog.
- `app/api/design-partner/route.ts` — validates and stores design partner leads.

## Blog

Posts live in `content/blog/<slug>.md` and are served at `/blog/<slug>`. Every
blog page is prerendered to static HTML at build time. Each post needs this
frontmatter:

```markdown
---
title: "How to give AI agents access to your production database"
description: "One or two sentences. Used on the index, as the meta description and in the RSS feed."
date: 2026-12-02        # YYYY-MM-DD; the index is newest first
author: Your Name
tags: [postgres, ai-agents]
draft: true             # true or false, required
---

## First section

Body in Markdown: paragraphs, ## and ### headings, lists, tables, `inline code`,
links and fenced code blocks (```sql … ```), which get a language label and a copy button.
```

Read time is worked out from the word count.

**Drafts.** A post with `draft: true` is not built, not on `/blog`, not in the
sitemap or the RSS feed, and doesn't count towards the "blog" link in the header
and footer. That link (and `/blog` itself) only appears once at least one post
is published.

**Preview drafts locally.** Run with `SHOW_DRAFTS=1`; drafts then get pages, show
on `/blog` with a "draft · not published" label and carry `noindex`. The sitemap
and RSS feed still leave them out.

```bash
SHOW_DRAFTS=1 npm run dev
```

Then open http://localhost:3000/blog. Don't set `SHOW_DRAFTS` on Vercel.

**Publish a post.** Set `draft: false` (and update `date` to the publish day),
run `npm run build` to check it builds, then open a PR. Once merged, Vercel
deploys it, and the post appears on `/blog`, in `/sitemap.xml` and in
`/blog/rss.xml`.

## Design partner leads

Submissions go to the Agent Readiness Index Supabase project, table `ari_leads`,
with `source = 'design_partner'`. The route uses the service-role key on the
server only (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`). The table's schema
lives in `vaultkit-inc/aai-readiness` under `supabase/migrations/`.

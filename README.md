# Kebetube 🇸🇳

Mobile-first web app for Senegalese trending videos — **with the cultural context** that makes them make sense.

> Status: **v0.1 base** — fully static, mock data, no backend. The goal of this version is a clean,
> working skeleton to iterate on, not a launch.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
```

| Script              | What it does                           |
| ------------------- | -------------------------------------- |
| `npm run dev`       | Dev server with hot reload             |
| `npm run build`     | Production build (all pages prerendered) |
| `npm start`         | Serve the production build             |
| `npm run lint`      | ESLint (Next.js core-web-vitals + TS)  |
| `npm run typecheck` | `tsc --noEmit`                         |

Requires Node ≥ 20.9.

## Stack

Next.js 16 (App Router) · React 19 · TypeScript 5 · Tailwind CSS 4 · local JSON data.

## Routes

| Route                    | Purpose                                                  |
| ------------------------ | -------------------------------------------------------- |
| `/`                      | Landing page + beta email capture                        |
| `/app`                   | Feed, filterable by category                             |
| `/app/video/[id]`        | Player, cultural context, reactions, "watch next"        |
| `/app/collections`       | Curated collections                                      |
| `/app/collections/[id]`  | Videos of one collection (curated order preserved)       |
| `/app/creators`          | Creators, derived from the video catalogue               |
| `/app/profile`           | Placeholder until accounts exist                         |
| `/privacy`, `/terms`     | Legal placeholders                                       |

## Structure

```
src/
  app/          routes (server components by default)
  components/   UI; only FeedFilters, VideoPlayer, BottomNav and the landing page are client components
  lib/data.ts   ← the ONLY place that reads data
  data/         mock JSON (12 videos, 6 collections)
  types/        domain types: Video, Collection, Creator
```

## Key decisions

- **One data access layer (`src/lib/data.ts`).** Pages never import JSON directly. The functions are
  already `async`, so moving to an API/DB (Supabase, a CMS, a scraper pipeline…) only touches this
  file. This is the main seam for the next phase.
- **Static by default.** Video and collection pages use `generateStaticParams`, so the whole app is
  prerendered: fast on mobile networks, free to host. Revisit once content is dynamic (ISR).
- **Click-to-load player.** `VideoPlayer` shows the thumbnail and loads the YouTube iframe
  (`youtube-nocookie`) only on tap — saves data and avoids third-party cookies until the user opts in.
  Videos without an `embedId` show "Video source coming soon". The previous mock data pointed every
  video at the same placeholder YouTube ID; those IDs were removed rather than shipping a fake player.
- **Category is a typed field**, not a text match on titles. Filters are derived from the categories
  actually present in the data, and an empty result shows an empty state (no silent fallback).

## Known limitations

- Thumbnails come from `picsum.photos` (random placeholders).
- `publishedAt`, `views`, `likes` are display strings, not real numbers/dates.
- UI copy is English only; the FR/WO language button and search are not wired yet.
- Beta signup stores the email in `localStorage` only — **no one receives it**.

## Next steps (suggested order)

1. **Real content source** — decide where videos come from (manual curation in a CMS vs. ingestion from
   YouTube/TikTok APIs). Implement it behind `lib/data.ts`; add real `embedId`s and thumbnails.
2. **Beta signup endpoint** — server action + storage (or a form service), so the landing page collects emails for real.
3. **i18n FR / Wolof** — the audience's languages; context bullets are the content that most needs translating.
4. **Search** over titles, creators and context labels.
5. **Accounts** — saved videos and history (unlocks `/app/profile`).
6. **Tests + CI** — Playwright smoke tests on the main routes, lint/typecheck/build on every PR.

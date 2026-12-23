# Personal website

Personal landing page for [Clément Duvivier](https://www.clementduvivier.com).

## Frameworks & tooling

- [Next.js](https://nextjs.org/) 16 (App Router, Turbopack in dev)
- [React](https://react.dev/) 19
- [TypeScript](https://www.typescriptlang.org/) 6
- [Tailwind CSS](https://tailwindcss.com/) 4
- [ESLint](https://eslint.org/) 9 with `eslint-config-next`
- [pnpm](https://pnpm.io/) 10

## Packages

**Dependencies**

- `next` — React framework and routing
- `react` / `react-dom` — UI runtime
- `@vercel/analytics` — page views on Vercel
- `@vercel/speed-insights` — Web Vitals on Vercel

**Dev dependencies**

- `tailwindcss`, `@tailwindcss/postcss`, `postcss` — styling
- `typescript`, `@types/node`, `@types/react`, `@types/react-dom` — types
- `eslint`, `eslint-config-next` — linting
- `sharp` — preparing the weekly backgrounds

## Weekly background

The home page shows one photo or video per week, set in `lib/backgrounds/shots.json`. Each shot first appears on its `from` Monday (Paris time); with nothing newer, the set starts over, one shot per week. With no shots, the page keeps its plain background.

```bash
pnpm background photo.jpg                     # next free week
pnpm background clip.mov --from 2027-01-04    # a given week
pnpm background photo.jpg --focus "50% 30%"   # what to keep in view when cropped
```

The script resizes the file, removes its metadata (location included) and picks a starting text colour. In the browser, `AdaptiveInk` then turns each word black or white depending on what is behind it, following the video. Videos need `ffmpeg`: they lose their sound, are capped at 60 s, and their end fades into their start so they loop smoothly.

Outside production, buttons at the bottom of the page switch between shots. Shots marked `test` never show in production.

## Hosting

Deployed on [Vercel](https://vercel.com/).

## Find me on

- [Website](https://www.clementduvivier.com)
- [LinkedIn](https://linkedin.com/in/clementduvivier)

---

© 2026 Clément Duvivier. All rights reserved.

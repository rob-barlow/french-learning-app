# Verbes — French verb flashcards

A small, dependency-free browser app for practising the most common French verbs.
Quiz yourself on meanings (FR→EN or EN→FR) or on conjugations (présent, imparfait,
passé composé, futur simple) across the top 100 / 500 / 1000 verbs. Progress is
stored in `localStorage`.

Built with plain JavaScript and [Vite](https://vite.dev/).

## Getting started

```bash
npm install
npm run dev       # Vite dev server with hot reload (port 8788, uses .env.development)
npm run build     # production build into dist/
npm run preview   # serve the built dist/ locally
npm run dev:wrangler  # run the production build under wrangler (uses .env.production)
```

## Sign-in

Sign-in is handled by the separate [`auth`](../auth) service (Google OIDC, shared session
cookie for `*.example.com`). This app just links to it and asks it who is signed in
(`GET <auth>/me`, with credentials). The auth service URL comes from `VITE_AUTH_URL`:

- dev: `.env.development` → `http://localhost:8787` (run `npm run dev` in `../auth` too;
  this app's dev server uses port 8788)
- production: `.env.production` → set to your real `https://auth.<domain>`

If `VITE_AUTH_URL` is empty the sign-in UI is hidden.

## Project layout

```
index.html          # entry page
src/
  main.js           # app logic (quiz, grading, persistence, sign-in UI)
  style.css         # styles (light/dark)
  data/verbs.js     # verb data: rank, meaning, example, conjugations
dist/               # build output (git-ignored)
vite.config.js
```

## Data

`src/data/verbs.js` exports an array of verbs, each with `rank`, `verb`, `tier`,
`english`, `example_fr`/`example_en`, `past_participle`, `auxiliary` and
`conjugations`. Frequency ranks come from Lexique 3.83 (CC BY-SA).

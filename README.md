# Verbes — French verb flashcards

A small browser app for practising the most common French verbs.
Quiz yourself on meanings (FR→EN or EN→FR) or on conjugations (présent, imparfait,
passé composé, futur simple) across the top 100 / 500 / 1000 verbs. Progress is
stored in `localStorage`.

Built with [React](https://react.dev/) and [Vite](https://vite.dev/).

## Getting started

```bash
npm install
npm run dev       # Vite dev server with hot reload (port 8788, uses .env.development)
npm run build     # production build into dist/
npm run preview   # serve the built dist/ locally
npm test          # unit tests for the quiz logic
npm run dev:wrangler  # run the production build under wrangler (uses .env.production)
```

## Sign-in

Sign-in is handled by the separate [`auth`](../auth) service (Google OIDC, shared session
cookie for `*.robdev.uk`). This app just links to it and asks it who is signed in
(`GET <auth>/me`, with credentials). The auth service URL comes from `VITE_AUTH_URL`:

- dev: `.env.development` → `http://localhost:8787` (run `npm run dev` in `../auth` too;
  this app's dev server uses port 8788)
- production: `.env.production` → set to your real `https://auth.robdev.uk`

If `VITE_AUTH_URL` is empty the sign-in UI is hidden.

## Project layout

A small React app (plain JavaScript/JSX, no other libraries). Logic is in plain modules with
tests; components are just markup.

```
index.html            entry page (mounts #root)
src/
  main.jsx            React entry point
  App.jsx             the page: owns progress + quiz state, wires up the components
  components/         Header, AuthStatus, Settings, Stats, FlashCard, Feedback, PileOffer, PilesPanel
  hooks/
    useProgress.js    saved settings + piles (localStorage); the one place that knows where
    useQuiz.js        current card, answering, session score, "count as correct"
    useUser.js        who is signed in (asks the auth service)
  lib/                pure logic, no React: grade.js, deck.js, card.js, text.js, constants.js
  data/verbs.js       verb data: rank, meaning, example, conjugations
  style.css           styles (light/dark)
test/logic.test.js    unit tests for lib/ (npm test)
vite.config.js
```

Reading order: `App.jsx` → `hooks/useQuiz.js` → `lib/grade.js` / `lib/deck.js` → `components/`.

## Data

`src/data/verbs.js` exports an array of verbs, each with `rank`, `verb`, `tier`,
`english`, `example_fr`/`example_en`, `past_participle`, `auxiliary` and
`conjugations`. Frequency ranks come from Lexique 3.83 (CC BY-SA).

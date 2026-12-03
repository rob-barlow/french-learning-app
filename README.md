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

## Sign-in and saved progress

Two separate services do the account work; this app is just a client of both:

- [`auth`](../auth): Google sign-in. Sets a session cookie shared across the parent domain.
- [`languages-api`](../languages-api): stores each user's piles in a database.

Their URLs come from `VITE_AUTH_URL` and `VITE_API_URL` (`.env.development` for `npm run dev`,
`.env.production` for builds). If `VITE_API_URL` is empty, accounts are simply not used.

**Signed out**: progress lives in `localStorage`, exactly as before.

**Signed in**: the account is the source of truth and `localStorage` keeps a copy.
- On sign-in the account's piles are loaded. If this browser has piles the account doesn't, the
  user is asked once whether to add them (OK) or discard them (Cancel).
- Each change (answering, ticking, moving between piles, reset) is also sent to the API, in order.
  If a save fails, "Couldn't save to your account" appears; the app keeps working locally.
- If the same verb is in different piles, the account's version wins.
- Progress on a browser that last belonged to a *different* account is never offered to the new one.

All of this lives in `src/hooks/useProgress.js` (the rules are in `src/lib/sync.js`).

### Running everything locally

```bash
cd ../auth          && npm run dev     # http://localhost:8787
cd ../languages-api && npm run dev     # http://localhost:8789 (needs .dev.vars, see its README)
npm run dev                            # http://localhost:8788
```

Then sign in on `http://localhost:8788`. The cookie is set for `localhost`, so it works across ports.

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
    useProgress.js    saved settings + piles (localStorage + account sync); the one place that knows where
    useQuiz.js        current card, answering, session score, "count as correct"
    useUser.js        who is signed in (asks the auth service)
  lib/                pure logic, no React: grade.js, deck.js, card.js, text.js, sync.js, api.js, constants.js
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

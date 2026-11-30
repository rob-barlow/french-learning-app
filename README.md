# Verbes — French verb flashcards

A small, dependency-free browser app for practising the most common French verbs.
Quiz yourself on meanings (FR→EN or EN→FR) or on conjugations (présent, imparfait,
passé composé, futur simple) across the top 100 / 500 / 1000 verbs. Progress is
stored in `localStorage`.

Built with plain JavaScript and [Vite](https://vite.dev/).

## Getting started

```bash
npm install
npm run dev       # dev server with hot reload
npm run build     # production build into dist/
npm run preview   # serve the built dist/ locally
```

## Project layout

```
index.html          # entry page
src/
  main.js           # app logic (quiz, grading, persistence)
  style.css         # styles (light/dark)
  data/verbs.js     # verb data: rank, meaning, example, conjugations
dist/               # build output (git-ignored)
vite.config.js
```

## Data

`src/data/verbs.js` exports an array of verbs, each with `rank`, `verb`, `tier`,
`english`, `example_fr`/`example_en`, `past_participle`, `auxiliary` and
`conjugations`. Frequency ranks come from Lexique 3.83 (CC BY-SA).

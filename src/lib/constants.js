// Shared constants. Everything French-specific lives here and in data/verbs.js,
// which is where a future language switch would plug in.

export const PERSONS = ['je', 'tu', 'il/elle', 'nous', 'vous', 'ils/elles'];

export const TENSES = {
  present: 'présent',
  imparfait: 'imparfait',
  passe_compose: 'passé composé',
  futur_simple: 'futur simple',
};

// The piles a verb can be in. A verb with no entry in `piles` hasn't been sorted yet.
export const PILES = {
  dont: "Don't know",
  sometimes: 'Know sometimes',
  always: 'Know every time',
};

// Which language this site teaches. Sent to the API so each language's piles are kept apart.
export const LANG = 'fr';

// localStorage key. Don't change it: it holds existing users' progress.
export const STORAGE_KEY = 'frverbs.v1';

export const DEFAULT_SETTINGS = { mode: 'meaning', dir: 'fr-en', tier: '100', pile: 'all' };

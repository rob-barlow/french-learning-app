// Italian. See ../README.md for what each field means.
// The verb data is generated: see tools/verb-data/.

import { stripAccents } from '../../lib/text.js';
import meta from './meta.js';
import verbs from './verbs.js';

export default {
  ...meta, // code, name, title, tagline
  storageKey: 'itverbs.v1',

  persons: ['io', 'tu', 'lui/lei', 'noi', 'voi', 'loro'],
  tenses: [
    { key: 'presente', label: 'presente' },
    { key: 'imperfetto', label: 'imperfetto' },
    { key: 'passato_prossimo', label: 'passato prossimo' },
    { key: 'futuro_semplice', label: 'futuro semplice' },
  ],
  pronouns: /^(io|tu|lui|lei|noi|voi|loro)\s*/,
  strip: s => stripAccents(s),
  participle: { label: 'participio passato', auxiliary: true },

  tiers: [100],
  credit: 'Verb order is approximate; conjugations generated with verbecc.',

  verbs,
};

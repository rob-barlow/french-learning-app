// Spanish. See ../README.md for what each field means.
// The verb data is generated: see tools/verb-data/.

import { stripAccents } from '../../lib/text.js';
import meta from './meta.js';
import verbs from './verbs.js';

export default {
  ...meta, // code, name, title, tagline
  storageKey: 'esverbs.v1',

  persons: ['yo', 'tú', 'él/ella', 'nosotros', 'vosotros', 'ellos/ellas'],
  tenses: [
    { key: 'presente', label: 'presente' },
    { key: 'imperfecto', label: 'imperfecto' },
    { key: 'perfecto', label: 'pretérito perfecto' },
    { key: 'futuro', label: 'futuro simple' },
  ],
  pronouns: /^(yo|tú|él|ella|usted|nosotros|nosotras|vosotros|vosotras|ellos|ellas|ustedes)\s*/,
  // "ñ" is a letter, not an accented "n": soñar and sonar are different verbs.
  strip: s => stripAccents(s, 'ñ'),
  participle: { label: 'participio', auxiliary: false }, // always conjugated with "haber"

  tiers: [100],
  credit: 'Verb order is approximate; conjugations generated with verbecc.',

  verbs,
};

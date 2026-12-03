// A "card" is one question: a verb plus how it is being asked.
//
//   { id, v, mode, dir, tense, person, expected }
//
// mode 'meaning': translate the verb (dir 'fr-en' or 'en-fr')
// mode 'conj':    conjugate it; `tense` and `person` (index into PERSONS) pick the form to type,
//                 and `expected` is that form.

import { PERSONS, TENSES } from './constants.js';

const randomItem = items => items[Math.floor(Math.random() * items.length)];

export function makeCard(verb, settings, id) {
  const card = { id, v: verb, mode: settings.mode, dir: settings.dir };
  if (settings.mode === 'conj') {
    // Some verbs have gaps (empty strings) for forms that don't exist; only ask about real ones.
    const tenses = Object.keys(TENSES).filter(t => verb.conjugations[t].some(Boolean));
    card.tense = randomItem(tenses);
    const forms = verb.conjugations[card.tense];
    card.person = randomItem(forms.map((form, i) => (form ? i : -1)).filter(i => i >= 0));
    card.expected = forms[card.person];
  }
  return card;
}

// What to show for a card: a small label, the big prompt, and a line underneath.
export function describeCard(card) {
  const { v } = card;
  if (card.mode === 'conj') {
    return {
      tag: 'Conjugate · ' + TENSES[card.tense],
      prompt: v.verb,
      sub: v.english + ' — ' + PERSONS[card.person],
    };
  }
  if (card.dir === 'fr-en') {
    return { tag: 'French → English', prompt: v.verb, sub: '#' + v.rank };
  }
  return { tag: 'English → French', prompt: v.english, sub: 'Type the infinitive · #' + v.rank };
}

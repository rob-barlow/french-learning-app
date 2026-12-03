// Marking an answer.

import { norm, meanings, dropPronoun } from './text.js';

// Returns 'ok' (exactly right), 'near' (right except for accents), 'bad', or
// null if nothing was typed. `language` supplies the accent and pronoun rules.
export function grade(input, card, language) {
  const answer = norm(input);
  if (!answer) return null;
  const { strip } = language;
  const withoutPronoun = s => dropPronoun(s, language.pronouns);

  if (card.mode === 'conj') {
    const expected = norm(card.expected);
    const expectedBare = withoutPronoun(expected);
    // The pronoun is optional: "je suis" and "suis" both count.
    const candidates = [answer, withoutPronoun(answer)];
    if (candidates.some(c => c === expected || c === expectedBare)) return 'ok';
    if (candidates.some(c => strip(c) === strip(expected) || strip(c) === strip(expectedBare))) return 'near';
    return 'bad';
  }

  if (card.dir === 'fr-en') {
    const accepted = meanings(card.v.english);
    const typed = answer.replace(/^to /, '');
    if (accepted.includes(typed)) return 'ok';
    if (accepted.map(strip).includes(strip(typed))) return 'near';
    return 'bad';
  }

  const expected = norm(card.v.verb);
  if (answer === expected) return 'ok';
  if (strip(answer) === strip(expected)) return 'near';
  return 'bad';
}

// Does this result count as a correct answer? A near miss (accents) does; giving up ('skip') does not.
export const isCorrect = gradeResult => gradeResult === 'ok' || gradeResult === 'near';

// The correct answer, as shown after answering.
export function expectedText(card) {
  if (card.mode === 'conj') return card.expected;
  return card.dir === 'fr-en' ? card.v.english : card.v.verb;
}

// In meaning mode the feedback also shows the other language in brackets.
export function otherSideText(card) {
  return card.dir === 'fr-en' ? card.v.verb : card.v.english;
}

// Headline and colour for the feedback box. 'skip' is "I don't know".
export function feedbackFor(gradeResult) {
  const label =
    gradeResult === 'ok' ? 'Correct!'
    : gradeResult === 'near' ? 'Nearly — watch the accents'
    : gradeResult === 'skip' ? 'The answer is'
    : 'Not quite';
  const tone = gradeResult === 'skip' ? 'bad' : gradeResult; // CSS class: ok | near | bad
  return { label, tone };
}

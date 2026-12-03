// Text helpers for comparing what the user typed with the expected answer.
// Anything that differs between languages (accent rules, pronouns) comes from the language config.

// "été" -> "ete" (removes accents). Letters listed in `keep` are real letters in their own right,
// not accented variants, so they survive: stripAccents('soñar', 'ñ') -> 'soñar', not 'sonar'.
export function stripAccents(s, keep = '') {
  const protectedLetters = [...keep];
  const placeholder = i => String.fromCharCode(0xe000 + i); // private-use characters, never in real text
  let t = s.normalize('NFC');
  protectedLetters.forEach((ch, i) => { t = t.split(ch).join(placeholder(i)); });
  t = t.normalize('NFD').replace(/[̀-ͯ]/g, '');
  protectedLetters.forEach((ch, i) => { t = t.split(placeholder(i)).join(ch); });
  return t;
}

// Lower-case, straighten apostrophes, collapse whitespace.
export const norm = s =>
  s.toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, ' ').trim();

// English meanings, as written in the data: "to be, to exist (somewhere)" -> ["be", "exist"].
// Each is an acceptable answer. Commas inside brackets don't separate meanings, and the bracketed
// notes are ignored: "to strip, to rob (votes, mail)" -> ["strip", "rob"].
// (The English side is the same for every language.)
export const meanings = english =>
  english
    .split(/[,;](?![^(]*\))/)
    .map(m => norm(m.replace(/\([^)]*\)/g, '')).replace(/^to /, ''))
    .filter(Boolean);

// "je suis" -> "suis", using the language's subject-pronoun pattern.
export const dropPronoun = (s, pronouns) => s.replace(pronouns, '');

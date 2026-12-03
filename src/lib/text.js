// Text helpers for comparing what the user typed with the expected answer.

// "été" -> "ete" (removes accents)
export const strip = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '');

// Lower-case, straighten apostrophes, collapse whitespace.
export const norm = s =>
  s.toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, ' ').trim();

// "to be, to exist (somewhere)" -> ["be", "exist"]: each acceptable English answer.
export const meanings = english =>
  english
    .split(/[,;]/)
    .map(m => norm(m.replace(/\([^)]*\)/g, '')).replace(/^to /, ''))
    .filter(Boolean);

// "je suis" -> "suis"
export const dropPronoun = s => s.replace(/^(je|j'|tu|il|elle|on|nous|vous|ils|elles)\s*/, '');

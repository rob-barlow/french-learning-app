// Choosing which verb to ask next.
//
// The "deck" is a shuffled array of the verbs in the current selection. Every verb appears once
// per pass; a wrong answer is slotted back in a few cards later (see useQuiz). When the deck runs
// out it is rebuilt and reshuffled.

// Does this verb belong in the current selection?
//   settings.tier: only the top N verbs      settings.pile: 'all' | 'notmastered' | a pile name
export function inPool(verb, settings, piles) {
  const topN = +settings.tier;
  if (settings.pile === 'all') return verb.rank <= topN;
  if (settings.pile === 'notmastered') return verb.rank <= topN && piles[verb.verb] !== 'always';
  return piles[verb.verb] === settings.pile; // a specific pile ignores the tier limit
}

// Fisher-Yates, in place.
export function shuffle(items) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

// Takes the next verb off `deck` (mutating it), refilling it when empty.
// Returns undefined if the selection is empty. `lastVerb` avoids asking the same verb twice in a row.
export function drawFromDeck(deck, verbs, settings, piles, lastVerb) {
  while (deck.length && !inPool(deck[0], settings, piles)) deck.shift(); // moved out of this pile meanwhile
  if (!deck.length) {
    deck.push(...shuffle(verbs.filter(v => inPool(v, settings, piles))));
    if (deck.length > 1 && deck[0].verb === lastVerb) deck.push(deck.shift());
  }
  return deck.shift();
}

// Rules for combining this browser's piles with the piles saved in the user's account.
//
// Principles:
//   - Once signed in, the account (server) is the source of truth; the browser keeps a copy.
//   - If the same verb is in different piles, the server's wins.
//   - Piles sorted on this browser can be offered to the account, but only if they're plausibly
//     that person's: the browser's copy must be anonymous, or already belong to the same account.
//     (Otherwise one person's progress could be pushed into another person's account on a shared computer.)

// `local` and `server` are { verb: pile } objects. `owner` is whose account `local` was last synced
// with (a user id), or null if it's just anonymous progress. `sub` is the user who just signed in.
// -> { extra }  verbs on this browser that the account doesn't have yet, which could be added
export function planSync({ local, server, owner, sub }) {
  const mayOffer = owner == null || owner === sub;
  const extra = {};
  if (mayOffer) {
    for (const [verb, pile] of Object.entries(local)) {
      if (!(verb in server)) extra[verb] = pile;
    }
  }
  return { extra };
}

// The account's piles plus any extras that were added to it. Server wins on conflicts.
export const mergePiles = (server, extra) => ({ ...extra, ...server });

export function samePiles(a, b) {
  const ak = Object.keys(a);
  return ak.length === Object.keys(b).length && ak.every(verb => a[verb] === b[verb]);
}

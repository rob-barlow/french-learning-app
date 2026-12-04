# 0002: Store every answer as an event; the server computes points

Status: accepted

## Decision
The browser reports each *answer* (verb, mode, direction, tense, correct or not). It never reports a score.
The API looks the points up in its own table (`config.js`) and stores one row per answer in an append-only `answers`
table, including the points awarded at that moment. In the same database batch it updates a `scores` table
holding one row per user per language (user id, all-time total, this week's points). The scoreboards read `scores`,
so they stay cheap however many answers exist. The log is the source of truth and `scores` can be rebuilt from it.

Signed-out players keep a running total in the browser. On first sign-in it is offered for import (the same
one-time prompt as the piles) and is stored as a single row with `source = 'import'`, capped at 150,000 points
(one day's maximum, see [0004](0004-anti-cheating.md)). It counts for all-time but not for the weekly board.
It cannot be verified, which is why it is capped.

## Why
- One source of truth for the point values, so changing them needs no client release.
- Storing points per row means a later rule change doesn't silently rewrite history.
- The log is also the raw material for the parked mastery algorithm ([0005](0005-mastery-algorithm-parked.md)),
  so nothing has to be backfilled later.
- Weekly boards need timestamps anyway.

## Rejected
- Client sends a running total: trivially faked, and no history.
- A single `points` counter per user: no weekly board, no audit, no recompute.

# 0004: How far we go to stop faked answers

Status: accepted (revisit if abused)

## Context
Marking happens in the browser, so the API can only trust a client's claim that an answer was correct. Anyone
signed in can replay `POST /languages/:lang/answers` from a script with their own cookie. The Origin (CSRF) check
only stops *other websites*, not scripts, which can send any Origin header.

## Decision
Ship the cheap protections now:
1. A **rate limit** of 30 answers a minute per user.
2. A **daily ceiling** of 1,000 answers per user per UTC day (at most 150,000 points).
3. Every answer is logged with a timestamp, so abusers can be found and their rows deleted.
4. The per-card daily cap from [0001](0001-scoring-rules.md), built last.
5. **Imported signed-out points are capped at 150,000**, one day's maximum under the limits above. They live only
   in the browser, so they cannot be verified; the cap bounds what faking them can gain.

This is a friendly scoreboard without prizes, so determined cheating is accepted.

## If it becomes a problem (not now)
- **Server-side marking**: the browser sends what was typed and the Worker marks it. A bot can still send right
  answers because the data is public, and the Worker would need the marking code shared into it.
- **Server-issued cards**: one-time tokens plus a minimum answer time. Strongest, and the most work.

## Rejected
Trusting the client with no limits.

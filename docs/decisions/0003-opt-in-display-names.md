# 0003: Public display names, opt-in

Status: accepted

## Decision
Nobody appears on a scoreboard until they choose a **display name** and tick "show me on the scoreboard". The
Account name, email and picture are never exposed by the scoreboard endpoints. Names are unique
(case-insensitive) and 2-20 characters. Anyone can hide themselves again at any time.

## Why
The account is a real identity (a Google profile, or an email address; the stored `name` of an email-code user is the start of their email). Publishing it by default would be a privacy problem, and a chosen name
is friendlier than a real one.

## Rejected
- Showing the Google first name by default.
- Anonymous "Player 1234" names: no sense of who you are competing with.

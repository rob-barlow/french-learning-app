# Building the verb lists from a corpus

How `../es.txt` and `../it.txt` are made. You only need this to rebuild or extend the *lists*
(which verbs, in which order, with which examples). To just regenerate `verbs.js` from the lists, see `../README.md`.

```
extract.py      lemmatizes the Tatoeba sentence pairs with spaCy: counts verb lemmas, keeps candidate examples
candidates.py   keeps the lemmas verbecc can conjugate, recovers counts spaCy lost, writes the ranked list
compose.py      assembles ../<code>.txt from the ranking + meanings + examples
hand-written-*.txt   the first 100 verbs per language: meanings and examples written by hand
meanings-*.txt       English meanings for the others ("??" lines are junk lemmas and are skipped)
data/                downloaded and intermediate files (git-ignored)
```

## Steps

1. **Python environment** with spaCy, verbecc and the two small models:
   `pip install spacy verbecc`, then install `es_core_news_sm` and `it_core_news_sm`
   (from <https://github.com/explosion/spacy-models/releases>, version matching your spaCy).
2. **Download the sentence pairs** (Tatoeba, via manythings.org) into this folder:
   `https://www.manythings.org/anki/spa-eng.zip` and `.../ita-eng.zip`, and unzip them
   (`spa.txt`, `ita.txt`).
3. `python extract.py es` and `python extract.py it` (a few minutes for Spanish, ~30 for Italian) -> `lemmas_<code>.json`.
4. `python candidates.py es 1100` (and `it`) -> `candidates_<code>.txt`. Move both outputs into `data/`.
5. `python compose.py es` (and `it`). It reports verbs that lack a meaning or a usable example; add them to
   `meanings-*.txt` / `hand-written-*.txt` and re-run until it says 1000 verbs assembled.
6. `python ../build.py es` to generate the app's data (see `../README.md`).

## Notes on the method

- Frequency is per **sentence** in a conversational corpus, counting each English sentence once. It is a
  good ranking for everyday verbs, not a general-language frequency list. Rank 1000 is a verb seen only a
  few times in ~100,000 sentences.
- spaCy's small model sometimes "lemmatizes" a form to itself (*quieres, has, tomé*); `candidates.py`
  maps such forms back to their verb through the conjugation tables, only when they belong to exactly one.
- Examples are scored for length (~7 words), no names, and no contentious topics (violence, intoxication,
  religion, politics, profanity). Verbs left without a clean example are given a hand-written one or skipped.
- `compose.py` skips weather verbs (only used in the third person) and a few verbs that make poor flashcards.
- Tatoeba is CC BY 2.0 FR. Each sentence's authors are in the `source` field; keep the credit in the app.

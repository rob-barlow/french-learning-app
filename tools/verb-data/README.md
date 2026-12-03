# Verb data tools

Generates the Italian and Spanish verb data (`src/languages/<code>/verbs.js`). French predates
this and has its own data file.

```
es.txt, it.txt     the source of truth: one verb per line, most frequent first (line order = rank)
                   infinitive | English meanings | example sentence | its English translation
build.py           generates the verbs.js files; the conjugation tables come from verbecc
requirements.txt
```

## Editing or extending the data

```bash
python -m venv .venv && .venv/Scripts/pip install -r tools/verb-data/requirements.txt   # once
.venv/Scripts/python tools/verb-data/build.py it        # or: es
npm test                                                # checks the generated data
```

To add verbs, append lines to the `.txt` file (or reorder them) and re-run. To offer more than the top
100 in the app, also extend `tiers` in `src/languages/<code>/index.js`. The generated `verbs.js` is
committed, so building the site never needs Python.

## What is hand-written and what is generated

- **Hand-written** (the `.txt` files): which verbs, their order, the English meanings, the example
  sentences and translations. **These have not been checked by a native speaker.** The verb order is an
  approximation of frequency from general knowledge, not computed from a corpus.
- **Generated** by [verbecc](https://github.com/bretttolbert/verbecc) (a rule-based conjugator):
  the present, imperfect and future tables and the past participle. The compound past tense (Spanish
  *he hablado*, Italian *ho parlato* / *sono andato*) is built by `build.py` from the auxiliary and the
  participle.

## Known corrections

verbecc is wrong in a few places, and `build.py` carries small, hand-checked fixes (each is commented
there): it lists archaic alternatives joined with `/` (the first is kept), a wrong participle for
*perdere*, *vedere*, *comprender* and *nacer*, wrong Italian auxiliaries for *tornare*, *salire* and
*sembrare*, `hay` instead of `ha` for *haber*, and a crash on *pasar* and *resultar*. When you add
verbs, read the report `build.py` prints and skim the generated forms for anything that looks odd.

## Limitations

- Italian past tenses use the **masculine** participle (*lui è andato*). A learner who correctly types
  the feminine (*lei è andata*) is marked wrong.
- Spanish uses *tú* / *vosotros* (Spain); *vos* and *usted* are not asked.
- verbecc's data derives from [Verbiste](https://perso.b2b2c.ca/~sarrazip/dev/verbiste.html) (GPL).
  Conjugated forms are facts rather than creative work, but keep the acknowledgement.

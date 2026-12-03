"""From the ranked lemmas, keep only verbs the conjugation engine handles correctly, and write the
top N as a candidate list.   python candidates.py es|it [N]
"""
import json
import logging
import sys

logging.disable(logging.CRITICAL)
from verbecc import CompleteConjugator
from verbecc.core.defs.types.lang_code import LangCodeISO639_1 as Lang

code = sys.argv[1]
want = int(sys.argv[2]) if len(sys.argv) > 2 else 1100
conj = CompleteConjugator(lang={"es": Lang.es, "it": Lang.it}[code])
known = set(conj.get_infinitives())
data = json.load(open(f"lemmas_{code}.json", encoding="utf-8"))

# --- 1. which lemmas are real verbs the engine can conjugate (ranked by raw count) -------------
def usable(lemma):
    if lemma not in known:
        return False
    try:
        conj.conjugate(lemma)
        return True
    except Exception:
        return False

# regular verbs the engine crashes on, which build.py conjugates through a regular model instead
ALLOWED_CRASHERS = {"es": {"pasar", "resultar"}, "it": set()}[code]

ranked = []
not_in_tables, crashed = [], []
for lemma, n in data["counts"]:
    if lemma in known:
        try:
            conj.conjugate(lemma)
            ranked.append((lemma, n))
        except Exception:
            if lemma in ALLOWED_CRASHERS:
                ranked.append((lemma, n))
            else:
                crashed.append((lemma, n))
    else:
        not_in_tables.append((lemma, n))
    if len(ranked) >= want + 300:  # a margin: counts get re-ranked below
        break

# --- 2. recover counts the small spaCy model lost -----------------------------------------------
# It sometimes "lemmatizes" a form to itself (quieres, has, estas, pon, ...). Map such forms back to
# their verb through the conjugation tables, but only when the form belongs to exactly one verb.
owners = {}
for lemma, _ in ranked:
    if lemma in ALLOWED_CRASHERS:
        continue
    moods = json.loads(conj.conjugate(lemma).to_json())["moods"]
    words = set()
    for tenses in moods.values():
        for entries in tenses.values():
            for e in entries:
                for form in e.get("c", []):
                    words.update(w.strip("()") for w in form.replace("/", " ").split())
    for w in words:
        owners.setdefault(w.lower(), set()).add(lemma)

totals = dict(ranked)
recovered = 0
for form, n in data["counts"]:
    if form in known:
        continue
    who = owners.get(form)
    if who and len(who) == 1:
        (lemma,) = who
        totals[lemma] += n
        recovered += n
kept = sorted(totals.items(), key=lambda kv: -kv[1])[:want]
print(f"recovered {recovered} occurrences from mis-lemmatized forms")

with open(f"candidates_{code}.txt", "w", encoding="utf-8") as f:
    for lemma, n in kept:
        ex = data["examples"].get(lemma, [])
        f.write(f"{lemma}\t{n}\t{len(ex)}\n")
print(f"{code}: kept {len(kept)}; skipped {len(not_in_tables)} not in verbecc's tables, {len(crashed)} that crash it")
print("crashed:", [l for l, _ in crashed][:60])
print("not in tables (top 40 by frequency):", [l for l, _ in not_in_tables[:40]])
print("count at rank 100/500/1000:", [kept[i][1] for i in (99, 499, 999) if i < len(kept)])
print("verbs with no usable example sentence:", sum(1 for l, _ in kept if not data["examples"].get(l)))

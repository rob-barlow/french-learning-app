"""Lemmatize a Tatoeba sentence-pair file and collect (a) how often each verb lemma occurs and
(b) a few short, clean example sentences for each.   python extract.py es|it
"""
import heapq
import json
import re
import sys
from collections import Counter, defaultdict

import spacy

code = sys.argv[1]
src = {"es": "spa.txt", "it": "ita.txt"}[code]
model = {"es": "es_core_news_sm", "it": "it_core_news_sm"}[code]

# Sentences that name people or touch contentious topics make poor flashcard examples.
NAMES = re.compile(r"\b(Tom|Mary|John|Jack|Tomás|Maria|María|Boston|Tatoeba|Tanaka|Ken|Yumi|Ann|Anna|Bob|Alice|Taro)\b")
AVOID = re.compile(
    r"\b(fuck|shit|bitch|sex|sexy|naked|rape|suicide|cocaine|nazi|hitler|terror|whore|slut|gay|jew|jews|muslim|muslims|"
    r"god|jesus|church|religion|trump|obama|politic|politics|vote|damn|piss|cock|dick|ass|asshole|drunk|beer|wine|"
    r"alcohol|cigarette|smoke|smoking|drug|drugs|kill|killed|murder|die|died|dead|death|gun|weapon|bomb|war)\b",
    re.I,
)

def good_example(en, fo):
    """Score a candidate example (lower is better); None if unsuitable."""
    fw, ew = len(fo.split()), len(en.split())
    if not (4 <= fw <= 11 and 3 <= ew <= 14):
        return None
    if NAMES.search(en) or NAMES.search(fo) or AVOID.search(en):
        return None
    if re.search(r"[0-9\"“”«»()\[\]:;]", fo + en):
        return None
    if not (fo[0].isupper() and en[0].isupper() and fo[-1] in ".?!" and en[-1] in ".?!"):
        return None
    return abs(fw - 7) + (1 if fo.endswith("?") else 0) * 0.5  # prefer ~7 words, plain statements




def main():
    nlp = spacy.load(model, disable=["parser", "ner"])
    rows = []  # (english, foreign, attribution)
    with open(src, encoding="utf-8") as f:
        for line in f:
            parts = line.rstrip("\n").split("\t")
            if len(parts) >= 3:
                rows.append((parts[0], parts[1], parts[2]))
    print(code, len(rows), "pairs", flush=True)

    # one foreign sentence per English sentence for counting (the first translation listed)
    counted = set()
    count_flags = []
    for en, fo, _ in rows:
        count_flags.append(en not in counted)
        counted.add(en)


    counts = Counter()
    examples = defaultdict(list)  # lemma -> heap of (-score, tiebreak, fo, en, attribution)
    texts = [fo for _, fo, _ in rows]
    for i, doc in enumerate(nlp.pipe(texts, batch_size=1000, n_process=3)):
        en, fo, attr = rows[i]
        verbs = {t.lemma_.lower() for t in doc if t.pos_ in ("VERB", "AUX") and t.lemma_.isalpha()}
        if count_flags[i]:
            for lemma in verbs:
                counts[lemma] += 1
        score = good_example(en, fo)
        if score is not None:
            for lemma in verbs:
                h = examples[lemma]
                item = (-score, i, fo, en, attr)
                if len(h) < 6:
                    heapq.heappush(h, item)
                elif item > h[0]:
                    heapq.heapreplace(h, item)
        if i % 50000 == 0:
            print(code, i, flush=True)

    out = {
        "counts": counts.most_common(),
        "examples": {l: [{"score": -s, "fo": fo, "en": en, "attr": a} for s, _, fo, en, a in sorted(h, reverse=True)] for l, h in examples.items()},
    }
    json.dump(out, open(f"lemmas_{code}.json", "w", encoding="utf-8"), ensure_ascii=False)
    print(code, "done:", len(counts), "lemmas", flush=True)


if __name__ == "__main__":
    main()

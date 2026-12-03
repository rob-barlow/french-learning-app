#!/usr/bin/env python3
"""Generate src/languages/<lang>/verbs.js from tools/verb-data/<lang>.txt.

    pip install -r tools/verb-data/requirements.txt
    python tools/verb-data/build.py es        (or: it)

The .txt file is the source of truth for what goes in the app: which verbs, in which order,
their English meanings and example sentences (written by hand). The mechanical parts, i.e. the
simple tenses and the participle, come from `verbecc`, a rule-based conjugator, so no forms are
typed by hand. The compound tense (Spanish "he hablado", Italian "ho parlato" / "sono andato")
is built here from the auxiliary and the participle, so the two can never disagree.

verbecc is not perfect, so this script:
  * refuses verbs that verbecc only knows through its machine-learning fallback;
  * keeps only the first of the alternative forms verbecc lists ("io faccio/fo"), and reports each;
  * applies the small, hand-checked corrections in the tables below;
  * reports example sentences that don't seem to contain a form of their verb.

Review the report it prints, and read the generated file before committing.
"""
import json
import logging
import re
import sys
import unicodedata
from pathlib import Path

logging.disable(logging.CRITICAL)  # verbecc is very chatty

from verbecc import CompleteConjugator  # noqa: E402
from verbecc.core.defs.types.lang_code import LangCodeISO639_1 as Lang  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
TIER = 100  # every verb in these files belongs to the "top 100" group

# ---------------------------------------------------------------------------------------------
# Hand-checked corrections to verbecc's output. Add to these when the report shows a bad form.
# ---------------------------------------------------------------------------------------------

# Where verbecc lists alternatives for a word ("veduto/visto") we keep the first, unless the
# standard modern form is a different one:
PREFERRED_WORD = {
    "veduto/visto": "visto",   # vedere: "ho visto", not the archaic "ho veduto"
    "perdo/perduto": "perso",  # perdere: verbecc's "perdo" is not a participle; the standard one is "perso"
}

# Participles verbecc gets wrong (it gives an archaic or non-standard one):
PARTICIPLE_OVERRIDE = {
    "es": {"comprender": "comprendido", "nacer": "nacido"},
    "it": {},
}

# Italian: which auxiliary a verb takes. Where verbecc is wrong, or the verb takes both depending
# on use, this picks the one that matches the example sentence in it.txt.
AUXILIARY_OVERRIDE = {
    "tornare": "essere",   # sono tornato
    "salire": "essere",    # sono salito (intransitive, as in the example)
    "sembrare": "essere",  # è sembrato
    "passare": "avere",    # ho passato l'estate (transitive, as in the example)
}

# Present-tense forms of the auxiliary, in the app's person order.
AUXILIARY_FORMS = {
    "es": {None: ["he", "has", "ha", "hemos", "habéis", "han"]},  # haber
    "it": {
        "essere": ["sono", "sei", "è", "siamo", "siete", "sono"],
        "avere": ["ho", "hai", "ha", "abbiamo", "avete", "hanno"],
    },
}

LANGUAGES = {
    "es": {
        "lang": Lang.es,
        "persons": ["yo", "tú", "él", "nosotros", "vosotros", "ellos"],
        "simple_tenses": {  # app key -> (verbecc mood, verbecc tense)
            "presente": ("indicativo", "presente"),
            "imperfecto": ("indicativo", "pretérito-imperfecto"),
            "futuro": ("indicativo", "futuro"),
        },
        "compound_tense": "perfecto",  # inserted after "imperfecto": he + participle
        "participle": ("participo", "participo"),
        # verbecc crashes on these (regular, stem-unchanging) -ar verbs, so they are conjugated
        # from the regular model "hablar" with the stem swapped. Only add truly regular verbs here.
        "regular_ar_workaround": {"pasar", "resultar"},
        # verbecc gives the impersonal "hay" for él/ella of "haber" in the present; the textbook form is "ha".
        # (verb, tense key, person index) -> the form to use instead
        "overrides": {("haber", "presente", 2): "él ha"},
    },
    "it": {
        "lang": Lang.it,
        "persons": ["io", "tu", "lui", "noi", "voi", "loro"],
        "simple_tenses": {
            "presente": ("indicativo", "presente"),
            "imperfetto": ("indicativo", "imperfetto"),
            "futuro_semplice": ("indicativo", "futuro"),
        },
        "compound_tense": "passato_prossimo",  # auxiliary + participle (plural for essere)
        "participle": ("participio", "participio-passato"),
        "overrides": {},
    },
}

dropped_variants = []  # alternatives that were left out, reported at the end


def first_variant(text):
    """verbecc joins alternative/archaic forms with '/': "io faccio/fo". Keep one per word."""
    words = [PREFERRED_WORD.get(w, w.split("/")[0]) for w in text.split(" ")]
    result = " ".join(words).strip()
    if result != text:
        dropped_variants.append(f"{text}  ->  {result}")
    return result


def plain(text):
    """lower-case, no accents, no punctuation: for loosely matching words"""
    text = unicodedata.normalize("NFD", text.lower())
    text = "".join(c for c in text if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9ñ ]", " ", text.replace("'", " "))


def form_for(entries, pronoun):
    """The conjugated form for one pronoun, or "" if there is none."""
    matches = [e for e in entries if e.get("pr") == pronoun and e.get("c")]
    return first_variant(matches[-1]["c"][0]) if matches else ""


def regular_ar_from_model(conjugator, infinitive):
    """Conjugate a regular -ar verb by taking "hablar" and replacing its stem "habl" with the verb's."""
    stem = infinitive[:-2]
    text = conjugator.conjugate("hablar").to_json()
    # Verb forms are the only words that start with "habl" (the auxiliary "haber" forms don't).
    text = re.sub(r"\bhabl", stem, text)
    return json.loads(text)["moods"]


def compound_forms(code, persons, auxiliary, participle):
    """Pronoun + auxiliary + participle for each person. Italian "essere" agrees with a plural subject."""
    forms = []
    for i, (pronoun, aux) in enumerate(zip(persons, AUXILIARY_FORMS[code][auxiliary])):
        part = participle
        if auxiliary == "essere" and i >= 3:  # noi, voi, loro: andato -> andati
            part = participle[:-1] + "i"
        forms.append(f"{pronoun} {aux} {part}")
    return forms


def main(code):
    spec = LANGUAGES[code]
    conjugator = CompleteConjugator(lang=spec["lang"])
    known = set(conjugator.get_infinitives())

    source = ROOT / "tools" / "verb-data" / f"{code}.txt"
    lines = [l for l in source.read_text(encoding="utf-8").splitlines() if l.strip() and not l.startswith("#")]

    verbs, problems, warnings = [], [], []
    seen = set()
    for rank, line in enumerate(lines, start=1):
        parts = [p.strip() for p in line.split(" | ")]
        if len(parts) != 4:
            problems.append(f"line {rank}: expected 4 fields separated by ' | ', got {len(parts)}: {line[:60]}")
            continue
        infinitive, english, example, example_en = parts
        if infinitive in seen:
            problems.append(f"{infinitive}: listed twice")
        seen.add(infinitive)
        if infinitive not in known:
            problems.append(f"{infinitive}: not in verbecc's rule tables (would be guessed by its ML model)")
            continue

        try:
            moods = json.loads(conjugator.conjugate(infinitive).to_json())["moods"]
        except Exception as error:  # verbecc has bugs for a few verbs
            if infinitive in spec.get("regular_ar_workaround", ()):
                moods = regular_ar_from_model(conjugator, infinitive)
                warnings.append(f"{infinitive}: verbecc crashed; conjugated from the regular model 'hablar'")
            else:
                problems.append(f"{infinitive}: verbecc crashed ({type(error).__name__}: {error})")
                continue

        mood, tense = spec["participle"]
        participle = PARTICIPLE_OVERRIDE[code].get(infinitive) or first_variant(moods[mood][tense][0]["c"][0])

        # Italian: which auxiliary. verbecc's own first-person passato prossimo says "io sono ..." or "io ho ...".
        auxiliary = None
        if code == "it":
            first_person = form_for(moods["indicativo"]["passato-prossimo"], "io")
            auxiliary = "essere" if first_person.startswith("io sono ") else "avere"
            auxiliary = AUXILIARY_OVERRIDE.get(infinitive, auxiliary)

        conjugations = {}
        for key, (mood, tense) in spec["simple_tenses"].items():
            conjugations[key] = [form_for(moods[mood][tense], p) for p in spec["persons"]]
        conjugations[spec["compound_tense"]] = compound_forms(code, spec["persons"], auxiliary, participle)
        # keep the tenses in teaching order: present, imperfect, compound past, future
        order = {"es": ["presente", "imperfecto", "perfecto", "futuro"],
                 "it": ["presente", "imperfetto", "passato_prossimo", "futuro_semplice"]}[code]
        conjugations = {k: conjugations[k] for k in order}

        for (o_verb, o_key, o_person), o_form in spec["overrides"].items():
            if infinitive == o_verb:
                conjugations[o_key][o_person] = o_form
        for key, row in conjugations.items():
            if not all(row):
                warnings.append(f"{infinitive}: no {key} form for some person(s): {row}")

        verb = {"rank": rank, "verb": infinitive, "tier": TIER, "english": english,
                "example": example, "example_en": example_en, "past_participle": participle}
        if auxiliary:
            verb["auxiliary"] = auxiliary
        verb["conjugations"] = conjugations
        verbs.append(verb)

        # Sanity check: the example sentence should contain some form of the verb.
        words = set(plain(example).split())
        forms = {w for row in conjugations.values() for f in row for w in plain(f).split()}
        forms |= {plain(infinitive), plain(participle)}
        if not words & forms:
            warnings.append(f"{infinitive}: example doesn't seem to contain a form of the verb: {example}")

    if problems:
        print("PROBLEMS (nothing written):")
        print("\n".join("  " + p for p in problems))
        sys.exit(1)

    out = ROOT / "src" / "languages" / code / "verbs.js"
    out.parent.mkdir(parents=True, exist_ok=True)
    body = ",\n".join(json.dumps(v, ensure_ascii=False) for v in verbs)
    out.write_text(
        f"// GENERATED by tools/verb-data/build.py from tools/verb-data/{code}.txt. Don't edit by hand:\n"
        f"// change the .txt file and run `python tools/verb-data/build.py {code}`.\n"
        f"export default [\n{body},\n];\n",
        encoding="utf-8",
    )
    print(f"{code}: wrote {len(verbs)} verbs to {out.relative_to(ROOT)}")
    if dropped_variants:
        print(f"{len(dropped_variants)} alternative form(s) dropped (kept the first):")
        print("\n".join("  " + v for v in dict.fromkeys(dropped_variants)))
    if warnings:
        print(f"{len(warnings)} warning(s) to review:")
        print("\n".join("  " + w for w in warnings))


if __name__ == "__main__":
    if len(sys.argv) != 2 or sys.argv[1] not in LANGUAGES:
        sys.exit(f"usage: build.py {'|'.join(LANGUAGES)}")
    main(sys.argv[1])

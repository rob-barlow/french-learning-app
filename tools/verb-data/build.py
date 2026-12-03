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


def tier_for(rank):
    """Which "Top verbs" group a rank belongs to (the app's tier choices are 100 / 500 / 1000)."""
    return 100 if rank <= 100 else 500 if rank <= 500 else 1000

# ---------------------------------------------------------------------------------------------
# Hand-checked corrections to verbecc's output. Add to these when the report shows a bad form.
# ---------------------------------------------------------------------------------------------

# Where verbecc lists alternatives for a word ("veduto/visto") we keep the first, unless the
# standard modern form is a different one:
PREFERRED_WORD = {
    "veduto/visto": "visto",   # vedere: "ho visto", not the archaic "ho veduto"
    "perdo/perduto": "perso",  # perdere: verbecc's "perdo" is not a participle; the standard one is "perso"
    "apparito/apparso": "apparso",     # apparire
    "cociuto/cotto": "cotto",          # cuocere
    "accedso/acceduto": "acceduto",    # accedere (verbecc's "accedso" is not a word)
    "cedso/ceduto": "ceduto",          # cedere
    "decedso/deceduto": "deceduto",    # decedere
    "concedso/conceduto": "concesso",  # concedere: "concesso" is the usual participle
    "preveduto/previsto": "previsto",  # prevedere
    "riveduto/rivisto": "rivisto",     # rivedere
    "riempiuto/riempito": "riempito",  # riempire
    "scomparito/scomparso": "scomparso",       # scomparire
    "sopravvivuto/sopravvissuto": "sopravvissuto",  # sopravvivere
    "rifa/rifà": "rifà",               # rifare
}

# Participles verbecc gets wrong (it gives an archaic or non-standard one):
PARTICIPLE_OVERRIDE = {
    "es": {"comprender": "comprendido", "nacer": "nacido"},
    "it": {  # verbecc gives non-words ("succedso") or a present-tense form ("rifletto")
        "succedere": "successo", "procedere": "proceduto", "riflettere": "riflettuto",
    },
}

# Italian: which auxiliary a verb takes. Where verbecc is wrong, or the verb takes both depending
# on use, this picks the one that matches the example sentence in it.txt.
AUXILIARY_OVERRIDE = {
    "tornare": "essere",   # sono tornato
    "salire": "essere",    # sono salito (intransitive, as in the example)
    "sembrare": "essere",  # è sembrato
    "passare": "avere",    # ho passato l'estate (transitive, as in the example)
    "sedere": "essere",    # (mi) sono seduto
    # more verbs of motion / change of state that are intransitive in everyday use:
    "sbocciare": "essere",
    "scadere": "essere",
    "decedere": "essere",
    "tramontare": "essere",
    "appassire": "essere",
    "crollare": "essere",
    "collassare": "essere",
    "svanire": "essere",
    "impallidire": "essere",
    "arrossire": "essere",
    "marcire": "essere",
    "guarire": "essere",
    "ricrescere": "essere",
    "precipitare": "essere",
    "ricorrere": "essere",
    "scorrere": "essere",
    "sfuggire": "essere",
    "ammalare": "essere",
    "laureare": "essere",
    "innamorare": "essere",
    "sopravvivere": "essere",
    "ammontare": "essere",
    "derivare": "essere",
    "spiacere": "essere",
    "valere": "essere",
    # verbs of motion, change of state or existence that verbecc marks "avere" but that take "essere":
    "piacere": "essere",
    "riuscire": "essere",
    "succedere": "essere",
    "dispiacere": "essere",
    "mancare": "essere",
    "restare": "essere",
    "costare": "essere",
    "bastare": "essere",
    "ritornare": "essere",
    "capitare": "essere",
    "scappare": "essere",
    "accadere": "essere",
    "dipendere": "essere",
    "scendere": "essere",
    "scomparire": "essere",
    "scoppiare": "essere",
    "esistere": "essere",
    "impazzire": "essere",
    "parere": "essere",
    "fuggire": "essere",
    "avvenire": "essere",
    "annegare": "essere",
    "affondare": "essere",
    "apparire": "essere",
    "sorgere": "essere",
    "ingrassare": "essere",
    "sparire": "essere",
    "invecchiare": "essere",
    "giungere": "essere",
    "provenire": "essere",
    "intervenire": "essere",
    "esplodere": "essere",
    "consistere": "essere",
    "svenire": "essere",
    "divenire": "essere",
    "risultare": "essere",
}

# Spanish: the genuinely irregular participles are a small closed set (and their compounds: deshecho,
# descubierto, compuesto, ...). verbecc often returns an *adjective* instead (despierto, electo, confuso,
# incluso, harto, ...), so its answer is only trusted if it is regular or ends in one of these.
ES_IRREGULAR_PARTICIPLE_ENDINGS = (
    "puesto", "dicho", "hecho", "visto", "vuelto", "muerto", "scrito", "abierto", "cubierto", "roto",
    "resuelto", "disuelto", "absuelto", "impreso", "frito", "fecho",  # "fecho" = satisfecho
)


def es_participle(infinitive, given):
    """The Spanish past participle: verbecc's if it is regular or a true irregular, else the regular one."""
    if given.endswith(("ado", "ido", "ído") + ES_IRREGULAR_PARTICIPLE_ENDINGS):
        return given
    stem, ending = infinitive[:-2], infinitive[-2:]
    if ending == "ar":
        return stem + "ado"
    # -er/-ir: "ído" after a, e or o (caer -> caído, reír -> reído); plain "ido" otherwise (incluir -> incluido)
    return stem + ("ído" if stem[-1] in "aeoáéó" and not stem.endswith(("qu", "gu")) else "ido")


# Defective verbs: tenses that don't exist for them are left empty (the app skips them when asking, and
# the conjugation table shows a dash). "soler" has no compound tenses and no future.
DEFECTIVE = {"es": {"soler": ("preterito", "perfecto", "futuro")}, "it": {}}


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
            "preterito": ("indicativo", "pretérito-perfecto-simple"),  # hablé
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

word_choices = {}  # "faccio/fo" -> "faccio": every alternative that was resolved, reported at the end


def choose_alternative(word):
    """One of verbecc's "a/b" alternatives: the first, except where the standard form is known to be another."""
    if word in PREFERRED_WORD:
        return PREFERRED_WORD[word]
    options = word.split("/")
    # cuocere / muovere / commuovere: the "uo" form is the modern one (cuocerò, not the archaic cocerò),
    # but not "giuoco" (archaic) over "gioco"
    for first, other in zip(options, options[1:]):
        if "uo" in other and "giuo" not in other and other.replace("uo", "o", 1) == first:
            return other
    return options[0]


def first_variant(text, record=True):
    """verbecc joins alternative/archaic forms with '/': "io faccio/fo". Keep one per word."""
    words = []
    for w in text.split(" "):
        chosen = choose_alternative(w)
        if chosen != w and record:
            word_choices[w] = chosen
        words.append(chosen)
    return " ".join(words).strip()


def plain(text):
    """lower-case, no accents, no punctuation: for loosely matching words"""
    text = unicodedata.normalize("NFD", text.lower())
    text = "".join(c for c in text if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9ñ ]", " ", text.replace("'", " "))


def form_for(entries, pronoun, record=True):
    """The conjugated form for one pronoun, or "" if there is none."""
    matches = [e for e in entries if e.get("pr") == pronoun and e.get("c")]
    return first_variant(matches[-1]["c"][0], record) if matches else ""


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


# Italian verbs that normally take "essere". Any of these that verbecc marked "avere" is printed for review.
LIKELY_ESSERE = {
    "andare", "venire", "arrivare", "partire", "tornare", "uscire", "entrare", "salire", "scendere", "cadere",
    "restare", "rimanere", "stare", "essere", "diventare", "nascere", "morire", "sembrare", "riuscire", "costare",
    "mancare", "bastare", "succedere", "accadere", "capitare", "scappare", "fuggire", "svenire", "sparire",
    "scomparire", "apparire", "parere", "piacere", "dispiacere", "crescere", "invecchiare", "impazzire",
    "ingrassare", "dimagrire", "fiorire", "esistere", "dipendere", "consistere", "emigrare", "ritornare",
    "giungere", "sorgere", "risultare", "bastare", "mancare", "occorrere", "avvenire", "decadere", "esplodere",
    "scoppiare", "affondare", "annegare", "evadere", "intervenire", "provenire", "divenire", "ricadere",
}


def print_review(code, review, word_choices):
    import io, contextlib
    buffer = io.StringIO()
    with contextlib.redirect_stdout(buffer):
        _print_review(code, review, word_choices)
    text = buffer.getvalue()
    out = Path(__file__).resolve().parent / "corpus" / "data" / f"review-{code}.txt"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(text, encoding="utf-8")
    print(text)
    print(f"(review also saved to {out.relative_to(ROOT)})")


def _print_review(code, review, word_choices):
    """What a human should look at after generating: things verbecc is known to get wrong."""
    # 1. participles that aren't regular -ado/-ido (Spanish) or -ato/-uto/-ito (Italian)
    regular = ("ado", "ido") if code == "es" else ("ato", "uto", "ito")
    odd = [f"{v}: {p}" for v, p, _ in review if not p.endswith(regular)]
    print(f"\nREVIEW 1: {len(odd)} irregular participle(s); check each is the standard modern one:")
    print("  " + ", ".join(odd))
    # 2. alternatives verbecc offered where we kept one
    print(f"\nREVIEW 2: {len(word_choices)} alternative form(s) resolved (offered -> kept); check the kept one is standard:")
    print("  " + ", ".join(f"{k}->{v}" for k, v in sorted(word_choices.items())))
    # 3. Italian auxiliaries
    if code == "it":
        essere = [v for v, _, a in review if a == "essere"]
        suspicious = [v for v, _, a in review if a == "avere" and v in LIKELY_ESSERE]
        print(f"\nREVIEW 3: {len(essere)} verbs take 'essere':")
        print("  " + ", ".join(essere))
        print(f"  usually 'essere' but marked 'avere' ({len(suspicious)}): " + ", ".join(suspicious))


def main(code):
    spec = LANGUAGES[code]
    conjugator = CompleteConjugator(lang=spec["lang"])
    known = set(conjugator.get_infinitives())

    source = ROOT / "tools" / "verb-data" / f"{code}.txt"
    lines = [l for l in source.read_text(encoding="utf-8").splitlines() if l.strip() and not l.startswith("#")]

    verbs, problems, warnings = [], [], []
    review = []  # (verb, participle, auxiliary) for the checks printed at the end
    participle_fixes = []  # Spanish participles replaced because verbecc gave an adjective
    seen = set()
    for rank, line in enumerate(lines, start=1):
        parts = [p.strip() for p in line.split(" | ")]
        if len(parts) not in (4, 5):
            problems.append(f"line {rank}: expected 4 or 5 fields separated by ' | ', got {len(parts)}: {line[:60]}")
            continue
        infinitive, english, example, example_en = parts[:4]
        example_source = parts[4] if len(parts) == 5 else ""  # set for sentences taken from Tatoeba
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
        if code == "es":
            fixed = es_participle(infinitive, participle)
            if fixed != participle:
                participle_fixes.append(f"{infinitive}: {participle} -> {fixed}")
            participle = fixed

        # Italian: which auxiliary. verbecc's own first-person passato prossimo says "io sono ..." or "io ho ...".
        auxiliary = None
        if code == "it":
            first_person = form_for(moods["indicativo"]["passato-prossimo"], "io", record=False)
            auxiliary = "essere" if first_person.startswith("io sono ") else "avere"
            auxiliary = AUXILIARY_OVERRIDE.get(infinitive, auxiliary)

        conjugations = {}
        for key, (mood, tense) in spec["simple_tenses"].items():
            conjugations[key] = [form_for(moods[mood][tense], p) for p in spec["persons"]]
        conjugations[spec["compound_tense"]] = compound_forms(code, spec["persons"], auxiliary, participle)
        # keep the tenses in teaching order: present, preterite (Spanish), imperfect, compound past, future
        order = {"es": ["presente", "preterito", "imperfecto", "perfecto", "futuro"],
                 "it": ["presente", "imperfetto", "passato_prossimo", "futuro_semplice"]}[code]
        conjugations = {k: conjugations[k] for k in order}

        for gap in DEFECTIVE[code].get(infinitive, ()):
            conjugations[gap] = [""] * len(spec["persons"])
        if infinitive in DEFECTIVE[code]:
            participle = ""  # no participle either

        for (o_verb, o_key, o_person), o_form in spec["overrides"].items():
            if infinitive == o_verb:
                conjugations[o_key][o_person] = o_form
        for key, row in conjugations.items():
            if not all(row) and key not in DEFECTIVE[code].get(infinitive, ()):
                warnings.append(f"{infinitive}: no {key} form for some person(s): {row}")

        verb = {"rank": rank, "verb": infinitive, "tier": tier_for(rank), "english": english,
                "example": example, "example_en": example_en}
        if example_source:
            verb["source"] = example_source
        verb["past_participle"] = participle
        if auxiliary:
            verb["auxiliary"] = auxiliary
        verb["conjugations"] = conjugations
        verbs.append(verb)
        review.append((infinitive, participle, auxiliary))

        # Sanity check for hand-written examples: the sentence should contain some form of the verb.
        # (Tatoeba sentences were matched to their verb by a lemmatizer, so they skip this check.)
        if not example_source:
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
    if participle_fixes:
        print(f"\n{len(participle_fixes)} Spanish participle(s) replaced (verbecc gave an adjective, not the participle):")
        print("  " + ", ".join(participle_fixes))
    print_review(code, review, word_choices)
    if warnings:
        print(f"{len(warnings)} warning(s) to review:")
        print("\n".join("  " + w for w in warnings))


if __name__ == "__main__":
    if len(sys.argv) != 2 or sys.argv[1] not in LANGUAGES:
        sys.exit(f"usage: build.py {'|'.join(LANGUAGES)}")
    main(sys.argv[1])

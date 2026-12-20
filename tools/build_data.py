"""Turn data/korean-data.xlsx into app/js/data.js.

Usage:  python tools/build_data.py      (needs: pip install openpyxl)
"""
import json
import re
import sys
from pathlib import Path

from openpyxl import load_workbook

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "data" / "korean-data.xlsx"
TARGET = ROOT / "app" / "js" / "data.js"
IGNORED = {"how to use", "deck names", "topik 1 sentences"}
RESERVED = {"counters", "counting-things", "bigger-numbers"}

errors = []


def text(value):
    if value is None:
        return ""
    if isinstance(value, float) and value.is_integer():
        value = int(value)
    if isinstance(value, int):
        return f"{value:,}"
    return str(value).strip()


def rows(ws, required):
    """Yield (row number, {heading: value}) for each non-empty row."""
    data = ws.iter_rows(values_only=True)
    heads = [text(h).lower() for h in next(data, [])]
    missing = [h for h in required if h not in heads]
    if missing:
        errors.append(f"{ws.title}: missing column(s): {', '.join(missing)}")
        return
    for number, values in enumerate(data, 2):
        if all(text(v) == "" for v in values):
            continue
        row = {h: v for h, v in zip(heads, values) if h}
        blank = [h for h in required if text(row[h]) == ""]
        if blank:
            errors.append(f"{ws.title} row {number}: {', '.join(blank)} is blank")
            continue
        yield number, row


def listed(value):
    return [part.strip() for part in text(value).split(",") if part.strip()]


def read_sentence(row, where):
    """An example sentence with {braces} around the part to hide."""
    ko, wrong = text(row["example"]), listed(row.get("wrong answers"))
    hidden = re.findall(r"\{([^{}]+)\}", ko)
    if len(hidden) != 1 or ko.count("{") != 1 or ko.count("}") != 1:
        errors.append(f"{where}: Example needs {{braces}} around exactly one part")
    elif hidden[0] in wrong:
        errors.append(f"{where}: {hidden[0]} is both the answer and a wrong answer")
    if len(set(wrong)) != len(wrong):
        errors.append(f"{where}: a wrong answer is listed twice")
    return {"ko": ko, "en": text(row["example english"]), "ja": text(row.get("example japanese")), "wrong": wrong}


def read_topik_words(ws, names):
    """One deck for each name in the Set column."""
    decks, seen = {}, {}
    for number, row in rows(ws, ["set", "korean", "english", "example", "example english"]):
        where = f"{ws.title} row {number}"
        name = text(row["set"])
        deck = decks.setdefault(name, {
            "id": "topik1-" + re.sub(r"[^\w]+", "-", name.lower()).strip("-"), "name": name,
            "ja": names.get(name.lower(), ""), "group": "topik", "words": []})
        word = read_word(row)
        key = (word["ko"], word["en"])
        if key in seen:
            errors.append(f"{where}: {key[0]} / {key[1]} is already in row {seen[key]}")
        seen[key] = number
        word["sentences"] = [read_sentence(row, where)]
        deck["words"].append(word)
    for deck in decks.values():
        if len({w["sentences"][0]["ko"].partition("{")[2].partition("}")[0] for w in deck["words"]}) < 4:
            errors.append(f"{ws.title}: the set {deck['name']} needs at least 4 words with different answers")
    return list(decks.values())


def read_topik_grammar(ws, book, names):
    patterns = read_words(ws)
    by_name = {p["ko"]: p for p in patterns}
    for p in patterns:
        p["sentences"] = []
    for sheet in book.worksheets:
        if sheet.title.strip().lower() != "topik 1 sentences":
            continue
        for number, row in rows(sheet, ["pattern", "example", "example english", "wrong answers"]):
            where, pattern = f"{sheet.title} row {number}", text(row["pattern"])
            sentence = read_sentence(row, where)
            if len(sentence["wrong"]) < 2:
                errors.append(f"{where}: give at least two wrong answers")
            if pattern in by_name:
                by_name[pattern]["sentences"].append(sentence)
            else:
                errors.append(f"{where}: {pattern} isn't in {ws.title}")
    for p in patterns:
        if not p["sentences"]:
            errors.append(f"{ws.title}: {p['ko']} has no sentences")
    return {"id": "topik1-grammar", "name": "Grammar", "ja": names.get(ws.title.strip().lower(), ""),
            "group": "topik", "grammar": True, "words": patterns}


def read_word(row):
    return {
        "ko": text(row["korean"]),
        "en": text(row["english"]),
        "rom": text(row.get("romanization")),
        "hint": text(row.get("hint")),
        "ja": text(row.get("japanese")),
        "hintJa": text(row.get("japanese hint")),
        "accept": listed(row.get("also accept")),
    }


def read_words(ws):
    words, seen = [], set()
    for number, row in rows(ws, ["korean", "english"]):
        word = read_word(row)
        key = (word["ko"], word["en"])
        if key in seen:
            errors.append(f"{ws.title} row {number}: {word['ko']} / {word['en']} is listed twice")
        seen.add(key)
        words.append(word)
    return words


def read_counters(ws):
    counters, seen = [], set()
    required = ["counter", "meaning", "numbers", "one", "many", "min", "max"]
    for number, row in rows(ws, required):
        where = f"{ws.title} row {number}"
        system = text(row["numbers"]).lower()
        if system not in ("native", "sino"):
            errors.append(f"{where}: Numbers must be native or sino, not {system!r}")
        try:
            low, high, step = (int(row["min"]), int(row["max"]), int(row.get("step") or 1))
        except (TypeError, ValueError):
            errors.append(f"{where}: Min, Max and Step must be whole numbers")
            continue
        limit = 99 if system == "native" else 99_999_999
        if not (1 <= low <= high <= limit) or step < 1:
            errors.append(f"{where}: needs 1 <= Min <= Max <= {limit:,} and Step of at least 1")
        one, many = text(row["one"]), text(row["many"])
        if "{n}" not in one or "{n}" not in many:
            errors.append(f"{where}: One and Many must both contain {{n}}")
        phrase_ja = text(row.get("japanese phrase"))
        if phrase_ja and "{n}" not in phrase_ja:
            errors.append(f"{where}: Japanese phrase must contain {{n}}")
        key = (text(row["counter"]), text(row["meaning"]))
        if key in seen:
            errors.append(f"{where}: {key[0]} / {key[1]} is listed twice")
        seen.add(key)
        counters.append({
            "ko": key[0], "en": key[1], "rom": text(row.get("romanization")),
            "system": system, "one": one, "many": many,
            "min": low, "max": high, "step": step,
            "picture": text(row.get("picture")), "hint": text(row.get("hint")),
            "ja": text(row.get("japanese meaning")), "phraseJa": phrase_ja,
            "hintJa": text(row.get("japanese hint")),
        })
    return counters


def read_names(book):
    """Japanese deck names, keyed by lower-case sheet name."""
    for ws in book.worksheets:
        if ws.title.strip().lower() == "deck names":
            return {text(r["sheet"]).lower(): text(r["japanese"]) for _, r in rows(ws, ["sheet", "japanese"])}
    return {}


def main():
    try:
        book = load_workbook(SOURCE, data_only=True)
    except FileNotFoundError:
        sys.exit(f"Can't find {SOURCE}")
    decks, counters, names = [], [], read_names(book)
    for ws in book.worksheets:
        name = ws.title.strip()
        if name.lower() in IGNORED:
            continue
        if name.lower() == "counters":
            counters = read_counters(ws)
            continue
        if name.lower() == "topik 1 words":
            decks += read_topik_words(ws, names)
            continue
        if name.lower() == "topik 1 grammar":
            decks.append(read_topik_grammar(ws, book, names))
            continue
        slug = re.sub(r"[^\w]+", "-", name.lower()).strip("-")
        if slug in RESERVED:
            errors.append(f"{name}: the app already uses this deck name, so rename the sheet")
        words = read_words(ws)
        if words:
            decks.append({"id": slug, "name": name, "ja": names.get(name.lower(), ""), "words": words})
    if not decks:
        errors.append("No word sheets found")
    if errors:
        sys.exit("Nothing was written. Fix these in the workbook:\n  " + "\n  ".join(errors))
    payload = json.dumps({"decks": decks, "counters": counters}, ensure_ascii=False, indent=1)
    TARGET.write_text(
        "// Generated from data/korean-data.xlsx by tools/build_data.py. Don't edit by hand.\n"
        f"globalThis.KOREAN_DATA = {payload};\n", encoding="utf-8")
    for deck in decks:
        print(f"{deck['name']}: {len(deck['words'])} words")
    print(f"Counters: {len(counters)}\nWrote {TARGET.relative_to(ROOT)}")


if __name__ == "__main__":
    main()

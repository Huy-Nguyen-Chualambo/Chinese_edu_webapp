"""Convert data/hanviet_src_*.txt (hand-written Hán-Việt) into data/hanviet.csv and check it.

Source syntax:  字:âm   or for a polyphonic character  字:âm_mặc_định,âm2@pinyin_số   (e.g. 行:hành,hàng@hang2)
Multi-syllable entries use "_" between syllables: 容易:dung_dị
Run: python3 scripts/build-hanviet.py
"""
import csv, glob, re, unicodedata

VI = re.compile(r"[a-zđàáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵ]+")
rows, seen, dups, bad = [], {}, [], []
for path in sorted(glob.glob("data/hanviet_src_*.txt")):
    for line in open(path, encoding="utf8"):
        if line.startswith("#"):
            continue
        for tok in line.split():
            key, val = tok.split(":", 1)
            parts = val.split(",")
            default = parts[0].replace("_", " ")
            if key in seen:
                dups.append(key)
            seen[key] = default
            for syl in default.split():
                if not VI.fullmatch(syl):
                    bad.append((key, syl))
            if len(key) > 1 and len(default.split()) != len(key):
                bad.append((key, "syllable count"))
            rows.append((key, default, ""))
            for alt in parts[1:]:
                reading, pin = alt.split("@")
                rows.append((key, reading.replace("_", " "), pin))

with open("data/hanviet.csv", "w", newline="", encoding="utf8") as fh:
    w = csv.writer(fh)
    w.writerow(["char", "han_viet", "pinyin"])
    w.writerows(rows)

single = {k for k in seen if len(k) == 1}
print(f"{len(rows)} rows, {len(single)} characters, {len(seen) - len(single)} words; duplicates {dups}; invalid {bad}")

try:
    missing = [r["char"] for r in csv.DictReader(open("data/review/hanviet_missing_chars.csv", encoding="utf8"))]
    print("still missing:", "".join(c for c in missing if c not in single) or "none")
except FileNotFoundError:
    pass

# Hint for reviewers: where Unihan kVietnamese (mixes Nôm readings) disagrees
try:
    viet = {}
    for line in open("data/raw/unihan/Unihan_Readings.txt", encoding="utf8"):
        if "\tkVietnamese\t" in line:
            cp, _, v = line.rstrip("\n").split("\t")
            viet[chr(int(cp[2:], 16))] = v.split()
    nfc = lambda s: unicodedata.normalize("NFC", s).replace("ỳ", "ì").replace("y", "i")
    diffs = [(k, v, viet[k]) for k, v in seen.items() if len(k) == 1 and k in viet and nfc(v) not in [nfc(x) for x in viet[k]]]
    with open("data/review/hanviet_vs_unihan.csv", "w", newline="", encoding="utf8") as fh:
        w = csv.writer(fh, quoting=csv.QUOTE_ALL)
        w.writerow(["char", "han_viet_tu_viet", "unihan_kVietnamese"])
        for k, v, u in diffs:
            w.writerow([k, v, " ".join(u)])
    have = sum(1 for k in single if k in viet)
    print(f"Unihan comparison: {have - len(diffs)} agree, {len(diffs)} differ (see data/review/hanviet_vs_unihan.csv)")
except FileNotFoundError:
    pass

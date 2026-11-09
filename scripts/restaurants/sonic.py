"""Sonic, from its own Nutritional Information brochure (Fall 2026, sonicdrivein.com
/nutrition-allergen, the NUTBRO_NOVEMBER file on assets.ctfassets.net).

Rows are NAME [SIZE] then ten numbers, all caps. The size is split off the name.

usage: python sonic.py
"""

import re

from pypdf import PdfReader

from common import REPO, clean_name, row, write

RAW = REPO / "data" / "restaurants" / "raw"
URL = "https://www.sonicdrivein.com/nutrition-allergen"
COLS = ("calories", "fat", "sat_fat", "trans_fat", "chol", "sodium_mg", "carbs", "fiber", "sugar", "protein")
ROW = re.compile(r"^(.*?)\s*" + r"\s+".join([r"(<?\s?\d+(?:\.\d+)?)"] * 10) + r"$")
SIZE = re.compile(r",?\s*(WACKY PACK!?|MINI|SMALL|MEDIUM|LARGE|RT 44)\s*$")
PIECES = re.compile(r"\s*\((\d+) PC\.?\)")
PAGE_CATEGORY = {2: "Burgers & Limited Time", 3: "Chicken, Sandwiches & Breakfast", 4: "Sides & Shakes",
                 5: "Shakes, Sundaes & Drinks"}
FIX = {"Bbq": "BBQ", "Blt": "BLT", "'S": "'s", "Xl": "XL", "Rt": "RT", "Slt": "SLT"}


def title(s):
    s = s.title()
    for a, b in FIX.items():
        s = re.sub(rf"\b{a}\b" if a[0] != "'" else a, b, s)
    return re.sub(r"\s+", " ", s).strip(" ,")


def fetch():
    path = sorted(RAW.glob("sonic_nutrition_*.pdf"))[-1]
    out = []
    for i, page in enumerate(PdfReader(path).pages):
        category = PAGE_CATEGORY.get(i, "Drinks")
        for line in (page.extract_text() or "").splitlines():
            line = re.sub(r"\s+", " ", clean_name(line).replace("∆", "").replace("!®", "!")).strip()
            m = ROW.match(line)
            if not m or not m.group(1):
                continue
            name, size = m.group(1).strip(), ""
            s = SIZE.search(name)
            if s:
                size, name = s.group(1).replace("!", "").lower(), name[:s.start()]
            p = PIECES.search(name)
            if p:
                size, name = f"{p.group(1)} pieces", name[:p.start()] + name[p.end():]
            v = dict(zip(COLS, (x.replace(" ", "") for x in m.groups()[1:])))
            out.append(row("Sonic", category, title(name), URL, size=size,
                           **{k: v[k] for k in ("calories", "protein", "carbs", "fat", "sugar", "fiber", "sodium_mg")}))
    return write("sonic", out)


if __name__ == "__main__":
    fetch()

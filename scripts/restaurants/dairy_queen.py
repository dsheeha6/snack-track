"""Dairy Queen, from the nutrition tables on its own pages
(dairyqueen.com/en-us/nutrition/food-treats, /treats, /breakfast).

The pages are plain HTML tables, read in Chrome on 2026-11-21 (fetched
same-origin from one tab and parsed with DOMParser) and saved, with Danny's
OK, to data/restaurants/raw/dairy-queen_nutrition_<date>.txt: one line per
row, `page|section|cells...`, and a `#H|page|section|header cells...` line
before each table, because the tables don't share one column order. Most are
"Menu Item, Calories, Fat Calories, Fat, ..."; the "Supplemental Facts"
tables put a serving weight second. Columns are mapped by header name.

Sections repeat across pages (treats appear on both food-treats and treats);
write() keeps the first of each (item, size).

usage: python dairy_queen.py
"""

import re

from common import REPO, row, write

RAW = REPO / "data" / "restaurants" / "raw"
URL = "https://www.dairyqueen.com/en-us/nutrition/"
HEADERS = {"calories": "calories", "total fat (g)": "fat", "sodium (mg)": "sodium_mg",
           "carbohydrates (g)": "carbs", "fiber (g)": "fiber", "sugars (g)": "sugar",
           "protein (g)": "protein", "serving size (g)": "serving_g", "calories (kcal)": "calories"}
# Rows printed with a cell missing (checked 2026-11-21 against the 6-piece row
# beside it: same columns, trans fat 0.5).
SHIFTED = {"Parmesan Garlic Sauced & Tossed Chicken Strip Basket - 4 Piece"}
SIZE = re.compile(r"^(?:Mini|Small|Medium|Large|Regular|Kids'?|Extra Large|X-?Large|Double|Triple|"
                  r"\d+ ?pc|\d+ oz|Single)$", re.I)


def tidy(s):
    s = s.replace("®", "").replace("™", "").replace("’", "'")
    return re.sub(r"\s+", " ", s).strip()


def fetch():
    path = sorted(RAW.glob("dairy-queen_nutrition_*.txt"))[-1]
    out, cols = [], {}
    for line in open(path, encoding="utf-8"):
        line = line.rstrip("\n")
        if not line or line.startswith("# "):
            continue
        cells = line.split("|")
        if cells[0] == "#H":
            # header cells start after page and section; the first is the item name
            names = [c.strip().lower() for c in cells[3:]]
            cols = {HEADERS[n]: i for i, n in enumerate(names) if n in HEADERS}
            continue
        section = re.sub(r"\s*\(See table footer for legend\)|\s*\(precooked weight\)", "",
                         tidy(cells[1]), flags=re.I).strip()
        vals = cells[2:]
        if vals and vals[0] in SHIFTED:
            # The table skips this row's trans-fat cell, so every later number sits
            # one column left and protein is printed twice at the end.
            vals = vals[:5] + ["0"] + vals[5:-1]
        if not vals or not vals[0].strip() or "calories" not in cols:
            continue
        name, size = tidy(vals[0]), ""
        m = re.match(r"^(.*\S)\s+-\s+([^-]+)$", name)
        if m and SIZE.match(m.group(2).strip()):
            name, size = m.group(1), m.group(2).strip()
        def get(k):
            v = vals[cols[k]].strip() if k in cols and cols[k] < len(vals) else None
            # The "Supplemental Facts" tables print "-" for a nutrient that isn't a
            # significant source (a banana's fat), i.e. zero for our purposes.
            return "0" if v == "-" and section == "Supplemental Facts" else v
        if not re.match(r"^<?\d", (get("calories") or "").strip()):
            continue
        if "-" in (get("calories") or ""):
            continue  # a calorie range, not loadable (see the range trap in SOURCES.md)
        out.append(row("Dairy Queen", section, name, URL, size=size, serving_g=get("serving_g"),
                       **{k: get(k) for k in ("calories", "protein", "carbs", "fat", "sugar", "fiber",
                                              "sodium_mg")}))
    return write("dairy-queen", out)


if __name__ == "__main__":
    fetch()

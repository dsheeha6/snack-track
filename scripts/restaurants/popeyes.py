"""Popeyes, from its own USA Nutrition Guide PDF (popeyes.com/nutritional-information
links plk-use1-prod.sites.rbictg.com/nutrition/PLK_Nutrition.pdf; "November 2026",
created 2026-10-23).

One item per line: NAME, portion ("1", "3 Pieces", "Reg", "Lg"), then eleven
numbers. Section headings are printed at the foot of each page, out of order,
so the category comes from the item name instead.

usage: python popeyes.py
"""

import re

from common import NUMTOK, REPO, clean_name, row, write

RAW = REPO / "data" / "restaurants" / "raw"
URL = "https://www.popeyes.com/nutritional-information"
COLS = ("calories", "cal_fat", "fat", "sat_fat", "trans_fat", "chol", "sodium_mg", "carbs",
        "fiber", "sugar", "protein")
PORTION = r"(\d+ Pieces|\d+|Reg|Lg)"
ROW = re.compile(r"^(.*?)\s+" + PORTION + r"\s+" + r"\s+".join([NUMTOK] * len(COLS)) + r"$")
SIZE = {"Reg": "regular", "Lg": "large", "1": ""}
# Words kept upper-case after title-casing.
KEEP = {"Bbq": "BBQ", "Boldbq": "BoldBQ", "Dr ": "Dr. "}
PIECES = {"WING (EACH)": "Wing", "LEG (EACH)": "Leg", "THIGH (EACH)": "Thigh",
          "BREAST (EACH)": "Breast"}
KIDS = {"TENDER - CLASSIC": "Kids Classic Tender", "LEG - CLASSIC": "Kids Classic Chicken Leg"}
CATEGORIES = (
    (r" Pie$", "Desserts"),
    (r"^Signature Chicken", "Signature Chicken"), (r"Tenders", "Tenders"), (r"Wings", "Wings"),
    (r"Shrimp", "Seafood"), (r"Sandwich", "Sandwiches"), (r"Wrap", "Wraps"),
    (r"Biscuit|Hash Rounds|Coffee|Orange Juice", "Breakfast"),
    (r"Fries|Mac|Mashed|Beans|Coleslaw|Rice|Gravy", "Signature Sides"),
    (r"Coke|Sprite|Fanta|Dew|Pepsi|Pepper|Lemonade|Tea", "Beverages"),
)


def title(s):
    s = s.title().replace("'S", "'s")
    for a, b in KEEP.items():
        s = s.replace(a, b)
    return s


def fetch():
    from pypdf import PdfReader

    path = sorted(RAW.glob("popeyes_nutrition_*.pdf"))[-1]
    out = []
    for page in PdfReader(path).pages:
        for raw in (page.extract_text() or "").splitlines():
            line = re.sub(r"\s+", " ", clean_name(raw).replace("�", "")).strip()
            m = ROW.match(line)
            if not m:
                continue
            name, portion = m.group(1).strip(), m.group(2)
            size = SIZE.get(portion, portion.lower())
            if name in KIDS:
                # Page 3's KIDS MEALS block: one classic piece.
                name, size, category = KIDS[name], "kids meal, 1 piece", "Kids Meals"
            else:
                if name in PIECES:
                    # Bone-in pieces are the same for Classic and Spicy.
                    name, size = f"Signature Chicken {PIECES[name]} (Classic or Spicy)", "1 piece"
                else:
                    name = title(name.replace(" - ", " ").replace("-", " ")).replace(
                        "Classic Or Spicy", "(Classic or Spicy)")
                category = next((c for pat, c in CATEGORIES if re.search(pat, name)), "Dipping Sauces")
                if portion == "1" and category == "Dipping Sauces":
                    size = "1 cup"
            v = dict(zip(COLS, m.groups()[2:]))
            out.append(row("Popeyes", category, name, URL, size=size,
                           **{k: v[k] for k in ("calories", "protein", "carbs", "fat", "sugar", "fiber",
                                                "sodium_mg")}))
    return write("popeyes", out)


if __name__ == "__main__":
    fetch()

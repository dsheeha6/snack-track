"""Zaxby's, from its own Nutrition & Allergen Guide PDF
(zaxbys.com/uploads/ZAX_NAI_Guide_Digital_2_01ab6bbb57.pdf, "Revised in
November 2025", the file zaxbys.com/nutrition links on 2026-11-21).

Scripts get 403 from zaxbys.com, so the PDF was saved through Chrome with
Danny's OK (2026-11-21) to data/restaurants/raw/zaxbys_nutrition_<date>.pdf.

The page is laid out in columns: plain text extraction gives every name, then
every calorie figure, and so on. So rows are rebuilt from text *positions*:
each run of ten numbers at one height is a row, and the name is the text in
the name column at that height (within a point or two, since a few names sit
a hair off their numbers). Page 2 is the allergen chart and is skipped.

Columns: Calories, Fat, Sat Fat, Trans Fat, Cholesterol, Sodium, Carbs, Fiber,
Sugar, Protein. Some figures carry a stray "t" ("870t"), dropped.

Sections are labelled only by rotated side text, so a row's section comes
from the guide's order instead, keyed on the first item of each section
(SECTION_STARTS). Wings and fingers are printed per piece and per five
"with each sauce", so each row is already wings in that sauce: no separate
sauce row to misread (the wing trap in SOURCES.md).

usage: python zaxbys.py
"""

import re
from collections import defaultdict

from common import REPO, row, write

RAW = REPO / "data" / "restaurants" / "raw"
URL = "https://www.zaxbys.com/nutrition"
COLS = ("calories", "fat", "sat_fat", "trans_fat", "chol", "sodium_mg", "carbs", "fiber", "sugar", "protein")
NUM = re.compile(r"^\d+(?:\.\d+)?t?$")
NAME_X = (100, 300)  # the name column; section labels sit left of it, numbers right
# Letters the PDF's kerning splits off a word.
KERNING = {"Grille d": "Grilled", "Thing s": "Things", "Traditio nal": "Traditional", "Bonele ss": "Boneless",
           "Wing s": "Wings", "Mustar d": "Mustard", "Vinaigr ette": "Vinaigrette", "Pickl es": "Pickles",
           "Chees e": "Cheese", "Crinkl e": "Crinkle", "UnsweetenedTea": "Unsweetened Tea"}
DRINK_SIZES = ("Kidz", "Small", "Medium", "Large", "Gallon")
# Misprints in the November 2025 guide, found by the 4/4/9 check. Only the one
# bad field is replaced, worked back from the row's own other numbers
# (fat = (cal - 4P - 4C) / 9, carbs = cal / 4 for a fat- and protein-free tea).
# Cobb fat printed 51/61/49 g on 660/760/510 kcal; the old edition had 35/45/34.
FIXES = {
    ("The Grilled Cobb Zalad", ""): {"fat": 33},
    ("The Fried Cobb Zalad", ""): {"fat": 43},
    ("The Garden Cobb Zalad", ""): {"fat": 30},
    ("Catering Cobb - Grilled", ""): {"fat": 247},
    ("Catering Cobb - Fried", ""): {"fat": 306},
    ("Catering Cobb - Half & Half", ""): {"fat": 276},
    ("Add Bacon (2 Slices)", ""): {"fat": 5},                 # printed 38 g on 60 kcal
    ("Chicken Bacon Ranch Loaded Fries", ""): {"fat": 78},    # printed 114 g on 1,300 kcal
    # Printed 620 kcal, but its macros give 472 and the previous edition said 470.
    ("Grilled Chicken Sandwich Only", ""): {"calories": 470},
    # Carbs printed below sugar (62 g carbs, 82 g sugar).
    ("Peach Sweet Tea", "small"): {"carbs": 85},
    ("Peach Sweet Tea", "medium"): {"carbs": 130},
    ("Peach Sweet Tea", "large"): {"carbs": 173},
}
# (first item of a section, category, size given to every row in it)
SECTION_STARTS = [
    ("The Grilled House Zalad", "Zalads", ""),
    ("Kickin' Chicken Sandwich Only", "Sandwiches", ""),
    ("Chicken Finger Plate (4)", "Meals", ""),
    ("Boneless Wings (No Sauce)", "Wings & Fingers", ""),
    ("Chocolate Chip Cookie", "Treats", ""),
    ("Honey Mustard", "Sauces", "dip cup"),
    ("Tongue Torch", "Sauces", "2 oz"),
    ("Ranch", "Sauces", "8 oz"),
    ("Lemon Pepper Dry Rub Seasoning", "Dry Rubs", "0.7 oz"),
    ("Blue Cheese", "Dressings", "1 oz packet"),
    ("Chicken Bacon Ranch Loaded Fries", "Sides", ""),
    ("Kiddie Finger with Zax Sauce", "Kids Meals", ""),
    ("Milk 8 oz", "Drinks", ""),
    ("Zax Sauce", "Bottled Sauce", "bottle"),
    ("House - Garden", "Catering", ""),
]


def page_rows(page):
    cells = []

    def visit(text, cm, tm, *_):
        if text.strip():
            cells.append((cm[5] + tm[5], cm[4] + tm[4], text.strip()))

    page.extract_text(visitor_text=visit)
    nums = defaultdict(list)
    for y, x, t in cells:
        if x > NAME_X[1] and NUM.match(t):
            nums[round(y)].append((x, t))
    names = [(y, x, t) for y, x, t in cells if NAME_X[0] <= x <= NAME_X[1] and not NUM.match(t)]
    for y in sorted(nums, reverse=True):
        vals = [t.rstrip("t") for _, t in sorted(nums[y])]
        if len(vals) != len(COLS):
            continue
        near = sorted((x, t) for ny, x, t in names if abs(ny - y) <= 2.5)
        yield " ".join(t for _, t in near), vals


def tidy(name):
    for a, b in KERNING.items():
        name = name.replace(a, b)
    name = name.replace("’", "'").replace("®", "").replace("™", "").replace("ﬁ", "fi")
    name = re.sub(r"\s+'", "'", name)  # "Kickin ' Chicken"
    return re.sub(r"\s+", " ", name).strip()


def fetch():
    from pypdf import PdfReader

    path = sorted(RAW.glob("zaxbys_nutrition_*.pdf"))[-1]
    out, starts = [], list(SECTION_STARTS)
    category, size, drink, seen = "", "", "", defaultdict(int)
    for name, vals in page_rows(PdfReader(path).pages[0]):
        name = tidy(name)
        if starts and name == starts[0][0]:
            _, category, size = starts.pop(0)
        item, sz = name, size
        if category == "Wings & Fingers":
            # Each "(No Sauce)" opens a block: the first per kind is one piece,
            # the second five.
            kind = re.sub(r"\s*(\(No Sauce\)|- .*)$", "", name)
            if "(No Sauce)" in name:
                seen[kind] += 1
            sz = "1 piece" if seen[kind] == 1 else "5 pieces"
            item = re.sub(r" - (.+)$", r" with \1", name)
        elif category == "Drinks":
            words = name.split()
            s = [w for w in words if w in DRINK_SIZES]
            base = " ".join(w for w in words if w not in DRINK_SIZES)
            if base:
                drink = base
            item, sz = (drink, s[0].lower()) if s else (base, "")
        elif category == "Catering":
            item = f"Catering {name}"
        if not item:
            continue
        v = dict(zip(COLS, vals))
        v.update(FIXES.get((item, sz), {}))
        out.append(row("Zaxby's", category, item, URL, size=sz,
                       **{k: v.get(k) for k in ("calories", "protein", "carbs", "fat", "sugar", "fiber",
                                                "sodium_mg")}))
    if starts:
        print(f"  warning: sections never found: {[s[0] for s in starts]}")
    return write("zaxbys", out)


if __name__ == "__main__":
    fetch()

"""Jack in the Box, from its own "2026 Nutrition Facts" poster PDF
(cdn.sanity.io/files/j2jr32rk/content-production/5cbdb27f...pdf, created
2025-12-03, the file jackinthebox.com links on 2026-11-21).

One huge page (1296 x 1728 pt) with two columns of items, so plain text
extraction comes out scrambled. Rows are rebuilt from text *positions* (the
approach zaxbys.py uses): a name sits at the left edge of a column, and its
numbers are the runs of digits to its right at the same height, read left to
right. Allergen letters ("SEMWss") lead each run and are dropped.

Columns: Serving (g), Calories, Calories from Fat, Fat, Sat Fat, Trans Fat,
Cholesterol, Sodium, Potassium, Carbs, Fiber, Sugar, Protein.

A few blocks of the poster ("Better for You") have their digits run together
out of order, and position can't recover them. So a row is kept only if it has
exactly 13 numbers AND two independent checks pass: calories from fat is about
9 x fat, and 4P + 4C + 9F is near the calories. Rows that fail are left to the
model (printed as "skipped").

usage: python jack_in_the_box.py
"""

import re
from collections import defaultdict

from common import REPO, row, write

RAW = REPO / "data" / "restaurants" / "raw"
URL = "https://www.jackinthebox.com/food/nutrition"
COLS = ("serving_g", "calories", "cal_fat", "fat", "sat_fat", "trans_fat", "chol", "sodium_mg", "potassium",
        "carbs", "fiber", "sugar", "protein")
# (name column x range, number area x range) for the left and right halves.
SIDES = [((80, 265), (265, 685)), ((685, 865), (865, 1290))]
NUMTOK = re.compile(r"<?\d+(?:\.\d+)?")
SKIP_NAME = re.compile(r"^(\^|\*|Allergens|Better for You|Burgers|Kids|Breakfast|Chicken|Tacos|Salads|Sides|"
                       r"Desserts|Drinks|Shakes|Sauces|Jack's Deals|Munchie)", re.I)


def unkern(name):
    """'C hocolate Overload™ C ak e' -> 'Chocolate Overload™ Cake'. Only names
    carrying a lone capital letter (the kerned font's signature) are touched."""
    toks = name.split()
    if not any(re.fullmatch(r"[A-Z]", t) for t in toks):
        return name
    out = []
    for t in toks:
        if out and (re.fullmatch(r"[A-Z]", out[-1][-1:]) and len(out[-1]) == 1 or re.match(r"[a-z]", t)) \
                and t not in ("with", "and", "or", "of", "&"):
            out[-1] += t
        else:
            out.append(t)
    return " ".join(out)


def tidy(name):
    name = unkern(name.replace("’", "'"))
    name = name.replace("®", "").replace("™", "").replace("^", "").replace("*", "")
    name = re.sub(r"\s+\.", ".", name)                       # "Jr . Jumbo Jack"
    name = re.sub(r"\(\s*(\d+)\s*(pc|Tacos?)\s*\.?\s*\)", lambda m: f"({m.group(1)} {m.group(2)}.)"
                  if m.group(2) == "pc" else f"({m.group(1)} {m.group(2)})", name)  # "( 8pc.)"
    return re.sub(r"\s+", " ", name).strip()


# x of each column header on the left half (the right half is the same, shifted).
HEADER_X = (320, 350, 379, 408, 436, 461, 487, 517, 548, 577, 601, 624, 649)


def place(parts, shift):
    """Put a row's number pieces into the 13 columns. The poster draws most of a
    row as one long run, but some numbers as separate pieces sitting at their own
    column ("15" for saturated fat at x 430). So: every piece but the first-drawn
    is placed by the nearest column header (moving right if that column is
    taken), and the first run's numbers fill the columns left over, in order."""
    parts = sorted(parts)
    slots = [None] * len(COLS)
    for x, t in parts[1:]:
        col = min(range(len(COLS)), key=lambda i: abs(HEADER_X[i] + shift - x))
        for n in NUMTOK.findall(t):
            while col < len(COLS) and slots[col] is not None:
                col += 1
            if col >= len(COLS):
                return None
            slots[col] = n
            col += 1
    first = NUMTOK.findall(parts[0][1]) if parts else []
    free = [i for i, s in enumerate(slots) if s is None]
    if len(first) != len(free):
        return None
    for i, n in zip(free, first):
        slots[i] = n
    return slots


def plausible(v):
    f = lambda k: float(v[k].lstrip("<"))  # noqa: E731
    cal, fat = f("calories"), f("fat")
    est = 4 * f("protein") + 4 * f("carbs") + 9 * fat
    return (abs(f("cal_fat") - 9 * fat) <= max(15, 0.15 * f("cal_fat"))
            and abs(est - cal) <= max(40, 0.2 * cal)
            and f("sat_fat") <= fat + 0.5)


def fetch():
    from pypdf import PdfReader

    path = sorted(RAW.glob("jack-in-the-box_nutrition_*.pdf"))[-1]
    cells = []

    def visit(text, cm, tm, *_):
        if text.strip():
            cells.append((cm[5] + tm[5], cm[4] + tm[4], text.strip()))

    PdfReader(path).pages[0].extract_text(visitor_text=visit)
    out, skipped = [], []
    for (nx0, nx1), (dx0, dx1) in SIDES:
        names = [(y, x, t) for y, x, t in cells if nx0 <= x < nx1 and re.search(r"[a-z]", t)]
        runs = [(y, x, t) for y, x, t in cells if dx0 <= x < dx1 and NUMTOK.search(t)]
        # Give each run of numbers to the nearest name within 3 pt of height.
        owned = defaultdict(list)
        for y, x, t in runs:
            near = min(names, key=lambda n: abs(n[0] - y), default=None)
            if near and abs(near[0] - y) <= 3:
                owned[(near[0], near[1], near[2])].append((x, t))
        for (y, x, name), parts in sorted(owned.items(), key=lambda kv: -kv[0][0]):
            if SKIP_NAME.match(name):
                continue
            # The right half's runs start at x 871 against the left's 272.
            nums = place(parts, 0 if nx0 < 600 else 599)
            item = tidy(name)
            if nums is None or len(nums) != len(COLS):
                skipped.append((item, "columns"))
                continue
            v = dict(zip(COLS, nums))
            if not plausible(v):
                skipped.append((item, "checks"))
                continue
            size = ""
            m = re.search(r"\s*-?\s*(\d+\s*(?:fl\.?\s*)?oz\.?)$", item, re.I)
            if m:
                item, size = item[:m.start()].strip(" -"), m.group(1).replace("fl. ", "fl ")
            out.append(row("Jack in the Box", "", item, URL, size=size, serving_g=v["serving_g"],
                           **{k: v[k] for k in ("calories", "protein", "carbs", "fat", "sugar", "fiber",
                                                "sodium_mg")}))
    print(f"  skipped {len(skipped)} rows the poster's layout scrambled: {skipped[:12]}")
    return write("jack-in-the-box", out)


if __name__ == "__main__":
    fetch()

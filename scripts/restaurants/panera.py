"""Panera Bread, from its own Nutrition Guide PDF
(panerabread.com/content/dam/panerabread/documents/c10-26-nutrition-guide.pdf,
"Effective: 11/4/2026", linked from its allergen-and-nutrition page).

The site answers scripts with 403, so the PDF was saved through Chrome with
Danny's OK (2026-11-21) to data/restaurants/raw/panera-bread_nutrition_<date>.pdf.

Each row: name, serving ("1 Bagel", "1/2 Salad", "20 fl oz (591 mL)"), then
Calories, Calories from Fat, Fat, Sat Fat, Trans Fat, Cholesterol, Sodium,
Carbs, Fiber, Sugars, Protein, and a caffeine column ("N/A" for food, a number
for drinks) that is dropped. The serving goes into `size`. Names already carry
Panera's own portion words ("- Half", "- Whole", "- Bread Bowl", "- Group").

usage: python panera.py
"""

import re

from common import REPO, pdf_rows, row, write

RAW = REPO / "data" / "restaurants" / "raw"
URL = "https://www.panerabread.com/en-us/menu/nutritious-eating/allergen-and-nutrition-information.html"
COLS = ("calories", "cal_fat", "fat", "sat_fat", "trans_fat", "chol", "sodium_mg", "carbs", "fiber",
        "sugar", "protein")

# Page header and the column header block, repeated on every page.
HEADER = re.compile(r"^(Panera Bread.? Nutrition Guide|Effective:|.? ?\d{4} Panera Bread|Serving Size|"
                    r"Calories|Fat \(kcal\)|Fat \(g\)|Saturated Fat|\(g\)|\(mg\)|Trans Fatty|Cholesterol|"
                    r"Sodium|Carbohydrates|Total Dietary|Fiber \(g\)|Total Sugars|Protein|Caffeine|Approx\.|"
                    r"Beverages only)")
# The column header can also arrive glued onto a row's front.
HEADER_GLUE = re.compile(r"^.*?Beverages only\s+")
HEADING = re.compile(r"^[A-Z][A-Z0-9 &'/,.()-]{3,}$")
GLUED_HEADING = re.compile(r"^((?:[A-Z][A-Z&'/,-]+\s+){1,5})(?=[A-Z0-9][a-z0-9]|\d)")
# The serving: the last "<number> <words>" run, with any "(...)" after it.
SERVING = re.compile(r"^(.*\S)\s+((?:\d+\s)?\d+(?:\.\d+)?(?:/\d+)?\s+[^\d\s][^()]*?)\s*$")
PAREN = re.compile(r"\s*(\([^()]*\)?)\s*$")


def split_serving(name):
    paren = ""
    m = PAREN.search(name)
    if m and re.search(r"\d", m.group(1)):
        paren, name = m.group(1), name[:m.start()]
    m = SERVING.match(name)
    if not m:
        return name, paren
    name, serving = m.group(1), m.group(2)
    return name, f"{serving} {paren}".strip()


def fetch():
    path = sorted(RAW.glob("panera-bread_nutrition_*.pdf"))[-1]
    out, category = [], ""
    for name, nums, held in pdf_rows(path, len(COLS), is_header=lambda l: bool(HEADER.match(l)),
                                     trailing_junk=r"\s+N/A\s*$", optional_tail=1):
        for h in held:
            if HEADING.match(h):
                category = h.title().replace("'S", "'s")
                prefix = " ".join(held[:held.index(h) + 1])
                if name.startswith(prefix):
                    name = name[len(prefix):].strip()
        name = HEADER_GLUE.sub("", name)
        m = GLUED_HEADING.match(name)
        if m and len(m.group(1).split()) >= 2:
            category, name = m.group(1).strip().title(), name[m.end():]
        # "Toasted Caprese Focaccia - Whole 1sandwich": the guide dropped a space.
        name = re.sub(r"\s(\d+)(sandwich|salad|bowl)\b", r" \1 \2", name, flags=re.I)
        # A guide line short a column ("Kettle Cooked Potato Chips ... 17 <1 2",
        # ten numbers for eleven columns) never matches, so it is held and glued
        # onto the next row. Cut at its numbers; that item is left to the model.
        name = re.sub(r"^.*?\d(?:\s+[\d<][\d.-]*){4,}\s+(?=[A-Z])", "", name)
        name, size = split_serving(name)
        # "French Baguette - Side Portion 3 1/2 inch slice": a mixed number.
        m = re.search(r"\s(\d+)$", name)
        if m and re.match(r"\d+/\d+\s", size):
            name, size = name[:m.start()], f"{m.group(1)} {size}"
        name = re.sub(r"\s+About$", "", name)
        name = re.sub(r"\s+", " ", name).strip(" -")
        size = re.sub(r"\s+", " ", size)
        if not name or len(name) > 110:
            continue
        v = dict(zip(COLS, nums))
        out.append(row("Panera Bread", category, name, URL, size=size,
                       **{k: v.get(k) for k in ("calories", "protein", "carbs", "fat", "sugar", "fiber",
                                                "sodium_mg")}))
    return write("panera-bread", out)


if __name__ == "__main__":
    fetch()

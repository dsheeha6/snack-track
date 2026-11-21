"""Subway, from its own U.S. Nutrition Information PDF ("October 2026"),
linked from subway.com/en-us/menunutrition/nutrition as
media.subway.com/dam/urn:aaid:aem:f20a4541-.../us-nutrition-en.pdf.

Scripts get nothing from media.subway.com (they time out with 0 bytes), so the
PDF was saved through Chrome with Danny's OK (2026-11-21) to
data/restaurants/raw/subway_nutrition_<date>.pdf.

Every row is one line: name, then 16 numbers: Serving (g), Calories, Fat, Sat
Fat, Trans Fat, Cholesterol, Sodium, Carbs, Fiber, Sugars, Added Sugars,
Protein, then four %DV columns. The same names appear under 6" sandwiches,
wraps, salads and protein bowls at different numbers, so the section is written
into the item ("Steak Philly Wrap"). The guide lists 6" only and says "one
footlong = two 6" servings", so each 6" sub also gets a doubled Footlong row.

These are the menu builds, cheese and sauce included, so they run well above
the old Nutritionix rows (6" Black Forest Ham 280 -> 480), which were bread,
meat and vegetables only. That bare build is the guide's "Fresh Fit" section,
kept as size "Fresh Fit".

usage: python subway.py
"""

import re

from common import REPO, num, row, write

RAW = REPO / "data" / "restaurants" / "raw"
URL = "https://www.subway.com/en-us/menunutrition/nutrition"
COLS = ("serving_g", "calories", "fat", "sat_fat", "trans_fat", "chol", "sodium_mg", "carbs", "fiber",
        "sugar", "added_sugar", "protein", "vit_a", "vit_c", "calcium", "iron")
ROW = re.compile(r"^(.*?)((?:\s+<?\d+(?:\.\d+)?){16})\s*$")

# (pattern on a non-data line, section key). Checked in order; the first match
# sets the section until the next one.
SECTIONS = [
    (r'^6" Sandwiches', "sub"),
    (r"^Fresh Fit", "fresh fit"),
    (r"^Kids' Mini Sub", "kids"),
    (r"^Wraps\b", "wrap"),
    (r"^Protein Pockets", "pocket"),
    (r"^Salads$", "salad"),
    (r"^PROTEIN BOWLS", "bowl"),
    (r'^Egg Patty on 6" Artisan Italian', "bk italian"),
    (r'^Egg Patty on 6" Artisan Flatbread', "bk flatbread"),
    (r'^Egg Patty on 12" Wrap', "bk wrap"),
    (r'^8" Pizza', "pizza"),
    (r"^Sliders", "slider"),
    (r"^Breads\b", "Bread"),
    (r"^Sandwich Condiments", "Condiments"),
    (r"^Seasonings", "Seasonings and Spices"),
    (r"^Vegetables\b", "Vegetables"),
    (r"^Cheese\b", "Cheese"),
    (r"^Individual Proteins", "Proteins"),
    (r"^Cookies & Sides", "Cookies & Sides"),
    (r"^Soup", "soup"),
]
CATEGORY = {"sub": '6" Sandwiches', "fresh fit": '6" Sandwiches', "kids": "Kids' Mini Subs",
            "wrap": "Wraps", "pocket": "Protein Pockets", "salad": "Salads", "bowl": "Protein Bowls",
            "bk italian": "Breakfast", "bk flatbread": "Breakfast", "bk wrap": "Breakfast",
            "pizza": "Pizza", "slider": "Sliders", "soup": "Soup"}


def clean(name):
    name = name.replace("®", "").replace("**", "").replace("*", "")
    name = re.sub(r"\s+\(includes [^)]*\)", "", name)
    return re.sub(r"\s+", " ", name).strip(" ,")


def name_for(section, name):
    """(item, size) for a row in that section."""
    six = name.startswith('6" ')
    base = name[3:] if six else name
    return {
        "sub": (name, ""),
        "fresh fit": (name, "Fresh Fit"),
        "kids": (f"Kids Mini {name}", ""),
        "wrap": (f"{name} Wrap", ""),
        "pocket": (f"{name} Protein Pocket", ""),
        "salad": (f"{name} Salad", ""),
        "bowl": (f"{name} Protein Bowl", ""),
        "bk italian": (f'6" {base} on Artisan Italian', ""),
        "bk flatbread": (f'6" {base} Flatbread', ""),
        "bk wrap": (f"{base} Wrap", ""),
        "pizza": (f"{name} Pizza", '8"'),
        "slider": (f"{name} Slider", "1 slider"),
        "soup": (f"{name} Soup", "8 oz bowl"),
    }.get(section, (name, ""))


def fetch():
    from pypdf import PdfReader

    path = sorted(RAW.glob("subway_nutrition_*.pdf"))[-1]
    out, section = [], ""
    for page in PdfReader(path).pages:
        for line in (page.extract_text() or "").splitlines():
            line = re.sub(r"\s+", " ", line).strip()
            m = ROW.match(line)
            if not m:
                for pattern, key in SECTIONS:
                    if re.match(pattern, line):
                        section = key
                        break
                continue
            v = dict(zip(COLS, m.group(2).split()))
            item, size = name_for(section, clean(m.group(1)))
            category = CATEGORY.get(section, section)
            macros = {k: v[k] for k in ("calories", "protein", "carbs", "fat", "sugar", "fiber", "sodium_mg")}
            out.append(row("Subway", category, item, URL, size=size, serving_g=v["serving_g"], **macros))
            if section in ("sub", "fresh fit", "bk italian", "bk flatbread") and item.startswith('6" '):
                double = {k: (num(x) or 0) * 2 for k, x in macros.items()}
                out.append(row("Subway", category, "Footlong " + item[3:], URL,
                               size="Fresh Fit" if section == "fresh fit" else "",
                               serving_g=(num(v["serving_g"]) or 0) * 2 or None, **double))
    return write("subway", out)


if __name__ == "__main__":
    fetch()

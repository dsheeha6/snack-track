"""Panda Express, from the nutrition table on its own page
(pandaexpress.com/nutritioninformation).

The site answers scripts with 403, so the table was read in Chrome on 2026-11-07
and saved verbatim to data/restaurants/raw/panda-express_nutrition_<date>.txt (one
row per line, with the page's own checksum in the header so a copying slip shows
up). This file only turns that capture into rows.

Portions are the page's: entrees ~6 oz, bases 12 oz, cub (kids) meal pieces
smaller. Cub-meal rows keep a "kids" size so they never stand in for a regular one.

usage: python panda_express.py
"""

import re

from common import REPO, row, write

RAW = REPO / "data" / "restaurants" / "raw"
URL = "https://www.pandaexpress.com/nutritioninformation"
COLS = ("calories", "cal_fat", "fat", "sat_fat", "trans_fat", "chol", "sodium_mg", "carbs", "fiber",
        "sugar", "protein")
SECTIONS = ["Bases", "Vegetables", "Chicken", "Chicken Breast", "Beef", "Seafood", "Appetizers", "Soup",
            "Sauces & More", "Cub Meal", "Cub Meal", "Cub Meal", "Beverages"]
ENTREES = {"Vegetables", "Chicken", "Chicken Breast", "Beef", "Seafood"}
# Words title() gets wrong.
FIX = {"Kid'S": "Kid's", "Barq'S": "Barq's", "Hi-C": "Hi-C", "Xxx": "XXX", "Tx Only": "TX only",
       "(Entree)": "", "Coca-Cola": "Coca-Cola"}


def title(s):
    s = s.title()
    for a, b in FIX.items():
        s = s.replace(a, b)
    return re.sub(r"\s+", " ", s).strip()


def fetch():
    path = sorted(RAW.glob("panda-express_nutrition_*.txt"))[-1]
    out = []
    for line in open(path, encoding="utf-8"):
        if not line.strip() or line.startswith("#"):
            continue
        sec, name, portion, nums = line.rstrip("\n").split("|")
        nums = nums.split(",")
        if any("-" in n for n in nums):
            continue  # "Panda Crafted Beverages 140-240": a range, not loadable
        category, name = SECTIONS[int(sec)], title(name)
        v = dict(zip(COLS, nums))
        oz = re.fullmatch(r"\.?\d+(?:\.\d+)?", portion)
        serving_g = round(float(portion) * 28.35, 1) if oz else None
        if category == "Beverages":
            word = {"12": "kids", "22": "small", "30": "medium", "42": "large"}.get(portion)
            size = f"{word} ({portion} oz)" if word else f"{portion} oz"
        elif category == "Cub Meal":
            size = f"kids (cub meal, {portion} oz)"
        elif category in ENTREES:
            size = f"entree ({portion} oz)"
        elif category == "Bases":
            size = f"side ({portion} oz)"
        elif oz:
            size = f"{portion} oz"
        else:
            size = portion.lower().replace(" / ", ", ").replace("pcs", "pieces")
        if name == "Super Greens" and int(sec) == 1:
            name = "Super Greens"  # the entree-size portion; size tells it apart
        out.append(row("Panda Express", category, name, URL, size=size, serving_g=serving_g,
                       **{k: v[k] for k in ("calories", "protein", "carbs", "fat", "sugar", "fiber",
                                            "sodium_mg")}))
    return write("panda-express", out)


if __name__ == "__main__":
    fetch()

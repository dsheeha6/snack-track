"""In-N-Out Burger, from its own Nutrition Facts PDF ("January 2026"),
in-n-out.com/docs/default-source/downloads/nutrition_info.pdf, linked from
in-n-out.com/menu/nutrition-info.

The PDF URL answers scripts with a bot challenge, so it was saved through
Chrome with Danny's OK (2026-11-21) to
data/restaurants/raw/in-n-out-burger_nutrition_<date>.pdf.

Food rows: name, Serving (g), Calories, Calories from Fat, Fat, Sat Fat, Trans
Fat, Cholesterol, Sodium, Carbs, Fiber, Sugars, Protein. A burger's "with
mustard & ketchup instead of spread" and "Protein Style" lines are variants of
the burger above them. Shakes and hot drinks give the serving in ounces
("15oz.") instead of grams.

Drinks: a name line, then one line per size carrying two sets of Serving (fl
oz), Calories, Fat, Sodium, Carbs, Sugars, Protein: with ice, then without.

usage: python in_n_out.py
"""

import re

from common import REPO, row, write

RAW = REPO / "data" / "restaurants" / "raw"
URL = "https://www.in-n-out.com/menu/nutrition-info"
N = r"(<?\d+(?:\.\d+)?)"
FOOD = re.compile(r"^(.+?)\s+(\d+|\d+oz\.)\s+" + r"\s+".join([N] * 11) + r"$")
DRINK = re.compile(r"^(Sm|Med|Lg|X-Lg)\s+" + r"\s+".join([r"(\d+)oz\."] + [N] * 6 + [r"(\d+)oz\."] + [N] * 6) + r"$")
SIZES = {"Sm": "Small", "Med": "Medium", "Lg": "Large", "X-Lg": "X-Large"}
VARIANTS = {"with mustard & ketchup instead of spread": "Mustard & Ketchup (Instead of Spread)",
            "Protein Style® (Bun replaced with Lettuce)": "Protein Style (Bun Replaced with Lettuce)"}


def tidy(s):
    s = s.replace("®", "").replace("’", "'").replace("w/Onion", "with Onion")
    return re.sub(r"\s+", " ", s).strip(" *")


def fetch():
    from pypdf import PdfReader

    path = sorted(RAW.glob("in-n-out-burger_nutrition_*.pdf"))[-1]
    out, burger, drink = [], "", ""
    for line in PdfReader(path).pages[0].extract_text().splitlines():
        line = re.sub(r"\s+", " ", line).strip()
        m = FOOD.match(line)
        if m:
            name, serving = m.group(1), m.group(2)
            v = dict(zip(("calories", "cal_fat", "fat", "sat_fat", "trans_fat", "chol", "sodium_mg", "carbs",
                          "fiber", "sugar", "protein"), m.groups()[2:]))
            if name in VARIANTS:
                item, category = f"{burger}, {VARIANTS[name]}", burger.split(" with")[0]
            elif name.startswith("with "):  # "with Marshmallows" under Hot Cocoa
                item, category = f"{out[-1]['item']} {name}", out[-1]["category"]
            else:
                item = tidy(name)
                if "Onion" in item:
                    burger = item
                category = ("Shakes" if "Shake" in item else "Fries" if "Fries" in item
                            else item.split(" with")[0] if "Onion" in item else "Beverages")
            oz = serving.endswith("oz.")
            out.append(row("In-N-Out Burger", category, item, URL,
                           size=f"{serving[:-3]} oz" if oz else f"{serving} grams",
                           serving_g=None if oz else serving,
                           **{k: v[k] for k in ("calories", "protein", "carbs", "fat", "sugar", "fiber",
                                                "sodium_mg")}))
            continue
        m = DRINK.match(line)
        if m and drink:
            g = m.groups()
            for ice, vals in (("With Ice", g[1:8]), ("Without Ice", g[8:15])):
                v = dict(zip(("oz", "calories", "fat", "sodium_mg", "carbs", "sugar", "protein"), vals))
                out.append(row("In-N-Out Burger", "Beverages", f"{drink} ({ice})", URL,
                               size=f"{SIZES[g[0]]} ({v['oz']} oz)", fiber=0,
                               **{k: v[k] for k in ("calories", "protein", "carbs", "fat", "sugar", "sodium_mg")}))
            continue
        # A drink's name line: short, no digits, followed by its size rows.
        if line and not re.search(r"\d", line) and len(line) < 40 and not line.endswith((".", ":")):
            drink = tidy(line)
    return write("in-n-out-burger", out)


if __name__ == "__main__":
    fetch()

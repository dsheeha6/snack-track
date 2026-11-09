"""Domino's, from its own Nutrition Guide PDF (September 2025, cache.dominos.com).

Build-your-own pizza pages list crust, sauce, cheese and toppings per fraction of a
pizza, one page per size and crust. The specialty page prints its names in a separate
text block from its numbers, so they're assigned by the table's alphabetical order;
compared against the old rows on calories and protein to confirm (see SOURCES.md).

usage: python dominos.py
"""

import re
from pathlib import Path

from pypdf import PdfReader

from common import REPO, clean_name, row, write

RAW = REPO / "data" / "restaurants" / "raw"
URL = "https://www.dominos.com/en/pages/content/nutritional/nutrition.jsp"
COLS = ("weight", "calories", "fat", "sat_fat", "trans_fat", "chol", "sodium_mg", "carbs", "fiber",
        "sugar", "added_sugar", "protein")
ROW = re.compile(r"^(.*?)\s*" + r"\s+".join([r"(<?\d+(?:\.\d+)?)"] * 12) + r"$")
SERVING = re.compile(r"^(.*?)\s*((?:\d+(?:\.\d+)?|\d/\d)\s*(?:pieces?|cake|brownie|cup|Sandwich|Dish|bread bowl|"
                     r"container|oz packet|of Loaded Tots))$", re.I)
TITLE = re.compile(r'\d+" (Extra Small|Small|Medium|Large|Extra Large) (.+? Pizza)')
SPECIALTY = ["Buffalo Chicken", "Cali Chicken Bacon Ranch", "Deluxe", "ExtravaganZZa", "Honolulu Hawaiian",
             "MeatZZa", "Memphis BBQ Chicken", "Pacific Veggie", "Philly Cheese Steak", "Spinach & Feta",
             "Ultimate Pepperoni", "Wisconsin 6 Cheese"]
SIZES = {"S": "Small", "M": "Medium", "L": "Large", "XL": "Extra Large"}
BREAKFAST = {"HAM & BACON BREAKFAST PIZZA": ("Ham & Bacon Breakfast Pizza", "Medium"),
             "Ham & Bacon Breakfast Pizza": ("Ham & Bacon Breakfast Pizza", "Large"),
             "BREAKFAST PIZZA": ("Breakfast Pizza", "Medium"), "Breakfast Pizza": ("Breakfast Pizza", "Large")}
PASTA = iter(["Chicken Alfredo Penne Pasta in Bread Bowl", "Chicken Alfredo Penne Pasta",
              "Italian Sausage Marinara Penne Pasta in Bread Bowl", "Italian Sausage Marinara Penne Pasta"])
HOAGIES = ("Classic", "Bacon Cheddar", "Buffalo Ranch", "Mushroom Delight", "Zesty")
DIPS = ("Honey BBQ", "Blue Cheese", "Garlic", "Hot Buffalo", "Marinara", "Ranch", "Sweet Icing",
        "Sweet Mango Habanero")


def lines(page):
    for l in (page.extract_text() or "").splitlines():
        yield re.sub(r"\s+", " ", clean_name(l).replace("�", "'")).strip()


def add(out, category, item, size, m):
    v = dict(zip(COLS, m.groups()[1:]))
    if v["calories"] is None:
        return
    out.append(row("Domino's", category, item, URL, size=size, serving_g=v["weight"],
                   **{k: v[k] for k in ("calories", "protein", "carbs", "fat", "sugar", "fiber", "sodium_mg")}))


def side_category(name):
    if "Sandwich" in name:
        return "Oven-Baked Sandwiches"
    if "Tots" in name:
        return "Loaded Tots"
    if "Salad" in name or "Dressing" in name or "Balsamic" in name:
        return "Salads & Salad Dressing"
    if "Pasta" in name or "Mac" in name:
        return "Penne Pasta"
    if "Wings" in name or "Chicken" in name:
        return "Chicken"
    if "Cake" in name or "Brownie" in name or "Cinnamon" in name:
        return "Desserts"
    return "Breads"


def fetch():
    path = sorted(Path(RAW).glob("dominos_nutrition_*.pdf"))[-1]
    pages = PdfReader(path).pages
    out = []
    for i in range(1, 14):  # build-your-own, one page per size x crust
        text = list(lines(pages[i]))
        title = TITLE.search(" ".join(text))
        size, crust = title.group(1), title.group(2).replace("Crunchy Thin Pizza", "Crunchy Thin Crust Pizza")
        portion = re.search(r"of (\d/\d) of Pizza", " ".join(text)).group(1)
        seen = set()
        for l in text:
            m = ROW.match(l)
            if not m:
                continue
            name = re.sub(r"\s*\(Serving Size is.*\)", " Crust", m.group(1)).strip().rstrip("*")
            pizza = crust
            # Cheese is listed twice: first for a cheese-only pizza, then the lighter
            # amount used alongside other toppings.
            if name in ("Regular Cheese", "Light Cheese", "Extra Cheese") and name not in seen:
                seen.add(name)
                pizza = re.sub(r" Pizza$", " Cheese Only Pizza", crust)
            add(out, f"Build Your Own Pizza - {size} {crust}", f"{name}, Portion for {size} {pizza}",
                f"{portion} of pizza", m)
    rows = [ROW.match(l) for l in lines(pages[14])]
    rows = [m for m in rows if m and re.match(r"(S|M|L|XL) \(1/\d pizza\)", m.group(1))]
    assert len(rows) == len(SPECIALTY) * 4, len(rows)
    for n, m in enumerate(rows):
        sz, frac = re.match(r"(S|M|L|XL) \((1/\d) pizza\)", m.group(1)).groups()
        add(out, "Specialty Pizzas", f"{SPECIALTY[n // 4]} Hand Tossed Pizza, {SIZES[sz]}", f"{frac} of pizza", m)
    for l in lines(pages[15]):
        m = ROW.match(l)
        if m and m.group(1) in BREAKFAST:
            name, size = BREAKFAST[m.group(1)]
            add(out, "Breakfast Pizzas", f"{name}, {size} Hand Tossed", "1/8 of pizza", m)
    for p in (16, 17):
        for l in lines(pages[p]):
            m = ROW.match(l)
            s = m and SERVING.match(m.group(1))
            if not s:
                continue
            name, size = s.group(1).strip(), s.group(2).lower()
            if not name:
                name = next(PASTA, None) if p == 16 else None
                if not name:
                    continue
            if "sandwich" in size:
                name += " Sandwich"
            elif name.startswith(("5-Cheese", "Spicy Buffalo 5")) and "Pasta" not in name:
                name += " Penne Pasta"
            if name in DIPS:
                add(out, "Dipping Cups", f"{name} Dipping Cup", size, m)
            elif name == "Nacho Cheese Dipping Cup":
                add(out, "Dipping Cups", name, size, m)
            else:
                add(out, side_category(name), name, size, m)
    for l in lines(pages[18]):
        m = ROW.match(l)
        if m and m.group(1) in HOAGIES:
            add(out, "Hoagies", f"{m.group(1)} Hoagie" if m.group(1) != "Bacon Cheddar" else "Bacon Cheddar Hoagie",
                "1/2 hoagie", m)
    return write("dominos", out)


if __name__ == "__main__":
    fetch()

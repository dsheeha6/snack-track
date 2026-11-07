"""Wingstop, from its own Nutritional Guide PDF (wingstop.com/nutrition links
s3.amazonaws.com/wingstop.com/assets/static/WSR18-0009-Corporate-NutritionalGuide-
JumboWings-HR_OFFICAL.pdf; created 2025-04-11, still the linked file 2026-11-07).

Wings, boneless, tenders and the sandwich are listed per piece *per flavor*, with
the flavor already in the numbers. So unlike Buffalo Wild Wings (see the wing-chain
trap in SOURCES.md) the sauce is never a row of its own, and "10 lemon pepper
wings" is ten of the Lemon Pepper wing row.

Pages 1-2 hold two tables each, told apart only by order (the headings are printed
below them). Page 3 is sides; page 4 drinks, in a different column order.

usage: python wingstop.py
"""

import re

from common import NUMTOK, REPO, clean_name, row, write

RAW = REPO / "data" / "restaurants" / "raw"
URL = "https://www.wingstop.com/nutrition"
COLS = ("calories", "fat", "sat_fat", "trans_fat", "chol", "sodium_mg", "carbs", "fiber", "sugar",
        "added_sugar", "protein", "vit_d", "calcium", "iron", "potassium")
AMOUNT = r"((?:Regular |Large )?\d+(?:\.\d+)?\s?(?:ea|oz Cup|oz|Sticks))"
ROW = re.compile(r"^(.*?)\s+" + AMOUNT + r"\s+\((\d+(?:\.\d+)?)g\)\s+"
                 + r"\s+".join([NUMTOK] * len(COLS)) + r"$")
DRINK_COLS = ("ml", "calories", "cal_fat", "fat", "sat_fat", "sugar", "sodium_mg", "carbs")
DRINK = re.compile(r"^(.*?)\s+(\d+)oz (Regular|Large)\s+" + r"\s+".join([NUMTOK] * len(DRINK_COLS)) + r"$")
# (page, table on that page) -> category, item suffix, size for one piece
TABLES = {
    (0, 0): ("Classic Wings", "Classic Wing", "1 wing"),
    (0, 1): ("Boneless Wings", "Boneless Wing", "1 piece"),
    (1, 0): ("Chicken Tenders", "Tender", "1 tender"),
    (1, 1): ("Chicken Sandwich", "Chicken Sandwich", ""),
}


def fetch():
    from pypdf import PdfReader

    path = sorted(RAW.glob("wingstop_nutrition_*.pdf"))[-1]
    out = []
    for p, page in enumerate(PdfReader(path).pages):
        table = -1
        for raw in (page.extract_text() or "").splitlines():
            line = re.sub(r"\s+", " ", clean_name(raw)).strip()
            if line.startswith("Total ") and "Saturated" in line:
                table += 1
                continue
            m = DRINK.match(line)
            if m:
                v = dict(zip(DRINK_COLS, m.groups()[3:]))
                name = m.group(1).replace(" - ", " ")
                # Lipton Tea - Sweet -> Lipton Sweet Tea
                name = re.sub(r"^Lipton Tea (\w+)$", r"Lipton \1 Tea", name)
                out.append(row("Wingstop", "Beverages", name, URL,
                               size=f"{m.group(3).lower()} ({m.group(2)} oz)", protein=0,
                               **{k: v[k] for k in ("calories", "carbs", "fat", "sugar", "sodium_mg")}))
                continue
            m = ROW.match(line)
            if not m:
                continue
            name, amount, grams = m.group(1).strip(), m.group(2), m.group(3)
            v = dict(zip(COLS, m.groups()[3:]))
            if (p, table) in TABLES:
                category, suffix, size = TABLES[(p, table)]
                name = f"{name} {suffix}"
            else:
                category = "Sides"
                size_word = re.match(r"(Regular|Large) ", amount)
                if size_word:
                    size = f"{size_word.group(1).lower()} ({amount[size_word.end():]})"
                else:
                    size = "" if amount == "1ea" else amount.replace("ea", " pieces")
                if name.startswith("Veggie Sticks "):
                    name = name.replace("Veggie Sticks ", "") + " Sticks"
            out.append(row("Wingstop", category, name, URL, size=size, serving_g=grams,
                           **{k: v[k] for k in ("calories", "protein", "carbs", "fat", "sugar", "fiber",
                                                "sodium_mg")}))
    return write("wingstop", out)


if __name__ == "__main__":
    fetch()

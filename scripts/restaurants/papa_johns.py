"""Papa John's, from its own nutrition pages (papajohns.com/company/nutritional-details/).

The tables render client-side, so they were read in Chrome on 2026-11-08 and saved
to data/restaurants/raw/papa-johns_nutrition_<date>.txt. This only parses that.

Not captured: drinks (bottle sizes of Pepsi products) and per-slice toppings, cheese,
crust and sauce add-ons, where the parser's own estimate is fine. Canada-only and
"no longer available" items are left out.

usage: python papa_johns.py
"""

from common import REPO, row, write

RAW = REPO / "data" / "restaurants" / "raw"
URL = "https://www.papajohns.com/company/nutritional-details/index.html"
KEYS = ("calories", "protein", "carbs", "fat", "sugar", "fiber", "sodium_mg")
CRUST = {"O": "Original Crust", "E": "Epic Stuffed Crust", "T": "Thin Crust", "G": "Gluten Free",
         "P": "Pan Crust"}
SIZE = {"PFO": "Pizza for One", "S": "Small", "M": "Medium", "L": "Large", "XL": "Extra Large"}


def macros(vals):
    return {k: (v if v != "" else None) for k, v in zip(KEYS, vals)}


def fetch():
    path = sorted(RAW.glob("papa-johns_nutrition_*.txt"))[-1]
    out = []
    for line in open(path, encoding="utf-8"):
        if not line.strip() or line.startswith("#"):
            continue
        section, name, data = line.rstrip("\n").split("|")
        if section == "pizza":
            for col in data.split(" "):
                crust, size, slices, *vals = col.split("/")
                said = "Stuffed Crust" in name or "Pan Crust" in name  # don't say it twice
                label = ", ".join(x for x in (name, None if said else CRUST[crust], SIZE.get(size)) if x)
                out.append(row("Papa John's", "Specialty Pizzas", label, URL,
                               size=f"1 slice ({slices} per pizza)", **macros(vals)))
        else:
            for col in data.split(" ~ "):
                size, *vals = col.split("/")
                out.append(row("Papa John's", section, name, URL, size=size, **macros(vals)))
    return write("papa-johns", out)


if __name__ == "__main__":
    fetch()

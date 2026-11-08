"""Local test of parse-meal's locked plain foods, without deploying.

Mirrors the function's staple path: same SYSTEM, STAPLE_RULES, line format, key
filter, 2x guard and tool as index.ts / staples.ts. Meals tagged "restaurant"
get no staple lines, standing in for the function's skip when a chain matches.

usage: python ab_staples.py <meals.jsonl> <n> <out.json> <on|off>
env: PROBE_MODEL (default claude-sonnet-5)
"""
import json, os, re, sys, statistics, time, unicodedata, urllib.request
from concurrent.futures import ThreadPoolExecutor

EVALS = r"C:\Users\dshee\Claude Code\snack-track\evals"
FN = r"C:\Users\dshee\Claude Code\snack-track\supabase\functions\parse-meal"
sys.path.insert(0, EVALS)
import run  # noqa
run.load_env_local()

meals_path, n, out, mode = sys.argv[1], int(sys.argv[2]), sys.argv[3], sys.argv[4]
src = open(os.path.join(FN, "index.ts"), encoding="utf-8", newline="").read()
system = re.search(r"const SYSTEM = `(.*?)`;", src, re.S).group(1)
rules = re.search(r"const STAPLE_RULES = `(.*?)`;", src, re.S).group(1)
t = re.search(r"const LOG_MEAL_TOOL = (\{.*?\n\}) as const;", src.replace("\r\n", "\n"), re.S).group(1)
t = re.sub(r"//.*", "", t)
t = re.sub(r"([{,]\s*)([A-Za-z_]+):", r'\1"\2":', t)
t = re.sub(r",(\s*[}\]])", r"\1", t)
tool = json.loads(t)
st = open(os.path.join(FN, "staples.ts"), encoding="utf-8").read()
STAPLES = [json.loads(l.strip().rstrip(",")) for l in st.splitlines() if l.strip().startswith('{"item"')]
base = os.environ.get("ANTHROPIC_BASE_URL", "https://api.anthropic.com").rstrip("/")
key = os.environ["ANTHROPIC_API_KEY"]
path = os.path.join(EVALS, meals_path)
meals = [json.loads(l) for l in open(path, encoding="utf-8") if l.strip()]
MACROS = ("calories", "protein", "carbs", "fat")


def normalise(s):
    s = unicodedata.normalize("NFD", s.lower())
    return "".join(c for c in s if not unicodedata.combining(c))


def within_one(a, b):
    if a == b:
        return True
    if abs(len(a) - len(b)) > 1:
        return False
    i = 0
    while i < len(a) and i < len(b) and a[i] == b[i]:
        i += 1
    return a[i + 1:] == b[i + 1:] or a[i:] == b[i + 1:] or a[i + 1:] == b[i:]


def lines_for(text):
    clean = normalise(text)
    compact = re.sub(r"[^a-z0-9]", "", clean)
    words = [w for w in re.split(r"[^a-z0-9]+", clean) if len(w) >= 5]
    return [s for s in STAPLES
            if any(k in compact or (len(k) >= 5 and any(within_one(w, k) for w in words)) for k in s["keys"])]


def one(meal):
    rows = [] if mode == "off" or "restaurant" in meal.get("tags", []) else lines_for(meal["text"])
    sys_blocks = [{"type": "text", "text": system}]
    if rows:
        listing = "\n".join(f"L{i+1} | {r['item']} | per {r['unit']} | {round(r['calories'])} cal" for i, r in enumerate(rows))
        sys_blocks.append({"type": "text", "text": f"{rules}\n\n{listing}"})
    body = json.dumps({"model": os.environ.get("PROBE_MODEL", "claude-sonnet-5"), "max_tokens": 2000,
                       "system": sys_blocks, "tools": [tool], "tool_choice": {"type": "tool", "name": "log_meal"},
                       "messages": [{"role": "user", "content": meal["text"]}]}).encode()
    for attempt in range(6):
        try:
            req = urllib.request.Request(base + "/v1/messages", data=body, headers={
                "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json"})
            with urllib.request.urlopen(req, timeout=120) as r:
                d = json.load(r)
            break
        except Exception:
            if attempt == 5:
                raise
            time.sleep(2 ** attempt)
    items = next(b for b in d["content"] if b["type"] == "tool_use")["input"]["items"]
    locked = slipped = 0
    for it in items:
        picks = [p for p in it.get("menu", []) if p.get("count", 0) > 0]
        if not picks or not all(isinstance(p["line"], int) and 1 <= p["line"] <= len(rows) and p["count"] <= 20 for p in picks):
            continue
        s = {k: sum(rows[p["line"] - 1][k] * p["count"] for p in picks) for k in MACROS}
        ratio = s["calories"] / it["calories"] if it["calories"] > 0 else 1
        if 0.5 <= ratio <= 2:
            it["model_calories"] = it["calories"]
            it.update(s)
            it["locked"] = True
            locked += 1
        else:
            slipped += 1
    pred = {k: float(sum(i[k] for i in items)) for k in MACROS}
    return {"id": meal["id"], "text": meal["text"], "tags": meal.get("tags", []), "kind": meal.get("kind"),
            "expected": meal.get("expected"), "expected_range": meal.get("expected_range"),
            "predicted": pred, "unresolved_items": [i["name"] for i in items if i.get("confidence") == "low"],
            "items": items, "locked": locked, "slipped": slipped, "usage": d.get("usage", {})}


allruns = []
with ThreadPoolExecutor(10) as ex:
    for i in range(n):
        res = list(ex.map(one, meals))
        entry = {"results": res}
        if res[0].get("expected"):
            entry["summary"] = run.score(res)
            print(f"run {i+1}: {entry['summary']['calories_mape']}%", flush=True)
        else:
            print(f"run {i+1} done", flush=True)
        allruns.append(entry)
json.dump(allruns, open(out, "w", encoding="utf-8"), indent=1)
if allruns[0].get("summary"):
    m = [r["summary"]["calories_mape"] for r in allruns]
    print(f"MEAN {statistics.mean(m):.2f}  SD {statistics.stdev(m):.2f}")

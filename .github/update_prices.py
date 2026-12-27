"""Write prices.js from TradeSkillMaster's public price file (https://tradeskillmaster.com/public-data).

Only the enchanting materials and the armor kits and such on this site are kept. The file is only downloaded when it has changed.
"""
import csv, datetime, io, json, sys, urllib.error, urllib.request
from pathlib import Path

URL = "https://public-data.tradeskillmaster.com/forever/eu/realm/normal-alliance/items.csv"
SITE = Path(__file__).resolve().parent.parent


def load(name, var):
    text = (SITE / name).read_text(encoding="utf-8")
    return json.loads(text.removeprefix(f"window.{var}=").rstrip().removesuffix(";"))


def main():
    shop = load("data.js", "SHOP")
    mats = shop["mats"]
    wanted = mats | {i: m for i, m in shop.get("items", {}).items() if m.get("sold")}
    old = load("prices.js", "PRICES") if (SITE / "prices.js").exists() else {"items": {}}
    req = urllib.request.Request(URL, headers={"User-Agent": "enchant-shop-prices/1.0"})
    if old.get("modified") and set(old["items"]) == set(wanted):  # same items: only fetch a newer file
        req.add_header("If-Modified-Since", old["modified"])
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            modified, body = r.headers.get("Last-Modified"), r.read().decode("utf-8")
    except urllib.error.HTTPError as e:
        if e.code == 304:
            print("No newer prices yet.")
            return
        raise
    rows = {row["itemId"]: row for row in csv.DictReader(io.StringIO(body))}
    items, found = {}, 0
    for i, m in wanted.items():
        row = rows.get(i)
        price = (int(row["minBuyout"] or 0) or int(row["marketValue"] or 0)) if row else 0
        found += bool(price) and i in mats
        price = price or old["items"].get(i)  # nobody is selling it right now: keep the last price
        options = [p for p in (price, m.get("vendor")) if p]
        items[i] = min(options) if options else None
    if found < len(mats) * 0.7:
        sys.exit(f"Only {found} of {len(mats)} materials have a price; keeping the old prices.")
    at = datetime.datetime.fromisoformat(next(iter(rows.values()))["updatedAt"].replace("Z", "+00:00"))
    out = {"at": int(at.timestamp()), "modified": modified, "items": items}
    (SITE / "prices.js").write_text("window.PRICES=" + json.dumps(out, separators=(",", ":")) + ";\n", encoding="utf-8")
    print(f"{found} of {len(mats)} materials priced, from {at:%d %b %H:%M} UTC")


if __name__ == "__main__":
    main()

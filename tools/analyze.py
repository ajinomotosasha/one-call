"""Data check, first-pick table and repeat-ban backtest. Prints aggregates only.

Usage:  python analyze.py         (run extract.py first)
"""
import json, math, os, pathlib
from collections import Counter, defaultdict

OUT = pathlib.Path(os.environ.get("DRAFT_OUT_DIR", "../draft-out"))
ORDER = "FSFSFSFSSFFSSFSFSFFS"          # F = team with first pick


def load():
    """draft-data-check: keep only games with a full, readable draft and one winner."""
    raw = [json.loads(line) for line in open(OUT / "games.jsonl", encoding="utf-8")]
    kept, dropped, seen = [], Counter(), set()
    for g in raw:
        winners = [t["id"] for t in g["teams"] if t["won"]]
        picks = [a for a in g["draft"] if a[1] == "pick"]
        why = ("duplicate" if g["game"] in seen else "second feed session" if g["session"] > 1
               else "not finished" if not g["finished"] else "no draft" if not g["draft"]
               else "no single winner" if len(winners) != 1 else "not 10 picks" if len(picks) != 10 else None)
        seen.add(g["game"])
        if why:
            dropped[why] += 1
            continue
        g["first"] = picks[0][2]          # from draft order, never from side
        g["first_side"] = next(t["side"] for t in g["teams"] if t["id"] == g["first"])
        g["first_won"] = winners[0] == g["first"]
        g["year"] = g["sched"][:4]
        kept.append(g)
    kept.sort(key=lambda g: (g["start"] or g["sched"], g["no"]))
    print(f"loaded {len(raw)}, kept {len(kept)}, dropped {dict(dropped)}")
    odd = sum("".join("F" if a[2] == g["first"] else "S" for a in g["draft"]) != ORDER for g in kept)
    print(f"kept games with a skipped or out-of-order action: {odd}")
    series = defaultdict(list)
    for g in kept:
        series[g["series"]].append(g)
    broken = 0
    for games in series.values():
        used = Counter(a[3] for g in games for a in g["draft"] if a[1] == "pick")
        broken += max(used.values()) > 1
    print(f"series that break the Fearless rule: {broken}\n")
    return kept, series


def rate(rows):
    n, w = len(rows), sum(g["first_won"] for g in rows)
    return f"{w}/{n} = {100 * w / n:.1f}% (+/-{196 * math.sqrt(w / n * (1 - w / n) / n):.1f})" if n else "no games"


def first_pick(games, year="2026"):
    rows = [g for g in games if g["year"] == year]
    print(f"FIRST PICK WIN RATE {year}: {rate(rows)}")
    for side in ("blue", "red"):
        print(f"  first pick on {side}: {rate([g for g in rows if g['first_side'] == side])}")
    for no in range(1, 6):
        print(f"  game {no}: {rate([g for g in rows if g['no'] == no])}")
    print()


def early_bans(g, team):
    return [a[3] for a in g["draft"][:6] if a[1] == "ban" and a[2] == team]


def ban_rates(rows, locked):
    """Share of games a champion was banned early, counting only games where it was available."""
    banned, unavailable = Counter(), Counter()
    for bans, lock, _ in rows:
        banned.update(bans)
        unavailable.update(lock)
    return {c: banned[c] / max(len(rows) - unavailable[c], 1) for c in banned if c not in locked}


def predict(patch_rates, series_count, locked, size=5):
    """THE RULE: bans the opponent already used in this series first, then the patch list."""
    names = (set(patch_rates) | set(series_count)) - locked
    return sorted(names, key=lambda c: (series_count[c], patch_rates.get(c, 0), c), reverse=True)[:size]


def backtest(games, series, year):
    """Walk forward: each draft is predicted only from games already played."""
    past, seen_by_team = [], Counter()
    score = defaultdict(lambda: [0, 0, 0])   # game bucket -> bans, hits of patch list, hits of the rule
    for g in games:
        before = [h for h in series[g["series"]] if h["no"] < g["no"]]
        locked = {a[3] for h in before for a in h["draft"] if a[1] == "pick"}
        window = [r for r in past if r[2] == g["patch"]]
        if len(window) < 40:                 # new patch: fall back to the last 60 games
            window = past[-120:]
        for team in [t["id"] for t in g["teams"]]:
            real = early_bans(g, team)
            if g["year"] == year and len(real) == 3 and seen_by_team[team] >= 20:
                rates = ban_rates(window, locked)
                used = Counter(b for h in before for b in early_bans(h, team))
                bucket = score["G1" if g["no"] == 1 else "G2" if g["no"] == 2 else "G3-G5"]
                bucket[0] += 3
                bucket[1] += sum(b in predict(rates, Counter(), locked) for b in real)
                bucket[2] += sum(b in predict(rates, used, locked) for b in real)
        for team in [t["id"] for t in g["teams"]]:
            past.append((early_bans(g, team), locked, g["patch"]))
            seen_by_team[team] += 1
    print(f"EARLY BANS FOUND IN 5 GUESSES, {year}")
    for name in ("G1", "G2", "G3-G5"):
        n, base, rule = score[name]
        print(f"  {name}: patch list {100 * base / n:.1f}%, series memory {100 * rule / n:.1f}%  (n = {n} bans)")
    print()


if __name__ == "__main__":
    games, series = load()
    first_pick(games)
    backtest(games, series, "2026")
    backtest(games, series, "2025")

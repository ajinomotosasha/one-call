"""Worlds 2026 holdout test of the repeat-ban rule. Prints aggregates only.

    python worlds-test/worlds_test.py

Drafts: drafts.csv in this folder (public, from Leaguepedia).
Rule:   predict() in tools/analyze.py, imported unchanged.

The first Worlds drafts need the regular-season patch list, which comes from GRID data
that cannot be shared. Set DRAFT_OUT_DIR to the folder with games.jsonl (made by
tools/extract.py) for the full result. Without it, those drafts are skipped and the
script prints the part that anyone can check.
"""
import contextlib, csv, io, pathlib, random, sys
from collections import Counter, defaultdict

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "tools"))
import analyze as rule

ORDER, PATCH, MIN_DRAFTS, FALLBACK = "FSFSFSFSSFFSSFSFSFFS", "16.20", 40, 120
KIND = "bbbbbbppppppbbbbpppp"


def read_worlds():
    series = defaultdict(list)
    for r in csv.DictReader(open(HERE / "drafts.csv", encoding="utf-8")):
        teams = {"F": r["first_pick"], "S": r["second_pick"]}
        draft = [[i + 1, "ban" if KIND[i] == "b" else "pick", teams[ORDER[i]], r[f"step{i + 1}"]] for i in range(20)]
        assert len({a[3] for a in draft}) == 20, r
        series[int(r["series"])].append({"no": int(r["game"]), "round": r["round"], "excluded": r["excluded"] == "1",
                                         "teams": list(teams.values()), "draft": draft})
    return series


def picked(games):
    return {a[3] for g in games for a in g["draft"] if a[1] == "pick"}


def regular_season():
    if not (rule.OUT / "games.jsonl").exists():
        return []
    with contextlib.redirect_stdout(io.StringIO()):
        games, series = rule.load()
    return [(rule.early_bans(g, t["id"]), picked(h for h in series[g["series"]] if h["no"] < g["no"]), g["patch"])
            for g in games for t in g["teams"]]


def run(worlds, past):
    rows, skipped = [], 0
    for k, games in sorted(worlds.items()):
        for i, g in enumerate(games):
            before, locked = games[:i], picked(games[:i])
            window = [r for r in past if r[2] == PATCH]
            if len(window) < MIN_DRAFTS:
                window = past[-FALLBACK:] if past and past[0][2] != PATCH else None
            for t in g["teams"]:
                real = rule.early_bans(g, t)
                if g["excluded"] or len(real) != 3:
                    continue
                if window is None:
                    skipped += 1
                    continue
                rates = rule.ban_rates(window, locked)
                memory = Counter(b for h in before for b in rule.early_bans(h, t))
                hits = [sum(b in rule.predict(rates, m, locked) for b in real) for m in (Counter(), memory)]
                rows.append((k, g["round"], g["no"], *hits))
            past = past + [(rule.early_bans(g, t), locked, PATCH) for t in g["teams"]]
    return rows, skipped


def report(name, rows):
    """Both hit rates and a 95% interval from resampling whole series."""
    by, n = defaultdict(list), 3 * len(rows)
    for r in rows:
        by[r[0]].append(r)
    keys, rng, diffs = list(by), random.Random(20261231), []
    for _ in range(4000):
        s = [r for k in rng.choices(keys, k=len(keys)) for r in by[k]]
        diffs.append(100 * sum(r[4] - r[3] for r in s) / (3 * len(s)))
    diffs.sort()
    base, mem = sum(r[3] for r in rows), sum(r[4] for r in rows)
    print(f"{name:18s} {n:3d} bans, {len(keys):2d} series | patch list {100 * base / n:.1f}% | series memory {100 * mem / n:.1f}%"
          f" | {100 * (mem - base) / n:+.1f} [{diffs[100]:+.1f}, {diffs[3899]:+.1f}]")


if __name__ == "__main__":
    past = regular_season()
    rows, skipped = run(read_worlds(), past)
    print("full test" if past else f"no GRID data found: {skipped} early team drafts skipped, partial check only")
    report("PRIMARY games 2-5", [r for r in rows if r[2] > 1])
    report("game 2", [r for r in rows if r[2] == 2])
    report("games 3-5", [r for r in rows if r[2] > 2])
    report("game 1", [r for r in rows if r[2] == 1])

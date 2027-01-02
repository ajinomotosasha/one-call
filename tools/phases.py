"""Where are players caught alone in the early, mid and late game? Writes counts per map square.

Usage:  pip install zstandard
        python tools/extract.py      (first, it writes games.jsonl)
        python tools/phases.py       (writes js/map-phases.js, aggregates only)
        python tools/phases.py 2025  (prints the 2025 check, writes nothing)

A catch means the same as in tools/catches.py: two or more opponents and no teammate within
2000 units of the victim. Squares are seen from the team that made the catch: A1 is its own base.
"""
import json, os, pathlib, sys
from collections import Counter
from multiprocessing import Pool
import zstandard

DATA = pathlib.Path(os.environ.get("STL_DATA_DIR", "../stl-hackathon-2026-grid-starter"))
OUT = pathlib.Path(os.environ.get("DRAFT_OUT_DIR", "../draft-out"))
TARGET = pathlib.Path(os.environ.get("MAP_PHASES_FILE", "js/map-phases.js"))
SIZE, NEAR = 14820, 2000
PHASES = {"early": (0, 14), "mid": (14, 25), "late": (25, 999)}  # minutes


def square(pos, own_side):
    x, y = pos["x"], pos["y"]
    if own_side == "red":
        x, y = SIZE - y, SIZE - x
    col, row = (min(7, max(0, int(v * 8 // SIZE))) for v in (x, y))
    return "ABCDEFGH"[col] + str(row + 1)


def read(args):
    series, keep = args
    path, found, seen = DATA / "lol" / f"events_{series}_grid.jsonl.zst", [], set()
    if not path.exists():
        return found
    for line in zstandard.open(path, "rt", encoding="utf-8"):
        if '"player-killed-player"' not in line:
            continue
        for e in json.loads(line)["events"]:
            if e["type"] != "player-killed-player" or e["id"] in seen:
                continue
            seen.add(e["id"])
            killer, victim = e["actor"]["state"], e["target"]["state"]
            pos = victim["game"].get("position")
            for g in (e.get("seriesState") or {}).get("games", []):
                sec = (g.get("clock") or {}).get("currentSeconds")
                if g["id"] not in keep or not pos or sec is None or killer["teamId"] == victim["teamId"]:
                    continue
                near = Counter(t["id"] for t in g["teams"] for p in t["players"]
                               if p["id"] != victim["id"] and p.get("position") and p.get("alive", True)
                               and (p["position"]["x"] - pos["x"]) ** 2 + (p["position"]["y"] - pos["y"]) ** 2 <= NEAR ** 2)
                if near[killer["teamId"]] >= 2 and near[victim["teamId"]] == 0:
                    found.append((sec / 60, square(pos, killer["side"])))
    return found


def main():
    year = sys.argv[1] if len(sys.argv) > 1 else "2026"
    games = {}
    for line in open(OUT / "games.jsonl", encoding="utf-8"):
        g = json.loads(line)
        if g["draft"] and g["finished"] and g["session"] == 1 and g["sched"].startswith(year):
            games[g["game"]] = g["series"]
    with Pool() as pool:
        rows = [r for part in pool.imap_unordered(read, [(s, set(games)) for s in sorted(set(games.values()))], chunksize=4) for r in part]
    text = ("// Written by tools/phases.py. Counts only, no raw GRID data.\n"
            "// Where a team caught a lone opponent, per map square. A1 is the corner of its own base, H8 the enemy base.\n"
            f"// LEC and LCS 2026, {len(games)} games.\nexport const PHASE_CATCHES = {{\n")
    for name, (start, end) in PHASES.items():
        c = Counter(sq for minute, sq in rows if start <= minute < end)
        ordered = dict(sorted(c.items(), key=lambda x: (-x[1], x[0])))
        total = sum(c.values())
        print(f"{year} {name:5s} {total:5d} catches:", ", ".join(f"{s} {n / total:.1%}" for s, n in list(ordered.items())[:8]))
        text += f"  {name}: {{ total: {total}, squares: {json.dumps(ordered)} }},\n"
    if year == "2026":
        TARGET.write_text(text + "};\n", encoding="utf-8")


if __name__ == "__main__":
    main()

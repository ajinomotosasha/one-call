"""Where do pros put Control Wards when they are ahead, and when they are behind?

Usage:  pip install zstandard
        python tools/extract.py      (first, it writes games.jsonl)
        python tools/wards.py        (writes js/map-wards.js, aggregates only)
        python tools/wards.py 2025   (prints the 2025 check, writes nothing)

GRID does not log a ward's own position. It does log the moment a Control Ward leaves a
player's bag, with the player's position, and a ward lands within 600 units of the player.
Trinket wards are not in the feed. Attack: teams 1,500 or more gold ahead at that moment.
Defend: 1,500 or more behind. Squares are seen from the warding team: A1 is its own base.
The map shows the four most used squares, without the other half of the map.
"""
import json, os, pathlib, sys
from collections import Counter
from multiprocessing import Pool
import zstandard

DATA = pathlib.Path(os.environ.get("STL_DATA_DIR", "../stl-hackathon-2026-grid-starter"))
OUT = pathlib.Path(os.environ.get("DRAFT_OUT_DIR", "../draft-out"))
TARGET = pathlib.Path(os.environ.get("MAP_WARDS_FILE", "js/map-wards.js"))
CONTROL_WARD = "7b101664-c419-37d5-94a8-7f6143c2bce6"
SIZE, GOLD, SHOWN = 14820, 1500, 4
PHASES = {"early": (0, 14), "mid": (14, 25), "late": (25, 999)}  # minutes
BASE = {"A1", "A2", "B1", "B2"}


def square(pos, own_side):
    x, y = pos["x"], pos["y"]
    if own_side == "red":
        x, y = SIZE - y, SIZE - x
    col, row = (min(7, max(0, int(v * 8 // SIZE))) for v in (x, y))
    return "ABCDEFGH"[col] + str(row + 1)


def half(sq):
    steps = "ABCDEFGH".index(sq[0]) + int(sq[1]) - 1
    return "own" if steps < 7 else "river" if steps == 7 else "enemy"


def read(args):
    series, keep = args
    path, found, seen = DATA / "lol" / f"events_{series}_grid.jsonl.zst", [], set()
    if not path.exists():
        return found
    for line in zstandard.open(path, "rt", encoding="utf-8"):
        if CONTROL_WARD not in line or '"player-lost-item"' not in line:
            continue
        for e in json.loads(line)["events"]:
            if e["type"] != "player-lost-item" or e["target"]["id"] != CONTROL_WARD or e["id"] in seen:
                continue
            seen.add(e["id"])
            player = e["actor"]["state"]
            pos = player["game"].get("position")
            for g in (e.get("seriesState") or {}).get("games", []):
                sec = (g.get("clock") or {}).get("currentSeconds")
                if g["id"] not in keep or sec is None or not pos:
                    continue
                gold = {t["id"]: sum(p.get("totalMoneyEarned") or 0 for p in t["players"]) for t in g["teams"]}
                lead = gold.pop(player["teamId"], 0) - sum(gold.values())
                found.append((sec / 60, square(pos, player["side"]), lead))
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
    rows = [r for r in rows if r[1] not in BASE]
    print(f"{year}: {len(games)} games, {len(rows)} Control Wards placed")
    text = ("// Written by tools/wards.py. Counts only, no raw GRID data.\n"
            "// Control Wards placed by teams 1,500+ gold ahead (attack) or behind (defend). A1 is the corner of their own base.\n"
            "// side: percent placed on the enemy half (attack) or on their own half (defend). The river belongs to neither.\n"
            f"// LEC and LCS 2026, {len(games)} games.\nexport const PHASE_WARDS = {{\n")
    for name, (start, end) in PHASES.items():
        text += f"  {name}: {{\n"
        for stance, sign, side, other in (("attack", 1, "enemy", "own"), ("defend", -1, "own", "enemy")):
            c = Counter(sq for minute, sq, lead in rows if start <= minute < end and sign * lead >= GOLD)
            ordered = sorted(c.items(), key=lambda x: (-x[1], x[0]))
            total = sum(c.values())
            top = [sq for sq, _ in ordered if half(sq) != other][:SHOWN]
            on_side = round(100 * sum(n for sq, n in ordered if half(sq) == side) / total)
            print(f"  {name:5s} {stance} {total:5d} wards, {on_side}% on the {side} side:",
                  ", ".join(f"{s} {c[s] / total:.1%}" for s in top))
            text += f"    {stance}: {{ total: {total}, side: {on_side}, top: {json.dumps(top)}, squares: {json.dumps(dict(ordered))} }},\n"
        text += "  },\n"
    if year == "2026":
        TARGET.write_text(text + "};\n", encoding="utf-8")


if __name__ == "__main__":
    main()

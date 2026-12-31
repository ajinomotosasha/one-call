"""Where are players caught alone? Reads GRID LoL feeds and writes counts per map square.

Usage:  pip install zstandard
        python tools/extract.py      (first, it writes games.jsonl)
        python tools/catches.py      (writes js/map-reference.js, aggregates only)

A catch: a kill before minute 25 with at least two opponents and no teammate within
2000 units of the victim. Squares are 8 x 8 and A1 is always the corner of the team's
own base. Red-side games are mirrored along the river, so top stays top, bot stays bot,
and Baron (C6) and Dragon (F3) keep their squares.
"""
import json, os, pathlib
from collections import Counter, defaultdict
from multiprocessing import Pool
import zstandard

DATA = pathlib.Path(os.environ.get("STL_DATA_DIR", "../stl-hackathon-2026-grid-starter"))
OUT = pathlib.Path(os.environ.get("DRAFT_OUT_DIR", "../draft-out"))
TARGET = pathlib.Path(os.environ.get("MAP_REF_FILE", "js/map-reference.js"))
SIZE, NEAR, UNTIL, MIN_GAMES, TOP = 14820, 2000, 25 * 60, 25, 5


def games_2026():
    rows = [json.loads(line) for line in open(OUT / "games.jsonl", encoding="utf-8")]
    return {g["game"]: g for g in rows
            if g["draft"] and g["finished"] and g["session"] == 1 and g["sched"].startswith("2026")}


def square(pos, own_side):
    x, y = pos["x"], pos["y"]
    if own_side == "red":
        x, y = SIZE - y, SIZE - x
    col, row = (min(7, max(0, int(v * 8 // SIZE))) for v in (x, y))
    return "ABCDEFGH"[col] + str(row + 1)


def read_series(args):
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
                if g["id"] not in keep or not pos or sec is None or sec >= UNTIL or killer["teamId"] == victim["teamId"]:
                    continue
                near = Counter(t["id"] for t in g["teams"] for p in t["players"]
                               if p["id"] != victim["id"] and p.get("position") and p.get("alive", True)
                               and (p["position"]["x"] - pos["x"]) ** 2 + (p["position"]["y"] - pos["y"]) ** 2 <= NEAR ** 2)
                if near[killer["teamId"]] >= 2 and near[victim["teamId"]] == 0:
                    found.append((killer["teamId"], square(pos, killer["side"]), victim["teamId"], square(pos, victim["side"])))
    return found


def main():
    games = games_2026()
    names, played = {}, Counter()
    for g in games.values():
        for t in g["teams"]:
            names[t["id"]] = t["name"]
            played[t["id"]] += 1
    jobs = [(s, set(games)) for s in sorted({g["series"] for g in games.values()})]
    with Pool() as pool:
        rows = [r for part in pool.imap_unordered(read_series, jobs, chunksize=4) for r in part]
    made, caught = defaultdict(Counter), defaultdict(Counter)
    for killer, k_sq, victim, v_sq in rows:
        made[killer][k_sq] += 1; caught[victim][v_sq] += 1
        made["all"][k_sq] += 1; caught["all"][v_sq] += 1
    top = lambda c: [[s, n] for s, n in sorted(c.items(), key=lambda x: (-x[1], x[0]))[:TOP]]
    entry = lambda i, n: {"games": n, "made": sum(made[i].values()), "madeTop": top(made[i]),
                          "caught": sum(caught[i].values()), "caughtTop": top(caught[i])}
    teams = {names[i]: entry(i, n) for i, n in sorted(played.items(), key=lambda x: (-x[1], names[x[0]])) if n >= MIN_GAMES}
    text = ("// Written by tools/catches.py. Counts only, no raw GRID data.\n"
            "// A1 is the corner of the team's own base, H8 the enemy base. Lanes keep their side for both teams.\n"
            "// LEC and LCS 2026, before minute 25.\n"
            f"export const LEAGUE = {json.dumps(entry('all', len(games)), ensure_ascii=False)};\n\nexport const TEAM_REFERENCE = {{\n"
            + "".join(f"  {json.dumps(k, ensure_ascii=False)}: {json.dumps(v)},\n" for k, v in teams.items()) + "};\n")
    TARGET.write_text(text, encoding="utf-8")
    print(f"{len(games)} games, {len(rows)} catches, {len(teams)} teams with {MIN_GAMES}+ games")


if __name__ == "__main__":
    main()

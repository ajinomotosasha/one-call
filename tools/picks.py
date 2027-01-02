"""What do pros pick and ban right now? Reads GRID LoL feeds and writes counts per champion and role.

Usage:  pip install zstandard
        python tools/extract.py      (first, it writes games.jsonl)
        python tools/picks.py        (writes js/pro-picks.js, aggregates only)

Uses the last 60 LEC and LCS games, the same window as the patch ban list. GRID has no role
field, so roles come from positions between 2:00 and 9:00: the jungler is the player who stays
in no single lane, bot and support share the bot lane and the support has less gold.
"""
import json, os, pathlib, re
from collections import Counter, defaultdict
from datetime import date
from multiprocessing import Pool
import zstandard

DATA = pathlib.Path(os.environ.get("STL_DATA_DIR", "../stl-hackathon-2026-grid-starter"))
OUT = pathlib.Path(os.environ.get("DRAFT_OUT_DIR", "../draft-out"))
TARGET = pathlib.Path(os.environ.get("PRO_PICKS_FILE", "js/pro-picks.js"))
SIZE, GAMES, CLOCK = 14820, 60, re.compile(r'"currentSeconds":(\d+)')


def last_games():
    rows = {}
    for line in open(OUT / "games.jsonl", encoding="utf-8"):
        g = json.loads(line)
        if g["draft"] and g["finished"] and g["session"] == 1 and g["sched"].startswith("2026") and len(g["draft"]) == 20:
            rows[g["game"]] = g
    return sorted(rows.values(), key=lambda g: (g["start"], g["no"]))[-GAMES:]


def lane(pos, side):
    x, y = pos["x"] / SIZE, pos["y"] / SIZE
    if side == "red":
        x, y = 1 - y, 1 - x
    if x + y < .42 and max(x, y) < .30:
        return "base"
    if (x < .13 and y > .22) or (y > .87 and x < .78) or (x < .2 and y > .8):
        return "top"
    if (y < .13 and x > .22) or (x > .87 and y < .78) or (y < .2 and x > .8):
        return "bot"
    return "mid" if abs(x - y) < .085 else "jungle"


def roles(args):
    series, sides = args
    seen, where, gold = set(), defaultdict(Counter), Counter()
    for line in zstandard.open(DATA / "lol" / f"events_{series}_grid.jsonl.zst", "rt", encoding="utf-8"):
        if not CLOCK.search(line):
            continue
        for e in json.loads(line)["events"]:
            for g in (e.get("seriesState") or {}).get("games", []):
                sec = (g.get("clock") or {}).get("currentSeconds")
                if g["id"] not in sides or sec is None or not 120 <= sec < 900 or (g["id"], sec // 10) in seen:
                    continue
                people = [(t["id"], p) for t in g["teams"] for p in t["players"] if p.get("position")]
                if len(people) < 10:
                    continue
                seen.add((g["id"], sec // 10))
                for team, p in people:
                    key = (g["id"], team, p["id"])
                    gold[key] = max(gold[key], p.get("totalMoneyEarned") or 0)
                    if sec < 540 and p.get("alive", True):
                        where[key][lane(p["position"], sides[g["id"]][team])] += 1
    found, teams = {}, defaultdict(list)
    for key in where:
        teams[key[:2]].append(key)
    for keys in teams.values():
        share = lambda k, z: where[k][z] / max(1, sum(where[k].values()) - where[k]["base"])
        left = set(keys)
        take = lambda role, k: (found.__setitem__(k, role), left.discard(k))
        take("jungle", min(sorted(left), key=lambda k: max(share(k, z) for z in ("top", "mid", "bot"))))
        take("top", max(sorted(left), key=lambda k: share(k, "top")))
        take("mid", max(sorted(left), key=lambda k: share(k, "mid")))
        take("bot", max(sorted(left), key=lambda k: gold[k]))
        take("support", left.copy().pop())
    return found


def main():
    games, by_series = last_games(), defaultdict(dict)
    for g in games:
        by_series[g["series"]][g["game"]] = {t["id"]: t["side"] for t in g["teams"]}
    role_of = {}
    with Pool() as pool:
        for part in pool.imap_unordered(roles, by_series.items()):
            role_of.update(part)
    picks, bans = defaultdict(Counter), defaultdict(lambda: [0, 0])
    for g in games:
        for t in g["teams"]:
            for player, _, champ in t["players"]:
                picks[champ][role_of[(g["game"], t["id"], player)]] += 1
        for n, kind, _, champ in g["draft"]:
            if kind == "ban":
                bans[champ][0 if n <= 6 else 1] += 1
    until = date.fromisoformat(max(g["start"] for g in games)[:10])
    dump = lambda d: "".join(f"  {json.dumps(k, ensure_ascii=False)}: {json.dumps(d[k])},\n" for k in sorted(d))
    TARGET.write_text("// Written by tools/picks.py. Counts only, no raw GRID data.\n"
                      f"// Last {len(games)} LEC and LCS games of 2026, up to {max(g['start'] for g in games)[:10]}.\n"
                      f"export const PRO_GAMES = {len(games)};\nexport const PRO_UNTIL = '{until.day} {until:%b %Y}';\n\n// Times picked, per role.\nexport const PRO_PICKS = {{\n" + dump(picks) +
                      "};\n\n// Times banned: [first three bans, last two bans].\nexport const PRO_BANS = {\n" + dump(bans) + "};\n", encoding="utf-8")
    print(f"{len(games)} games, {sum(sum(c.values()) for c in picks.values())} picks, {len(picks)} champions")


if __name__ == "__main__":
    main()

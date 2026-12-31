"""Does a pick-off just before an objective help a team that is behind? Reads GRID LoL feeds.

Usage:  pip install zstandard
        python tools/extract.py       (first, it writes games.jsonl)
        python tools/pickoffs.py      (prints aggregates only, writes nothing)

For every drake, Baron and Elder that spawns from minute 20, look at the two minutes before it.
A pick-off is a kill with two or more opponents and no teammate within 2000 units of the victim.
Behind means 1,500 or more gold down when those two minutes start. The idea was found on 2026
and then checked on 2025. It is a link, not proof of cause, and failed ambushes are not visible.
"""
import json, os, pathlib, random
from collections import Counter, defaultdict
from datetime import datetime
from multiprocessing import Pool
import zstandard

DATA = pathlib.Path(os.environ.get("STL_DATA_DIR", "../stl-hackathon-2026-grid-starter"))
OUT = pathlib.Path(os.environ.get("DRAFT_OUT_DIR", "../draft-out"))
WINDOW, BEHIND, FROM, NEAR = 120, -1500, 1170, 2000  # Baron spawns at 19:40 to 20:00 on this clock
KEYS = ("respawned-ATierNPC", "respawned-STierNPC", "killed-ATierNPC", "killed-STierNPC", "player-killed-player", "currentSeconds")


def load():
    games = {}
    for line in open(OUT / "games.jsonl", encoding="utf-8"):
        g = json.loads(line)
        if g["draft"] and g["finished"] and g["session"] == 1 and g["sched"][:4] in ("2025", "2026"):
            games[g["game"]] = g
    return games


def objective(npc):
    return npc in ("baron", "elderDragon") or npc.endswith("Drake")


def read(args):
    series, wanted = args
    path, found = DATA / "lol" / f"events_{series}_grid.jsonl.zst", defaultdict(lambda: {"spawn": [], "npc": [], "kill": [], "gold": []})
    if not path.exists():
        return {}
    now, offset, seen = None, 0, set()
    for line in zstandard.open(path, "rt", encoding="utf-8"):
        if not any(k in line for k in KEYS):
            continue
        row = json.loads(line)
        wall = datetime.fromisoformat(row["occurredAt"].replace("Z", "+00:00")).timestamp()
        for e in row["events"]:
            if e["id"] in seen:
                continue
            seen.add(e["id"])
            state = None
            for g in (e.get("seriesState") or {}).get("games", []):
                clock = g.get("clock") or {}
                if g["id"] in wanted and clock.get("currentSeconds") is not None and clock.get("ticking", True):
                    now, offset, state = g["id"], wall - clock["currentSeconds"], g
            if now is None:
                continue
            sec, kind, game = wall - offset, e["type"], found[now]
            if state and len(state["teams"]) == 2 and (not game["gold"] or sec - game["gold"][-1][0] >= 10):
                game["gold"].append((sec, {t["id"]: t.get("totalMoneyEarned") or sum(p.get("totalMoneyEarned") or 0 for p in t["players"]) for t in state["teams"]}))
            if kind.startswith("game-respawned-"):
                target = e["actor"]["id"] if e["actor"]["id"] in wanted else now
                found[target]["spawn"].append((sec, e["target"]["id"]))
            elif kind.endswith("killed-ATierNPC") or kind.endswith("killed-STierNPC"):
                game["npc"].append((sec, e["target"]["id"], e["actor"]["id"]))
            elif kind == "player-killed-player" and state:
                killer, victim = e["actor"]["state"], e["target"]["state"]
                at = victim["game"].get("position")
                if not at or killer["teamId"] == victim["teamId"]:
                    continue
                near = Counter(t["id"] for t in state["teams"] for p in t["players"] if p["id"] != victim["id"] and p.get("position") and p.get("alive", True)
                               and (p["position"]["x"] - at["x"]) ** 2 + (p["position"]["y"] - at["y"]) ** 2 <= NEAR ** 2)
                if near[killer["teamId"]] >= 2 and near[victim["teamId"]] == 0:
                    game["kill"].append((sec, killer["teamId"]))
    return {k: dict(v) for k, v in found.items()}


def cases(game, v):
    teams = [t["id"] for t in game["teams"]]
    team_of = {p[0]: t["id"] for t in game["teams"] for p in t["players"]}
    gold = sorted(v["gold"], key=lambda x: x[0])
    for sec, npc in sorted(v["spawn"]):
        if sec < FROM or not objective(npc):
            continue
        again = min((s for s, n in v["spawn"] if n == npc and s > sec + 5), default=9e9)
        kill = next(((s, who) for s, n, who in sorted(v["npc"]) if n == npc and s > sec - 1), None)
        taker = team_of.get(kill[1], kill[1]) if kill and kill[0] < again else None
        start = ([x for x in gold if x[0] <= sec - WINDOW] or gold)[-1 if gold[0][0] <= sec - WINDOW else 0][1]
        made = {t for s, t in v["kill"] if sec - WINDOW <= s < sec}
        for i, t in enumerate(teams):
            other = teams[1 - i]
            if start[t] - start[other] <= BEHIND:
                yield {"year": game["sched"][:4], "series": game["series"], "took": taker == t, "drake": npc.endswith("Drake"),
                       "group": "pick-off" if t in made and other not in made else "caught" if other in made and t not in made else "both" if made else "quiet"}


def rate(rows, group):
    rows = [r for r in rows if r["group"] == group]
    return sum(r["took"] for r in rows) / len(rows), len(rows)


def main():
    games, by_series = load(), defaultdict(set)
    for g in games.values():
        by_series[g["series"]].add(g["game"])
    rows = []
    with Pool() as pool:
        for part in pool.imap_unordered(read, sorted(by_series.items())):
            for game, v in part.items():
                rows.extend(cases(games[game], v))
    rows.sort(key=lambda r: (r["year"], r["series"]))
    rng = random.Random(1)
    for year in ("2026", "2025"):
        print(f"{year}: {sum(g['sched'][:4] == year for g in games.values())} games")
        for name, pick in (("all objectives", [r for r in rows if r["year"] == year]), ("drakes only", [r for r in rows if r["year"] == year and r["drake"]])):
            groups = defaultdict(list)
            for r in pick:
                groups[r["series"]].append(r)
            keys, gains = list(groups), []
            for _ in range(1000):
                sample = [r for k in rng.choices(keys, k=len(keys)) for r in groups[k]]
                gains.append(rate(sample, "pick-off")[0] - rate(sample, "quiet")[0])
            gains.sort()
            text = ", ".join(f"{g} {100 * rate(pick, g)[0]:.0f}% (n={rate(pick, g)[1]})" for g in ("pick-off", "quiet", "caught"))
            print(f"  {name}: took it after {text}; pick-off minus quiet {100 * (rate(pick, 'pick-off')[0] - rate(pick, 'quiet')[0]):+.0f} [{100 * gains[25]:+.0f}, {100 * gains[974]:+.0f}]")


if __name__ == "__main__":
    main()

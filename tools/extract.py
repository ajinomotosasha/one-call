"""Read the GRID League of Legends feeds and write one row per game.

Usage:  pip install zstandard numpy
        python extract.py            (data repo expected next to the project)
Set STL_DATA_DIR and DRAFT_OUT_DIR to change the locations.
The output contains GRID data: keep it OUTSIDE the project repository.
"""
import csv, json, os, pathlib
from multiprocessing import Pool
import zstandard

DATA = pathlib.Path(os.environ.get("STL_DATA_DIR", "../stl-hackathon-2026-grid-starter"))
OUT = pathlib.Path(os.environ.get("DRAFT_OUT_DIR", "../draft-out"))


def last_states(path):
    """Last complete series state of each feed session in one file."""
    states, last = [], None
    with zstandard.open(path, "rt", encoding="utf-8") as f:
        for line in f:
            if "grid-started-feed" in line:
                if last:
                    states.append(last)
                last = None
            if '"includesFullState":true' in line and '"draftActions"' in line:
                last = line
    if last:
        states.append(last)
    for line in states:
        full = [e for e in json.loads(line)["events"] if e.get("includesFullState") and e.get("seriesState")]
        if full:
            yield full[-1]["seriesState"]


def read_series(row):
    games = []
    for session, state in enumerate(last_states(DATA / row["file"]), 1):
        for g in state.get("games", []):
            games.append({
                "series": row["series_id"], "event": row["event"], "sched": row["scheduled_start"],
                "format": state.get("format"), "valid": state.get("valid"), "session": session,
                "game": g["id"], "no": g.get("sequenceNumber"), "patch": (g.get("titleVersion") or {}).get("name"),
                "start": g.get("startedAt"), "finished": g.get("finished"),
                "draft": sorted([a["sequenceNumber"], a["type"], a["drafter"]["id"], a["draftable"]["name"]]
                                for a in g.get("draftActions", [])),
                "teams": [{"id": t["id"], "name": t["name"], "side": t.get("side"), "won": t.get("won")} for t in g["teams"]],
            })
    return games


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    rows = list(csv.DictReader(open(DATA / "lol" / "series.csv", encoding="utf-8")))
    with Pool() as pool, open(OUT / "games.jsonl", "w", encoding="utf-8") as out:
        n = 0
        for games in pool.imap(read_series, rows, chunksize=8):
            for g in games:
                out.write(json.dumps(g, ensure_ascii=False) + "\n")
                n += 1
    print(f"{len(rows)} series, {n} games written to {OUT / 'games.jsonl'}")

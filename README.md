# One Call

A Fearless Draft board for League of Legends coaches. Every turn it gives **one** decision (pick or ban) with its reasons, instead of a wall of statistics.

## What it answers

- What should we pick or ban right now, and why?
- Which champion answers something we already picked, and should we ban it?
- Does our draft have one core, late-game insurance, engage, frontline and mixed damage?
- What does this opponent ban repeatedly, and what changed in Game 3, 4 or 5?
- How much of each role's pool is left under Fearless rules?

## Run it

No build step and no dependencies.

```
python3 -m http.server 8000   # then open http://localhost:8000
npm test                      # rule tests, needs Node 20 or newer
npm run replay                # compares the engine with the real drafts
```

## Layout

| File | Role |
|---|---|
| `js/data.js` | Champion ratings, matchup notes, player pools, series data |
| `js/engine.js` | Draft rules and scoring, pure functions |
| `js/app.js` | Interface |
| `test/engine.test.js` | Rule tests |
| `tools/replay.js` | Replay against Cloud9 vs Karmine Corp, Worlds 2026 Play-In |

## Known limits

- Scores are not win rates.
- Champion ratings are hand-written starter values for patch 26.20.
- Many matchup notes come from commentary on the same five games used in the replay, so the replay is a sanity check and not a validation.
- Player pools are placeholders until official match data is connected.

## Data

Picks and bans come from the public record at gol.gg. GRID hackathon data must never be committed to this repository; keep it next to the project and out of git.

## How this was built

The first prototype was written with Claude. Describe here, truthfully, what was then built with which JetBrains tool.

Fan-made. Not affiliated with or endorsed by Riot Games, Cloud9, Karmine Corp, GRID or JetBrains.

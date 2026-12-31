# One Call

Live demo: https://ajinomotosasha.github.io/one-call/

A Fearless Draft board for League of Legends coaches. Every turn it gives **one** decision (pick or ban) with its reasons, instead of a wall of statistics.

## What it answers

- What should we pick or ban right now, and why?
- Which champion answers something we already picked, and should we ban it?
- Does our draft have one core, late-game insurance, engage, frontline and mixed damage?
- Which bans is this opponent likely to repeat, based on earlier games in the series?
- How much of each role's pool is left under Fearless rules?
- What does each role need for our plan, and where are players caught alone?
- Which top, jungle, bot and support types fit our plan?
- What should we share with the team between games?

## Does it work?

| Test | Early bans | Patch list | One Call |
|---|---|---|---|
| LEC + LCS 2026, Game 2 | 786 | 52.4% | 66.0% |
| LEC + LCS 2026, Games 3-5 | 585 | 47.9% | 61.4% |
| Worlds 2026, Games 2-5 (run once) | 288 | 52.4% | 63.2% |

Share of a team's first three bans found in five guesses.
Worlds gain: +10.8 points (95% CI +6.9 to +14.4, 25 series).
The rule and test plan were fixed before the Worlds test.
Cloud9 vs Karmine Corp is excluded: the idea came from it.
Game 1 has no series memory, so both methods score 45.9%.
The Worlds test updated its patch list during the event; the
app ships a fixed list from the last 60 regular-season games.
Worlds drafts: Leaguepedia.

Check the Worlds test yourself: see worlds-test/

### Pick and ban suggestions

The suggestions start from what pros picked and banned in the last 60 LEC and LCS games.
On Worlds 2026 the real pick was among the four names 23.7% of the time, against 16.9% with
our earlier hand-written scores. For the opponent's bans it was 44.3% against 15.2%.
We compared several versions on Worlds, so this is a check, not a clean one-time test.
Matching pros does not prove that a pick wins. See pick-test/

## Map reference

We counted 1,273 catches in 452 LEC and LCS games from 2026. A catch is a kill
before minute 25 where the victim has no teammate within 2,000 units and at least
two opponents are near. Three of the 64 squares hold 30% of them: the areas around
the outer towers. After minute 25 no square stands out, so the app makes no claim there.

Ward squares are suggestions, because GRID does not record where wards are placed.
Whether using these squares wins games has not been tested. Staff and players decide.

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
| `index.html` | Page and styles |
| `js/data.js` | Champion ratings, matchup notes, player pools, series data |
| `js/pro-picks.js` | Pro pick and ban counts |
| `js/engine.js` | Draft rules and scoring, pure functions |
| `js/app.js` | Interface |
| `test/engine.test.js` | Rule tests |
| `tools/picks.py` | Pro pick and ban count tooling |
| `tools/replay.js` | Replay against Cloud9 vs Karmine Corp, Worlds 2026 Play-In |
| `tools/analyze.py` | Data check, first-pick table, repeat-ban backtest (aggregates only) |
| `tools/extract.py` | Extract draft rows from GRID feeds, output kept outside the repo |
| `js/map-reference.js` | Catch counts per map square and team, aggregates only |
| `tools/catches.py` | Counts catches per map square from GRID feeds, writes `js/map-reference.js` (aggregates only) |
| `pick-test/` | Worlds 2026 pick and ban suggestion check |

## Known limits

- Scores are not win rates.
- Pro counts end on 13 October 2026. Roles, tags and coach rules are still written by hand.
- Many matchup notes come from commentary on the same five games used in the replay, so the replay is a sanity check and not a validation.
- Player pools are placeholders until official match data is connected.

## Data

Picks and bans come from the public record at gol.gg. GRID hackathon data must never be committed to this repository; keep it next to the project and out of git.

## How this was built

The first prototype was written with Claude. Development continued with the Muse AI agent: the repeat-ban feature, flex-role fix, full 173-champion list and tests were built by the agent, and the project was opened and inspected in WebStorm 2026.3.2 (headless inspection, clean).

The original game plan and map were built with Muse AI agent from a written spec; project opened, inspected and formatted in WebStorm 2026.3.2; Junie was not used for that work.
Junie built the mobile-friendly game-plan table, role types for top, jungle, bot and support from champion tags, role-type task labels, the between-games copy brief, and skipped-ban handling with tests; it moved the suggestions from hand-written scores to pro counts.

Fan-made. Not affiliated with or endorsed by Riot Games, Cloud9, Karmine Corp, GRID or JetBrains.

Buff and nerf input comes from the coach. Its effect has not been tested.

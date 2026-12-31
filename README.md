# One Call

**One Call guesses which champions your opponent will ban next in a Fearless series.**

Teams repeat their own early bans. On Worlds 2026, five guesses found 63.2% of a team's first three bans in Games 2 to 5. The patch ban list alone found 52.4%.

**Try it: https://ajinomotosasha.github.io/one-call/** (no login)

![One Call before Game 4 of Cloud9 vs Karmine Corp. It expects a Seraphine ban, and Cloud9 did ban Seraphine.](screenshot.png)

The app opens before Game 4 of Cloud9 vs Karmine Corp at Worlds 2026. Press "Next real move" six times and compare the bans with the five guesses. For your own match, open "New series".

## Why I built it

I started with Dota 2 in 2012, then moved to Mobile Legends: Bang Bang and Wild Rift, which I still play. I always had ideas about drafting and about how a team should play, but they never reached the pro scene. I could only use them in high-level ranked games, sometimes against pro players. One Call is where those ideas go now.

Those games taught me two things that shaped this board:

- **Every move costs something.** If we go all in on top, we have to give up bottom, because the opponent will mirror us. So in One Call the coach picks a plan first, and the tasks and ward squares follow from it.
- **Think in types, not only in names.** Each game has its own heroes, meta and farming patterns, but most hero types are the same. Roles also move. In Mobile Legends a fighter can take mid while the mage goes to the jungle, and a fighter can replace the marksman in the gold lane when the map asks for it. In Dota 2, Windranger and Legion Commander can play position 4. So in One Call each role chooses a type, and a champion can fill more than one role.

I never found one board that puts this together for a coach, so I built one. Then I let match data decide which claims we could make.

## What it answers

- Which bans is this opponent likely to repeat, based on earlier games in the series?
- What should we pick or ban right now, and why?
- Which champion answers something we already picked, and should we ban it?
- How much of each role's pool is left under Fearless rules?
- Does our draft have one core, late-game insurance, engage, frontline and mixed damage?
- What does each role need for our plan, and which types fit it?
- Where are players caught alone?
- We are behind. When is a pick-off worth trying?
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

The app also lists where each team was caught most. These are counts, not a forecast.
In the next game, the three league squares covered 31.8% of a team's catches, and the
team's own three squares only 25.6% (958 catches).

Ward squares are suggestions, because GRID does not record where wards are placed.
Whether using these squares wins games has not been tested. Staff and players decide.

## Two minutes before an objective

This started as my own question: can a team that is behind turn the game with one ambush
before Elder? We looked at every drake, Baron and Elder that spawned from minute 20, for
teams that were 1,500 gold or more behind.

| In the two minutes before the spawn | Took the objective, 2026 | Took the objective, 2025 |
|---|---|---|
| They caught an opponent alone | 37% (107 cases) | 31% (172) |
| Nobody was caught | 22% (1,082) | 20% (2,843) |
| They got caught themselves | 13% (153) | 12% (349) |

We found this in 452 LEC and LCS games from 2026, then checked it on 1,284 LCK, LEC and LTA
games from 2025. The gain over "nobody was caught" was +16 points (95% CI +6 to +25) in 2026
and +10 (+4 to +17) in 2025. No single square stands out, so the timing matters more than the place.

This is a link, not proof of cause. Ambushes that failed without a kill are not counted, and
Elder alone has too few cases to judge. To repeat it, run `tools/pickoffs.py`.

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
| `js/data.js` | Champion roles and tags, matchup notes, player pools, series data |
| `js/pro-picks.js` | Pro pick and ban counts, last 60 LEC and LCS games, aggregates only |
| `js/engine.js` | Draft rules and scoring, pure functions |
| `js/app.js` | Interface |
| `test/engine.test.js` | Rule tests |
| `tools/picks.py` | Counts pro picks and bans from GRID feeds, writes `js/pro-picks.js` (aggregates only) |
| `tools/replay.js` | Replay against Cloud9 vs Karmine Corp, Worlds 2026 Play-In |
| `tools/analyze.py` | Data check, first-pick table, repeat-ban backtest (aggregates only) |
| `tools/extract.py` | Extract draft rows from GRID feeds, output kept outside the repo |
| `js/map-reference.js` | Catch counts per map square and team, aggregates only |
| `tools/catches.py` | Counts catches per map square from GRID feeds, writes `js/map-reference.js` (aggregates only) |
| `tools/pickoffs.py` | Checks pick-offs before objectives, prints aggregates only |
| `pick-test/` | Worlds 2026 pick and ban suggestion check |

## Known limits

- Scores are not win rates.
- Pro counts end on 13 October 2026. Roles, tags and coach rules are still written by hand.
- Many matchup notes come from commentary on the same five games used in the replay, so the replay is a sanity check and not a validation.
- Player pools are placeholders until official match data is connected.
- Buff and nerf input comes from the coach. Its effect has not been tested.
- One Call does not see items. A champion with two different builds counts as one.
- Game 1 has no series memory, so the ban guess gains nothing there.

## Data

Picks and bans come from the public record at gol.gg. GRID hackathon data must never be committed to this repository; keep it next to the project and out of git.

## How this was built

I brought the ideas and made the decisions. AI tools wrote the code and tested it.

| Tool | What it did |
|---|---|
| Junie CLI (JetBrains) | Role types for top, jungle, bot and support, the phone layout of the game-plan table, the between-games brief, skipped bans, the objective box, and the move from hand-written scores to pro counts, with tests |
| WebStorm 2026.3.2 (JetBrains) | Opened, inspected and formatted the project, without a screen on the build machine |
| Muse AI agent | The repeat-ban feature, flex-role fix, full 173-champion list, first tests, and the original game plan and map |
| Claude | First prototype, data analysis, written tasks for the other agents, and checks of each change |

The full story, mistakes included, is in [WORKFLOW.md](WORKFLOW.md).

Fan-made. Not affiliated with or endorsed by Riot Games, Cloud9, Karmine Corp, GRID or JetBrains.

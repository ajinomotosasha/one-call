# One Call

**One Call guesses which champions your opponent will ban next in a Fearless series.**

Teams repeat their own early bans. On Worlds 2026, five guesses found 63.2% of a team's first three bans in Games 2 to 5. The patch ban list alone found 52.4%.

**Try it: https://ajinomotosasha.github.io/one-call/** (no login)

![One Call before Game 4 of Cloud9 vs Karmine Corp. It expects a Seraphine ban, and Cloud9 did ban Seraphine.](screenshot.png)

The app opens before Game 4 of Cloud9 vs Karmine Corp at Worlds 2026. Press "Next real move" six times and compare the bans with the five guesses. For your own match, press "Start your own series".

## Why I built it

I started with Dota 2 in 2012, then moved to Mobile Legends: Bang Bang and Wild Rift, which I still play. I always had ideas about drafting and about how a team should play, but they never reached the pro scene. I could only use them in high-level ranked games, sometimes against pro players. One Call is where those ideas go now.

Those games taught me two things that shaped this board:

- **Every move costs something.** If we go all in on top, we have to give up bottom, because the opponent will mirror us. So in One Call a draft has a plan, read from the picks or chosen by the coach, and each role is checked against it.
- **Think in types, not only in names.** Each game has its own heroes, meta and farming patterns, but most hero types are the same. Roles also move. In Mobile Legends a fighter can take mid while the mage goes to the jungle, and a fighter can replace the marksman in the gold lane when the map asks for it. In Dota 2, Windranger and Legion Commander can play position 4. So in One Call every champion has types for each role it can play, and a champion can fill more than one role.

I never found one board that puts this together for a coach, so I built one. Then I let match data decide which claims we could make.

## What it answers

- Which bans is this opponent likely to repeat, based on earlier games in the series?
- What should we pick or ban right now, and why?
- Which champion answers something we already picked, and should we ban it?
- How much of each role's pool is left under Fearless rules?
- What does each draft have: marksman, tank or bruiser, initiator or diver, hypercarry, AD and AP damage?
- Which plan do our picks fit, and who is still pickable for the open roles?
- Where are players caught alone, early and in the mid game?
- Where do pros put Control Wards when they are ahead, and when they are behind?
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
On Worlds 2026 the real pick was among the four names 25.9% of the time, against 16.9% with
our earlier hand-written scores. For the opponent's bans it was 46.0% against 15.2%.
We compared several versions on Worlds, so this is a check, not a clean one-time test.
Matching pros does not prove that a pick wins. See pick-test/

## Map reference

We counted 1,273 catches in 452 LEC and LCS games from 2026. A catch is a kill
before minute 25 where the victim has no teammate within 2,000 units and at least
two opponents are near. Three of the 64 squares hold 30% of them: the areas around
the outer towers.

The app splits this by phase. Before minute 14, three squares hold 38% of 587 catches. From minute 14 to 25,
four squares hold 27% of 686. After minute 25 there were 416 catches and the top square holds only 4.8%,
so the late map has no red squares.

The app also lists where each team was caught most. These are counts, not a forecast.
In the next game, the three league squares covered 31.8% of a team's catches, and the
team's own three squares only 25.6% (958 catches).

### Control Wards

GRID does not log where a ward stands. It does log the moment a Control Ward leaves a player's bag,
with the player's position, and a ward lands within 600 units of the player. From 13,349 of those moments
in the same 452 games the app shows the four squares used most, for teams 1,500 or more gold ahead
(Attack) and behind (Defend).

| Control Wards | Early | Mid | Late |
|---|---|---|---|
| Ahead: placed on the enemy side | 22% | 37% | 52% |
| Behind: placed on their own side | 57% | 67% | 71% |

In 2025 it was 25, 37 and 54% ahead, and 60, 70 and 75% behind. Limits: Control Wards only, no trinket
wards, and this log covers 68% of the Control Wards bought in 2026 (92% in 2025).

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
and +10 (+4 to +17) in 2025.
The shares in the table are rounded, so these gaps can differ from them by a point. No single square stands out, so the timing matters more than the place.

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
| `js/data.js` | Champion roles and damage type, matchup notes, series data |
| `js/classes.js` | Riot's champion classes, client labels and ratings, role tags and attack range |
| `js/pro-picks.js` | Pro pick and ban counts, last 60 LEC and LCS games, aggregates only |
| `js/engine.js` | Draft rules and scoring, pure functions |
| `js/app.js` | Interface |
| `test/engine.test.js` | Rule tests |
| `tools/picks.py` | Counts pro picks and bans from GRID feeds, writes `js/pro-picks.js` (aggregates only) |
| `tools/replay.js` | Replay against Cloud9 vs Karmine Corp, Worlds 2026 Play-In |
| `tools/analyze.py` | Data check, first-pick table, repeat-ban backtest (aggregates only) |
| `tools/extract.py` | Extract draft rows from GRID feeds, output kept outside the repo |
| `js/map-reference.js` | Catch counts per map square and team, aggregates only |
| `js/map-phases.js`, `js/map-wards.js` | Catches and Control Wards per square and phase, aggregates only |
| `tools/catches.py` | Counts catches per map square from GRID feeds, writes `js/map-reference.js` (aggregates only) |
| `tools/phases.py`, `tools/wards.py` | Count catches and Control Wards per phase, write the two files above (aggregates only) |
| `tools/pickoffs.py` | Checks pick-offs before objectives, prints aggregates only |
| `worlds-test/` | The one-time Worlds 2026 test of the repeat-ban rule, with its plan and the drafts |
| `pick-test/` | Worlds 2026 pick and ban suggestion check |

## Known limits

- Scores are not win rates.
- Pro counts end on 13 October 2026. A champion's roles include every role that pros played three or more times in 452 LEC and LCS games of 2026. Roles that pros played less often stay open to the coach, but suggestions that need one come last.
- Champion types are rules over Riot's own classes, client labels and ratings. Only Sacrifice, a mid who trades with the enemy core, is a coach list. How many points a type adds to a suggestion is still set by hand.
- The automatic plan counts which plan the picks fit. We have not tested whether a plan wins games.
- Many matchup notes come from commentary on the same five games used in the replay, so the replay is a sanity check and not a validation.
- Player comfort picks start empty. The coach fills them in.
- Buff and nerf input comes from the coach. Its effect has not been tested.
- One Call does not see items. A champion with two different builds counts as one.
- Game 1 has no series memory, so the ban guess gains nothing there.

## Data

The demo series comes from the public record at gol.gg, and the Worlds drafts come from Leaguepedia. Pro pick and ban counts, catches, Control Wards and objectives were counted from GRID's match data for this hackathon. Role tags and attack range come from Riot's Data Dragon 16.24.1. Champion labels and ratings come from Riot's game client files, read through [CommunityDragon](https://www.communitydragon.org/). Champion classes were read from the [League of Legends Wiki](https://wiki.leagueoflegends.com/) (CC BY-SA 3.0). GRID hackathon data must never be committed to this repository; keep it next to the project and out of git.

## How this was built

I brought the ideas and made the decisions. AI tools wrote the code and tested it.

| Tool | What it did |
|---|---|
| Junie CLI (JetBrains) | The first role types for top, jungle, bot and support, the first phone layout of the game-plan table, the between-games brief, skipped bans, the objective box, and the move from hand-written scores to pro counts, with tests |
| WebStorm 2026.3.2 (JetBrains) | Opened, inspected and formatted the project, without a screen on the build machine |
| Muse AI agent | The repeat-ban feature, flex-role fix, full 173-champion list, first tests, and the original game plan and map |
| Claude | First prototype, data analysis, written tasks for the other agents, checks of each change, and the January update: phone layout, champion types, map phases, Control Wards and bug fixes |

The full story, mistakes included, is in [WORKFLOW.md](WORKFLOW.md).

One Call isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games, and all associated properties are trademarks or registered trademarks of Riot Games, Inc.

Fan-made, and not affiliated with or endorsed by Cloud9, Karmine Corp, GRID or JetBrains.

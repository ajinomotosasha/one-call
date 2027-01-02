# Pick and ban suggestion check

How often is the real move among the four names the app shows? Worlds 2026, 93 games, public drafts from `worlds-test/drafts.csv`. Cloud9 vs Karmine Corp is excluded.

```
node pick-test/pick_test.mjs
```

| Real move among the four names | Hand-written scores (before) | Pro counts (now) | Gain, 95% CI |
|---|---|---|---|
| Picks (930) | 16.9% | 25.9% | +9.0 (+6.0 to +12.3) |
| Bans, seen by the opponent (930) | 15.2% | 46.0% | +30.9 (+26.3 to +34.8) |

Gains are computed before rounding. To compare with an older version, pass the path of another copy of the repository.

We chose the scoring on LEC and LCS games. We compared several versions on Worlds too, so this is a check, not a clean one-time test. The repeat-ban test in `worlds-test/` is the one that was run once. Matching what pros do does not prove that a pick wins.

# Worlds 2026 test

One test of the repeat-ban rule on drafts it had never seen. The plan is in `plan.md` and was written before the test.

| Games 2-5 | Early bans | Patch list | Series memory | Difference (95% interval) |
|---|---|---|---|---|
| Full test, needs GRID data | 288 | 52.4% | 63.2% | +10.8 (+6.9 to +14.4) |
| Partial check, no GRID data | 228 | 56.1% | 65.8% | +9.6 (+5.4 to +13.9) |

Run `python worlds-test/worlds_test.py`. It needs Python 3 only. The partial check skips the first Worlds drafts, because their patch list comes from GRID regular-season data that may not be shared.

This script is a tidied copy of the one used for the test. Hit counts are identical; the interval can move by 0.1 because it comes from random resampling.

Cloud9 vs Karmine Corp is marked `excluded` in `drafts.csv`: the idea came from that series.

Drafts: [Leaguepedia](https://lol.fandom.com), Worlds 2026 picks and bans, CC BY-SA 3.0. That licence, not MIT, covers `drafts.csv`.

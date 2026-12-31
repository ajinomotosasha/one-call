# Worlds 2026 holdout test: fixed before any Worlds draft was opened
- Rule: predict() in analyze.py, unchanged (hash recorded with this file).
- Data: every Worlds 2026 game with a readable draft. Cloud9 vs Karmine Corp (15 Oct) is excluded: the idea came from it.
- Unit: a team's first three bans. Only drafts with all three early bans count.
- Patch list: same as backtest(): games on the same patch once 40 team drafts exist, otherwise the last 60 games.
- One change: the "20 earlier games" filter is dropped, because the rule does not use team history and LPL/LCP teams are not in GRID.
- Primary measure: share of early bans found in 5 guesses, Games 2-5, series memory minus patch list.
- PASS: difference above 0 and its 95% interval (resampling whole series) stays above 0.
- WEAK: difference above 0 but the interval includes 0. FAIL: difference 0 or below.
- One run. No change to the rule afterwards. All results reported, including Game 1.

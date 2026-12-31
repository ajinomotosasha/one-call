# Analysis rules

## Data checks
- Every completed game has 10 picks; bans may be fewer if a team skipped one.
- No champion is picked twice in one Fearless series.
- Champion roles come from match data, never from guesses.
- First pick is NOT always blue side. Read it from the draft order.
- Never commit GRID or Oracle's Elixir files.

## Claims
- State team, count, sample and period: "4 of 4 games before Game 5".
- Under 20 games: label it "small sample".
- Commentary notes are labelled "broadcast" and never count as proof.

## Backtest
- Split by date: build on older games, test on newer ones.
- Never use a game's own result or commentary to predict it.
- Compare with a simple baseline: the most-banned champion on that patch.
- If the engine does not beat the baseline, say so and drop the claim.

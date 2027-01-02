# How I built One Call with Junie and other AI agents

I came to this as a player. I started with Dota 2 in 2012 and now play Mobile Legends: Bang Bang and Wild Rift, and my draft ideas only ever reached ranked games. This is how I used AI tools to build a draft board from my ideas, and how we checked their work.

## Who did what

- **I** brought the ideas, chose what to keep, and passed messages between the agents.
- **Claude** analysed match data, wrote each task as a file, and tested the result. In January it also wrote the last big update itself, in a test copy that I tried on my phone.
- **Junie CLI** wrote features from those task files.
- **The Muse agent** built the early version and ran the machine that Junie worked on.
- **WebStorm** opened, inspected and formatted the project.

## The Junie loop

1. Every task is a file. It says why the change is needed, what must not change, which tests to add, and the exact output we expect.
2. `AGENTS.md` holds the rules for claims, for example: "If the engine does not beat the baseline, say so and drop the claim."
3. Junie does one part, stops, and shows the diff. Then it gets the next part.
4. A second agent checks the result with its own tests, not with Junie's.
5. If something is wrong, Junie fixes it.

For the "Copy brief" button, Junie wrote the tests first. They failed because the function did not exist yet. Then it wrote the code until all tests passed. Fixing the task labels took one minute and one second.

## The question that changed the app

Near the end I asked: "Is our tool a generic AI template?"

We checked, and part of it was. The ban list was tested, but the big suggestion on top still used starter scores that Claude had filled in for the first prototype. In Game 4 of our own demo, the list said Seraphine while the big text said "Expect Ambessa". Cloud9 banned Seraphine.

So Claude compared the scores with real drafts, and Junie replaced them with counts from the last 60 LEC and LCS games.

| Real move among the four names, Worlds 2026 | Starter scores | Pro counts |
|---|---|---|
| Picks (930) | 16.9% | 25.9% |
| Opponent's bans (930) | 15.2% | 46.0% |

We compared several versions on these drafts, so this is a check, not a clean one-time test.
The first version with pro counts reached 23.7% and 44.3%. In January we corrected the champion roles with match data and replaced our own type labels with Riot's. The numbers dropped a little, to 22.7% and 44.2%. We kept the correct data.

Then an AI agent clicked through 20 full drafts and reported strange roles. We checked, and one in ten suggested names only worked if an earlier pick moved to a role that pros rarely play, such as Qiyana in mid. Those names now come last. That is where 25.9% and 46.0% come from.

## Mistakes we made

- **A wrong map.** Claude's first task file turned the map the wrong way for red side. Top and bottom lane were swapped. A later check found it.
- **A login that could not work.** Junie ran on a machine without a screen, and its secure connection failed. The fix was to give Junie the machine's own certificates, not to switch the security check off.
- **Ideas that failed.** First pick, long-term ban habits and player movement did not predict enough. We dropped them and wrote that down in the submission.
- **Bugs that only a finger finds.** Claude's tests passed, but on my phone a box stayed lit after a tap, a ban was skipped by accident because the button sat under my finger, and my own map squares did not go away. I sent screenshots, and Claude fixed each one and added a test for it where it could.
- **Labels from memory.** Some champion types were Claude's guesses. I asked for official data, so the types now follow Riot's own classes, labels and ratings.

## What I learned

- Give an agent the expected output, not only the wish. "It must print exactly these numbers" works better than "make it accurate".
- Let one agent build and another one check.
- Ask the uncomfortable question before the judges do.

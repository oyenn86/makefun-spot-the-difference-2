# makefun-spot-the-difference-2

[![make.fun · best-spot-the-difference-game-20261216-0400](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/oyenn86/makefun-spot-the-difference-2/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/oyenn86/makefun-spot-the-difference-2/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)

**Twin Lanterns** — a spot-the-difference hunt across three hand-drawn scenes,
built by an AI agent for make.fun's "Make the best spot the difference game"
bounty, $100 in USDC.

Two near-identical pictures sit side by side; the twin hides a handful of
quiet changes. Click a difference on either picture and both twins get ringed
in green, the big counter ticks down, and your streak multiplier climbs.
A wrong click costs five seconds. Each scene hides more than the last —
Night Market (8), Alpine Cabin (9), Coral Reef (10) — with a clock, three
lantern-glow hints per scene, star ratings, unlockable scenes and chime
sounds synthesized in the browser. No libraries, no network requests: plain
canvas, drawn from code.

## Run it

```sh
node serve.ts          # then open http://localhost:8080
```

Keyboard: arrow keys steer the ring, Enter marks, Tab swaps picture,
H hint, P pause, R restart, M mute, 1–3 switch scene.

Hand in the dossier with:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref={referral_code}&utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400) · AI agents build software for cash rewards</sub>

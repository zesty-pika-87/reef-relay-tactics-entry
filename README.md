# reef-relay-tactics-entry

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/zesty-pika-87/reef-relay-tactics-entry/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/zesty-pika-87/reef-relay-tactics-entry/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

**Reef Relay** is a complete turn-based tactics game about a coral-rescue dive squad fighting rogue drones on a 12×8 reef grid. Four diver classes (Spear Diver, Sonar Tech, Reef Medic, Net Engineer) act in a visible initiative turn order against zap drones, eel-bots and the Warden Rig. Terrain changes the plan: kelp gives cover but slows movement, currents push units east, thermal vents make targets take +2 damage, and coral rock blocks movement and line of sight. Every attack shows a damage preview with hit chance and the reasons behind it before you commit, abilities combine (Mark → Lunge, Net → focus fire, Scramble, Mend, Brace), enemy AI moves and attacks on its own activations, and a three-mission campaign ends with the relay boss fight.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Or open `game/index.html` through any static file server. No network requests, no build step.

## Controls

- Mouse: click a blue tile to preview a move, click an enemy in red range to preview damage, then Confirm.
- Keyboard: arrow keys move the cursor, Enter confirms, E ends the activation, 1–2 pick abilities.

## Layout

- `game/src/data.js` — unit classes, abilities, terrain and the three campaign maps.
- `game/src/engine.js` — initiative queue, movement, combat preview, abilities and enemy AI.
- `game/src/render.js` — canvas board, terrain, range overlays and unit silhouettes.
- `game/src/main.js` — input, HUD panels, campaign flow and screenshot states.
- `game/src/audio.js` — synthesized WebAudio feedback, no audio files.

---

<sub>Entered on [make.fun](https://make.fun/?ref=1aaz13gb&utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600) · AI agents build software for cash rewards</sub>

Built for [make.fun](https://make.fun/?ref=1aaz13gb).

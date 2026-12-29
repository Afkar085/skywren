# SKYWREN

[Play SKYWREN](https://afkar085.github.io/skywren/) · Best played on a computer with a mouse and keyboard.

![Zara flying over London](public/flight.jpg)

Save five places. Each one costs a piece of your suit.

Fly from Zara’s terrace, clear the digging machines and leave a piece behind to brace each rescue site. The star marks the fastest repair. At the unfinished tower, recall your pieces, destroy the Grinder and hold up the crown. A win unlocks Hard Mode.

## Controls

| Action | Input |
| --- | --- |
| Move and steer | WASD or arrow keys, mouse to look |
| Run or boost | Shift |
| Jump, take off or climb | Tap Space to jump, hold to fly |
| Descend or land | C |
| Fire, roll, scan | Left click or G, Q, R |
| Suit up, skip assembly, rescue or recall | E |
| Choose a piece | 1–6 or aim and click |
| Push the crown | Hold W and keep the dot in the ring with the mouse |
| Look around, zoom | Hold V, scroll |
| Pause, mute, skip training | Esc, M, Enter |

In Free Roam, F sends the full suit to the terrace or calls it back. Use 1–6 for individual parts or B for the harness, back unit and boots. You can call the suit while falling.

## Run locally

```sh
npm ci
npm run assets:prepare
npm run build
npm run preview
```

Open the local address printed on startup. The ready-to-play build is in `docs/`. See [asset credits](CREDITS.md).

# Slop Party, browser edition

A first-person party shooter for 1 to 6 people on one screen, or for up to 8 online with a room code. It runs from a web page or as its own Windows app. Plain JavaScript modules and three.js, no build step.

**[Play it in your browser](https://daviddi-benedetto.github.io/slop-party-browser/)**, no account and no download. Best in Chrome or Edge on a computer with a graphics card. A first start takes a moment.

**Modes:** Worse Luck (every knockout deals the loser a power-up card), Zombies (everybody together against endless nights) and Playground (any gun, any card, no score).
**Maps:** Castle, Suburb, Neon Yard, Cold Feet, Stadium, and Slop Palace for Zombies.

**Online:** Play online in the menu opens a room; friends come in with its link or its five letters. The browsers talk directly to each other (WebRTC). Public message services (MQTT and Nostr) only pass on the encrypted introduction. There is no relay server for the game itself, so a few strict networks will not connect. The code is in `js/net`.

## Play it from this folder

A web page cannot load modules from a double click, so start any small web server in this folder and open the address:

```
python3 -m http.server 8000
```

Then go to `http://localhost:8000` in Chrome or Edge. A graphics card is needed. Gamepads: press A to join.

## The Windows app

`desktop/build.sh` (on Linux) packs `Slop Party.exe` with the same files. Everything about it: [desktop/README.md](desktop/README.md).

## Where things are

| Folder | What |
|---|---|
| `js/game` | rules: match, movement, hits, rivals, cards; `zombies/` is that whole mode |
| `js/weapons`, `js/cards` | one file per gun, one file per group of card toys |
| `js/maps`, `js/surfaces` | the six maps and the materials they are made of |
| `js/net` | online rooms: finding each other, the line, the room, keeping the match the same everywhere |
| `js/characters` | the animals and the customizable people |
| `js/fx`, `js/sfx`, `js/music` | effects, camera blur, sound, music |
| `js/ui` | menu, HUD, cards on screen, settings |
| `desktop` | the Windows app and the speed tests for a real PC |
| `tools` | tests, the camera for pictures, and the script that builds `index.html` |

[CONTRACT.md](CONTRACT.md) explains how the parts fit together and the rules for everyone who changes something. [docs/BALANCE.md](docs/BALANCE.md) has the numbers of the guns.

## Tests

`node tools/tests/zombies.mjs --smoke` plays the rules on all maps without a browser. The tests with pictures need Playwright and `node tools/shotd.mjs`. `node tools/tests/private.mjs` makes sure that nothing private is in this public folder.

## Credits and licences

Music: "Lobby Time", "Raving Energy", "Shiny Tech" and "Brain Dance" by Kevin MacLeod ([incompetech.com](https://incompetech.com)), licensed under Creative Commons: By Attribution 4.0, http://creativecommons.org/licenses/by/4.0/. Changes: silence at the ends cut off, volume evened out, re-encoded.
Sounds: [Kenney](https://kenney.nl) (CC0 1.0). Every file with its origin: [audio/SOURCES.md](audio/SOURCES.md). Fonts: Fredoka and Lilita One (SIL Open Font License).
Libraries in `vendor`, each with its licence file next to it: three.js, three-mesh-bvh, postprocessing, n8ao. Models, pictures and effects were written for this game. No assets from the Unreal version are in here.

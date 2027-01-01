# Slop Party, browser edition

A first-person party shooter for 1 to 6 people on one screen, or for up to 8 online with a room code. It runs from a web page or as its own Windows app. Plain JavaScript modules and three.js, no build step. Rude jokes and cartoon knockouts, best for 13 and up; Settings, Game has a switch that turns the rude jokes off.

**[Play it in your browser](https://daviddi-benedetto.github.io/slop-party-browser/)**, no account and no download. Best in Chrome or Edge on a computer with a graphics card. A first start takes a moment.

**Modes:** Chaos (every knockout deals the loser a power-up card), Zombies (everybody together against endless nights) and Playground (any gun, any card, no score).
**Maps:** Castle, Suburb, Neon Yard, Winter Wonderland, Stadium, and Slop Palace for Zombies.

**Online:** Play online in the menu opens a room; friends come in with its link or its five letters. The browsers talk directly to each other (WebRTC). Public message services (MQTT and Nostr) only pass on the scrambled introduction; the link carries ten extra letters, so what friends send that way cannot be unscrambled by trying codes. There is no relay server for the game itself, so a few strict networks will not connect. The code is in `js/net`.

## Privacy

No accounts, no ads, no tracking. Your name, look, settings and records stay in your browser: clear its site data to delete them. GitHub hosts the game and logs visitors' IP addresses for security.

Online play connects the browsers in a room directly. Everybody in it sees your name and look, and players can see each other's IP address, so share a code only with people you know. To find each other, the browsers use free public services (Google, Cloudflare, HiveMQ, EMQX, Mosquitto, Nostr relays). These see your IP address, but only scrambled messages. The Windows app never goes online and has no online play.

Under 13? Ask a grown-up before you play online, and never use your real name. Questions: the Issues page of this repository.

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

Music: "[Lobby Time](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1600054)", "[Raving Energy](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1900013)", "[Shiny Tech](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100078)" and "[Brain Dance](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN2300006)" by Kevin MacLeod ([incompetech.com](https://incompetech.com)), licensed under Creative Commons: By Attribution 4.0, http://creativecommons.org/licenses/by/4.0/. Changes: silence at the ends cut off, volume evened out, re-encoded. During a match the game also plays them softer, duller or faster.
Sounds: [Kenney](https://kenney.nl) (CC0 1.0) and, for the zombies, free recordings under CC0 1.0. Every file with its origin: [audio/SOURCES.md](audio/SOURCES.md). Fonts: Fredoka and Lilita One (SIL Open Font License).
Libraries in `vendor`, each with its licence file next to it: three.js, three-mesh-bvh, postprocessing, n8ao, noble-secp256k1, meshoptimizer. The notices of smaller pieces inside them: [vendor/NOTICES.txt](vendor/NOTICES.txt). The Windows app also contains Electron and Chromium.
This game was made with the help of AI: it wrote the code and shaped the toys, maps and pictures. A human had the ideas, made the choices and played it until it was fun. No assets from the Unreal version are in here.

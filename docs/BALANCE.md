# Weapon balance

The first part (the odds, the tiers) is from round two. Everything from "Version 1.2" on is the older measurement; its Court Order still says tier 3.

## The odds
One standard for guns and cards: **rarity decides, nothing else**. It lives in `js/game/odds.js`; the boxes, the Zombies prize box, the cards after a knockout, the guns among them and the rivals all roll there. Players never see a number. `node tools/tests/odds.mjs` proves it (about 20 s) and fails when somebody bends it. `--table` lists every gun and card, `--matches N` plays whole matches.

| Guns | Basic | Rare | Epic | Ultimate | Magical |
|---|---|---|---|---|---|
| Share of the rarity | 38% | 30% | 20% | 8% | 4% |
| Guns in it | 5 | 6 | 9 | 4 | 4 |
| One gun | 7.6% | 5.0% | 2.2% | 2.0% | 1.0% |

| Cards | Common | Rare | Epic |
|---|---|---|---|
| Share of the rarity | 55% | 33% | 12% |
| Cards in it | 19 | 38 | 18 |
| One card | 2.9% | 0.9% | 0.7% |

Why these numbers:
- About one gun in eight is an Ultimate or better. A circle turns every 1.8 s, so in half a minute at one box you see one or two of them: an event, not a wish.
- A Pew Pistol or Popcorn gun comes four times as often as a Smoothie and eight times as often as a Vortex.
- There are twice as many rare cards as common ones. Without shares per rarity (or with a weight per card) the rare ones would flood the hands.
- **It is a deck, not a die.** A rarity that came too often gets a little less likely, one that is overdue a little more. Inside a rarity, whatever came least comes first. Never the same gun twice in a row, and never the same gun in two circles.
- **Luck** leans the table by a third at most: the last in a match and late nights in Zombies get more of the good ones (epic cards 17.7%), the leader fewer (6.3%). Over everybody it cancels out. Zombies: 33 / 30 / 22 / 10 / 5 in round 1, 24 / 29 / 26 / 13 / 8 from round 9 on. Never a Pew Pistol for tickets.
- One hand in four rolls a gun, like a box does. If you could not use it (weaker than yours, or yours) a card takes its place.

A weaker gun on show must not be a nuisance:
- It costs nothing: you can take it, but only after a calm second in the circle. A press in the first moment after a change still gives you the gun you saw.
- Every gun you let pass while standing there hangs a bit longer (1.8 s, up to 5 s), so waiting pays and stays readable.
- Rivals take a better gun at once, one of the same rarity when theirs is older than 15 s, one a rarity lower after 45 s. So the top guns do not stay in the same hands all match.

Online the host rolls and tells everybody, so all see the same gun in the same circle. Cards are rolled by each person's own browser, for that person only.

### Before and after
Before, a box never offered less than the gun held by the nearest toy within 4 m, and never a Basic gun at all. People keep their gun after a knockout, so after one lucky find only four Magical guns were left, going round and round. That was the "always Vortex and Court Order".

Real matches in Node, Chaos to 20, five maps, 1 simulated person and 5 rivals (before 58 matches, after 317):

| | Basic | Rare | Epic | Ultimate | Magical | Vortex |
|---|---|---|---|---|---|---|
| Target | 38 | 30 | 20 | 8 | 4 | 1.0 |
| All boxes, before (64,092 rolls) | 0.0 | 32.4 | 40.4 | 17.0 | 10.2 | 2.6 |
| All boxes, after (219,291 rolls) | 37.7 | 30.1 | 20.1 | 8.0 | 4.0 | 1.0 |
| Seen by the person, before | 0.0 | 14.9 | 22.1 | 18.5 | 44.5 | 11.7 |
| Seen by the person, after | 37.9 | 29.8 | 20.3 | 7.7 | 4.3 | 1.0 |
| Taken by rivals, before | 0.0 | 6.7 | 19.6 | 20.3 | 53.4 | 14.5 |
| Taken by rivals, after | 3.0 | 29.0 | 37.3 | 20.5 | 10.1 | 2.5 |

(In per cent. "Before" counts the Court Order as Ultimate.) Basic stays 0.3 under its target because a gun that hangs in one circle cannot hang in another.

The match itself:

| | Before | After |
|---|---|---|
| Length | 236 s | 255 s |
| Person comes first | 55% | 58% |
| Lead of the winner | 4.2 | 4.7 |
| Longest time without a hit, average (worst; five times as many matches after) | 6 s (9) | 6 s (13) |
| Guns the person took from boxes | 5.6 | 3.5 |

Cards, 153,644 dealt: common 55.1, rare 33.0, epic 12.0.

## Do the tiers fit?
Target: a rarer gun wins more duels (45 / 48 / 51 / 55 / 59%). 20,412 duels, +-3 points a gun:

| Tier | Average | Guns |
|---|---|---|
| Basic | 46% | Pew Pistol 47, Popcorn 46, Knives 46, Banana 45, Static Cling 44 |
| Rare | 46% | Tripler 47, Flamethrower 47, Twins 46, Gumball 45, Plasma 45, Magnum 44 |
| Epic | 50% | Spear 54, Nosy Neighbour 54, Cluster 51, Katana 50, Sticky 49, Flying Saucers 49, Court Order 48, Pump 47, Minigun 47 |
| Ultimate | 53% | Pirate 59, Smoothie 54, Rocket 51, Assault Rifle 50 |
| Magical | 59% | Frost 63, Flame 60, Storm 57, Vortex 55 |

- **Dec 31, three guns got a trick, their duels stayed** (each about 1,200 duels with and without, +-3): Hissy Fit 51 -> 53% (from the 11th round of one pull on, bullets go through one toy), Twins 46 -> 44% (a hit from each hand within .3 s shoves, at most every half second), Plasma Rifle 48 -> 47% (the last bolt of the battery is a slow ball: 40 damage, blast 2.2 m).
- **Dec 31, Sticky Rounds in Zombies:** knockouts a minute from round 7 on, Popcorn SMG 19 -> 27, Hissy Fit 24 -> 33, so 35 to 45% more, not double; Firecrackers give about the same or more (30 and 33). Left as it is. (Slop Palace, 12 rounds, one good player with endless ammo, two nights each.)
- **Court Order: Ultimate -> Epic.** 48% is an Epic's number, and it is a close-up weapon.
- **Assault Rifle** (50%) sits on the edge and stays. Watch it.
- **Cards** kept their rarity. In a duel only a few stand out (Nosy Bullets 70, Thick Skin 67, Beefy, Couch Potato and Deadeye 66, all +-6), most cannot be told from 50%. Beefy is strong for a common card.

# Version 1.2

Measured with `node tools/tests/balance.mjs` (`ttk`, `duel`, `ffa`, `human`, `cards`): the real physics, maps, bots and combat code, no browser.
Everything here is bots and a simulated hand. No person has played these numbers yet.

- **Win rate**: every gun against every gun, equal bots, Castle and Stadium, close / mid / far starts. Before: 11,340 duels, after: 6,804 (about +-2 points a gun).
- **Seconds**: median time to knock out a dodging 100 health toy at 5 / 15 / 30 / 60 m, with a fairly good simulated hand, at most 5.5 presses a second. `-` = not within 12 s or out of range.
- **KO/min**: knockouts per minute held in 8 free-for-alls with random guns (2 to 6 minutes a gun: rough).
- "Before" already includes one shot per press. The "after" duels ran before the Nosy Neighbour's leg damage (45%) went into `combat.js`.

| Gun | Tier | Win before | Win after | Seconds before | Seconds after | Damage per magazine | Burst / sustained per s | KO/min |
|---|---|---|---|---|---|---|---|---|
| BananaBlaster | 0 | 50% | 51% | 0.75 / 6.02 / - / - | 0.72 / 3.70 / 10.22 / - | 272 | 170 / 94 | 4.1 -> 4.2 |
| PewPistol | 0 | 52% | 49% | 0.78 / 1.43 / 3.85 / 11.92 | 0.78 / 1.43 / 3.85 / 11.92 | 360 | 165 / 106 | 4.1 -> 4.1 |
| Static Cling | 0 | 49% | 43% | 0.70 / 0.97 / 2.25 / 11.52 | 0.70 / 1.07 / 2.25 / - | 480 | 164 / 108 | 4.2 -> 3.0 |
| ThrowingKnives | 0 | 46% | 40% | 0.80 / 2.70 / 8.00 / - | 0.80 / 2.92 / 6.48 / - | 204 | 130 / 83 | 3.8 -> 4.4 |
| PopcornSMG | 0 | 36% | 40% | 0.93 / 2.97 / - / - | 0.65 / 1.83 / 7.08 / - | 650 | 208 / 135 | 3.0 -> 3.5 |
| Flamethrower | 1 | 84% | 60% | 0.68 / 1.02 / - / - | 1.23 / - / - / - | 480 | 72 / 55 | 10.2 -> 6.6 |
| GumballCannon | 1 | 45% | 49% | 1.03 / 4.22 / - / - | 0.95 / 3.20 / - / - | 588 | 147 / 101 | 3.6 -> 4.8 |
| PlasmaRifle | 1 | 60% | 49% | 0.53 / 0.62 / 1.10 / 5.08 | 0.62 / 0.70 / 1.50 / 5.53 | 600 | 173 / 119 | 5.0 -> 4.6 |
| Magnum | 1 | 54% | 48% | 0.65 / 0.65 / 1.12 / 9.35 | 0.65 / 0.65 / 1.12 / 8.88 | 300 | 108 / 66 | 3.3 -> 3.3 |
| Tripler | 1 | 50% | 48% | 0.50 / 0.50 / 0.87 / 1.60 | 0.50 / 0.50 / 0.80 / 1.85 | 528 | 180 / 116 | 4.2 -> 2.2 |
| Twins | 1 | 45% | 41% | 0.82 / 1.25 / 4.90 / - | 0.70 / 1.35 / 3.15 / - | 532 | 177 / 124 | 5.8 -> 5.7 |
| Spear | 2 | 33% | 55% | 1.35 / 2.38 / - / - | 1.35 / 2.38 / - / - | 0 | 100 / 100 | 2.8 -> 6.3 |
| SweetSlice | 2 | 18% | 51% | 1.05 / 2.20 / - / - | 1.05 / 1.82 / - / - | 0 | 158 / 158 | 2.7 -> 5.5 |
| Cluster | 2 | 51% | 49% | 1.37 / 5.98 / 10.72 / - | 1.42 / 6.00 / 10.58 / - | 219 | 71 / 41 | 4.8 -> 4.0 |
| Sticky | 2 | 40% | 47% | 2.02 / 6.07 / - / - | 1.20 / 5.92 / 9.18 / - | 456 | 137 / 86 | 3.2 -> 4.8 |
| Flying Saucers | 2 | 46% | 47% | 1.33 / 5.83 / - / - | 1.18 / 4.68 / - / - | 276 | 126 / 69 | 3.7 -> 4.2 |
| PumpShotgun | 2 | 50% | 46% | 0.18 / 0.97 / 3.27 / - | 0.18 / 0.90 / 3.05 / - | 702 | 164 / 113 | 4.4 -> 5.3 |
| Nosy Neighbour | 2 | 57% | 45% | 0.18 / 0.18 / 0.18 / 2.80 | 0.18 / 0.18 / 1.50 / 4.10 | 750 | 115 / 86 | 3.7 -> 2.0 |
| Minigun | 2 | 42% | 42% | 0.77 / 0.97 / 1.32 / - | 0.63 / 0.63 / 1.12 / 11.62 | 1800 | 300 / 200 | 1.2 -> 2.9 |
| RocketLauncher | 3 | 72% | 58% | 0.32 / 1.58 / 7.63 / - | 0.32 / 2.62 / 11.10 / - | 308 | 103 / 51 | 8.2 -> 4.0 |
| PirateCannon | 3 | 45% | 55% | 4.10 / 8.15 / - / - | 4.03 / 4.30 / 9.28 / - | 228 | 91 / 50 | 4.5 -> 4.9 |
| Smoothie | 3 | 68% | 54% | 1.12 / 2.32 / 6.82 / - | 1.12 / 2.12 / 7.03 / - | 1064 | 355 / 209 | 5.0 -> 3.2 |
| AssaultRifle | 3 | 63% | 53% | 0.40 / 0.40 / 0.58 / 1.17 | 0.43 / 0.43 / 0.77 / 2.27 | 750 | 233 / 153 | 4.5 -> 5.2 |
| CourtOrder | 3 | 2% | 51% | 2.70 / 3.43 / - / - | 1.23 / 2.70 / - / - | 0 | 152 / 152 | 0.0 -> 3.8 |
| FrostStaff | 4 | 73% | 62% | 1.08 / 1.62 / 2.13 / 2.93 | 1.33 / 2.30 / 2.75 / 3.67 | 250 | 75 / 52 | 9.9 -> 7.8 |
| StormStaff | 4 | 82% | 60% | 0.68 / 0.55 / 0.55 / - | 1.22 / 1.07 / 5.98 / - | 375 | 83 / 61 | 12.3 -> 7.1 |
| Vortex | 4 | 45% | 56% | 2.25 / - / - / - | 1.47 / 7.45 / - / - | 266 | 78 / 49 | 3.7 -> 7.0 |
| FlameStaff | 4 | 41% | 51% | 2.00 / 7.67 / - / - | 1.13 / 3.75 / 11.25 / - | 304 | 86 / 57 | 2.5 -> 3.7 |

Spread: 2 to 84% before, 40 to 62% after.

## Choices
- **Nosy Neighbour keeps its one-shot body hit.** The owner asked for a sniper of that kind (Unreal `DECISIONS.md`, 2026-12-18): 150 damage, 45% on legs. The cost is a 14 degree spread from the hip and one shot every 1.3 s. It still hits often at 5 m.
- **Court Order: one BONK knocks out** (95 -> 110). Its 2% came mostly from a bot bug: bots treated it as a bomb and kept away. Bots now also lunge and hold blades up as a guard.
- **Rocket**: a direct hit knocks out (108), the splash alone never does (97 at most). Before, 121.
- **Sticky**: a goo that sticks to a body knocks out after its fuse.
- **No-aim guns** (Flamethrower, Bad Weather, Snowman's Arm) pay with damage and range.

## Bots (stand-in player: hits about one shot in six, 5 rivals, first to 10)
| Level | First place before | after |
|---|---|---|
| Easy | 100% (24 matches) | 92% (12) |
| Normal | 63% (24) | 29% (48) |
| Hard | 58% (24) | 5% (20) |

Main cause: bots aimed 2.3 to 4.5 times worse at each other than at the human, so the human collected the knockouts. Brutal was changed the same way and not measured.
Comeback: whoever is last when somebody reaches 5 still makes the top three in about 19% of Normal matches (21% before). Not changed.

## Cards (one card against none, same gun; +-5 points)
Knockout cards (Fresh Mag, On a Roll, Party Pooper, Victory Snack...) can't show their worth in a duel to one knockout.

| Card | Before | After | Change |
|---|---|---|---|
| Nosy Bullets | 78% | 77% | turn 3.5 -> 2.4, damage -20 -> -25%. Dec 31: turn 1.2, damage -40%, duels 60%; in 133 whole matches its owners won 35 where 31.5 were due (before: 57 where 31.6 were) |
| Couch Potato | 73% | 75% | health +100 -> +80 |
| Firecrackers | 72% | 71% | radius 3 -> 2.4 m, fire rate -15 -> -20% |
| Soap Bubble | 71% | 70% | 9 -> 12 s |
| Snooze Button | 74% | 61% | none: the difference is chance |
| Vampire | 42% | 62% | heals 15 -> 25% |
| Loose Marbles | 41% | 60% | +15 -> +35% damage |
| Sticky Rounds | 39% | 54% | fire rate -35 -> -20%, fuse .8 -> .6 s. Dec 31: measured again 43% (+-4, 720 fights); no fire rate cost any more, fuse .4 s, radius 2.2 -> 2.8 m: 51% (+-3, 1080 fights) |
| Teacup Cannon | 48% (+-4) | 55% (+-3) | Dec 31: health -40 -> -30% |
| Sunflower | 50% (+-3) | 50% (+-3) | Dec 31: its 12 bullets 75 -> 100% damage, as the card says (960 fights each; 720 more with four heavy guns: 50 and 50) |
| Overdrive | 42% | 49% | makes any gun automatic |

**Open:** the four strongest cards did not get measurably weaker. Health tins (50 health, 15 s), shield (4 s) and dash (3 s) were left as they are and not tested on their own.

## Your own weapon (after 1.7.1)

Numbers in `js/game/combat.js`: `OWN` .45 (share of what a rival would take), `FULL` 110 (no blow counts for more), `MOST` .7 (one pull of the trigger, bomblets included, takes at most this share of your health). A rocket at your own feet: 48 of 100, still a jump of 2.9 m. Left alone: shield, stomp and drink waves, the hammer, the Slopinator; Chain Reaction counts 40% of that.

| Self knockouts, 5 rivals, everybody a bot | before | after |
|---|---|---|
| Chaos, Normal (12 matches before, 24 after) | 0% | 1.2% of all |
| Chaos, Brutal (6) | not measured | 1.8% |
| Gun Game, Normal (4) | not measured | 1.2% |

Weak hand on Normal, 60 matches each: first in 42% before, 45% after (same dice; within chance).

# Keys Militia
*A VAO game. Living plan book: update it whenever the plan changes.*

**Version:** 0.38.2
**Owner:** Victor Olatunji / VAO
**Budget:** $0, free tools and free assets only
**Status:** Phase 9 (Menus) done: settings, pause box, sound pass with voices, about and credits pages. Music in (title, menu, lobby, comic, settings); a battle track still to add.
**Live build:** https://victorolatunji.github.io/keys-militia/

---

## 1. Pitch
A 2D arena shooter **influenced by Mini Militia**, but its own game: **typing is your weapon**. Move with arrows or mouse, and type the word above an enemy to fire at them.

**Story: Earth Respond** (name picked in 0.25; the story itself comes later). A signal from beyond Earth reaches the planet. It wakes the dead, turns the machines and draws the aliens in, and the militias rise to fight back across every map, from the forest to the signal tower in Space. Earth Respond is the answer to that call. Still to decide: the story's beats per map, and the names of the characters (Training's coaches are the Sergeant and Android R until then).

## 2. Pillars
1. **Move or type, never both at once.** Reposition, then fight.
2. **Typing = power.** Speed and accuracy win, not aim.
3. **Every map plays differently.** Each one has its own hazard and advantage.
4. **Fair.** The best gear comes from airdrops, not from paying.
5. **Plays in the browser.** No download.

---

## 3. Controls
| Action | Input |
|---|---|
| Run / face | Left, Right |
| Jetpack | Up (combine for diagonals: Up+Right, Down+Left, etc.) |
| Glide / dive | Let go of Up in the air: you hang a moment, then glide down slowly (fuel or not). Down dives at full speed |
| Shoot | Type the word on an enemy (locks on by first letter) |
| Switch gun | Shift (gun 1 → gun 2 → melee → gun 1, empty slots skipped) |
| Throw | Hold the left mouse button and point at the spot, release to throw. Or hold Space, aim with Up/Down, release (hold longer = farther) |
| Switch throwable | Tab or mouse wheel (throwable 1 ↔ throwable 2) |
| Pick from a crate | 1–6 (one gun per key, take any 2) |
| Pick a loose item | Walk over Health Packs (when hurt), Armor Vests (unless yours is full), Jet Boosts and more of a throwable you carry: picked up automatically. Others: **Enter** for a loose gun or Riot Shield (a gun goes into an empty slot, else replaces the gun in your hand; a gun you hold refills), **3** for a throwable |
| Gore level | F2 (Off / Cartoon / Full, remembered in your browser) |
| Sound on/off | F4, the SOUND switch on the main menu, or Settings (remembered in your browser) |
| Pause | Esc or the II button by your HP bar: Resume (Esc), [1] Settings, [2] Restart, [3] Lobby, [4] Quit to menu: digits, so a word you are typing can never press them (switching browser tabs pauses too, and so does leaving fullscreen: in fullscreen the browser takes Esc, so one press leaves fullscreen and pauses) |
| Next map (testing only, `?dev=1`) | F6 (Forest → Hell → Glacier → Desert → Catacombs → Graveyard → Monastery → Wastelands → Sky Islands → Space → Test, remembered in your browser), or open the game with `?map=` and the map's name |
| Partner (testing, until the menus) | `` ` `` (the key left of 1): Solo → each character as your AI partner → Solo (remembered), or `?partner=commando` / `?partner=none` |
| Next mode (testing only, `?dev=1`) | F8 (Free play → Training → You vs Military → Zombies → You vs Enemies, remembered), or `?mode=enemies`; at the end of a match, R plays again. Each mode only plays on the maps that fit it (F6 cycles those). Players pick modes from the menu (0.29) |
| Training | Enter: skip the current lesson (not while a loose gun or Riot Shield is in reach: then Enter picks it up) · Esc: leave Training (to Free play) · after graduating, R trains again |
| Alt movement (setting) | Hold right-click to fly toward the cursor |

**Move or type rule:**
- When you start typing, your character **stops moving and auto-faces** the target. On the ground you hold position; **in the air you drift down slowly** (no hovering in place).
- Press any arrow to move again. Your half-typed word stays saved.
- Only a **fresh** arrow press cancels typing. Holding an arrow while you start typing does not.
- Words use **lowercase letters only**, so Shift, Space, digits and arrows never clash with typing.

---

## 4. Combat
- **Enemy markers (0.38, `src/systems/MarkerSystem.js`, `src/data/markers.js`):** thin hollow triangles on the screen's edge point at enemies you can't see, so a big map never feels empty. Few on purpose: one per direction (8), at most 3, nearest first, with a count (×2) when more come from the same way. **Red** = an enemy within 1.5 screens coming toward you (pulses faster as it nears; stays marked 1.2 s so it doesn't flicker), and it fades out the moment the enemy comes on screen. **Amber** = no enemy on screen for 4 s: the nearest one, however far. Faint when far, solid when close. Never for hidden enemies (bushes, water), while you're dead, after the match is decided, or in Training. They sit clear of the HUD (bars, timer, gun list, bottom panel). Drawn in the game's own 1280×720 space, so windowed, fullscreen and the CrazyGames frame all match. Settings: ENEMY MARKERS on/off (on by default; kept by reset progress).
- **Line of sight:** words only appear on enemies you can actually hit **and that are on screen**. Behind a wall or off screen, no word. Checked with a tile raycast from your eyes to the target.
- **Leaving sight** hides the word and breaks your lock. Coming back into sight gives a different word.
- **One word = one shot.** A new word spawns after each hit until the enemy dies.
- **Bullets fly, but always hit:** finishing a word fires real bullets (streaks with a muzzle flash) that chase the target and do their damage on arrival. A correctly typed word is never wasted. If the target dies first, the rest of the burst stops. (Changed in 0.11: shots used to be instant lines.)
- **Bursts by gun family:** `hits` is the number of bullets per attack and the damage is split between them. SMGs fire fast, light bursts (4–7 bullets), assault rifles steady bursts (2–4), LMGs a long stream (8–14), shotguns burst into pellets that fan out in a cone (wider with distance), marksman rifles and snipers one very fast bullet with a thin trail. Bullet speed and length per family live in `bullets.js`.
- **One damage number per burst:** hits on the same target add up into one number that counts up (`-6`, `-12` … `-60`).
- **Range falloff:** gun damage drops with distance from you to the target. Full damage up to `startPx`, then a straight line down to `minMultiplier` at `endPx` (per gun, `falloff` in `weapons.js`). Weakened hits show a paler damage number. Marksman rifles and snipers have no falloff.
- After a shot you **stay in typing mode**, so you can chain words. Press an arrow to move.
- You **auto-face** your locked target with every correct letter.
- **Enemy HP** decides how many shots it takes (health bar shown above the enemy). HP is realistic: a soldier goes down to about 2 assault rifle words.
- **Enemies shoot back** with real bullets (red) that can miss: see section 7.
- **Health regen:** after 4s without taking damage, your HP refills at 8 per second (`regenDelayMs`, `regenPerSec` in `player.js`). Break line of sight to recover. Bots don't regenerate.
- **The weapon decides the words:** each gun uses one word list: short (3–4 letters: pistols, SMGs, shotguns, most LMGs, most melee), medium (5–6: assault rifles, launchers, heavy melee), long (7–8: marksman rifles, Arctic .50) or extraLong (9+: DL Q33, ZRG 20mm). Stronger weapons need longer words.
- **LMGs fire on belts:** every word fires a heavy burst. After a belt (5 bursts light, 3 heavy) the gun spins down to reload (4s light, 5s heavy), shown as a ring filling around you; letters wait meanwhile (switch or run if you need to). Changed in 0.13: LMGs used to need two words per burst.
- **Melee** (slot M): you spawn with a **random** melee weapon (knife, machete, bat, spade, hammer, sword or axe), a new one every spawn. All do 40 damage with short words; they differ in `reach` and push. Words only show on enemies within reach, so get close. Melee never runs out, never drops and can't be picked up.
- **Both guns empty:** you switch to melee. Picking up a gun while holding melee puts the gun in your hand.
- **Launchers** fire a round instead of hitting directly, and the blast does the damage (same falloff, wall blocking and knockback as a grenade). SMRS: a straight rocket. Thumper: a lobbed shell that explodes on impact. War Machine: 3 bouncing bombs on a short fuse. A round that touches an enemy explodes right there. They hurt you at half strength (`selfDamage 0.5`) if you're too close.
- **Ammo, no reloads.** Every gun has a number of attacks (`ammo`, starting rule `round(600 / damage)`, kept between 3 and 40), so stronger guns get fewer. One finished word (or one LMG burst) uses one. An empty gun is thrown away and you switch to your next weapon. Your typing speed is still your fire rate.
- **Typo** = a wrong letter on your locked word, or a first letter that matches no word. The gun jams briefly (0.5s, `typoJamMs` in `player.js`) and letters typed during the jam are ignored. The lock breaks and progress resets, but the word stays the same so you can retry it.
- **Word refresh:** words change every ~8 to 12 seconds (shorter on Hard, longer on Easy; range in `WORD_REFRESH` in `words.js`), after every hit, and when an enemy leaves and re-enters line of sight. Each target has its own timer, so words don't all change at once.
- **Word lock:** once you type the first letter, that word never changes until you finish it, make a typo, or the enemy dies or leaves your sight.
- **Unique first letters:** no two words on screen start with the same letter, so lock-on is never ambiguous.
- **Multiplayer:** each player sees their own words on enemies. Nobody can read what you're about to type, and players never race for the same word.
- **Obstacles** (walls, rocks, mountains) block bullets. Ricochet only on specific weapons.
- **Throwables** go over cover and hit enemies with no word showing (the ten kinds are in section 5). **Damage falloff:** full damage within `directHitRadius`, falling to 0 at `blastRadius`: the closer, the harder. **Walls weaken blasts but don't stop them:** behind a wall you still take 55% (`BLAST_THROUGH_WALL`; concussion and EMP pass walls too, flashbang and cryo need a clear line). Your own throwables hurt you (`selfDamage`), and tacticals catch you too if you're in range.
- **Chain reactions:** any explosion (frag, sticky, launcher, a bot's frag or rocket, a Scrap Bot, an EMP) sets off planted stickies within its radius.
- **Status effects** (one shared system for you and enemies, `status.js`):

| Effect | Caused by | What it does |
|---|---|---|
| Burning | Flamethrower, Molotov fire | 6 damage per second for 5s, red flames |
| Pinned | Nail Gun | 4s: no running, jumping or flying; in the air you drop and stay put |
| Bleeding | Combat Axe | 5s: the axe stays stuck in the body and the wound bleeds (4 per second, blood dripping); no pin, they can still move. Up to 3 axes at once, then it drops out |
| Blinded | Flashbang | Enemies can't see you (no shooting). You: a white glare around the bang, a faint afterimage and blurry vision that clears. Longer up close; looking away cuts it to 40% |
| Dazed | Concussion | 4s: about a third of normal speed, jetpack barely lifts, enemies attack slower |
| Shocked | EMP | 4s: no jetpack or Jet Boost (you fall), no gun switching, drones drop |
| Frozen | Cryo Bomb | 4s: very slow, jetpack frozen, enemies attack slower, ice over the body |
| Gassed | Gas Grenade | While breathing it: 20 damage per second (armor doesn't help), coughing, bleeding, an orange outline; you gasp for air. Machines and cyborgs are immune |

- **Smoke** is a drifting cloud. Only the side that threw it sees through it: for you, enemies inside show as see-through **night-vision outlines** (their real shape, green, with scanlines) and their words turn green on top of the cloud. Enemies inside are blind until they leave, and can't see you (or the words over your head) through it. Teammates will share this in team modes (`team`).
- **Collisions:** characters (you, dummies, bots) are solid to each other. Landed crates are solid to everything and stack; falling crates pass through characters. A crate whose center lands over empty space tips off the edge. Grenades bounce off terrain, crates and characters, and ignore the thrower for 0.3s after the throw (`ownerIgnoreMs`). Launcher rounds never hit their shooter.
- **Blast knockback:** survivors get pushed away from the blast and up a little, stronger with more damage (full push at `knockbackFullAt`). Right after a push you have no control for a moment (`knockbackStaggerMs` in `player.js`), so a blast near the edge can throw you into the void. Stationary dummies don't move; bots do (heavy enemies less: `knockbackScale`).
- **Hit effects (0.14):** blood sprays away from the shot (narrow for bullets, wide for melee, every way for blasts) in the color of what it hit: red, rotten green-brown (undead), green (aliens), purple (mutant), bone dust, oil and sparks (machines), straw (dummies). Fire gives ash, gas gives green coughs. Drops splat on the ground and fade.
- **Deaths (0.14):** the body breaks into pieces that bounce and fade (machines into metal plates and bolts, skeletons into bones); each piece makes a sound as it lands. Falling into the void leaves nothing.
- **Liquids (0.15):** a frag, sticky or rocket going off **under water** makes no fire: a muffled boom, bubbles and a tall column of water. It hits everyone in that water harder (110%) and anyone outside it at 35%; a blast in the air only reaches someone fully under water at 35%. Blasts just above a surface throw up spray; blasts in lava fling lava. Throwables sink slowly in water and **cook off** in lava; a molotov on water just hisses into steam. Rockets go off when they hit the surface. Enemy bullets only travel a short way into water, so diving protects you. Items and body parts sink (or burn up in lava), blood thins out in water. **Cryo** freezes water it reaches into an **iceberg** with rough cut edges: a jagged top just above the surface you can stand on and a deep chunk below that traps anyone under it, until it cracks and breaks (8s). Anyone caught in it is frozen. Cryo does nothing to lava. **EMP** shocks everyone in the water it touches (10 damage), you too.
- **Debris (0.15):** bullets that hit a wall knock off chips in that wall's color with a puff of dust; explosions throw chunks of the ground they went off against.
- **Gore toggle (F2):** Off (white impact flakes, bodies vanish in a puff) / Cartoon (default) / Full (more and darker blood, red bits, longer splats). Moves to the Settings menu in Phase 9.
- **Explosions (0.14):** no shapes, just a white-hot flash, rolling fireballs, rising smoke, sparks, bouncing debris, dust along the ground and a scorch mark (frag, sticky, rocket and Scrap Bot each look different). Tacticals have their own look: flashbang star and glitter, concussion dust shockwave, EMP crawling lightning, cryo frost and ice shards.
- **Finishing touches (0.14):** the gun (or throwable) in your hand shows at your side; a split-second freeze and shake when you land a kill; the screen kicks by weapon weight; smoke curls from the barrel and brass casings flip out and tink on the ground (`JUICE` in `effects.js`).
- **Sound (0.14):** every sound is made in code with the browser's Web Audio, no audio files (`sounds.js`). Each gun family has its own shot (enemy shots quieter and lower), explosions bang with an echo, fire crackles, the saw whines and grinds (screeches on metal), pickups whoosh, the gun jams and the LMG reloads like the real thing. Everything rings in a light room reverb; far sounds are quieter, panned to their side. Loops play while things last: smoke and gas hiss, molotov fire, you burning (with cries of pain), you gasping in gas, the jetpack (thinner with Jet Boost). Every enemy class has its own death cry (built like a real voice), machines fall apart as metal scrap, and anyone falling into the void cries out thin and echoing.

---

## 5. Loadout and pickups
**Slots:** 2 guns (1, 2) + 1 melee weapon (M, always there) + 2 throwable slots (T1, T2). The two throwable slots never mix: each holds one kind with its own count. The weapon in your hand shows at your side.

**Default spawn (reshuffled every spawn):** a random assault rifle + a random sniper or marksman rifle (never the same gun twice in a row) + a random melee weapon + 3 frag grenades (`DEFAULT_LOADOUT` in `weapons.js`). Players spawn by dropping in from the sky, at one of three spots picked at random each time: left, middle or right of the map (`spawnAt` and `spawnDrop` in `player.js`). **Spawn rule (0.26.1):** each spot is on the map's top level in its own third, found from the sky down: solid, roughly flat ground under you (never thin ice or crumbling rock), not down a gap to a lower floor, not a rooftop at the very top of the map, and clear of lava, water, toxic pools, geysers, vents and falls; you drop in from 260 px above it. Enclosed maps with no sky (Catacombs) use their own spawn points. Training uses its lessons' spots. Melee only ever comes with your spawn: it never drops anywhere.

**HUD:** top right, one line per slot with ammo (`> 1. AK-47 18/18`, `M. Bat (melee)`), three lines about the weapon in hand (family and word list, damage, range or reach or belt), then both throwable slots (`> T1. Frag Grenade x3`) and your Riot Shield's HP. A picture of the weapon in hand sits left of the panel and pops when you switch. An **ARMOR** bar appears next to HP while you wear a vest.

**How items reach the map** (tuning in `src/data/airdrops.js`, with the per-minute maths in its comments):
1. **Crates** parachute down (one every ~20s, max 2 on the map, gone ~40s after landing, blinking first). Each holds one random gun from each of SMG, assault rifle, shotgun, LMG, sniper and marksman (keys 1–6). Take any 2, then the crate is gone. Your old gun drops beside the crate and **the new gun goes straight into your hand**; a second pick from the same crate replaces your other gun (not the one you just took). Picking a gun you already hold refills it. Military bots take their best pick too.
2. **Supply drops** fall loose and spinning, in two lanes, each with its own timer and its own cap:

| Lane | Every | Max on map | Gone after | What falls |
|---|---|---|---|---|
| Throwables | 12s (7.5s while you have none) | 2 | 22s | frag 26%, sticky 13%, molotov 13%, axe 9%, smoke 7%, gas 6%, flashbang 7%, concussion 7%, EMP 7%, cryo 5% (2 per drop) |
| Items | 20s | 2 | 30s | health pack 24% (3× while under 40% HP), pistol 22%, Jet Boost 16%, armor vest 14%, riot shield 10%, special 8%, launcher 6% |

   - **Rare guarantee:** if no special or launcher has fallen for 3 minutes, the next items drop is one. In practice: a special about every 3 min, a special or launcher about every 1.5–2 min.
   - **Litter guard:** no supply drop while 6 or more loose items are already on the ground.
3. **Death drops:** when you die, your guns (with their ammo) and both throwable slots pop out where you fell. **Military enemies** drop their guns and frags; every other enemy vanishes with its weapon. Melee and shields never drop. They vanish after **30 seconds** (blink first); at most 6 on the map. Nothing drops in the void. You respawn with the default loadout.

**Pickup panel:**
- Get **near** a landed crate or loose item (no need to touch it): it gets a yellow outline and a panel at the bottom shows its picture, name and keys. Crates come first when both are near.
- The game **does not pause**, so you can get killed while choosing.
- **Guns:** Enter puts it in an empty gun slot, else in place of the gun in your hand (gun 1 if you hold your melee weapon); your old gun drops with its ammo and you **switch to it right away**; a gun you already hold refills instead. Swapping the gun in your hand counts as a weapon switch (lock breaks, words re-roll).
- **Throwables (3):** whatever you pick up comes to your hand, ready to throw. Same kind as a slot tops it up to `maxCarry`; a new kind goes into a free slot; with both slots full it replaces the one in your hand (the old one is left on the ground).
- **Auto pickup:** walk over a Health Pack (when hurt), a Jet Boost, an Armor Vest (unless yours is full) or more of a throwable you already carry (until that slot is full) and it's yours, no key.
- **Items (3):** Riot Shield is equipped (and Health Pack / Armor Vest from the panel if you prefer).

**Icons:** every item has a placeholder picture, drawn from rectangles in `src/data/icons.js` and turned into textures at boot. Real art replaces them in the art pass under the same names.

**Arsenal I (built in 0.11):**
| Family | Weapons | Words |
|---|---|---|
| Pistols | MW11, Desert Eagle, Renetti (3-round burst) | short |
| SMGs | RUS-79U, Switchblade, QQ9, Fennec, MAC10, PP19 Bizon | short |
| Shotguns | BY15, KRM-262, Striker | short |
| Assault rifles | AK-47, M4, AK117, Type 25, M13, Kilo 141, Oden, AS VAL (short words) | medium |
| LMGs (belt + reload) | RPD, Chopper, Holger 26, M4LMG (medium words), PKM (medium words) | short |
| Marksman | Kilo Bolt-Action, MK2 | long |
| Snipers | DL Q33, Arctic .50 (long words), ZRG 20mm | extraLong |
| Launchers | SMRS, Thumper, War Machine | medium |
| Melee (random at spawn, all 40 damage) | Knife, Machete, Bat, Spade, Hammer, Sword, Axe | short |

**Arsenal II (built in 0.13):**

*Specials* (player-only: no enemy spawns with or loots one):
| Weapon | Words | How it works |
|---|---|---|
| Saw Gun | medium | A blade that weaves (zigzag, wave or diagonal) toward the target, bounces off walls, cuts through enemies in its way, then sticks and grinds until it explodes; retargets if the target dies |
| Nail Gun | short | Every nail pins the target for 4s |
| Laser Gun | long | A beam through every enemy in a line (80% damage per extra enemy); walls stop it |
| Flamethrower | short | 200px red cone that sets everyone in it on fire |

*Throwables* (10; you only; Military enemies throw frags and nothing else):
| Throwable | Flight | What it does |
|---|---|---|
| Frag Grenade | arc, bounces | Explodes on its fuse |
| Sticky Grenade | straight, 120–320px | Explodes on impact with an enemy. On a floor, wall or crate it sticks and becomes a **trip mine**: arms after 1s (red ring shows its 90px zone), then goes off when **anyone** comes close, enemies or you. Beeps for a quarter second first. Max 3 planted, fizzles after 30s |
| Molotov | arc | Breaks into a 150px fire patch for 5s that sets anyone in it burning, you too |
| Combat Axe | straight, spins end over end | 60 damage and a shove to the first enemy, then it **stays stuck in the body** and they bleed (section 4); no blast. Bots' axes do the same to you |
| Smoke Grenade | arc | Hisses out a drifting 9s cloud: enemies inside are blind and show to you as night-vision outlines (section 4) |
| Gas Grenade | arc | Hisses out a green 8s cloud: anyone breathing it chokes and bleeds (20/s, armor doesn't help), you too; machines and cyborgs are immune; enemies run out of it |
| Flashbang | arc | Blinded (see section 4) |
| Concussion | arc | Light blast (15 damage, shove) + dazed |
| EMP Grenade | arc | Shocked; 80 damage to Machines (drones die); sets off stickies |
| Cryo Bomb | arc | Frozen |

*Utility:*
| Item | What it does |
|---|---|
| Jet Boost | 20s of floating: see section 6 |
| Riot Shield | Held on the side you face; blocks gun bullets and pellets only (not melee, specials or throwables). 200 HP, rim turns red when worn. Any explosion knocks it off. One-handed weapons only (pistol, SMG, melee): picking it switches you to one. **Throwing puts it down** where you stand, keeping its wear; press 3 to pick it back up |
| Health Pack | +50 HP at once (not at full HP) |
| Armor Vest | 100 armor points, works from every side. Takes a share of each hit from its points, the rest still hurts you: bullets 70%, melee 50%, explosions 35%, fire and gas 0%. Picked up automatically when you walk over it (unless yours is full). Gone at 0 or when you die |

Stats live in `src/data/weapons.js` (guns, specials, throwables), `src/data/items.js` (utility) and `src/data/status.js` (effects).

**Weapon names:** guns use the real names Victor chose (AK-47, M4, Holger 26…), replacing the earlier "own names" rule (decided in 0.11). Mini Militia's names and art are never used.

**Later ideas:** dual pistols (throwing drops one); fuel tank pickup; trip mines for enemies on a harder difficulty; player voice choice (man / woman / child, `PLAYER_VOICE`) with character select.

---

## 6. Movement
- **Gravity is always on.** Nobody floats in place.
- **Slow fall while typing mid-air:** you drift down slowly, not fast. Upward momentum carries briefly, then you drift. Typing long words in the air is a risk, especially over the void.
- **Jetpack** for players and most enemies, with a **fuel bar** that refills on the ground only (also while typing on the ground).
- **Jetpack feel:** thrust builds speed (acceleration), capped rise speed, release Up and you arc back down. Down in the air falls faster.
- **Glide (0.35):** anyone with a jetpack (you, your partner, jetpack enemies), with fuel or not: let go of Up in the air and you **hang for a moment at the top** (gravity eased), then **glide down** at a capped speed (210 px/s, faster than the typing drift). **Down dives** at full speed. No glide while shocked or frozen (the jetpack is dead), knocked back or pinned. Walkers, leapers and drones keep their own movement. Jetpack bots dive when their goal (or a refuel stop) is well below. Scaled with each map's gravity like the rest (`glideFallSpeed`, `glideHangSpeed`, `glideHangLift` in `src/data/player.js`).
- **Escape move:** pressing Up while typing mid-air exits typing and fires the jetpack instantly.
- **Jet Boost** pickup: 20s of floating. Gravity is off and you sink slowly; arrows glide you in any direction (eased, quick enough to dodge bullets), let go and you drift to a stop and keep sinking. Blue flame, gold fuel bar. An EMP, a Cryo Bomb, a nail pin or a blast still wins. On water you **float on the surface**: you can't go under until the boost runs out.
- **Status slowdowns:** dazed and frozen slow your running, flying and floating; shocked and frozen stop the jetpack (section 4).
- **Run out of fuel over the void, and you glide down into it** (slowly, but it still kills).
- **Knocked back by a blast:** no control for a short stagger (also while typing), then normal rules again.
- **Tuning** lives in `src/data/player.js` (run speed, air speed, thrust, rise cap, fuel drain and refill, typing fall speed, knockback stagger, respawn delay).

---

## 7. Characters and enemies
**Your character is cosmetic** (same size and stats): soldier, zombie, bot, wizard, archer, ninja, and more over time.

**Enemy characters are not just looks:** an enemy's type sets its looks, behavior, speed and HP, matched realistically (decided in 0.12). More HP means more words to type. Each character is one entry in `BOTS` (`src/data/enemies.js`); placeholder colors until the art pass.

**Roster (starting values, tune in playtests):**
| Family | Character | Moves | Fights with | HP |
|---|---|---|---|---|
| Military | Soldier | jetpack | assault rifle + pistol + frag grenades | 65 |
| Military | Mercenary | jetpack | sniper or marksman + pistol, sharp aim | 65 |
| Military | Commando | jetpack, fast | shotgun or SMG + machete | 65 |
| Military | Armoured Trooper | jetpack, slow, hard to push | LMG + pistol | 130 |
| Undead | Zombie | walks slowly | claws | 70 |
| Undead | Skeleton | walks fast | bone club | 30 |
| Undead | Infected Soldier | jetpack | SMG, sloppy aim | 60 |
| Machines | Drone | always flying | pistol or SMG | 30 |
| Machines | Android | jetpack | assault rifle, sharp aim | 70 |
| Machines | Robot | jetpack, slow, hard to push | LMG | 120 |
| Machines | Scrap Bot | walks | runs up and explodes | 40 |
| Sci-fi | Alien | jetpack, fast | SMG | 50 |
| Sci-fi | Cyborg | jetpack | assault rifle or SMRS launcher | 90 |
| Sci-fi | Mutant | walks, big | fists that throw you back | 110 |
| Animals | Zombie K9 | runs and leaps | bite, then backs off (hit and run) | 40 |

**Movement types** (`movement`):
- **Jetpack:** your physics (gravity, fuel, knockback). Its AI presses a "virtual controller" instead of arrow keys, so it can't cheat.
- **Walker:** no jetpack. Jumps walls it can clear and gaps one leap can cross, never walks into the void. Walkers drop in on the ground you stand on, at its far end, so they can reach you.
- **Leaper (animals):** a walker that jumps high and far and pounces from close range.
- **Flyer (drones):** always airborne, no gravity or fuel; hangs above you and keeps darting about.

**Gear:**
- **Military characters are the smart ones:** they loot crates and drops, swap and switch guns for the distance (close with a shotgun, far with a sniper), throw **frag grenades only** (more when you hide), and run out of ammo like you. They never use specials or any other throwable.
- **Military explosives hurt everyone:** their frags and rockets hurt you, other enemies and themselves; a bot killed by a bot's blast isn't your kill.
- **Everyone else keeps what it spawns with** (an SMG enemy always has an SMG), so you know what to expect from its looks: endless ammo with a reload pause every 5 attacks, no looting, no throwables.
- **Only Military drop their gear** when they die (guns and frags). Every other enemy vanishes with its weapon, so the ground stays clear.
- **Your tacticals work on them:** blinded or smoked enemies can't see you, dazed and frozen ones move and attack slower, shocked ones can't switch guns and drones fall out of the sky.

**How enemies fight:**
- **Think at reaction speed:** a few times a second they decide to approach, back off, hold range (with side-steps), hunt (go where they last saw you, for ~4s) or loot. They keep space from each other and fly around platforms overhead.
- **Void-safe:** they cross gaps only with enough fuel (or one leap) and somewhere to land, turn back before their fuel runs out, and land to refuel. A blast can still knock them in.
- **Shoot like a typist:** only with line of sight, after a reaction delay (`reactionMs`), then once per "typed" attack: the weapon's words at `typingSpeed` letters per second.
- **Real bullets that can miss:** red, fly straight, walls stop them. Aim error grows when you move, when they move, and with distance; they only partly lead a moving target. Standing still to type makes you easier to hit.
- **Softer than you:** bot bullets do `damageScale` (0.5) of the gun's damage, and no enemy deals more than `maxDps` (7) per second: heavy weapons wait longer between attacks.

**Playable under pressure** (you stop to type, so you can't dodge much):
- **Attack turns:** at most 2 enemies shoot at you at the same time; each keeps its turn for 6s, then rests so another can go.
- **Hit flinch:** every hit you land throws that enemy's aim off and delays its next shot. Typing is also your defense.
- **Health regen** (section 4) and soft bot damage. With four enemies out, you take about 3–4 damage per second when fully exposed.

**Spawning:** 4 enemies at once on open maps, 5 on the ground maps (slots in each map's `enemies` in `maps.js`). Every type is picked by **the map's family weights** (`enemies.families`): Forest, Glacier, Desert and Monastery lean Military; Space and Sky Islands lean Sci-fi; Graveyard and Catacombs lean Undead (zombies, skeletons, infected); Wastelands Sci-fi and Undead (mutants). Waves in You vs Enemies lean the same way. **Jetpack shooters are never scarce:** a main slot always brings one when no other main enemy out there has a jetpack (waves too). **Ground-bound rule (0.26.2):** characters with no jetpack that walk or leap (Zombie, Skeleton, Mutant, Zombie K9, Scrap Bot) only fight on the enclosed ground maps marked `groundFighters` (Graveyard, Wastelands, Catacombs), where `walkerBoost` makes them come more often than the shooters (about 3 walkers to 2 shooters). Open-air and low-gravity maps never get them; a slot with nothing that fits (animals there) becomes another main slot, so those maps aren't short of enemies. A dead enemy is replaced 3s later by a new random type for its slot. A bot that falls into the void after you did half its HP in the last 10s counts as your kill; one that blows itself up doesn't. Dying to an enemy shows "Killed by a …".

**Tuning** lives in `src/data/enemies.js`: `BOTS` per character, `BOT_AI` for everyone (reaction, turns, flinch, reload, grenades and which throwables are allowed, loot, drones), `BOT_RANGES` per weapon family, `BOT_BULLETS`, `NATURAL_WEAPONS`, `SPAWNER`.

---

## 8. Maps
**Shared rules:**
- Most maps float over a **void** (Glacier: an endless icy sea). Fall in and you die. Catacombs and Graveyard have no void: solid ground at the bottom.
- **The void** is drawn as a dark gradient with rising mist (map config: void top, death line, colors). Falling past the death line kills you, clears your half-typed text, and you drop back in from the sky after a short delay. Hell's void is a **lava sea** ("Fell into the lava").
- Maps are either **open sky** (limitless upward) or **enclosed** (dome or roof).
- **Every map has its own layout, rules, hazards, landscape and advantages.** No shared template.
- **Tall maps (0.15):** lots of open air above (islands and platforms to fight on), the main level, **openings** (shafts, gaps, tunnels) to drop through, and open air **under the map** with hanging rock and low islands, so you can fight above, on and under the map and fly back up through the gaps.
- **Map hazards are slow on purpose:** they wear you down, they don't kill you as fast as an enemy does. A bot you hurt badly that then dies to the map (void, lava, drowning, a geyser) still counts as your kill.
- **Hiding:** fully under water or inside a bush you're hidden. No word shows on you, enemies lose sight of you (one that bumps into you finds you anyway) and you turn see-through. Attacking gives you away for 1 second. The same goes for enemies you can't see.
- **Bots** stay out of water, lava and quicksand (they treat them like the void), and a bot that's chasing you but getting no closer tries another way round. Crates never land in water or lava.
- **Typeable hazards:** some hazards show a word, and typing it triggers the trap on enemies.
- Each map is a **config** in `maps.js` (Tiled file, sky, colors, void, enemies); how hazards behave is shared in `src/data/hazards.js`.
- **Maps are built in Tiled:** 32×32 tiles, tile layer `ground` (every painted tile is solid), object layer `spawns` (points `player`, `bot`, optional `dummy`), optional object layers `hazards` (`water`, `lava`, `quicksand`, `sea` and `dustdevil` rectangles, `geyser`, `vent`, `icicle`, `bell`, `boulderR` / `boulderL` points, `hands` rectangles, `waterfall` and `lavafall` rectangles) and `decor` (`tree`, `pine`, `palm`, `cactus`, `rock`, `mushroom`, `spire`, `bones`, `penguin`, `scorpion`, `coffin`, `cobweb`, `candles`, `deadtree`, `cross`, `lantern` points; `fence`, `fog`, `bush`, `igloo`, `bigtree`, `chain`, `cave`, `fireflies` rectangles). Tileset embedded in the map, saved as `.json`. Forest, Hell, Glacier and Desert are made by `tools/make-maps.mjs` (`node tools/make-maps.mjs`), with placeholder tilesets drawn in code (rounded edges, grass, rocks), and can then be edited in Tiled.

**Forest ("Riverbend"), done in 0.15:** sky blue, greens and sand. A cliff with a cave tunnel and a waterfall pouring into a deep lake, a rolling meadow with boulders and a treehouse, a chasm, a rocky highland with a pond, root caverns, islands and a hidden pond under the map, grassy islands in the sky. Birds that chirp, drifting clouds and leaves, fish jumping in the lake, fireflies under the map, trees, bushes, mushrooms, rocks and grass.
- **Water:** partly in it just slows you (no damage). Fully under: hidden, 5s of breath (a bar over your head), then drowning at 8 HP/s until you come up. Water puts out fire.
- **Waterfall:** pushes you down while you're in it.
- **Advantage:** hide under water or in bushes.

**Hell ("Inferno"), done in 0.15:** a red sky with jagged peaks, smoke and embers. A spiked basalt plateau with a lava pit and a shaft, a volcano with a lava crater and a tunnel through its base, floating rock steps with an iron bridge and a hot spring, a lava fall into the sea, rocks hanging on chains in the sky, broken islands over a **lava sea**. Spires, rocks and old bones.
- **Lava:** touching it sets you burning (6/s). Fully in it you have 2.5s (an orange bar) before you start melting (10/s on top of the burn): like drowning, only faster and on fire.
- **Fire geysers:** rumble and smoke, then blast a column of fire that burns you and throws you up (6 per hit plus burning).
- **Advantage:** heat vents (glowing grates) lift you and refill your jetpack fast. Hide in the hot spring like the lake.
- Drifting smoke in the sky is a darkened white.

**Glacier ("Frostbite"), done in 0.16, reworked in 0.17:** **no void: the whole glacier floats on an endless icy sea.** Pale blue sky with northern lights, snowy mountains, falling snow, icebergs on the far sea and whales spouting. A snowy peak with an ice cave full of icicles and a half-flooded sea cave at the waterline, a frozen lake with thin spots, a chasm straight down to the sea with ice floes, a slippery glacier with crevasses down to the sea, a grotto at the waterline (more icicles), an icicle overhang over the path, igloos (one up on a floating ice island), floes and a small berg out on the open sea. Snowy pines, rocks and penguins that waddle (rocking and bobbing with each step), stop to look around, and flop on their bellies to slide away when you come close. A blast kills any caught in it (they come back later).
- **The sea:** freezing water like the lake (you're frozen for a moment when you fall in, you can swim and hide under), but it goes down forever: sink past the death line deep under the surface and you're gone ("Sank into the icy deep"). Bots and crates stay out of it.
- **Ice:** slippery. Your speed only slowly follows what you press, so you skid to a stop and take a moment to get going (`ICE.gripMs`).
- **Thin spots** on the frozen lake are traps for everyone, bots too: stand on one and it cracks (0.5s) then breaks (1.1s) into freezing water, and you have to find the hole to get out. **Explosions smash thin ice** (frags, stickies, rockets, even under the water). It freezes over again after 12s.
- **Icicles (0.19: automatic, no typing).** They hang from ceilings and snap off by themselves every 9-18s, as soon as someone is under one (a creak and a shake warn you first): 45 damage (27 to you) and frozen. A blast nearby knocks them down too. They grow back after 15s. **Igloos:** step inside one and you're hidden (like a bush), and its warmth thaws you out.

**Desert ("Dune Sea"), done in 0.16, more life in 0.17:** a hot sky with a big sun, mesas in the distance, heat shimmer, and a **camel caravan** (with a rider) walking along the far dunes. Rolling dunes with a quicksand pit, a mesa with a natural arch through its base, an oasis with palms, a buried temple (a shaft down into a pillared chamber, a hole out the bottom, ruins on top) and a second quicksand pit, floating sandstone and scaffolds in the sky, islands underneath. Cacti, rocks, bones, scorpions that scuttle in short bursts and raise their tails when you come close (harmless; a blast kills them, they come back later), and tumbleweeds (dry plants rolled by the wind, looks only; a blast bursts them).
- **Quicksand:** you can barely move and it keeps pulling you down while you don't fight it. The jetpack (or a jump) pulls you out, slowly (fixed in 0.17: it used to cancel the jetpack and trap you). Fully under it you suffocate: 3s, then 6 HP/s. No hiding in it.
- **Cacti** prick you (3 damage) and push you off.
- **Dust devils** wander over the open sand: get caught in one and it lifts you and spins you about (no damage), with a howl of wind.
- **Advantage: sandstorms.** Every 35–55s a storm blows through for 14s: sand everywhere, howling wind, and nobody sees far. Words only show within 280px and bots only see you that close, so you can sneak up or get away. Hide in the oasis.

**Catacombs, done in 0.18:** **enclosed, no void.** A roof and floor of rock pieces, every wall and floor made of rough stones in mortar (no sand), on a black background with everything clearly visible (no darkness or torches). Three levels of tunnels joined by shafts: an upper gallery with pillars, a middle hall and a lower crypt hall with stone coffins, ossuaries full of bones, a low tunnel and a flooded crypt at the bottom (hide in it). Cobwebs, candles, chains, rubble heaps for cover, dust drifting in the dark.
- **Hazard: rolling boulders.** Every 14–22s a boulder rumbles (dust falls at the top of the ramp), then rolls down one of the two long ramps and along the hall below, and smashes on the far wall. It hits each character once per roll: 35 damage and thrown out of its way. It doesn't kill a healthy character outright, but it can finish off a hurt one.
- **Advantage:** tight tunnels for ambushes. (0.19: the levers are gone; the boulders roll on their own timer.)
- Crates and drops come down inside the tunnels (no sky to fall from).

**Graveyard, done in 0.18:** night under a big moon, **solid ground to the bottom (no void).** One walkable main floor with a low, gentle rise (0.19: fewer graves, nothing floating), a stone chapel with an upstairs floor and doors each side, a bell tower, a wooden watch tower standing on the ground in the east (two platforms with a hatch and a lookout roof; you pass between its legs), iron fences, dead trees, wooden grave crosses, flickering lanterns, open graves leading down into a pillared crypt, fog creeping along the ground, bats flitting overhead.
- **Hazard: grabbing hands.** On the grave hill (and by the fences) a hand comes up on an interval (every 6-11s per area): the ground cracks first, under whoever stands there or at a random spot, then a rotting hand bursts out and grabs anyone on that spot: held for 1.4s and 5 damage. Bots too.
- **Hollow graves (0.19):** open trenches dug into the hill to drop into for cover, some with a wooden coffin in them.
- **Coffins (0.19):** wooden coffins lie in graves and around the yard: solid cover you can stand on. Enemy bullets stop in them; your bullets chip them and blasts smash them. A broken coffin spills its bones and sometimes a health pack (30%), and a new one is put back after 45s.
- **Two kinds of grave:** solid grey stone headstones block you and bullets; dark see-through "shadow" graves with a faint cold glow are only shadows: you pass right through them.
- **Advantage:** tombstones are solid stone and block bullets. **The church bell** senses movement: when anyone moves within 360px of it, it rings and everyone within 520px (you too) is dazed for 2.5s; then it rests 15-25s. The bell tower's walls are drawn behind you (you pass through them; 0.19 fix).

**Monastery, done in 0.19:** a monastery built into a mountain at dawn, over a sea of cloud (it has a void). **No stairs: you walk and fly.** Three levels: the temple roofs (level 1), the stone courtyard (level 2) and the cloisters and stupa terrace below it (level 3). Three temples stand on the courtyard, each a closed hall with thick walls, tall doorways at both ends and a clean curved pagoda roof that is solid (an invisible solid row under the drawing blocks you and you stand on it; one shaft, wide enough for two, is the shortcut, framed like the pagoda's deck with a little red railing each side): the scripture hall (scroll shelves), **Nbozi's temple** in the middle (Nbozi, the hooded seer, on her dais with a glowing orb floating over her hands, fire braziers either side, a pagoda tier on red posts above: a wooden deck with a railing and its own solid pagoda roof) and the gong hall (a great bronze gong). Three openings in the courtyard drop you to the cloisters, roofed by the courtyard on red columns you pass through, with prayer wheels and a white stupa with a gold spire on the open terrace. Cliff walls at both ends, prayer flags, stone lanterns, cherry blossom, statues, petals drifting, incense smoke.
- **Hazard: rockfalls** over the open courtyard (pebbles trickle down first as a warning; a roof keeps you safe). 20 damage a hit.
- **Advantage: bamboo groves.** Hide in them like bushes (no word shows on you), but moving inside makes them rustle and gives you away.

**Wastelands, done in 0.19:** a ruined city under a smoggy sky, **no void** (the sewer floor is solid ground). Three levels: the broken highway overpass on pillars (level 1), the street with craters, wrecked cars and a tank (level 2), the sewer under it with a sludge channel and a manhole (level 3). Ruined skyline, bent lampposts tyre piles, ash drifting. The overpass and sewer pillars are drawn behind you: you walk straight past them (0.19).
- **Hazards:** toxic puddles (slow you, 1 damage every 0.5s) and **radiation clouds** (soft drifting green gas in an oval, no hard edges: 2 damage every 0.5s, a geiger counter clicks).
- **Advantage:** wrecked cars and the tank are solid cover; the overpass and sewer give you roofs.

**Sky Islands, done in 0.19:** grassy islands floating high in a bright sky over a sea of cloud (void). Three levels of thick, tapered islands, a rope bridge, boulders and bushes, trees, birds. **Low gravity** (200), a little heavier than Space.
- **Hazard: wind.** Every 18-28s a strong gust blows from the west or east for 9s: it pushes everyone sideways (hard in the air, a little on the ground) and can blow you off the edge.
- **Advantage:** low gravity and the wind: ride a gust for a long flight.

**Space, done in 0.19:** asteroids drifting in open space (void: "Lost in space"), stars, a ringed planet and a moon. A moon base on the middle asteroid: metal walls with doors, a roof with a glass dome, an antenna, solar panels. **Very low gravity** (110 instead of 800): big floaty jumps and long jetpack flights. `gravity` in a map's config sets it.
- **Hazard: meteor showers** (rare: about one every 8-9s across the map). A red ring flashes where a meteor will hit, then it streaks down and bursts (15 damage, a small blast). A roof (the base, an asteroid above you) keeps you safe.
- **Advantage:** low gravity, and the base is cover.

**Militia Camp (Training only), done in 0.25:** an army camp under an overcast sky with smoke far off, forested ridges behind. **No void, no hazards, normal gravity:** one flat parade ground with a thick floor, laid out left to right as Training's stations (tents and a flagpole, a watchtower, a firing range, a sandbag wall, a helipad, a live-fire yard), each closed off by a gate that opens when you finish the lesson before it (see section 10). It never shows up in the F6 list or in any other mode.

**Gravity rule (0.19, `src/systems/Gravity.js`):** everything that rises and falls is tuned to the map's gravity so it all feels like one world. Lower gravity: a softer jetpack (just as much over gravity, scaled down), slower falling and drifting, the jetpack lasts longer, knockback is softened; throwables are thrown slower so they land about as far, the aim preview matches; blood, gibs, debris, sparks, splashes, crates, icicles, rocks and meteors all fall slower.

**Liquids rule (0.19):** every liquid reacts to throwables. Water: grenades sink slowly, a blast is a muffled column of water, molotovs fizzle to steam. Lava: grenades cook off, molotovs flare. **Toxic sludge:** thicker (grenades and items sink slower), a blast is muffled and throws a green column and a puff of poison gas, a molotov lights the chemicals in a green flash that burns anyone in it, it carries a blast and an EMP like water, bullets slow in it. **Quicksand:** grenades and items nearly stop and get swallowed, a blast is a dull thump and a fountain of sand, molotovs are smothered, bullets stop.

**Navigation rule (0.19):** realistic architecture you can move through: few obstructions, plenty of shortcuts, no dead ends, roofed enclosures (Catacombs is the model). Supports, posts, pillars and tower walls are drawn behind you, not solid, and anything you can walk through is drawn see-through and shadowy so you can tell it from a solid wall; square cover blocks (boulders, rock piles, spikes, ice blocks, rubble heaps, crates) were taken out; new shortcuts: a well from Forest's hilltop into its tunnel, a crack from Glacier's ice cave down to the lower layer. Solid blocks that stay (Wastelands' cars and tank, Monastery's roofs) are drawn over as real shapes, so nothing reads as a square. **Glacier's lower layer** (between the ice sheets and the sea) is a dark, cold ice cave you pass through (deep-blue see-through ice, faint cracks, glinting crystals, drips), with slabs of ice at the waterline to stand and fight on and open water between them.

**Lower-floor rule (0.20):** the maps over a void (Forest, Hell, Desert) have a full lower floor to fight on: rolling, uneven ground (not flat), a little war on it, and only a few gaps down to the void, so running out of fuel drops you onto ground, not to your death. Forest's has a hill with a tunnel and a pond (the meadow shaft drops into it); Hell's a lava pit; Desert's a quicksand pit (the temple's way out lands you there). Glacier's waterline floors are wide slabs with only a few water gaps. Sky Islands has more islands in between, Space more asteroids. About a third of airdrops aim for the lower levels, falling through the gaps and holes above (`lowShare` in `airdrops.js`). **Drop rule (0.26):** a crate only drops where it lands flat (ground under its middle and both sides, so it can't tip off into the void), and never within `clearPx` of another crate or an item on the ground; an item that ends up under a landed crate is pushed out to its side.

**War-zone rule (0.20):** every map looks like the fighting has already reached it, and what's there fits its place in the story: smoke columns rising far off and flashes (with a faint rumble) on the horizon, shell craters and scorch marks, sandbag lines, barbed wire, anti-tank hedgehogs, supply crates, soldiers' graves (helmets on crosses), burnt trees, wrecks (a downed helicopter, burnt-out trucks, a wrecked airship, a crashed ship in space), propaganda posters, bullet scars on walls, spray-painted militia arrows underground, and a signal tower pulsing far off in Space. All of it is decor you walk through, so it's drawn see-through like every other walk-through thing; it never changes the layouts. Atmosphere: Forest is overcast and misty, Sky Islands stormy and misty, Glacier colder and greyer, Desert a dusty haze. Catacombs has iron wall sconces with flickering torches and niches stacked with skulls (no spray paint, no cobwebs).

**No-circles rule (0.20):** smoke, gas, mist, fog, steam, glows and the far-off war smoke and flashes are soft, formless wisps (one shared wisp texture), and clouds are uneven and soft, so no effect reads as a plain circle. Things that really are round (the sun's disc, the moon, an orb, bubbles) stay round.

**Room-for-two rule (0.19):** every opening is wide enough for two players at once: shafts, holes, hatches, crevasses, open graves and the water gaps between platforms are at least 4 tiles wide; tunnels, arches and doorways at least 4 tiles tall.

**Gas rule (0.19):** anything gas-like (gas grenades, toxic sludge, radiation) never hurts machines or cyborgs: they don't breathe.

**Typing rule (0.19):** typing is only for shooting enemies. Map hazards and advantages work on their own, on intervals (icicles, boulders, the bell, the hands).

**Map rule (0.19):** each map has three main levels with enough air between them for jetpack fights. Floors and walls stay thick enough to feel solid (not paper-thin).

**Map list (draft, tune while prototyping):**
| Map | Sky | Hazard | Advantage |
|---|---|---|---|
| Forest ✅ | Open | Water: stay fully under too long and you drown (partly in is safe); waterfall pushes you down | Hide under water or in bushes (no word shows on you) |
| Hell ✅ | Open | Lava (pit, crater, the sea below), fire geysers | Heat vents refill jetpack fuel; hide in the hot spring |
| Glacier ✅ | Open | Slippery ice, thin spots over freezing water, an endless icy sea below, icicles that drop on whoever's under them | Hide in igloos |
| Catacombs ✅ | Enclosed (no void) | Rolling boulders down the ramps (on a timer) | Tight tunnels for ambushes |
| Monastery ✅ | Open | Rockfalls over the courtyard | Hide in bamboo groves (they rustle when you move) |
| Desert ✅ | Open | Quicksand pits, cacti, dust devils | Sandstorms: nobody sees far (words only close up) |
| Wastelands ✅ | Open (no void) | Toxic puddles and radiation zones that drain HP slowly | Wrecks and roofs for cover |
| Sky Islands ✅ | Open | Gusts of wind push you sideways | Low gravity; ride the wind for long flights |
| Space ✅ | Open (space) | Meteor showers (a red ring warns you) | Very low gravity; the moon base is cover |
| Graveyard ✅ | Open (no void) | Hands grab you from the ground; the bell rings by itself and dazes everyone near | Tombstones block bullets |

---

## 9. Kill credit and scoring
**Fall deaths:**
- Fall into the void after enemies took **more than 50% of your HP in the last ~10 seconds**: the kill goes to whoever dealt you the most damage.
- Otherwise: **suicide**.

**Match score:** `kills × 100 + assists × 50 − deaths × 25` (tiebreak: K/D)

**Stats tracked every match (offline and online):** kills, deaths, assists, **K/D ratio** (kills ÷ deaths, deaths counted as at least 1), score, longest kill streak, accuracy (words finished ÷ words started), typos, typing speed (words per minute), damage dealt and taken, time alive; plus waves survived (Zombies, You vs Enemies).

**End-of-match screen:** a scoreboard of everyone (you, your duo partner, the bots) sorted by score, and awards:
- **MVP ⭐** (highest score)
- **Most Kills**
- **Best K/D**
- **Sharpshooter** (best accuracy)
- **Fastest Fingers** (highest words per minute)
- **Survivor** (longest time alive)

**Leaderboard:** your best results per mode and map, saved in the browser (local, Phase 8); a shared online leaderboard comes with sign-in (Phase 11).

**Built in 0.24** (`src/systems/StatsSystem.js`, `src/data/scoring.js`, the end screen in `src/systems/MatchSystem.js`):
- **Assist:** you hurt an enemy in the last 10s and someone else (your partner, the map) finished it. Same for your partner.
- **Accuracy:** a word counts as started when you lock onto it (its first letter) and finished when you fire it. A typo, moving off, or the target leaving sight loses that word.
- **WPM:** letters of finished words ÷ 5, per minute spent typing them (from the first letter to the last).
- **Time alive:** your longest single life ("LIFE" on the scoreboard; Survivor goes to the longest).
- **Scoreboard:** you, your partner, and one row per enemy type ("Soldier ×4": how many took the field), the top 6 enemy types by score. Enemy kills are kills on you; their damage is damage to you.
- **Awards:** each goes to the best value; ties go to you, then your partner. Sharpshooter and Fastest Fingers need 5 or more words, and typing awards are yours or nobody's (bots don't type real words).
- **Leaderboard:** your top 5 per mode and map in this browser (`keys-militia.best`). Wave modes rank by waves survived first, then score. The end screen shows the list, marks this match, and says NEW BEST! when it tops it.
- The end screen also shows: the result, mode, map, solo or duo, match time, the score or waves; your typing line (accuracy, WPM, typos, damage taken). R plays again.

---

## 9.5 Menus, lobby and cast (Phase 9)

**Map look (0.32, `src/systems/TerrainArt.js`, `src/data/terrainLook.js`):** the ground is drawn the readable 2D way, closer to Mini Militia: the square tiles become soft organic shapes (a small mask of the tiles is blurred and cut again, so every corner rounds), one ground colour per map with stones and patches in it, a rim of small stones with ink outlines along every edge, the map's own surface on the tops (grass, dry grass, snow caps, sand, volcanic crust with embers, moss, rubble, moon dust) and the caves as dark, rounded back walls, which is how you read where you can pass through. **It's only a picture over the tiles:** the tiles stay underneath (hidden) for collisions, so spawn points, hazards, bots and drops behave exactly as before (checked: the three spawns on all 10 maps land the same, soak test clean). Tiles that change in a match (thin ice, crumbling rock, planks, gates) stay as tiles. Made once when a map loads (well under a second), in 1024 px chunks, skipping empty ones.

**Title screen** (`src/scenes/BootScene.js`, `TITLE` in `src/data/menu.js`, 0.31, art in 0.32): two ChatGPT scenes (the in-game fight and the cast assembled on the glacier; the first assembly scene was dropped in 0.33) swap with a cross-fade every 1.3s while the game loads (the bar takes at least 4.2s, so 2 to 4 swaps), then every 4s until you press Enter. The logo is the ChatGPT logo, smaller and at the very top since 0.33.2 (the scenes are pinned to the top so the characters' heads sit below it), with EARTH RESPOND right under it in gold on a soft dark band. Menu colours follow the ChatGPT style sheet (`src/data/theme.js`: bunker ink, gunmetal, dusk slate, ash, bone, olive, ember, rust); the fonts it recommends (Black Ops One, IBM Plex Mono) wait for your go-ahead to add.

**Title screen, first version** (0.31): the first thing you see is an action scene (jetpacks, an airdrop, a fight) under the KEYS MILITIA logo, with a progress bar while the game really loads. Then PRESS ENTER (or a click) opens the main menu, which has its own, different backdrop. Both pictures are in-game shots for now (`public/assets/menu/title.jpg`, `menu-bg.jpg`), replaced by the ChatGPT scenes `title-scene.jpg` and `menu-backdrop.jpg`. A testing address skips the title.

**Comic** (`src/scenes/ComicScene.js`, `src/data/comic.js`, 0.32): COMIC on the main menu opens Earth Respond #0: the cover, then 4 pages of 3 ChatGPT panels each on the war-room table, captions and speech bubbles lettered by the game (editable in `comic.js`). ← / → or the buttons to turn, Esc for the menu.

**Mode banners** (0.32): each mode's intro pop-up has its ChatGPT banner across the top with the mode's name on it.

**Main menu** (`src/scenes/MenuScene.js`, `src/data/menu.js`): PLAY, TRAINING, COMIC, STORY MODE (greyed out, COMING SOON), ONLINE (greyed out, COMING SOON) and CONTROLS over a darkened, drifting backdrop. Arrows or the mouse to choose, Enter or a click to pick, Esc back. Training and the Comic are their own entries, not part of Play. The first time you press Play (and you haven't trained), a pop-up offers Training first. Controls lists the keys and can turn the mode intros back on. **Later (not now):** small icons at the menu's edges for sound effects, battle music (on/off), language and "about VAO".

**Play** = pick a mode (Free play, You vs Military, Zombies, You vs Enemies), then the **lobby** (`src/scenes/LobbyScene.js`): the ChatGPT armoury with **one character at a time on a lit stage**, in their **front-view ChatGPT pose** (0.32, `public/assets/lobby/`). **ARSENAL (A, 0.32):** every gun, melee weapon and throwable on racks by family (melee, pistol, SMG, shotgun, assault rifle, LMG, marksman, sniper, launcher, special, throwables), drawn from their game art; point at one for its damage, ammo and words. The character stands on a steel platform. Browse with the clickable ◀ ▶ (or ←/→), or click a head in the row below to jump; PICK (Enter) puts them in the lit slot. Until the front-view lobby art comes (`LOBBY.portraits`, made in the ChatGPT art project), the stage shows the character's rig, each holding its gun its own way (`LOBBY.poses`). Solo or Duo (D): Duo adds a PARTNER slot (Tab switches; only characters that can fight beside you). The (i) button (or I) shows the character's name and story. The map picker (◀ ▶ or Q/E) shows **a picture of the map** (`public/assets/menu/maps/`), only maps that suit the mode. READY (R). Your picks are remembered.

**Before every match** (`src/scenes/IntroScene.js`): the mode's intro pop-up (goal, the keys that matter there, START; "don't show this again" with D), then an 11 ... 0 countdown in a small ring timer (tech teal, amber for the last 3; `INTRO.ring`), then FIGHT. The match is paused until then, and its clock and the airdrop timers don't run while paused. Esc in a match: leave for the main menu, or keep playing.

**The ending beat** (0.31.1, `GameScene.endSequence`): every mode and Training end the same way: a big banner (VICTORY, DEFEAT, DRAW, GAME OVER, or WELL DONE, ROOKIE), the world in slow motion for 2.4s while nobody can be hurt or score, then the result screen. Since 0.33 everything slows together (physics, animations, effects, tweens), not just the bodies.

**Pausing and other tabs** (0.33): the slow drop-in happens once, at FIGHT. Esc pauses (MAIN MENU / KEEP PLAYING) and the match goes on exactly where it was. Switching to another browser tab mid-match opens the same pause box (Training just waits), and the countdown counts real frames, so coming back never skips it or jumps the match clock.

**HUD head** (0.33): your character's head sits in a small frame left of the HP and FUEL bars.

**A match starts fresh** (0.31, 0.31.3): during the intro and the countdown you and your partner aren't on the map yet; at FIGHT you both come down slowly on your jetpacks (`DROP_IN`), side by side. the field is empty during the intro and the countdown. After FIGHT, the starting enemies drop in one by one (the first 1.2s after FIGHT, then one every 0.9s). **Military and other jetpack enemies drop in from the sky like you**, over the top level, in a third of the map away from you (enclosed maps like Catacombs use their spawn points). Walkers still come along your floor.

**HUD** (`src/ui/Hud.js`, 0.31): top left, HP, FUEL and (with a vest) ARMOR bars on a dark plate, each with quarter notches and its value. Top right, the weapon panel shows **the real art of every gun you carry** (slot 1, slot 2, melee) with its name, ammo count and an ammo strip, the one in hand outlined in gold. Under them: a line about the gun in hand, your two throwables with their own pictures and counts, and the Riot Shield with its points.

**Every box can be clicked, and every button shows its key** (`src/ui/Button.js`): the end screen has [R] PLAY AGAIN (just the countdown, no intro pop-up), [L] LOBBY and [M] MAIN MENU, and each scoreboard and award row starts with that character's head. Training's graduation: [R] TRAIN AGAIN, [P] PLAY A MODE, [M] MAIN MENU. The pause box: [Enter] MAIN MENU, [Esc] KEEP PLAYING. The mode intro: [Enter] START.

**The cast** (`src/data/cast.js`): every character has a name and a short backstory, shown in the lobby's (i) info. In a match you're always tagged ROOKIE, whoever you pick; your partner's tag and the end screen show just its cast name. Enemies keep their type name. Story: the Signal, sent by the alien fleet called **the Hush**, woke the dead and turned the machines; **Black Static** is the rogue militia that follows it; **Earth Respond** is every militia that still fights back. Every gun fires on a typed lock-code since the Signal broke voice and auto-aim, which is why you type to shoot.

| Character | Name | Character | Name |
| --- | --- | --- | --- |
| Hero | Victor "Rookie" | Infected Soldier | Lazara "Blight" |
| Commando (coach) | Sgt. Itunu | Robot | Ferra "T-9" |
| Android (coach) | Keseki | Alien | Selene |
| Soldier | Kolawole "Elite" | Cyborg | Black Cyba |
| Mercenary | Nadia "Vix" | Mutant | Obaraka |
| Armoured Trooper | Dmitri "Kixon" | Drone | Talon (not playable) |
| Zombie | Mort | Scrap Bot | Rusty |
| Skeleton | Hollow | Zombie K9 | Rex (not playable) |

Names (0.33.1): a mix from around the world that fits each character's style; Victor, Sgt. Itunu, Kolawole and Black Cyba kept theirs. Stories cover each one's past, how they came to fight, their skills and their character.

**Sound pass** (0.34, `src/data/audio.js`, `src/systems/SoundSystem.js`, `src/systems/AudioSettings.js`, `src/systems/Music.js`): recorded voices and sounds where they matter, made-in-code sounds everywhere else (guns, blasts, hazards, the jetpack). Files in `public/assets/audio/` (trimmed, levelled, small MP3s); a sound with no file keeps its code-made version, so nothing breaks when one is missing.
- **Training voices:** every coach line has its recording (Sgt. Itunu with a Nigerian voice, Keseki as an android), played with its speech bubble; the next line waits for the voice to finish. Sgt. Itunu says "Well done, Rookie" at graduation.
- **Cries by family:** death cries and burning screams for human men, human women (Mercenary, Infected Soldier), the undead and creatures (Alien, Mutant, K9), two takes where there are two, picked at random; machines keep their code-made crunch, skeletons their bone clatter. Your own hurt grunts (only once a hit leaves you under 30% HP), death cry and burning scream.
- **Ambience:** under 20% HP your heart beats, slowly, one beat at a time, with a small screen shake on each beat (a little quicker and stronger near the end); under water or quicksand you struggle for air as your breath runs low and drown loudly once it's gone; in Zombies the horde rumbles low under the ground as each wave comes in.
- **Your voice:** Victor has his own recordings (hurt, death, burning). Pick anyone else in the lobby and you sound like them: a zombie groans, Nadia or Lazara cry like women, machines crunch instead of screaming.
- **Buttons:** a sound when the highlight moves (menus, hovering a button), a scroll tick when browsing (lobby characters, maps, comic pages), a click to select, a soft pop for back / Esc, a press for pause and resume.
- **Music** (0.34.1): one track per screen, cross-faded: the title screen (one of two tracks at random), the main menu, a quieter track for the reading pages (controls, about, credits), the lobby, the comic and Settings; quieter while paused. Matches are silent until a battle track is added (`MUSIC.battle`), and the win / lose stings are ready for files too. The title track loads with the title art, so it starts with the loading screen (the bar now takes at least 6s); browsers that keep sound locked until the first click or key start it then. The lobby's track stops as soon as a match opens.

**Settings** (0.34, `src/scenes/SettingsScene.js`): from the main menu or the pause box. Master, Music, Effects and Voices volumes, sound on/off, gore level, enemy markers on/off, mode intros on/off, fullscreen, and reset progress (press twice; keeps your settings). Remembered in this browser.

**Pause box** (0.34): Esc, the II button next to your bars, or leaving the browser tab: RESUME (Esc), SETTINGS (1), RESTART (2: the same match from its countdown), LOBBY (3) and QUIT TO MENU (4). Digits since 0.38.2 (letters clashed with typing, B-031). Letter shortcuts elsewhere (results R/L/M, Training complete) only work 0.8 s after their screen appears. In Training Esc still leaves; the II button pauses.

**Main menu extras** (0.34): SETTINGS on the list; SOUND, MUSIC and FULLSCREEN switches top right; ABOUT VAO (a short blurb; website, contact and support come later) and CREDITS (`src/data/credits.js`, the full list in CREDITS.md) bottom left.

**Testing:** an address with `?mode=`, `?map=`, `?partner=` or `?character=` goes straight into a match without the intro (add `&intro=1` to see it); the testing keys (F6 map, F8 mode, ` partner) and the debug readout only work in testing: add `?dev=1` to the address, or use one of those testing addresses. Normal players only get the gameplay keys, plus F2 (gore) and F4 (sound) until a Settings page exists.

## 10. Game modes
**Offline** (Phase 8, free to run). Every offline mode is **Solo or Duo (co-op)**: you pick on the mode screen.

**First fight (0.36, new players only):** CrazyGames wants new players in gameplay within one click, so a first visit skips the menu, lobby and intro box. Title → **one Enter or click** → the Forest as **Victor with Kolawole "Elite"** (the Soldier: the veteran who "walks wherever you walk") against 3 easy Black Static soldiers (2 may attack at once). They drop in a screen away from you and close in to about 380 px (never across the map), and don't loot. **First to 8 kills or 2 minutes.** One hint at the start ("Type the word over an enemy to shoot · ← → move · ↑ fly", gone after 2 kills or 20 s). Near you, on time: a **crate** (6 s), a **Jet Boost** (18 s, walk over it), **frags** (30 s, 3). **SKIP ▸** (bottom right) leaves for the menu; the pause box has no Lobby; Restart stays a First fight. Ends with NICE WORK, ROOKIE! (or GOOD FIGHT) and "Welcome to Earth Respond · N kills" → the **main menu**, which offers Training next. Not in the menus or F8. Shown once: anyone with `keys-militia.firstFight`, `keys-militia.trained(.offered)` or `keys-militia.lobby` saved goes to the menu. Tuning: `FIRST_FIGHT` and `MODES.first` in `src/data/modes.js`.

**Duo = you + an AI partner (built in 0.23, `src/systems/PartnerSystem.js`, `src/data/partner.js`).** You pick which character it is: 12 of the 15 characters (soldiers, mercenaries, commandos, armoured troopers, zombies, skeletons, infected soldiers, androids, robots, aliens, cyborgs, mutants). Not the Drone, the Scrap Bot (the bomber) or the Zombie K9 (removed in 0.24.1): they attack by charging or pouncing, which doesn't fit a teammate who keeps its distance and shoots. It's there to help, not to carry you:
- It sticks with you and fights beside you, but it kills only now and then and rarely dies.
- Enemies ignore it and go after you; it's never a threat or a target.
- Its kills are its own: they don't count as yours (they show under its name on the scoreboard).
- If it does die, it simply respawns next to you, in every mode (its deaths don't use up your respawns).
- How it plays (0.23, reworked in 0.24.1): a green outline and a tag with its cast name (no "ALLY", since 0.29.1). **It replays your path:** each time you move 12px a point is added, and it goes through the points in order, staying about 120px behind you measured along the path. So it goes wherever you went (through tunnels and gaps, up into the air, down a hole) and never picks its own route: it runs where you ran and flies where you flew or fell. The farther behind it is, the faster it moves (up to 1000px/s, since you can fall at 900). It steps aside if you walk into it, hovers when you're in the air, and only follows you out over the void once your path comes back over ground (so it never follows you into a fall). If something still blocks it for 0.7s it hops to the next point of your path (you stood there, so there's room); lost far behind or after you respawn, it reappears behind you. It watches: it faces the nearest enemy it can see, else looks where you look and glances behind you now and then. It never loots crates and heals itself. **Every partner carries a random assault rifle (0.30.2), kept through respawns, so zombies, skeletons and mutants shoot too**; all partners move the same way (jetpack along your path). Every 1-1.6s it shoots the nearest enemy it can see within 520px for 8-14% of that enemy's HP, so a kill takes it 7-12 hits. Hazards don't touch it; only a fall can kill it. Its kills show on the scoreboard as its own.
| Mode | Rules |
|---|---|
| You vs Military ✅ (solo, 0.21) | Solo or Duo against Military soldiers. **Kill target 25 on a 10-minute countdown** (no picking targets). Respawn as often as you like until the clock runs out. Reach 25 first to win; if the clock runs out, the side with more kills wins. |
| Zombies ✅ (solo, 0.21) | Solo or Duo against waves of zombies. **No respawns:** one life each; survive as many waves as you can. Each wave is bigger and faster. |
| You vs Enemies ✅ (solo, 0.22) | Solo or Duo against every enemy type, in waves. **3 respawns each, then game over.** Survive as long as you can. |
| Training | Solo, about 3-5 minutes, can't fail, on its own map (Militia Camp). Two coaches walk you through 8 fixed lessons with speech bubbles; see **Training plan** below. |

**Flow (all offline modes):** the match gets harder as it goes, so it never drags and never overwhelms. The countdown or wave number drives it: more enemies at once, tougher enemy types, better guns and smarter, faster bots step in every couple of minutes or waves (a short calm after each step, a warning when the next one is coming). Starting values to tune by play-testing.

**You vs Military, built in 0.21** (`src/data/modes.js`, `src/systems/MatchSystem.js`): a countdown and the score at the top (YOU : MILITARY, first to 25), Military only, on any map. It's hard from the start and gets harder every two minutes, without telling you (no stage messages):
| From | Enemies at once | Types | Their HP / damage | Reactions, attack speed, aim | Shooting at once |
|---|---|---|---|---|---|
| 0:00 | 3 | Soldiers, Mercenaries, Commandos | normal | normal | 2 |
| 2:00 | 4 | + Armoured Troopers | +10% / +15% | 10% faster and sharper | 2 |
| 4:00 | 4 | all | +20% / +30% | 20% | 3 |
| 6:00 | 5 | all | +30% / +45% | 30% | 3 |
| 8:00 | 6 | all | +40% / +60% | 40% | 4 |
New enemies of a step arrive after a 4s calm. Drops get more generous each step. Your kills count (falls after you hurt them too); theirs are your deaths at their hands. At the end: Victory / Defeat / Draw with the score, kills, deaths, K/D and time (the full stats screen comes in step 4), R to play again.

**Zombies, built in 0.21:** waves of the undead and **no respawns** (one life). The wave number and how many are left at the top; a 7s breather between waves (a countdown shows). Each wave sends more of them, more at once, new types join (Zombies → + Zombie K9s → + Skeletons → + Infected Soldiers) and they grow tougher and faster every wave; drops get more generous as the waves climb. Game over shows the waves survived, kills and time. Maps: Graveyard, Catacombs and Wastelands only (zombies walk and leap, they can't fly).

**You vs Enemies, built in 0.22:** waves of every enemy type mixed together, **3 respawns, then game over**. Almost every wave adds a new kind, so each one plays differently: Soldiers and Zombies → + Robots and Zombie K9s → + Mercenaries, Skeletons and Drones → + Commandos, Androids, Scrap Bots and Aliens → + Infected Soldiers and Cyborgs → + Armoured Troopers and Mutants, then it keeps growing (more HP, damage and speed every wave). The top shows the wave, how many are left, your kills and respawns left; an 8s breather between waves. Game over shows waves survived, kills, deaths, K/D and time. Maps: every map with ground to fight on (not Sky Islands or Space: walkers can't fly).

**Modes pick their maps:** each mode lists the maps that fit it (`maps` in `modes.js`). Free play and You vs Military: all ten. Zombies: Graveyard, Catacombs, Wastelands. You vs Enemies: all but Sky Islands and Space. Training: Militia Camp only.

**Drops keep it fair:** airdrops scale with the difficulty. The harder the enemies get, the more often crates bring specials and helpful gear (launchers, special guns, health packs, armor, shields, Jet Boost, tacticals). Weaker weapons (pistols, basic SMGs and rifles) drop less as it gets harder, but they never disappear: you still see them now and then.

**Mode intro (comes with the menus and the art pass, Phases 9 and 9.5):** before a mode starts, a pop-up shows what to expect: a few real gameplay screenshots of that mode, its rules in a line or two (goal, respawns, timer or waves) and a **Skip** button to go straight into the game.

**Training, built in 0.25** (`src/data/training.js`, `src/systems/TrainingSystem.js`, `src/ui/SpeechBubble.js`, the camp map in `tools/make-maps.mjs`):
- **Map: Militia Camp, used only for Training** (never in the F6 list; another mode opened on it goes to Forest). A war-zone base laid out left to right as a row of stations: army tents and a flagpole, a watchtower, a firing range with its berm, a sandbag wall, a helipad for the airdrop and a live-fire yard with a low wall of cover; floodlights, supply crates, hedgehogs and barbed wire. Each station is closed off by a gate: a chain-link fence from the ground to the sky with a striped boom and a STATION sign, which sinks into the ground when you finish the lesson before it. Normal gravity, thick floor, no void (it can't kill you by a fall), no hazards, room for two everywhere. A fixed map means every lesson is built for its station, and a new player always sees the same, clear setup.
- **Coaches:** the Commando (the Sergeant: moving and fighting) and the Android (Keseki: typing and gear), with name tags. They stay with you, one either side: running beside you on the ground and flying with their jetpacks when you're up (never past a closed gate), and talk in **speech bubbles** above their heads, typed out letter by letter; each line stays up until it's typed out and you've had time to read it. The title at the top shows the lesson (LESSON 3/8 · TYPE TO SHOOT) and a hint bar at the bottom shows its keys.
- **Fixed series of lessons:** one at a time, in order. Each lesson is a station with a task; the game checks when you've done it, the coach says "Good", and the gate to the next station opens. Lessons live as data (`src/data/training.js`: coach, lines, keys, the check, the station) and `src/systems/TrainingSystem.js` runs them, so a lesson can be changed or added without touching code.
  1. **Move:** Left / Right, run to the flag. Done: you reach it.
  2. **Fly:** hold Up to fly, land on the watchtower; fuel refills only on the ground; Down to drop. Done: you stand on the tower.
  3. **Type to shoot:** type the word on a target (the first letter locks on). Done: 3 targets down.
  4. **Typos and moving:** a wrong letter jams your gun; an arrow stops typing and your half-typed word waits. Done: 2 more targets down.
  5. **Switch weapons:** Shift switches gun 1 → gun 2 → melee; melee words only show up close. Done: a target down with melee.
  6. **Throw:** hold the left mouse button, aim, release (or Space + Up/Down); Tab switches throwable. Done: a grenade takes out a target behind the sandbags (only a blast hurts it; your grenades refill in this lesson).
  7. **Airdrop:** a crate parachutes onto the helipad; walk to it and press 1-6 to take a gun (it goes straight to your hand). Done: you took one. No other airdrops come in Training; left too long, the crate expires and another comes down.
  8. **Live fire:** two easy Soldiers drop into the yard (60% HP, 35% damage, slower to react and shoot). You can't lose: you're back at the station in a moment if you go down. Done: both down.
- Training targets go down in one finished word (20 HP). The melee target only counts a melee kill (a gun kill puts it back, and the Sergeant tells you to switch). Training is always solo (no Duo partner).
- **Skip:** Enter skips the current lesson, Esc leaves Training (to Free play).
- **Graduation:** TRAINING COMPLETE with time, words finished of started, accuracy, WPM, typos and enemies down, and what to play next (F8 a mode, R train again, Esc Free play). It's remembered in the browser (`keys-militia.trained`) for the menus to use later. Training is about 25-40s per lesson, 3-5 minutes in all.
- **Later (sound pass):** the coaches' lines are also **spoken out loud** with the speech bubbles (a voice per coach). The free option is the browser's built-in speech (Web Speech API); recorded or generated voices if they sound better.
- **Open:** the coaches' names come with the story (Earth Respond).

**Online** (Phase 11, after launch):
| Mode | Notes |
|---|---|
| Free for All | Timer, respawns, scoring |
| Team Deathmatch | Timer, respawns, scoring |
| Squad vs Military | Players team up (co-op) against Military bots |
| Capture the Flag | Carry the other team's flag to your base |
| Hardpoint | A zone scores for the team holding it (standing or flying over it); the zone moves at intervals; most hardpoint time wins |
| Kill Confirmed (FFA) | A kill counts only when you pick up the victim's dog tag; kills and confirms are tracked separately |
| Last One Standing | Free for All, no respawns |
| Word Duel | 1v1: both see the same words, first to finish fires. Fighting-game style: versus intro, big health bars, rounds |
| Infected | Players who die come back as zombies |
| Gun Game | Every kill moves you to the next weapon: SMG → assault rifle → shotgun → LMG → marksman → sniper → pistol → launcher → special → melee; the first melee kill wins |

---

## 11. Players and progress
- **Guest play first:** name, character pick and progress saved in the browser (localStorage), free.
- **Sign-in later:** for online play and cross-device saves (Supabase or Firebase free tier).
- **Customization:** name change, character select. **Lobby** arrives with online play.
- **Currency:** none at launch. Later: **coins earned by playing** unlock skins and maps. If money is ever involved: cosmetics only, never weapons.

---

## 12. Audience
**Everyone: kids, teens and adults.**
- **Word difficulty setting:** Easy (short, common words), Normal, Hard (long, tricky words). Bots and matchmaking can scale with it.
- **Family-friendly by default:** cartoon-style blood and gibs. Gore toggle (F2 for now): Off / Cartoon (default) / Full.
- **Clean word lists:** no swear words or offensive terms.
- **Online (later):** name filter, and preset quick-chat instead of free text chat.

---

## 13. Tech stack ($0)
| Part | Tool |
|---|---|
| Engine | Phaser 3 (pinned with `npm install phaser@3`; Phaser 4 exists but we stay on 3) |
| Build tool | Vite |
| Runtime | Node.js (v24 locally, v22 in CI) |
| Editor | VS Code |
| Shell | Windows PowerShell (project commands are written for PowerShell) |
| Code hosting | GitHub (`victorolatunji/keys-militia`, public) |
| Game hosting | GitHub Pages via GitHub Actions (dev builds); itch.io at launch |
| Map editor | Tiled (exports to Phaser as JSON) |
| Physics | Phaser Arcade Physics (built in) |
| Art | Kenney.nl (CC0), Inkscape (free, vector characters), recolors, Piskel / Aseprite |
| Sound | Made in code with Web Audio (no files, `sounds.js`); recorded CC0 sounds (Kenney) can replace any of them later |
| Saves | localStorage, later Supabase / Firebase free tier |
| Online (later) | WebRTC peer-to-peer (e.g. PeerJS) |

Log every asset and its license in `CREDITS.md`, including in-house placeholders.

**Art approach:** build every phase with placeholder shapes (rectangles and circles) first. Swap in real sprites in the art pass (Phase 9.5) once the mechanics feel right.

**Commands:**
| Command | What it does |
|---|---|
| `npm run dev` | Local dev server at http://localhost:5173 (auto-reloads) |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serve the production build locally |
| `git push` (to `main`) | Builds and deploys the live site automatically |

---

## 14. Art direction
**Goal:** influenced by Mini Militia, but its own game with its own look. We borrow genre ideas, never their style or assets.

**Borrowed from the genre:** side view, small chunky outlined cartoon characters, floating islands with grass tops and rocky cross-sections, parallax backgrounds, jetpack flames and smoke, bright tracers, explosion bursts.

**Make it ours:**
- **Words first:** words are always the highest-contrast thing on screen (bright text on a dark plate). Backgrounds muted, characters mid-contrast.
- **Typing effects:** letters light up as typed; a finished word shatters into letters that fly at the target; a typo shakes the word red and puffs smoke from the gun.
- **Cast:** soldier, zombie, bot, wizard, archer, ninja. Rounder and more colorful than military sprites, one bold team accent color.
- **Visible void:** dark misty drop with a faint glow under every map.
- **Per-map palettes:** each map has its own color identity.
- **Camera:** slightly wider than Mini Militia so multiple words stay readable.

**Reference research:** findings from studying the Mini Militia APK live in project knowledge (`claude/mini-militia-reference-findings.md`). They are for understanding mechanics only: we never copy their code, art, sounds, maps or values. Our tuning numbers are our own.

**Sizes:** character 32×48 px, tiles 32×32 px, at a 1280×720 game resolution (Phaser FIT scaling).

---

## 15. Project structure
✅ = exists now. Everything else is planned.
```
keys-militia/
├── index.html                   ✅
├── package.json                 ✅
├── vite.config.js               ✅ base './' for GitHub Pages
├── .gitignore                   ✅
├── .github/workflows/
│   └── deploy.yml               ✅ auto-deploy to GitHub Pages on push to main
├── src/
│   ├── main.js                  ✅ Phaser config
│   ├── scenes/                  # Boot ✅ (loads maps, builds icons), Game ✅, Menu, Lobby, GameOver, Settings
│   ├── entities/                # Player ✅, Dummy ✅, Icicle ✅ (Glacier), Trigger ✅ (typeable map objects, unused now), Bot ✅, Grenade ✅ (every throwable), Crate ✅, Pickup ✅, Projectile ✅ (launcher rounds), Bullet ✅, EnemyBullet ✅, Saw ✅, FirePatch ✅, Cloud ✅ (smoke and gas)
│   ├── systems/
│   │   ├── VoidSystem.js        ✅ void visuals (Hell: lava sea, Glacier: the deep under the icy sea), fall detection
│   │   ├── TypingSystem.js      ✅ typing state, words, lock-on, typos, word refresh
│   │   ├── wordPicker.js        ✅ unique-first-letter word picks
│   │   ├── LineOfSight.js       ✅ tile raycast: which enemies get words, which blasts land
│   │   ├── WeaponSystem.js      ✅ gun + melee slots, ammo, bullets and bursts, LMG belts, launchers, specials, damage + range falloff, two throwable slots, mouse aim, blasts, chain reactions, tacticals, Jet Boost / shield pickups
│   │   ├── StatusSystem.js      ✅ burning, pinned, bleeding (stuck axes), blinded, dazed, shocked, frozen, gassed (you and bots)
│   │   ├── EffectsSystem.js     ✅ blood, sparks, splats, gibs, wall chips, bubbles, gore toggle
│   │   ├── BlastFx.js           ✅ explosions, tactical bursts, muzzle smoke, shells, night-vision outlines in clouds
│   │   ├── SoundSystem.js       ✅ sounds made in code: reverb, echo, loops, voices
│   │   ├── AirdropSystem.js     ✅ parachute crates, supply-drop lanes, rare guarantee, death drops
│   │   ├── PickupSystem.js      ✅ nearest crate/drop, crate keys 1–6, 1/2/3 swaps, refills and items
│   │   ├── CollisionSystem.js   ✅ object-vs-object collision rules
│   │   ├── Terrain.js           ✅ ground, wall and void checks for bot AI
│   │   ├── BotBrain.js          ✅ bot AI: decide (approach, back off, hold, hunt, loot, retreat) and move safely
│   │   ├── BotCombat.js         ✅ bots attacking: turns, reaction, typing time, aim error, bullets, melee, launchers, grenades, bombers
│   │   ├── BotGear.js           ✅ what a bot carries: loadout, ammo, gun choice, loot, drops
│   │   ├── EnemySpawner.js      ✅ spawn slots, random types, family rotation
│   │   ├── HazardSystem.js      ✅ water, lava, quicksand, geysers, vents, bushes, falls, hiding, breath, splashes, blasts and throwables in liquids, icebergs, slippery and thin ice (blasts smash it), icicles, igloos, cacti, dust devils, sandstorms, boulders and levers, grabbing hands, the church bell, rockfalls and meteors, bamboo, toxic, radiation, wind and updrafts
│   │   ├── BackdropSystem.js    ✅ sky, sun, clouds, parallax hills/spires/mountains/mesas, birds, camel caravan, far icebergs and whales, heat shimmer, leaves, snow, northern lights, embers, fireflies, tumbleweeds, penguins, scorpions, moon, bats, fog, coffins, cobwebs, candles, lanterns, fences, dead trees, crosses, trees, pines, palms, cacti, rocks, caves, grass
│   │   ├── MatchSystem.js       ✅ a mode's match: countdown or waves, hidden difficulty ramp, lives, HUD, end-of-match screen
│   │   ├── PartnerSystem.js     ✅ your Duo partner: follows your path, watches, fights, respawns
│   │   ├── TrainingSystem.js    ✅ Training: lessons, coaches, gates, targets, the crate, live fire, graduation
│   │   └── StatsSystem.js       ✅ everyone's match numbers (kills, assists, damage, streaks, lives, typing), awards, local leaderboard
│   ├── ui/
│   │   ├── Hud.js               ✅ HP, fuel and armor bars, weapon panel + icon, throwable slots, state tag
│   │   ├── Icons.js             ✅ builds item icon textures at boot
│   │   ├── color.js             ✅ color blending helper
│   │   ├── PickupPanel.js       ✅ pickup panel (icon, name, keys) at the bottom of the screen
│   │   ├── SpeechBubble.js      ✅ Training coaches' speech bubbles (typed out, follow the speaker)
│   │   └── WordLabel.js         ✅ word plates above targets
│   └── data/
│       ├── player.js            ✅ movement, HP, regen, typing and knockback tuning (bots scale it)
│       ├── maps.js              ✅ map configs (Forest, Hell, Glacier, Desert, Catacombs, Graveyard, test), map select (F6), tile palettes, slippery tiles
│       ├── hazards.js           ✅ hiding, water, lava, ice, thin ice, icicles, quicksand, cacti, sandstorms, boulders, hands, bell, falls, icebergs, geysers, vents, decor tuning
│       ├── words.js             ✅ word lists by length, refresh timer
│       ├── weapons.js           ✅ weapon categories, guns, launchers, specials, melee, throwables, aim, loadout
│       ├── items.js             ✅ Jet Boost, Riot Shield, Health Pack, Armor Vest
│       ├── status.js            ✅ status effect durations and strengths
│       ├── effects.js           ✅ gore levels, materials, blast looks, cloud vision, finishing touches (JUICE)
│       ├── sounds.js            ✅ every sound recipe, loops, voices, death cries
│       ├── bullets.js           ✅ bullet speed and look per gun family, damage-number merge
│       ├── icons.js             ✅ placeholder icon shapes
│       ├── enemies.js           ✅ target dummy, enemy roster (BOTS), bot AI, ranges, bullets, spawner
│       ├── airdrops.js          ✅ crate timing and contents, parachute, tipping, pickup radius, supply-drop lanes, death drops
│       ├── modes.js             ✅ offline modes, the Military ramp, Zombie and Enemy waves, mode select (F8)
│       ├── partner.js           ✅ Duo partner tuning, partner select (` key)
│       ├── scoring.js           ✅ score points, assist window, awards, leaderboard size
│       ├── training.js          ✅ Training's coaches and its 8 lessons (lines, keys, checks), target HP, easy enemies
│       └── characters.js
├── public/assets/
│   ├── maps/                    # Tiled maps (.json): test, forest, hell, glacier, desert, catacombs, graveyard ✅
│   └── tilesets/                # tile images: placeholder, forest, hell, glacier, desert, catacombs, graveyard ✅
├── tools/
│   └── make-maps.mjs            ✅ builds every map and its tileset (Forest to Space, and Training's Militia Camp; no packages)
├── README.md                    ✅ this plan book
└── CREDITS.md                   ✅ asset licenses
```

---

## 16. Roadmap
| Phase | Goal | Done when | Status |
|---|---|---|---|
| 0 | Setup | Phaser + Vite running, blank scene online | ✅ |
| 1 | Movement | Arrows, diagonals, gravity, jetpack, fuel, slow fall while typing, void death on a test map | ✅ |
| 2 | Typing combat | Line-of-sight words, lock-on, HP, word chains, typos | ✅ |
| 3 | Weapons | 2 gun slots, throwables with aim and falloff, Shift switch | ✅ |
| 4 | Airdrops | Crates, proximity panel, death drops with timeout | ✅ |
| 4.5 | Arsenal I | Weapon categories and ammo in data, melee, pistols, SMG, shotgun, rifle variants, LMG, marksman, rocket launcher, thumper, placeholder icons, frag supply drops | ✅ |
| 5 | Enemies | Enemy roster with jetpack, walker, leaper and flyer movement; shooters, rushers and a bomber; smart Military gear; spawn slots; attack turns, flinch, regen | ✅ |
| 5.5 | Arsenal II | Status effects, saw gun, nail gun, laser, flamethrower, sticky grenade (also the trip mine), molotov, combat axe, smoke, flashbang, concussion, EMP, cryo bomb, Jet Boost, riot shield, health pack, armor vest, mouse aiming, two throwable slots, crates and supply lanes | ✅ |
| 6 | Effects | Blood, gibs, gore toggle, explosions, smoke/gas clouds with night vision, sounds made in code (shots, explosions, loops, voices, death cries), finishing touches | ✅ |
| 7 | Maps | All launch maps with hazards and advantages, open and enclosed | ✅ Forest, Hell, Glacier, Desert, Catacombs, Graveyard, Monastery, Wastelands, Sky Islands, Space |
| 8 | Offline modes | Solo or Duo (you + an AI partner of your chosen character): You vs Military (25 kills / 10 min, respawns, a hidden difficulty ramp), Zombies (waves, no respawns), You vs Enemies (waves, 3 respawns), Training (Militia Camp, 2 coaches, 8 lessons); drops that scale with difficulty; stats, scoreboard, awards, MVP, local leaderboard | ✅ |
| 9 | Menus and guest | Menu, settings, name and character select, local saves | ✅ (your tag is ROOKIE: no name entry) |
| 9.5 | Art pass | Replace placeholders with final sprites, tiles, backgrounds and effects; mode intro pop-ups with real gameplay screenshots and a Skip button | |
| 10 | Launch | Published on itch.io, linked from the VAO site | ✅ itch.io (0.34.5); the VAO Labs site comes later |
| 10.5 | Quality pass | CrazyGames (Basic Launch) rejected 0.34.7 on overall quality. Fix and resubmit: 1. controls (Enter / 3 pickups, glide, one Esc to pause from fullscreen), 2. quick start into gameplay (First fight), 3. readability at 800×450 (camera, words, HUD), 4. one visual style in play and menus, 5. polish and a friend's full playtest, 6. new covers and videos; then update itch.io and resubmit | 🔄 steps 1-5 done (0.38.2) |
| 11 | Online | Sign-in, lobby, online modes (section 10) | |
| 12+ | Upgrades | Coins, more weapons, characters and maps | |

---

## 17. Open decisions
- [ ] Story (Earth Respond): beats per map, character names (the coaches included)
- [ ] Spoken lines for the Training coaches (sound pass)
- [ ] Final hazard and advantage behavior per map (Forest and Hell starting values in `hazards.js`)
- [ ] Map art: code-drawn placeholders for now (rounded edges, rocks, decor); final tiles in the art pass (9.5)
- [x] **ChatGPT art (scenes and comic only, 0.31).** Done in 0.32: title scenes, menu and lobby backdrops, lobby poses, mode banners, the comic and the logo, in a locked hand-made style. The ChatGPT pack and the retired Forest map art were removed in 0.34.3 (the originals used by the game stay in `assets-src/art/`).
- [ ] **In-game maps: our own 2D look, upgraded in code** (decided in 0.30.2 after a test of the ChatGPT Forest art in the real map layout looked like an illustrated film): pebble-rimmed edges, grass tufts on tops, darker back walls in caves, cleaner tiles in the cast's colours, closer to Mini Militia's readability. Forest first. 
- [ ] Match length and kill targets (starting values in section 10; measure the real kill pace)
- [ ] Exact weapon stats (damage, word length, range falloff)
- [ ] Blast knockback strength and stagger time (starting values 520 px/s, 220 lift, 350ms)
- [ ] Drop tuning (starting values: crates every 20s, 40s life; throwables lane every 12s, items lane every 20s; specials guaranteed every 3 min; death drops 30s, max 6)
- [ ] Status effect strengths and durations, armor shares and flashbang strength (starting values in `status.js`, `items.js`, `weapons.js`)
- [ ] Effects and sound tuning: gore amounts, blast looks, hit-stop length (70ms), shake, volumes, reverb and echo (starting values in `effects.js`, `sounds.js`)
- [ ] Ammo per weapon (starting rule: shots = 600 / damage), burst sizes and bullet speeds, launcher blast and self-damage (starting 0.5)
- [ ] Enemy tuning per character: HP, speed, aim, typing speed, damage share (starting values in `enemies.js`). No difficulty setting (decided 0.33): each mode has its own difficulty already
- [ ] Bot routes on the new maps: bots now try another way when they can't get closer; real routing through tunnels and shafts if they still get stuck
- [ ] Mouse movement details
- [ ] Slow-fall speed while typing (starting value 60 px/s in `player.js`)
- [ ] Final movement tuning (starting values in `src/data/player.js`)
- [ ] Respawn delay and spawn points per map (starting value 1.5s; bots drop in at one of the 3 `bot` points farthest from you)

---

## 18. Changelog

Bugs found and how they were fixed are logged in [BUGS.md](BUGS.md) (newest first). Every new bug gets an entry there.

- **0.38.2:** B-031, found in the CrazyGames preview: the First fight "skipped itself to the menu". The site resizes the game's frame as its page lays out; the game took a big shrink for leaving fullscreen and paused; the pause box had letter shortcuts, so the next word with an M in it pressed QUIT TO MENU. Fixes: the pause box uses digits ([1] Settings, [2] Restart, [3] Lobby, [4] Quit, Esc resumes); every letter shortcut ignores keys for 0.8 s after its button appears (results, Training complete); a window shrink only pauses when the game was filling the screen before (a real fullscreen exit); the match clock starts on the first playable frame (building the map no longer eats the First fight's 2 minutes). Tested in a resizing portal frame while typing (12/12), pause 7/7, pickups 22/22, First fight 21/21.
- **0.38.1:** Jet Boost is a walk-over pickup again (Victor's call after playing: no Enter); its panel says "walk over it"; Controls page and Training's Enter rule updated. Enter is now loose guns and the Riot Shield only.
- **0.38.0:** Enemy markers (section 4): edge arrows for enemies off screen, red when one is coming at you, amber after 4 s with nobody in sight; at most 3, one per direction with a count; thin hollow triangles (Victor's call: no dark outline, see-through inside); Settings ENEMY MARKERS on/off. Tab icon: the K sits whole inside the frame. Tested: quiet and approaching arrows, fading when the enemy appears, above/below, max 3 with ×2, clear of the HUD, the setting, while dead, every mode (none in Training), 800×450 / 1280×720 / 1920×1080 identical; First fight 21/21, pickups 23/23.
- **0.37.1:** Phase 10.5 step 5, polish (Victor's playtest passed). Lobby map pictures retaken from the current game: the whole map, sky and hills filling the frame, no war smoke (`public/assets/menu/maps/`). Results screen: a dark screen behind the panel so the HUD's corners no longer show at its edges; "accuracy -- (no words typed)" instead of "0% (0 of 0 words)". Lobby: the YOU/PARTNER tag sits over the character's hair, not under it. A tab icon (`public/favicon.png`, the logo's K), which also ends the missing-file error in the console. The cave mask canvas reads back fast (`willReadFrequently`), so the console is clean. Tested: every screen at 800×450, First fight 21/21, pickups 23/23.
- **0.37.0:** Phase 10.5 step 4, painted detail on the maps' props (Victor's call after a Forest trial: no ink outlines, no colour grade, the maps keep their own colours; detail added the way the stone rims improved the ground). Light from the upper left like the characters. Trees, the treehouse tree and bushes: layered canopies (shadow, body, lit clusters, soft leaf highlights) on tapered trunks with bark, roots and branches (`src/ui/Foliage.js`). Rocks (moss on green maps), mushrooms, burnt and dead trees, cacti, palms, snowy pines, Hell's basalt spires, crosses with grave mounds, coffins, bones, craters, sandbags, supply crates, ruined pillars, lampposts and anti-tank hedgehogs all get shading, texture and small details; background hills get soft shading and grain, their pines two tones. Every map (`sky.detailed: false` turns it off). Each painted prop is baked once into a small picture when the map loads (BackdropSystem.beginBake/endBake, baked bushes in HazardSystem), so it costs less to draw than before: Forest 30k → 17k shape commands a frame, Sky Islands 7k → 1k; frame rate equal or better. Tested: every map before/after, restarts and map changes (pictures rebuilt, none left in memory), hiding in bushes, every map in a fight, First fight 21/21, pickups 23/23.
- **0.36.1:** Phase 10.5 step 3, readability at CrazyGames' smallest frame (800×450, where 1 px of the game is 0.625 px). Text that mattered goes up to 14-17 px: name tags over characters (you, partner, coaches), the weapon panel (names, ammo, a full-width row per throwable, wider panel; its small weapon description and key hints are gone: details live in the Arsenal, keys on the Controls page), HP/FUEL/ARMOR, the pickup panel, item labels on the ground, speech bubbles, Training labels, the lobby (shorter help line on a plate), settings, intros, comic and credits text. The results screen and Training complete titles use the Callout lettering. The camera zoom stays at 1: words only show for enemies on screen, so zooming in would shorten your reach while enemies keep theirs. Tested at 800×450 and 1280×720: every screen checked, pickups 23/23, pause 7/7 (plus the moved pause button by mouse), First fight 21/21, every map error-free.
- **0.36.0:** Phase 10.5 step 2. **First fight** for new players (section 10): one click from the title into the Forest with Kolawole, enemies that come to you, a crate, a Jet Boost and frags dropped near you, first to 8 kills or 2 minutes, SKIP, then the menu. **Callouts:** the big messages (VICTORY / DEFEAT / DRAW / GAME OVER, NICE WORK ROOKIE, WELL DONE ROOKIE, the mode banner, death notices) now share the menu's look (`src/ui/Callout.js`): the EARTH RESPOND font, wide spacing, a gold / rust / steel gradient, a dark plate with thin rules. Tested: 21 First-fight checks (fresh browsers), enemies on screen 84% of the time (was 0%), 8 kills in 50-97 s with all 3 drops, every mode error-free.
- **0.35.1:** Jet Boost now needs Enter (no longer picked up by walking over it); Health Packs (when hurt) and Armor Vests are walk-over only (3 no longer takes them, their panels say so). The far-off smoke columns behind the fight are gone on every map (they read as dark smudges); the distant battle flashes and wreck smoke stay.
- **0.35.0:** Phase 10.5 (quality pass) step 1, controls and movement. **Glide:** let go of Up in the air and anyone with a jetpack hangs a moment, then glides down instead of dropping (fuel or not); Down dives; jetpack bots dive toward goals below; walkers keep their jumps. **Pickups:** Enter takes loose guns, Jet Boost and Riot Shield; 3 takes throwables; Health Packs (when hurt) and Armor Vests are picked up by walking over them; crates stay 1-6. In Training, Enter only skips a lesson when it isn't picking something up. **Pause:** leaving fullscreen pauses the match (one Esc instead of two). Controls page, mode intros and the Fly lesson's key line updated. Test-only build (`npm run build:test`) exposes the game to browser tests. Tested in Chrome: glide on normal and low-gravity maps, every pickup key, pause cases, and every mode on every map vs 0.34.7 (no errors, no stuck bots).
- **0.34.6:** You only cry out in pain once a hit leaves you under 30% HP (above that you take hits quietly; coughing in gas and gurgling under water stay). Heartbeat stays under 20%. Gameplay video and LinkedIn cut made for the relaunch.
- **0.34.5 (launch):** Published on itch.io (https://victorolatunji.itch.io/keys-militia). VAO is now VAO Labs everywhere in the game (the tech side of VAO; vaolabs.dev coming). Playing someone other than Victor, you now grunt when hurt in your character's voice (man, woman, undead, creature; machines ping).
- **0.34.4:** Heartbeat under 20% HP, slow, with a small shake on each beat. Drowning sound when you're out of breath under water or quicksand. You sound like the character you picked (Victor keeps his own voice). Mode picker: the mode lines are brighter and bolder; page titles (PLAY · PICK A MODE, CONTROLS...) are pale-steel labels, so they don't look like buttons. Credits: the image models (Nano Banana 2, 2.5 and Lite, GPT-6.1 Sol Medium).
- **0.34.3:** While the browser still blocks sound (before the first click or key), the title screen says CLICK OR PRESS ANY KEY FOR SOUND; the music starts on that input. Clean-up: removed the old Claude outputs folder, the ChatGPT pack, the retired Forest map art and four unused menu pictures.
- **0.34.2:** The title music starts with the loading screen (loaded first, and the bar takes at least 6s). The lobby music stops when the match opens (it used to run into the countdown), and its long opening swoosh is cut short. "Chai!" comes back now and then: about one in four of your deaths and one in five of a soldier's.
- **0.34.1:** Music for the title, menu, menu pages, lobby, comic and Settings. Sharper, shorter cries that start right on the death (the killing hit no longer plays a hurt sound first, and your hurt grunts don't pile up); no more "Chai" in the death cries; women's cries are pain, not moans. EARTH RESPOND has its own look (a clean, wide-spaced sans in pale steel). Settings: GORE is now BLOOD AND GORE and its value no longer hides behind the + button. Credits: a TOOLS line (Claude Opus 5.5, ChatGPT image generation, ElevenLabs, Phaser, Vite) and a MUSIC line.
- **0.34:** Phase 9 done. Sound pass: the Training coaches speak every line (ElevenLabs), death cries and burning screams by family, your hurt and death cries, a heartbeat at low HP, the zombie horde under Zombies waves, button and menu sounds everywhere; music per screen wired, waiting for the tracks. Settings (volumes, sound, gore, intros, fullscreen, reset progress). A pause box with Resume, Settings, Restart, Lobby and Quit, opened with Esc or a II button on the HUD. Main menu: SETTINGS, sound / music / fullscreen switches, ABOUT VAO and CREDITS. Credits for ElevenLabs and Pixabay.
- **0.33.2:** Title screen: the logo is smaller and higher so it no longer covers the characters' heads, and EARTH RESPOND sits right under it in bigger gold letters on a dark band, readable on both scenes.
- **0.33.1:** New cast names and stories (no code changes): Android R is now Keseki, the Mutant is Obaraka, the Armoured Trooper is Dmitri "Kixon", the Drone is Talon, and Nadia, Mort, Hollow, Lazara, Ferra, Selene, Rusty and Rex replace the old names. Victor, Sgt. Itunu, Kolawole and Black Cyba stay. Every story now covers the character's past, how they came to fight, their skills and their character. Training and the comic use the new names.
- **0.33:** Bug pass. START / Enter on a mode intro works every time (it stopped answering after the first match: B-025). A walker Duo partner (Mutant, Zombie, Skeleton) moves like any partner: your speeds, the flying pose when it flies, no hopping, and it comes to you instead of hovering over a drop (B-026). The ending's slow motion slows everything together (B-027). Switching browser tabs pauses the match and no longer skips the countdown or jumps the clock; the drop-in only happens at FIGHT (B-028). Your character's head on the HUD. Shocked characters (EMP) show small drawn sparks instead of the lightning art; the EMP blast itself now uses the lightning arc art. The Drone and the Zombie K9 can't be picked as your character any more (still in the lobby to read about; enemies only). The title screen swaps two scenes (the fight and the glacier assembly). No difficulty setting: each mode has its own.
- **0.32:** Map look: organic ground instead of squares, stone rims along every edge, grass / snow / sand / crust on the tops, rounded dark cave walls, one colour per map (only a picture over the unchanged tiles: spawns, collisions and hazards as before). The ChatGPT art goes in: three title scenes swapping while the game loads, the logo, the menu backdrop, the lobby armoury and the 16 front-view lobby poses, the mode banners, and the Earth Respond #0 comic with its own viewer (COMIC on the menu). Lobby ARSENAL (A): every weapon and throwable racked by family with its details. Menu colours from the ChatGPT style sheet. Map previews retaken with the new look.
- **0.31.3:** No more frozen characters behind the countdown: you and your partner stay out of sight during the intro and the countdown, then at FIGHT you come down slowly on your jetpacks, side by side on the same ground (your partner follows your path from where you land). Machines without a jetpack (Android, Robot, Scrap Bot) show a real thruster flame under each boot, pointing down and bright, whenever they fly. Fix B-024.
- **0.31.2:** Training is always Victor, the hero (it was using your last lobby pick, so an Alien could be the Rookie). Fix B-023.
- **0.31.1:** An ending beat in every mode and in Training: when the match is decided, a big VICTORY / DEFEAT / GAME OVER (or WELL DONE, ROOKIE) banner, the fight plays on in slow motion for 2.4s (nobody can be hurt), then the results. Training coaches hover beside you on their jetpacks, drifting on their own, catching up faster the farther behind they are, and come down only under a low ceiling. Unlimited grenades in Training. The loading bar fills smoothly over at least 1.8s with its percentage (LOADING · 42%, READY · 100%). A cleaner title shot (the airdrop was posed inside an island).
- **0.31:** Title screen with an action scene, a real loading bar and PRESS ENTER, then the main menu with its own backdrop. Menu: STORY is now COMIC, plus STORY MODE greyed out (COMING SOON). Matches start fresh: no enemies until FIGHT, then they drop in one by one; Military and jetpack enemies always drop in from the sky. New HUD: the real art of every gun you carry, ammo strips, throwable pictures, cleaner HP / FUEL / ARMOR bars with values. ChatGPT scripts for the scenes, the comic and the lobby poses (one paste per chat); the project instructions now say no in-game map art. Fix B-022.
- **0.30.2:** Riot Shield carried properly: the rig holds it in front of the body, resting on the ground line, back arm on the grip, gun aiming over it; it flips with you and reddens as it wears. Every Duo partner gets a random assault rifle and shoots (no more empty hands on zombies and mutants), and all partners move alike. Lobby: a steel platform under the character. Safety net: anyone found inside solid ground is lifted to open space (B-020). Flashbang: no more frozen-frame afterimage, which stalled the game for a moment (B-021). Art decision: the ChatGPT art goes to menus, lobby, comic and story; the in-game maps keep their own 2D look (see the art plan).
- **0.30.1:** Art style locked with a ChatGPT style test (`16-style-locked.png` in the art pack): rich painted dusk, worn textures, hand-made rather than "AI-perfect". The project instructions now say so; the Desert pilot starts.
- **0.30:** Lobby rebuilt as a stage: one character at a time with clickable ◀ ▶ and a row of heads, each in its own pose; a picture of every map on the map picker. Every box is clickable with its key shown (end screen, graduation, pause, intro). End screen: [R] PLAY AGAIN (keeps your picks, straight to the countdown), [L] LOBBY, [M] MAIN MENU, and character heads beside every name. A smaller countdown ring in the cast's teal and amber. The art script adds back walls, pebble edge rims, spice-up ideas per map, front-view lobby poses, and the other game's maps as a reference only (kept out of git). Fix B-019.
- **0.29.2:** Art plan: a ChatGPT Project script for the menu, map, liquid and fire art, matched to the cast's colours, and a reference pack (cast line-up, palette, a sheet of every map as it looks now) in `assets-src/chatgpt-pack/`.
- **0.29.1:** Monastery's seer is now Nbozi. The partner's tag and the end screen show just its name (no ALLY). F6 / F8 / ` and the debug readout only work in testing (`?dev=1` or a testing address). Kixon (Drone) is male.
- **0.29:** Phase 9 begins: main menu (Play, Training, Story, Online coming soon, Controls), mode picker, the lobby (armoury, Solo/Duo, character cards with (i) info, maps that suit the mode), the mode intro pop-up with "don't show again", an 11 ... 0 ring countdown before every match, Esc to leave a match, M to the menu from the end screen. Every character has a name and backstory (the cast); you're always ROOKIE in a match; your partner uses its cast name. Training's sergeant is Sgt. Itunu.
- **0.28.1:** Items you can read at a glance. On the ground, guns are sized by their real length but all easy to see (a pistol is never bigger than a rifle), melee likewise, and grenades and gear are small; grenades in the hand and in the air are smaller too. Item names show only when you're right by one. Crates are a bit bigger and show no gun icon. The pickup panel shows pictures: the item on top, and on each line the gun you'd swap out or the gun in the crate. Molotov fuel runs over the ground like a liquid: laid in short pieces that follow slopes, steps and stairs, stopping at gaps and walls. Jet Boost burns a long blue flame (white-hot at the nozzle). A Health Pack gives a green glow with little crosses floating up; a Riot Shield or Armor Vest that breaks flies apart in pieces.
- **0.28:** Art pass, step 5: items. Loose items lie on the ground as their own sprites (guns, melee and throwables as held, gear from your utility art), with a soft glow behind them (gold for guns, red for specials and launchers, green for health, blue for armor and shields, orange for throwables) and their name above them; no more dark tag boxes. The one your pickup panel is about lights up instead of getting an outline. Airdrop crates use your roped crate art under your parachute while they fall, and the landed crate art once down, with the gun icons cycling on the front. An Armor Vest shows on your torso while you wear it, and the Riot Shield is your held shield art in front of you (reddens when badly worn). Fire from molotovs, the flamethrower and burning bodies glows (drawn additively), so the art's dark outline disappears and it looks formless.
- **0.27:** Art pass, step 4: effects. Burning shows your flame art licking up the body, a little see-through (no "burning" text any more: the fire and the blood say it). Molotov fire is your fire-patch art, see-through and flickering, with a soft burnt smudge under it instead of a hard line; the flamethrower's spray is see-through too. Frozen is a rough, jagged block of ice drawn around the body (cracks and a shine), which cracks away when it ends. Pinned drives Nail Gun nails into the body; shocked crackles your lightning arcs; dazed keeps its stars; EMP unchanged. Explosions keep the drawn fire, smoke and debris (no explosion sprites), now with a jagged starburst and hot rays at the heart (no circles), and every blast grows with its damage (`BANG` in `effects.js`: a War Machine bomb is smaller, an SMRS rocket bigger). Smoke grenades are darker but still see-through; gas is a greener toxic cloud; characters inside a cloud no longer get a box drawn over them (they're drawn over the cloud, tinted).
- **0.26.2:** Enemies fit the map. Walkers and leapers (Zombie, Skeleton, Mutant, Zombie K9, Scrap Bot) only come on Graveyard, Wastelands and Catacombs, where they outnumber the shooters (5 enemies there); each map's own families come more often (Space sci-fi, Forest military, Graveyard undead); there's always at least one jetpack shooter out on every map.
- **0.26.1:** Spawn fix: you always drop in from the air onto the top level (left, middle or right third), never onto a lower floor, into lava or water, onto thin ice or next to a geyser. Checked on every map.
- **0.26:** Art pass, step 3. Shots leave the gun's muzzle (the packer finds each barrel's end) with a flash sized by gun family (small for pistols and SMGs, big for shotguns, LMGs, snipers and launchers, a blue glow for the laser). Rockets, grenade shells, saw blades, nails, the laser beam and flame puffs use their sprites; thrown things fly with their own art, tumbling. Melee strikes swing the arm (wind-up, slash). Drone and Zombie K9 rigs (the K9 a bit smaller now); zombies, skeletons, mutants and K9s charge, strike and fall back. A ROOKIE tag over your head (`callsign` in `player.js`). Your partner moves more smoothly (no stop-go stutter, eased speed, no pose flicker on bumps); your Soldier partner is called Elite. Training's coaches stay with you and fly with you; the Tech is now Android R. You spawn at random on the left, middle or right of the map. Airdrops never stack, never bury an item and never land where they'd tip into the void.
- **0.25:** Phase 8 done: Training. Its own map (Militia Camp: tents, a flagpole, a watchtower, a firing range, a sandbag wall, a helipad, a live-fire yard, gates between stations that sink into the ground as you go). Two coaches, the Sergeant (Commando) and the Tech (Android), teach 8 fixed lessons in speech bubbles: move, fly, type to shoot, typos and moving, switching to melee, throwing over a wall, taking a gun from an airdrop, and a live fight against two easy Soldiers. Enter skips a lesson, Esc leaves; a graduation screen sums it up. F8 now goes Free play → Training → the match modes.
- **0.24.1:** Partner picks: 12 characters (no Drone, Scrap Bot or Zombie K9; a saved pick of one of them falls back to Solo). Training plan agreed (Militia Camp map, 2 coaches, 8 fixed lessons). Duo partner reworked: it replays your exact path (tunnels, flying, drops) instead of steering on its own, catches up as fast as it needs to, waits at the edge instead of following you into the void, and attacks more often but lighter (every 1-1.6s, 7-12 hits a kill). Fix: enemies no longer drop through the ground when a spawn point ended up buried by a map's new floors (they rise out of the rock before dropping in).
- **0.24:** Phase 8 step 4: stats and the end-of-match screen. Every match keeps kills, deaths, assists, score (kills ×100 + assists ×50 − deaths ×25), K/D, best streak, damage dealt and taken, longest life, and your typing accuracy and WPM. The end screen has a scoreboard of you, your partner and each enemy type, six awards (MVP, Most Kills, Best K/D, Sharpshooter, Fastest Fingers, Survivor), and your top 5 on this mode and map, saved in the browser.
- **0.23:** Phase 8 step 2: Duo. An AI partner of any character (`` ` `` key or `?partner=`; F-keys open browser tools), in every mode: it walks your path a moment behind you (through tunnels, up and down, in the air), gives you room, watches for enemies instead of staring at you, shoots or strikes the nearest enemy every few seconds (3-5 hits a kill), its kills are its own, enemies ignore it, it can't be typed at, it heals and only a fall can kill it (then it's back beside you). Its kills show on the result screen.
- **0.22:** Phase 8 step 3b: You vs Enemies. Waves of every enemy type mixed together, a new kind joining most waves, tougher every wave, 3 respawns then game over, an 8s breather between waves, respawns left on screen; all maps but Sky Islands and Space. The result screen shows K/D for wave modes too. Picking up a gun or a throwable now puts it straight in your hand.
- **0.21:** Phase 8 steps 1 and 3a: You vs Military and Zombies. You vs Military: a 10-minute countdown, first to 25 kills, respawns until time is up, Military only; hard from the start and harder every two minutes without telling you (more enemies, tougher types, more HP and damage, faster and sharper; the damage cap rises with it), drops more generous as it climbs. Zombies: waves that grow (more, faster, tougher, new types), a breather between them, one life. Score / wave at the top, a result screen with K/D, R to play again. F8 or `?mode=` picks the mode, and each mode only plays on the maps that fit it. Fix: bots keep their low-gravity tuning when they respawn.
- **0.20:** Graveyard: sloping tunnels from both ends of the crypt up to the surface (no dead ends). Hell: the lavafall pours into a lava pool on the lower floor (it no longer runs through the ground). Desert: the gap by the mesa widened to 4 tiles. Lower floors to fight on under Forest, Hell and Desert (rolling ground, a few gaps to the void), wider waterline floors in Glacier, more islands in Sky Islands and asteroids in Space, a third of airdrops reach the lower levels; no war props on Glacier's frozen lake (you can see the ice crack). Forest: a tunnel under the waterfall lake, its bed now stone instead of yellow sand. Desert: the temple's way in and out are 6 tiles wide. Sky Islands: wind gusts are rare (every 50-80s). Hell: the lavafall is harmless (it only pushes you down), and after lava or a geyser you keep burning only 1.5s. War-zone pass on every map: distant smoke and flashes, craters, sandbags, barbed wire, hedgehogs, supply crates, helmet crosses, burnt trees, wrecks (helicopters, trucks, an airship, a crashed ship), posters, bullet scars, the signal tower in Space. Darker, moodier skies (Forest and Sky Islands misty and overcast, Glacier and Desert muted). Catacombs: wall sconces and skull niches. Every smoke, gas, mist and glow effect is a soft formless wisp now, not a circle; war props are see-through.
- **0.19:** Phase 7 done: the last four maps, each with three thick levels and room to fly. Monastery: halls, a courtyard and terraces on a mountain over the clouds; rockfalls with a warning, bamboo groves to hide in (they rustle). Wastelands: no void, an overpass, a street of wrecks and a sewer; toxic puddles and radiation zones. Sky Islands: floating islands, low gravity, gusts of wind that push everyone. Space: very low gravity, asteroids, a moon base, meteor showers with a red warning ring. Gravity tuning: jetpack, falls, knockback, throws, aim preview and all effects follow each map's gravity. Liquids: toxic sludge and quicksand react to grenades, blasts, molotovs, bullets and items. Radiation is a drifting gas cloud now. No more typing for map objects: icicles drop on their own, the Catacombs levers are gone. Navigation pass on every map (pass-through supports, no square cover blocks, more shortcuts, fewer dead ends). Monastery rebuilt with no stairs: three temple enclosures (Nbozi's temple, the scripture hall, the gong hall), roof hatches, courtyard openings down to the cloisters, a stupa. Wastelands: pillars you walk past, no road signs. Graveyard: a walkable floor with fewer graves, a watch tower, nothing floating, hollow graves, breakable coffins (cover, sometimes a health pack), see-through shadow graves vs solid stone ones, hands on an interval, a bell that rings when it senses movement; the bell tower's walls no longer block you. New sounds: geiger clicks, bamboo rustle, pebbles. Last polish: clean pagoda roofs (solid but drawn), a dark ice cave under Glacier's sheets, every opening wide enough for two players, cars and the tank drawn as real shapes, walk-through things drawn see-through, gas can't hurt machines.
- **0.18:** Phase 7 part 3: Catacombs and Graveyard, both with no void. Catacombs: enclosed, everything built of rock pieces on a black background, three levels of tunnels, coffins, ossuaries and a flooded crypt; boulders roll down the ramps (hurt and throw you, no instant kill) and a lever's word sends one early onto enemies. Graveyard: night, a hill of tombstones that block bullets, a chapel and bell tower (type the bell's word to daze enemies), open graves into a crypt, fog, bats, lanterns; hands burst out of the ground and grab whoever stands on the graves. Crates drop inside tunnels on enclosed maps.
- **0.17:** Glacier now floats on an endless icy sea instead of the void (swim in it, sink too deep and you're gone), with a sea cave, a grotto, floes, igloos you can hide in (they thaw you out), penguins, far icebergs and whales. The frozen lake is solid ice with thin spots that trap anyone, bots too, and explosions smash thin ice. Desert: quicksand fixed (the jetpack or a jump gets you out now), a shallower pit, a camel caravan on the far dunes instead of vultures, dust devils that toss you about, scorpions, heat shimmer, tumbleweeds that look like tumbleweeds. Wildlife moves naturally (no jitter: penguins waddle and belly-slide, scorpions scuttle and raise their tails) and dies in blasts.
- **0.16:** Phase 7 part 2: Glacier and Desert, each with its own layout, rules and advantage. Glacier: an icicle cave, a frozen lake of thin ice over freezing water, a slippery glacier with crevasses, northern lights and snow; ice makes you slide, thin ice cracks and breaks under you, and typing the word on an icicle drops it on whoever is below. Desert: dunes with quicksand, a mesa with an arch, an oasis, a buried temple with a pillared chamber, vultures and tumbleweeds; quicksand pulls you under, cacti prick, and sandstorms roll through so nobody sees far. Hell tweaks: cryo no longer affects lava, cryo on water now makes a rough-cut iceberg, darker white smoke. Bots no longer drop in inside ragged rock.
- **0.15:** Phase 7 (Maps) part 1: Forest and Hell. Two tall maps with their own layouts, rules, hazards and advantages: air above, openings to drop through and a whole fight zone under the map. Forest: cave tunnel, waterfall and lake, treehouse, boulders, pond, root caverns, birds, fish, leaves and fireflies; water slows you, hides you fully under and drowns you slowly; bushes hide you. Hell: volcano with a lava crater and tunnel, lava pit, hot spring, lava fall into a lava sea, fire geysers, heat vents that refuel you. Hazards wear you down instead of killing fast (lava now melts you like drowning, a bit faster). Liquids change combat: muffled underwater blasts with water columns, water shielding you from blasts and bullets, grenades sinking or cooking off, molotovs steaming, splashes for everything that falls in, Jet Boost floats you, Cryo freezes water into ice you can stand on (or crusts lava), EMP shocks the water. Bullet chips and blast chunks off walls. Combat Axe now looks like an axe, sticks in the body and makes it bleed. Code-drawn tiles with rounded edges and rocks. Bots try another way when stuck. Map select (F6 or `?map=`). Test dummies removed from the new maps.
- **0.14:** Phase 6 (Effects) done. Blood, splats and body pieces by what each enemy is made of, with a gore toggle (F2). Explosions rebuilt from fire, smoke, sparks, debris and scorch, and each tactical has its own look. New Gas Grenade (choking, bleeding, machines immune). Smoke rework: a drifting cloud only the thrower's side sees through, with enemies shown as night-vision outlines and green words. Blasts now reach behind walls at 55%. Every sound made in code with Web Audio: guns by family, bangs with echo, crackling fire, saw grinding, hissing clouds, gasping, death cries per enemy class, metal scrap for machines, void falls echoing away; sound toggle (F4). Finishing touches: gun in your hand, hit-stop on kills, screen kick, muzzle smoke, brass casings. Auto pickup for health, Jet Boost, armor and your throwables. Spawn loadout reshuffles every spawn (assault + sniper/marksman + melee).
- **0.13:** Phase 5.5 (Arsenal II) done. Four player-only specials: Saw Gun, Nail Gun, Laser Gun, Flamethrower. Nine throwables: frag, sticky grenade (also a trip mine anyone can set off), molotov, combat axe, smoke, flashbang, concussion, EMP and cryo, with chain reactions. A shared status system: burning, pinned, blinded, dazed, shocked, frozen. Two throwable slots (Tab or wheel) and mouse aiming (hold left click, release to throw). Jet Boost (floating), Riot Shield, Health Pack and Armor Vest that soaks hits realistically. Crates now offer 6 guns (take 2); loose supply drops come in two lanes (throwables, items) with a guaranteed special every few minutes and caps against litter. Random melee at every spawn (all 40 damage), LMG belts with reloads, shotgun pellet cones. Military throw frags only and are the only enemies that drop gear.
- **0.12:** Phase 5 (Enemies) done. 15 enemy characters in 5 families (Military, Undead, Machines, Sci-fi, Animals) whose type sets looks, behavior, speed and HP. Bots move with your physics through a virtual controller, with jetpack, walker, leaper and flyer movement, and stay out of the void. They hunt you, keep their range, and shoot back with real bullets that can miss, at a typist's pace and with softer damage. Military characters loot, swap guns and throw grenades; others keep the weapon they spawn with. Scrap Bots explode, the Zombie K9 bites and backs off. Up to 4 enemies at once (2 main, 1 machine, 1 animal) with a rotating family. Playable under pressure: attack turns, hit flinch and health regen. Modes list updated (3 offline, 10 online).
- **0.11:** Phase 4.5 (Arsenal I) done. 29 guns in 7 families plus 3 launchers and 7 melee weapons, using the names Victor chose. Each weapon picks its word list (short, medium, long, extraLong). Ammo per gun with no reloads; an empty gun is thrown away and the same gun refills. Melee slot M with reach and knockback (key 4). LMGs need two words per burst. Launchers: SMRS rocket, Thumper shell, War Machine bombs. Bullets now fly with a muzzle flash and still always hit, with bursts by gun family and one counting damage number. Placeholder icons on crates, drops, the pickup panel and the HUD. Frag grenades fall as supply drops instead of coming in crates.
- **0.10:** Phase 4 done. Parachute airdrop crates that sway, land, stack and tip off edges. Solid collisions between characters, crates and grenades. Pickup panel (1 / 2 swap a gun slot, 3 takes throwables). Death drops with a 60s timeout; respawn with the default loadout. Arsenal plan added (phases 4.5 and 5.5).
- **0.9:** Plan book restored (sections 4 to 18 were accidentally cut in 0.8). Guns stay hitscan and always hit; per-gun range falloff (pistol and assault rifle weaken with distance, sniper doesn't). Grenade blasts knock survivors back with a short stagger. Status, structure and roadmap updated.
- **0.8:** Phase 2 done: target dummies with HP bars, unique-first-letter words, lock-on, word chains, typos jam the gun, line of sight and word refresh. Phase 3 started: two gun slots with Shift switching, damage and word length per gun, player HP, grenades (hold Space to charge, Up/Down to aim) with falloff, wall blocking and self-damage.
- **0.7:** Phase 1 done. Running, gravity, jetpack with fuel bar, diagonals, Down to descend. Typing state: lowercase letters stop you, slow fall mid-air, fresh arrow press resumes, buffer saved. Visible void with fall death and drop-in respawn (`VoidSystem`). Test map rebuilt in Tiled with an in-house placeholder tileset; Boot scene loads maps.
- **0.6:** Phase 0 done: Phaser 3 + Vite, Boot and Game scenes, live on GitHub Pages with auto-deploy. Art direction section. Art pass phase (9.5). Phase 1 steps 1–2: test map config, player walking, gravity, camera follow, jetpack with fuel bar, diagonals, Down to descend. Added `src/ui/` and `src/data/player.js`. Positioning: influenced by Mini Militia, not in its style.
- **0.5:** Word refresh timer, word lock, unique first letters, per-player words in multiplayer; placeholder-art-first approach.
- **0.4:** Gravity always on; slow fall while typing in mid-air replaces hovering.
- **0.3:** Audience set to everyone: word difficulty setting, family-friendly defaults, gore toggle levels.
- **0.2:** Controls (move or type), combat, HP and word chains, line of sight, loadout, airdrops, enemy types, maps with hazards and advantages, open/enclosed maps, fall kill credit, scoring, modes, guest play, currency plan.
- **0.1:** First draft.
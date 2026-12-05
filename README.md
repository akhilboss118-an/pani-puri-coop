# v24 - Trees, roads and park scenery
- Trees now have visible branching trunks, fuller mixed-height canopies, occasional warm blossoms and a gentle canopy-only breeze. The same painted, low-poly look is retained.
- Both outer roads have fine surface wear, shoulder bands, reflective studs, drainage grates, utility covers, expansion seams and tactile paving beside crossings. Pavement receives a matching stone-block texture.
- The stall-front paving has warm brick inlays; park paths have sandstone edging, flower troughs and small grass/wildflower clusters. The pond gains low wooden rails while leaving its bridge entrance open.
- These are cosmetic world changes. Stall positions, serving controls, collision boundaries, progression, saves and local co-op server are unchanged. Launch with `./start.sh` (Mac/Linux), `start.bat` (Windows), or `node server.js`, then open the local address shown.
- Main code: tree and foliage materials in `Xy`, `streetUpgrade`, and `parkDetailUpgrade` in `assets/index-sector09.js`.

# v23 - Street scenery upgrade
- Evening look: warm golden-hour sky, light and fog; lamps glow with soft halos and ground light pools and flicker gently.
- Roads: the north highway is now a full tarred road with yellow edge lines, dashed centre line, red/white kerbs, zebra crossings and paved sidewalks; a matching south street was added.
- Electric poles with crossarms, insulators, transformers and sagging wires line both roads and the park edge behind the stall; street lamps with arms line the roads.
- Roadside shop kiosks with lit signs (Chai, Paan, Juice, Sweets...) and parked fruit hand-carts. Back rows of trees were thinned so the street shows through.
- Motion (background only): trees sway (vertex shader), clouds drift, lamps flicker. Gameplay, controls, colliders and stall are unchanged.
- Code: `streetUpgrade` (after `function Xy`) and sky/light constants (`SKY_T`, `Kd`, `bu`, `by`, class `Sy`) in `assets/index-sector09.js`.

# v22 - New primary map (park plaza + highway), no vehicles
- The in-game street scenery is replaced by the new primary map: orange-brick stall plaza with curbs, hedges, flower beds, park with fountain and benches (north), pond with lily pads and wooden bridge (south), an empty highway behind the north park, seating area with umbrella, potted plants, menu board and queue ropes. Bright daytime sky and lighting.
- Old street buildings, wires, bunting, banners, manholes, auto-rickshaw, bicycles and scooters are removed. No vehicles anywhere; the random horn / scooter ambience sounds are removed too (birds and a temple bell remain).
- Gameplay, colliders, stall and customer positions are unchanged. The island level-select map is unchanged.
- Code: `function Xy` (world builder), `bM`, `xM`, sky/light constants in `assets/index-sector09.js`.

# v21.2 - Market: coin-clink on buy, sparkle fanfare plus sparks and "MAXED!" when an item is maxed out; Decor items have a Preview (stall scene, Now / After buying, buy from the preview).

# v21.1 - Market spends this stage's coins too (net of spending is added when the stage ends); round Market button on touch screens.

# v21 - Market (Tab key)
- Press **Tab** in a stage (or on the level map / stage list) to open the Market. Tab or Esc closes it; the game pauses while it is open. Left/Right arrows switch tabs.
- Three tabs: Appliances (Puri Fryer, Pani Dispenser, Puri Trays, Serving Counter), Ingredients (Spiced Filling, Flavoured Pani, Sev & Onion Topping, Bulk Potato & Chana), Decor (Fairy Lights, Green Plants, Painted Banner, Cushioned Stools).
- Items are bought with your level coins (the same coins as the Stall Shop), prices rise per level, buttons grey out when you cannot afford them or the item is maxed. Levels are saved in `pani-puri-levels-v1` (`mk`).
- Effects apply from the next stage you start: auto-fried puris, faster pouring, more starting stock, longer queue, higher plate price, more tips, more patience.
- Code: new `assets/market.js` + `assets/market.css`; small hooks in `assets/levels.js` (search `MK()`); two tags in `index.html`.

# v20 - Level 2: Popular Street Vendor (Stage 2)
Added on top of v19. Level 1 is unchanged. Clear Level 1 Stage 4 to unlock Level 2 on the map.
- 5 new stages: Growing Crowd, Lunch Rush, Festival Day (restock break), Evening Bazaar, Street Star. Customers arrive faster and in groups, longer queue, less patience.
- Stall Shop (from the Level 2 stage list, stage brief and result screens), paid with your coins: Cart (faster pouring), Stove & fryer (auto-fried puris), Water pot and Puri trays (more stock before refilling), Stools (+1 seat) and Benches (+2 seats).
- Free seats at milestones: starter stool, then a stool for clearing Stages 1, 2 and 3 and a bench for Stage 4. More seats = longer queue allowed, more patience and a small plate-price bonus.
- The stall art and 3D stall improve as you buy upgrades. Progress is saved in the same localStorage key (`pani-puri-levels-v1`).
- Dev mode: toggle on the level map (bottom-left) or open `index.html?dev=1` to unlock every stage. Level 3 stays locked (no content yet).
- Code: `assets/levels.js` (search "Level 2"), new `assets/popular-vendor.css`, new images `assets/img/levels/stall-p1..p3.webp`, one tag in `index.html`.

# v19.1 - Stage 2 now shows a "stock is limited now" tip popup (and a note on its brief) after the unlimited Tutorial.

# v19 - Unlimited stock in Level 1 training stage
Level 1 -> Stage 1 (Tutorial, the guided training stage) now has unlimited ingredients and stock: using puris, potato, chana, chutney, mint, tamarind, spices, pani water and serving sets never lowers the count or blocks you. Stall stock counters show ∞ + "Unlimited". Stages 2-4 and everything else are unchanged.
- `assets/levels.js`: `unlimited: true` on stage 1, `economy.use` wrapper active only while that stage runs, `window.__ppUnlimited()`.
- `assets/index-sector09.js`: stock HUD / station labels show ∞ when unlimited. `assets/levels.css`: indicator style.

# v18 - Level & stage icon redesign
Only icons and animations changed; game logic, level data and progression are untouched.
- New chunky pani-puri style icons in `assets/levels.js` (inline SVG) and `assets/level-icons.css` (new file, linked in `index.html`).
- Level pins on the map and stage tiles on the stage list each have three looks: locked (grey + padlock), current (red, floats and pulses softly) and completed (green + check).
- Stars are SVG and fill in one after another with a pop on the stage list and stage brief. Only transform/opacity animate, and `prefers-reduced-motion` turns the idle motion and star pop off.
- Tap/hover feedback: level pins and stage tiles squish and glow on hover and press (`scale` only, so it layers on the idle float). Locked icons only squish.
- Unlock celebration: after a win that unlocks the next stage, the result screen shows its tile with a sparkle burst and bounce plus a chime, and the stage list repeats it once on the new tile.
- Stage list screen (v18.2) restyled to match the Level Complete screen: blurred map backdrop with rays, ribbon title, cream stage card, brown/yellow buttons. Code: `openIntro` in `assets/levels.js`, `.ls-*` rules at the end of `assets/level-icons.css`.
- v18.3: stars get a quick shine sweep as they fill on the stage list and brief. The game is locked to landscape on phones: held upright, a full-screen "Please rotate your phone" screen (`#rotate-lock` in `index.html`, styles in `assets/level-icons.css`) covers everything. Stage list has a compact layout for short landscape screens.
- v18.4: fixed the coin/star chips (the game's flying-coin and Co-op `.chip` CSS leaked into them and stacked/overlapped the numbers), restyled the stage brief to match the stage list and result screens, and added compact layouts for short landscape phones (map, stage list, brief, result).

# v16 - Levels system
Start now opens a **level map** (island map). Level 1 - Small roadside stall is playable; Levels 2 and 3 are shown locked ("Coming soon").
- Level 1 rules: basic cart only, a small starting stock, every plate made by hand (manual cooking stations). No market or upgrades inside levels (B / G / V keys are disabled while playing a stage).
- Four stages, played in order (each unlocks the next): 1 Tutorial (guided, one customer at a time, 3 customers), 2 Basic (two customers at once), 3 Rush Hour (more customers, shorter patience), 4 Preparation Time (mid-stage break: the stall closes and you peel / boil / mash / fry / make chutney to restock, then customers return).
- Each stage has a coin goal. Stars: 1 = goal reached, 2 and 3 = goal reached plus the stage's number of happy customers (plates scored 70%+). Coins and stars show at the top of the map, stage list and result screens.
- Progress (coins, stars, unlocked stages) is saved on the device in localStorage key `pani-puri-levels-v1` and restored on reopening. Your old free-play save is left untouched.
- Pause (Esc) -> "Exit to Level Map" leaves a stage. Simple WebAudio sounds follow the Sound toggle.
- Level Complete screen (v17): animated results screen in `assets/level-complete.css` + `openResult` in `assets/levels.js`, stall art `assets/img/levels/stall-1..4.webp`. Met goals give coin bonuses (+50/+30/+20).
- Code: `assets/levels.js`, `assets/levels.css`, images in `assets/img/levels/`, two tags in `index.html`. Run with `node server.js` or `./start.sh`, then open http://localhost:3000/.

# v15 - Progression & rewards
Adds lasting goals and upgrades on top of v14.2 without touching the serving controls, look or shops. Everything saves in this browser (localStorage key `pani-puri-progression-v1`, plus the existing money/upgrade saves). No accounts, no sync, no real-money purchases.
- **New Rewards tab** in the Market (B): progress summary (earned, milestones, next unlock), next goal with progress bar and reward, two reward upgrade tracks paid with your normal rupee cash, five one-time shop decorations, and the six milestones.
  - Chai-Break Comfort (5 levels, +5% customer patience each, Rs 80-600). Premium Plating (5 levels, +Rs 1 base plate price each, Rs 100-700).
  - Decorations (visual only, appear on the stall): Marigold Garland Rs 70, Fairy Lights Rs 140, Festival Bunting Rs 220, Painted Banner Rs 320, Paper Lanterns Rs 450.
- **Six one-time milestones** (reward paid once, immediately): Serve 3 customers (Rs 30), Buy 1 upgrade (Rs 50), Earn Rs 250 (Rs 60), Serve 20 customers (Rs 100), Buy 3 upgrades (Rs 120), Earn Rs 1,500 (Rs 250). Counted from the moment you start playing v15; any shop upgrade counts.
- **HUD**: one "Next goal" chip (top right) with progress and reward; celebration toast on every purchase and milestone; a Progress block on the day-end summary.
- **Gentle difficulty**: days 1-2 are extra forgiving (+15% patience, slower arrivals). From day 3 patience eases down 4% per day to a floor of -12% by day 9 (never below 0.88x), and arrivals speed up 7% per day to a cap. Upgrades help but are never required.
- Reset all progress (Goals > Save) also clears v15 progress.
- Code: `assets/progression.js`, `assets/progression.css`, a Rewards tab button in `index.html`, and two tiny edits in `assets/index-sector09.js` (export helpers on `window.__pp`, clear v15 save on reset).

# v14.2 - Street shops and ordered prep
- Two new shops on the north pavement: **Aloo Boil Shop** (west of the stall) and **Puri Fry Shop** (east of the stall). Walk there and press E to use the boiling / frying station; the kitchen can no longer be opened from anywhere. Chutney is still made at your stall.
- Morning prep is now strictly in order: Peel potatoes -> Boil potatoes (Aloo Boil Shop) -> Mash potato & chickpeas -> Fry puris (Puri Fry Shop) -> Pani water & chutney -> Wipe counter. Only the next step has a glowing marker; later steps are greyed out. Trying a step early shows a calm hint in the prep panel (top-left), never a popup in the middle.
- Opening a kitchen station no longer triggers the "Game Paused" menu on desktop.
- Changed: assets/index-sector09.js (stall hours + shops), assets/kitchen.js, assets/stable-ui.css. Prep time is now 5 minutes (300 s) because of the extra walking.

# v14.1 - Display & interruption fix
- Morning-prep checklist no longer floats over the middle of the stall (it is docked top-left under the quest card; cause was a CSS transform on its parent).
- Daily Login Reward no longer pops up when you start playing (that also triggered a surprise "Game Paused" screen). Claim it from the "Daily reward waiting!" badge on the main menu.
- Popups, event banner, PERFECT/OOPS banner and plate result card now dock to fixed edge spots instead of the centre of the screen.
- New file: assets/stable-ui.css. Changed: assets/daily-login.js, assets/shift.css, index.html. Gameplay is unchanged.

# v14 - Realistic cooking stations (extends v13 in place)
v13 is a vanilla JS + Three.js game (not React/TypeScript), so v14 extends it in place with add-on files, like earlier versions did. No framework change, and v13 had no FastAPI/MongoDB, so none was added (saves stay in the browser).

## Run
- `node server.js` (or `npm start`), open http://localhost:3000/ . Or `./start.sh` / `start.bat`.
- Engine tests: `npm test` (Node, no dependencies).

## What's new
- Kitchen bar (top right): gas level plus three status chips (Boil, Fry, Chutney). Tap a chip to open that station. During morning prep you can also walk to the glowing spot and press E / Interact.
- One station in focus at a time; the others stay as small chips. The panel docks to the right on landscape and to the bottom on portrait.
- Stations: Boil potatoes (gas cylinder, knob, flame, pot, lid, water, strainer), Fry puris (kadhai, oil, tongs, jhara, draining tray), Tamarind chutney (pot, ladle, stirring).
- Heat model (assets/cook-engine.js, pure and testable): burner Off/Low/Med/High, water/oil temperature, cook progress. Water must boil before potatoes; oil must reach 160C before puris go in. Compressed timings: potatoes about 13 s, puris about 8 s.
- Forgiving failures (never end the run): burnt batch (-Rs10, -4 s), boil-over (-Rs15, -5 s), oil on fire (-Rs20, -4 s), empty cylinder (burners go out, swap for Rs40 / 4 s). Each shows a clear cause, e.g. "Oil too hot". A burnt station is blocked until you clean it.
- Cues: flame size, bubbles, steam, smoke, sizzle/boil/flame sound (follows the Sound toggle).
- Finished food goes to a 3-slot serving tray, drains, then "Send to stall" adds it to stock. Batches keep cooking while the panel is closed, so you can hold batches and keep serving.
- Prep tasks (fry puris, boil potatoes, pani and chutney) are now completed through these stations.
- Edge cases handled in the engine: burner left on (warning), gas out mid-cook, tab hidden / game paused (cooking pauses), rapid taps, burnt item blocking a station, full tray blocks lifting.

## Files added/changed
assets/cook-engine.js, assets/kitchen.js, assets/kitchen.css, tests/cook-engine.test.js, index.html (3 tags), package.json (test script).

# v11 - Juice pack
- Every served plate now feels better: screen shake (small on 4 stars, big on 5), gold flash + sparkle burst + PERFECT! banner on 5 stars, red flash + OOPS!/MEH on bad plates, floating +Rs and TIP pops, customer reaction emoji, and a short rising chime (respects the Sound toggle).
- Combo counter on the right: consecutive 4-5 star plates build a streak (fire icons at x3/x5/x8), a 1-2 star plate breaks it, best combo is saved in the browser (`pp-best-combo`).
- Cosmetic only: no balance, save or co-op changes. Code: `assets/juice.js`, `assets/juice.css` (hooks `ui.showResult`).

# v10 - Stall hours
- Open/Close board beside the stall (west side): green OPEN or red CLOSED, with a light on top.
- Working hours are 3 PM - 8 PM. Before that (9 AM - 3 PM game time, about 4 real minutes) the stall is CLOSED, no customers come, and you do prep work: peel potatoes (peeling table), fry puris, boil and mash potato/chickpeas, prepare pani water and chutney, wipe counter and set leaf plates. Each task adds stock for the afternoon.
- A clock + status pill sits at the top of the screen. After all prep is done you can skip to 3 PM. At 8 PM the day ends as before.
- Code: end of the main bundle ("STALL HOURS"), assets/shift.css.

# v9
- Random funny tip under the loading bar (`assets/loading.js`).
- Intro can be skipped by tap/key on repeat visits (`assets/intro.js`, flag `littleHeartsIntroSeen` in localStorage).
- Synthesized street-market ambience during loading (no audio files; browsers start it after the first tap/key).

# Loading screen (v8)
- Generated stall background (`assets/img/loading-bg.jpg`) plus a pani-puri animation: three puris get filled with green pani drops while the bar loads. Code: `assets/loading.css`, markup in `index.html`.

# Intro splash (v7)
- On launch a "A LITTLE HEARTS PRODUCTION" splash plays for ~6 s: the heart-shaped Little Hearts logo zooms in, the title fades in, then "Developed by AkhilBoss" is typed out and everything fades into the game.
- Code: `assets/intro.js`, `assets/intro.css`, `assets/img/little-hearts-logo.png`, markup at the top of `index.html` body.

# Daily login rewards
- On entering the game each day a "Daily Login Reward" window appears with a 7-day cycle: Rs 50, 75, 100, 150, 200, 300, 500. Claim it to add the cash to your balance. Logging in on consecutive days continues the streak; missing a day resets it to day 1. State is saved in the browser (`pani-puri-daily-login-v1`). Code: `assets/daily-login.js`, `assets/daily-login.css`.

# Pani Puri Simulator (offline copy) - v4 NPC update
## New NPC character and customer tastes
- A second customer character (`models/npc_2.glb`, Walking / Breathing Idle / Eating animations converted from the supplied npc_2 FBX files) now appears alongside `npc_1.glb`.
- Every customer type has its own look (model) and its own taste:
  - Mint maniac (level 2, npc_2): only mint pani / Mint Cooler.
  - Fitness fan (level 3, npc_1): small orders, mint or classic pani, no chutney.
  - Chaat queen (level 5, npc_2): loaded extra-spicy / Tangy Chaat puris with extra chutney.
  - Existing types keep their tastes (Spicy lover = extra spicy, Sweet lover / Neighbourhood aunty = sweet pani + extra chutney, Student, Office worker, Tourist, Food critic, Celebrity, VIP...) and are now tied to a character model; Regular and Family customers pick a random model.
- Code: `assets/index-sector09.js` (search "loadNpcModel", "mintfan", "fitness", "chaatqueen").

# Pani Puri Simulator (offline copy) - Sector 09
## Upgrade Shop update (spend your money on a growing stall)
Open the shop with B (or the Market button), then the **Stall upgrades** tab. Upgrades are grouped, every tier costs more than the last, and anything you cannot afford yet (or whose business level is too low) is shown as locked with what it needs.
- **Kitchen automation** (3 tiers each): Automated potato peeler (+1 free potato portion every 28/18/10 s, and restock-trip peeling 35/60/80% faster), Masher machine (20/40/60% of potato and chickpea scoops cost nothing), Auto puri fryer (+1 fresh puri every 16/10/6 s), Auto pani dispenser (pour 15/30/45% faster, 20/40/60% of pani ingredients free). The machines appear on the "Auto Kitchen" row west of your stall (animated, they look better at each tier).
- **Staff helpers** (3 tiers): Cashier helper collects the cash tray every 20/10/5 s; Serving helper serves a customer who has waited 45/30/18 s (about 3/4/5 stars) using a serving set and puris from your stock. Helpers stand near the stall; better tiers change their uniform.
- **Stall look & comfort**: new Better signboard (painted board, neon sign, bulbs: +6% customers and +4% patience per tier) joins lighting, seating, counter, appearance, fan, QR board and loudspeaker.
- Money and upgrades are saved in the browser (localStorage) as before; Goals/Save tab (G) has Reset all progress.
- Changes live in `assets/index-sector09.js` (search "UPGRADE SHOP v2") and `assets/upgrade-shop.css`.

## Neat queue & compact ratings update
- Each of the four benches has two separate seats. When all eight seats are taken, up to three more guests form a short standing line; later arrivals wait off-screen and join as soon as a place opens.
- A served order now shows its stars and customer's reaction in a small, non-blocking notification. It clears itself after roughly four seconds while gameplay continues.
- The complete solo game and local co-op server remain included. Run `node server.js` in this folder to play locally or with friends on the same network.

## Waiting customers update
- Four customers start seated on benches beside the stall while one customer steps up to order. New arrivals fill empty seats as the game continues.
- Only the person at the counter may order. When their plate is handed over, the next waiting customer stands up and takes their turn automatically.
- In co-op, ready customers are visible on the benches and the next player walks to the stall automatically after the previous plate is served. Eating and choosing a future puri no longer block the next turn.
- Run `node server.js` in this folder, then open `http://localhost:3000/`. No internet or extra packages are needed. Friends on your Wi-Fi can open the network address shown by the server.

## Carry and serve update
- Build the customer's full order on the serving plate. Aim at the finished plate and press E (or tap Interact) to pick it up.
- The plate remains visible in your hands. Walk around the stall to the customer outside, get close and press E (or tap Interact) to hand it over. Payment, feedback and the next turn happen only after the handoff.
- Press Q while carrying to put the plate back on the counter. In co-op, the waiting customer sees when the vendor is bringing the plate outside.
- The gameplay HUD keeps the current order and next step compact; the rest of the game and its offline co-op server are included in this folder.

## Cel-evening menu refresh
- The main menu keeps the original street-stall art and logo, with cleaner anime-inspired ink shading, clearer solo/co-op actions, and neatly grouped settings, sound, and music controls.
- Settings, co-op room screens, pause, and nearby business panels have a matching visual treatment. Game mechanics and the original local co-op server are unchanged.
- Run `npm start` or `node server.js`, then open `http://localhost:3000/`. To play co-op, everyone opens the same server address.

Browsers block ES modules from file://, so serve the folder over HTTP:
    python3 -m http.server 3000      (then open http://localhost:3000/index.html)
or double-click start.bat / run ./start.sh.
No internet needed. Graphics are procedural (Three.js, bundled in assets/), audio is synthesized with WebAudio.
models/manifest.json lists optional .glb models (currently empty in the original).

## Sector 07 additions
- Serving result card: order completed/failed, money earned, tip/bonus, reduced pay, customer happiness, 1-5 rating, quality, accuracy, quantity, service time, mistakes.
- Coin payment animation (to cash tray on serve, to Earnings on collect).
- Daily stats panel (press N, or the Stats button on touch): customers served, orders completed, failed orders, earnings, tips, average satisfaction, total revenue.

## Audio
Background street ambience and random horns/bells removed. Payments play a cash-drawer + coin clinks; tips add a chime.

## Music and day cycle
- Soft background tune is OFF by default. Toggle with the "Music" button on the start screen or key K (saved in the browser).
- A game day lasts 6 minutes of active play. At the end a Day-End Summary shows earnings, tips, best plate, orders and satisfaction; "Start Day N" begins the next day.

## Sector 08 - Inventory and business management
- Open the management screen with B (or the Market button on touch). Tabs: Market & stock, Stall upgrades, Business report. It is also reachable from the Day-End summary ("Restock & upgrade").
- Inventory (9 items): puris, potatoes, chickpeas, mint, tamarind, spices, chutney, drinking water, disposable serving materials. Prices are shown per pack and per unit. Buy 1 pack, 3 packs or fill to capacity. You can also buy a pack from the matching container at the stall (empty hands).
- Usage: 1 serving set per plate, 1 puri per puri, masala/chickpeas/chutney per scoop. Each pani pour uses water + a flavour: spicy = 1 water + 1 spices, mint = 1 water + 1 mint, sweet = 1 water + 1 tamarind, extra spicy = 1 water + 2 spices. When something runs out, that step is blocked ("Out of ... buy more"). Low stock shows popups, a red warning in the stock panel, and LOW/OUT tags in the market.
- Economy: cash balance (collect customer money from the cash tray first), daily sales, ingredient expenses, profit, upgrade spending, business report with history and lifetime totals. Everything is saved in the browser (localStorage). New game starts with Rs 300 and a starter stock.
- Upgrades (3 levels each): Better ingredient containers (capacity of masala/chickpeas/chutney, metal bowls), Larger puri storage (capacity, spare crates), Improved pani containers (capacity of water/mint/tamarind/spices, metal pots), Better lighting (+10% arrivals per level, brighter lamps), Bigger serving counter (+1 queue slot, +15 serving sets, wider counter), Additional customer seating (+1 seat table, +8% patience), Improved stall appearance (+Rs 2 per plate, plants, banner, gold trim, bunting). The earlier Handcart > Bigger Stall > Grand Stall expansion is kept.

## Sector 09 - Game progression and expandable street
Press G for goals/progress, V for the street map. Everything saves automatically in the browser (localStorage, keys `pani-puri-sim-save-v1` and `pani-puri-sim-progress-v1`); the Save tab can export/import a backup file or reset.
- Business level (1-10) comes from total money earned AND reputation. Level gates stall expansions, upgrade tiers, recipes, customer types, decorations, working space and street areas.
- Progress tracking: business level, reputation, total money earned, customers served, areas unlocked, upgrades purchased (plus days, 5-star plates, events, VIPs).
- 16 long-term goals with cash rewards, ending with "Pani Puri Emperor".
- Modular street: the original street gains 5 areas that attach to its ends. West: Main Market Street then Busy Shopping Area. East: Residential Street, Food Court Area, then the Larger Food Shop (a walk-in shop). Each is bought with cash once the level (and previous area) is met. Areas change footfall, plate price, tips, patience, queue size, ingredient prices, storage and which customer types visit. A barrier at the road end shows what is locked. Use the Street map to travel; the stall pauses while you are far away. Each area has a flyer board (press E near it, once per day) for reputation and a footfall boost.
- New equipment (QR payment board, cooling fan, loudspeaker), 6 new recipes (they appear in orders and pay extra per puri), 7 new customer types, 9 decorations (charm raises patience/reputation), working space (prep shelf, assistant who auto-collects cash, back-room kitchen that auto-restocks).
- Random events: customer rush, evening crowd (dusk lighting), rain (rain particles, darker sky, rain sound), ingredient shortage (one ingredient doubles in price), special VIP customer, festival day (street decorations, more customers, better pay).

## Customer NPC update
Customers now use the npc_1 character (models/npc_1.glb): they walk up to the thela, stand in front facing it (idle anim) and say a greeting + "Panipuri do!" before showing their order bubble. Customers queue one at a time; after being served they play the eating animation, then walk away and the next customer steps up.

## How to open
The game must be served over http (it will NOT work by double-clicking index.html).
- Windows: double-click start.bat (no Python needed, uses built-in PowerShell). Browser opens automatically.
- Mac/Linux: run ./start.sh
Then use http://localhost:3000/index.html in Chrome/Edge/Firefox.

## npm start
Just run `npm start` (it runs `npx serve . -l 3000`; internet is needed once so npx can fetch `serve`). The game always uses port 3000: http://localhost:3000/index.html

## One customer at a time
Only one customer is on the street at a time. The next one walks up (walking in from the east end of the street) only after the previous customer has been served and started walking away. The same rule applies to VIP customers.

Customers stand on the road side of the stall (z=-1.7), directly opposite your working side (where the bowls, cash tray and bin are). They face the stall, eat at seats on that same side, then walk away to the WEST (the opposite side from where they arrived).

The thela's solid back wall (teal panel, trim bars and shelf) was removed so you can see the customer across the counter from your working side.

The hanging menu board was removed from the canopy, and customer speech bubbles / patience bars / emotes now always draw on top so nothing hides them.

The glass puri case was lowered (about half height) and the side lantern strings shortened so they no longer block the view across the counter.

## Clean UI update
- New `assets/ui-clean.css` + `assets/ui-clean.js` (loaded from index.html) restyle the HUD; the game code is untouched.
- On screen now: level + current goal (top-left), customer card (top-center), cash + gear menu (top-right), "what to do now" (bottom-left), controls legend (bottom-right, PC only).
- Stock, stats, tickets, event chips and key-hint lines are hidden. Market / Goals / Map / Daily stats / Pause live in the gear menu (still on B, G, V, N, Esc on PC).
- A low-stock warning pill still appears when an ingredient runs low.
- Mobile: joystick + round hand (interact) button + bin button when carrying a puri; all other buttons moved into the gear menu.
- Main menu and pause menu share one clean card; pause shows "Game Paused".

## Clean UI redesign (reference layout)
- `assets/ui-clean.css` + `assets/ui-clean.js` rebuild the interface: location card + Main Quest, top-centre "Press E to interact", floating object label, coins/stars/settings, mascot message, controls cheat-sheet, new main menu, pause menu (Resume/Settings/Controls/Main Menu/Quit Game) and mobile landscape controls. Game code is untouched; widgets read the game's live data.
- The game has no run mechanic, so mobile shows Interact (hand) and the Bin button instead of Run.

## Clean UI v3 (decluttered play HUD)
- One compact order panel (bottom-left on PC, top-centre on touch): customer type, queue, items needed, plate progress, patience, current step and a low-stock chip. The old customer card, bottom order bar, stock panel and "Press E" bar are hidden.
- "Puri storage container / STEP n" popup is now a small tag beside the crosshair (short action + key hint, only when near an object).
- Customer speech bubble and patience meter shrunk, semi-transparent and raised above the customer (index-sector09.js, Customer constructor).
- Controls cheat-sheet is hidden by default: shown for ~9 s when play starts, toggled with H, or via gear menu > Controls / pause menu > Controls.
- Level chip moved into the Main Quest card; sector card removed from the HUD.

## Local + network (test on your phone)
start.bat / ./start.sh / `npm start` all run `npx serve . -l tcp://0.0.0.0:3000`, so the game is available at
- this PC:  http://localhost:3000/index.html
- phone on the same Wi-Fi: the "Network" URL that serve prints (e.g. http://192.168.1.23:3000/index.html)
The browser no longer opens automatically. serve.ps1 (PowerShell, localhost only) is kept as an offline fallback but is no longer used by start.bat. Allow Node.js through the firewall if the phone cannot connect.

## Mobile performance
- Phones/tablets: antialiasing on, pixel ratio up to 1.75 (adaptive scaler never drops below 1.0, so no blur), cheaper PCF shadows refreshed every other frame, no backdrop-filter blur on HUD panels.

## Graphics quality
Settings (main menu or pause menu) > Graphics: Low / Medium / High. Saved in localStorage (`pani-quality`); "Apply & restart" reloads the game (progress is saved). Defaults: Medium on phones, High on desktop.
- Low: pixel ratio 1, no antialiasing, 512 shadow map. Medium: up to 1.75x, antialiasing, 1024 shadows. High: up to 2x, soft shadows every frame (2048 on desktop).

## Exit direction fix
Customers arrive from the east end of the street and, after finishing the order, now leave toward the west along a separate lane (z=-0.5), so leaving customers never cross arriving ones. Change is in `assets/index-sector09.js`, `leave()` route.

## Settings / Pause fix
- Touch: tapping the gear icon, quick menu (Pause, Goals, Map...) and Main Quest card now works (touch handler no longer swallows taps).
- Desktop: while playing, the mouse is locked, so press Esc or P to open the Pause menu (Resume / Settings / Controls). The gear icon works whenever the cursor is free and shows an 'Esc or P' hint.

## AAA main menu
- New `assets/menu-aaa.css` + `assets/menu-aaa.js` (+ `assets/img/logo.webp`, `assets/img/leaves.webp`): glossy title logo, "Serve - Manage - Grow" subtitle, tagline plaque, big animated Start Exploring button, 2x2 Settings / Sound / Music / Quit Game pills, festive string lights, floating sparkles and petals, leaf corner, cinematic intro, hover/click sounds (follow the Sound toggle). Pause menu unchanged.

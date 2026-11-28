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

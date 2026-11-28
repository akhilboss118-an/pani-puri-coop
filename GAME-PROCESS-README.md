# Pani Puri Simulator — Complete Game Process & Co-op Guide

**Live Game & Co-op Server:** https://pani-puri-coop.onrender.com  
**GitHub Repository:** https://github.com/akhilboss118-an/pani-puri-coop

---

## 1. Overview
**Pani Puri Simulator** is a 3D street-food stall simulation built with Three.js (client) and a zero-dependency Node.js HTTP + WebSocket server (`server.js`). Players can run the stall solo or play **online co-op** from anywhere via Render, where one player runs the stall as the **Vendor** and friends join as **Customers** in a turn-by-turn queue.

---

## 2. Launch & Daily Flow
1. **Intro Splash (`assets/intro.js`):** Plays the *"A Little Hearts Production"* / *"Developed by AkhilBoss"* intro (~6s; skippable on repeat visits via tap/key).
2. **Loading Screen (`assets/loading.js`):** Animated 3-puri filling loader with street-market ambience and rotating tips.
3. **Daily Login Reward (`assets/daily-login.js`):** 7-day consecutive reward cycle (`₹50`, `₹75`, `₹100`, `₹150`, `₹200`, `₹300`, `₹500`) saved in `localStorage`.
4. **Main Menu:** Choose **Start Exploring** (Solo), **Play Co-op with Friends**, or toggle **Sound / Music**.

---

## 3. Daily Shift Cycle (Stall Hours — v10)
Each in-game day follows two phases tracked by the top clock & Open/Close board:
- **Morning Prep (9:00 AM – 3:00 PM game time, ~4 real minutes):**
  - Stall sign is **CLOSED**; no customers arrive.
  - Complete prep tasks to build afternoon stock: peel potatoes, fry puris, boil & mash potato/chickpeas, prepare pani water and chutney, wipe the counter, and set leaf plates.
  - Once prep is done, you can skip straight to **3:00 PM**.
- **Service Hours (3:00 PM – 8:00 PM):**
  - Stall sign flips to **OPEN**.
  - Customers walk in from the street, sit on the 4 benches (8 seats + up to 3 standing in queue), and step up to the counter one at a time.
- **Day-End Summary (8:00 PM):**
  - Displays daily earnings, tips, best plate, orders completed, and average customer satisfaction, with a button to **Restock & Upgrade** or **Start Next Day**.

---

## 4. Core Gameplay & Controls
| Key / Input | Action |
| :--- | :--- |
| `W` `A` `S` `D` | Move around the stall & street |
| `Mouse` | Look around (click canvas to lock pointer; `Esc` to release) |
| `E` (tap) | Interact (pick up puri/plate, add masala/chickpeas/chutney, serve customer, collect cash tray) |
| `E` (hold) | Pour selected pani into the puri |
| `1` – `4` | Select pani flavour (`1` Classic Spicy, `2` Mint Cooler, `3` Sweet Tamarind, `4` Extra Spicy) |
| `Q` | Throw away puri in hand / put carried plate back on counter |
| `B` | Open Market, Stock & Stall Upgrades |
| `G` | Open Goals, Progress & Save/Export |
| `V` | Open Street Map & Travel |
| `N` | Open Daily Stats |
| `K` / `M` | Toggle Music / Sound |

### Serving Loop (Step-by-Step)
1. **Customer Orders:** The customer at the counter requests specific puris, flavour (`Classic Spicy`, `Mint Cooler`, `Sweet Tamarind`, `Extra Spicy`), spice/extras, and notes.
2. **Build the Plate:** Assemble puris on the leaf plate with potato/chickpea masala, optional chutney, and pour the matching pani (`1`–`4`, hold `E`).
3. **Carry & Serve:** Aim at the finished plate and press `E` to pick it up, walk to the customer outside the counter, and press `E` to hand it over.
4. **Payment & Rating:** Customer eats, leaves a 1–5 star rating + reaction, and drops cash + tips into the cash tray (collect it with `E` or automate with the Cashier helper).

---

## 5. Business, Upgrades & Street Expansion
- **Market & Inventory (`B`):** Manage 9 ingredients (puris, potatoes, chickpeas, mint, tamarind, spices, chutney, water, serving sets).
- **Stall Upgrades (`B` → Stall Upgrades):**
  - **Kitchen Automation (3 tiers each):** Auto potato peeler, masher machine, auto puri fryer, auto pani dispenser.
  - **Staff Helpers (3 tiers):** Cashier helper (auto-collects tray) and Serving helper.
  - **Stall Look & Comfort:** Signboards, lighting, seating, bigger counter, cooling fan, QR board, loudspeaker.
- **Expandable Street (`V`):** Unlock 5 connected areas (*Main Market Street*, *Busy Shopping Area*, *Residential Street*, *Food Court Area*, *Larger Food Shop*) as your Business Level (1–10) and reputation grow.
- **Random Events & Goals (`G`):** Customer rush, evening crowd, rain, ingredient shortages, VIP visits, festival days, and 16 long-term goals up to *Pani Puri Emperor*.

---

## 6. Online Co-op Mode (Turn-by-Turn Queue)
1. Players anywhere in the world open **https://pani-puri-coop.onrender.com** and click **Play Co-op with Friends**.
2. One player enters their name, clicks **Create a room**, and shares the **6-character room code** (or **Copy invite link**).
3. Friends join the room and every player picks a role: **1 Vendor** and **1+ Customers**.
4. Host clicks **Start the game**.
5. **Turn-Based Queue Loop:**
   - Ready customers appear seated on the benches.
   - Customers take turns stepping up to the counter and ordering **one puri at a time** (flavour + extras/note).
   - The Vendor builds and serves the plate; once handed over, the customer eats and can either order another puri (up to 6) or finish, while the next customer in the queue steps up automatically.

---

## 7. Local Development & Render Deployment
- **Run Locally:**
  - `npm start` or `node server.js` (or `start.bat` on Windows / `./start.sh` on Mac/Linux), then open `http://localhost:3000/`.
- **Render Deployment:**
  - Configured via `render.yaml` (`runtime: node`, `startCommand: npm start`, `healthCheckPath: /api/coop/health`).
  - `server.js` serves both static game files and the RFC 6455 WebSocket co-op server at `/api/coop/ws` (`wss://` in production).
  - `assets/coop.js` uses a 30-second WebSocket connection timeout to handle Render free-tier cold starts smoothly.

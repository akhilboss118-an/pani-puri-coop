/* v20: Level 2 "Popular Street Vendor" (more customers, equipment + seating shop) added on top of v19. */
/* v16 Levels system: Start -> level map -> Level 1 (4 stages). Add-on layer over the existing game; progress saved in localStorage "pani-puri-levels-v1". */
(function () {
  "use strict";
  const KEY = "pani-puri-levels-v1";
  const $ = (id) => document.getElementById(id);
  const G = () => window.__game;
  const PP = () => window.__pp;

  const STAGES = [
    {
      id: 1, name: "Tutorial", tag: "Learn the steps", goal: 25, duration: 300, total: 3, maxQueue: 1, maxPuris: 2, unlimited: true,
      types: ["regular"], patience: 2.4, gap: [3, 5], h2: 2, h3: 3, coach: true,
      note: "Guided training: follow the orange arrow and the tips at the top. One customer at a time, 3 customers in all. Ingredients and stock are unlimited here.",
      stock: { puris: 12, potato: 14, chana: 14, chutney: 14, mintLeaves: 8, tamarind: 8, spices: 8, water: 14, serving: 8 },
    },
    {
      id: 2, name: "Basic", tag: "Two customers at once", goal: 80, duration: 200, total: Infinity, maxQueue: 2, maxPuris: 3,
      types: ["regular", "regular", "sweet"], patience: 1.2, gap: [8, 12], h2: 4, h3: 6,
      note: "Two customers can wait at the same time. Serve them before their patience runs out. Tip: stock is limited now, so every plate uses up your supplies.",
      stock: { puris: 22, potato: 14, chana: 14, chutney: 12, mintLeaves: 8, tamarind: 8, spices: 6, water: 16, serving: 8 },
    },
    {
      id: 3, name: "Rush Hour", tag: "More customers, less patience", goal: 110, duration: 180, total: Infinity, maxQueue: 4, maxPuris: 3,
      types: ["regular", "sweet", "impatient"], patience: 0.7, gap: [4, 7], h2: 5, h3: 8,
      note: "Rush hour! Up to 4 customers wait at once and they lose patience fast. Work quickly.",
      stock: { puris: 26, potato: 14, chana: 14, chutney: 12, mintLeaves: 8, tamarind: 8, spices: 6, water: 18, serving: 10 },
    },
    {
      id: 4, name: "Preparation Time", tag: "Break, restock, serve again", goal: 100, duration: 200, total: Infinity, maxQueue: 3, maxPuris: 3,
      types: ["regular", "sweet", "regular", "impatient"], patience: 1.0, gap: [6, 9], h2: 4, h3: 7, breakAt: 90, breakLen: 150,
      note: "Serve for a while with a small stock. Then the stall closes for Preparation Time: peel, boil, mash, fry and make pani and chutney to restock before customers return.",
      stock: { puris: 14, potato: 8, chana: 8, chutney: 8, mintLeaves: 5, tamarind: 5, spices: 4, water: 10, serving: 5 },
    },
    {
      id: 5, lv: 2, n: 1, name: "Growing Crowd", tag: "Word is spreading", goal: 150, duration: 200, total: Infinity, maxQueue: 2, maxPuris: 4,
      types: ["regular", "sweet", "regular", "impatient"], patience: 1.0, arrive: 0.7, group: 0.2, h2: 5, h3: 8,
      note: "Your stall is getting popular. More customers arrive, sometimes in small groups. Spend your earnings in the Stall Shop to serve them faster and seat more of them.",
      stock: { puris: 36, potato: 16, chana: 16, chutney: 14, mintLeaves: 10, tamarind: 10, spices: 8, water: 24, serving: 12 },
    },
    {
      id: 6, lv: 2, n: 2, name: "Lunch Rush", tag: "Bigger groups, longer queue", goal: 210, duration: 210, total: Infinity, maxQueue: 3, maxPuris: 4,
      types: ["regular", "sweet", "regular", "impatient", "sweet"], patience: 0.85, arrive: 0.6, group: 0.3, h2: 6, h3: 9,
      note: "Office crowds at lunch! Groups arrive together and patience wears thinner. More seats let more people wait and eat at once.",
      stock: { puris: 40, potato: 18, chana: 18, chutney: 14, mintLeaves: 10, tamarind: 10, spices: 8, water: 26, serving: 14 },
    },
    {
      id: 7, lv: 2, n: 3, name: "Festival Day", tag: "Rush, then a restock break", goal: 280, duration: 240, total: Infinity, maxQueue: 3, maxPuris: 4,
      types: ["regular", "sweet", "impatient", "impatient", "regular"], patience: 0.8, arrive: 0.55, group: 0.35, h2: 7, h3: 11, breakAt: 110, breakLen: 150,
      note: "Festival crowds fill the street. Halfway through, the stall closes for Preparation Time so you can restock before the second rush.",
      stock: { puris: 28, potato: 12, chana: 12, chutney: 10, mintLeaves: 8, tamarind: 8, spices: 6, water: 18, serving: 10 },
    },
    {
      id: 8, lv: 2, n: 4, name: "Evening Bazaar", tag: "Constant crowds", goal: 340, duration: 230, total: Infinity, maxQueue: 4, maxPuris: 4,
      types: ["regular", "sweet", "impatient", "impatient", "sweet"], patience: 0.75, arrive: 0.5, group: 0.4, h2: 8, h3: 12,
      note: "The bazaar never sleeps. Customers keep coming in big groups and do not wait long. Good equipment makes the difference.",
      stock: { puris: 48, potato: 20, chana: 20, chutney: 16, mintLeaves: 12, tamarind: 12, spices: 10, water: 30, serving: 16 },
    },
    {
      id: 9, lv: 2, n: 5, name: "Street Star", tag: "The whole street queues up", goal: 420, duration: 260, total: Infinity, maxQueue: 4, maxPuris: 4,
      types: ["regular", "sweet", "impatient", "impatient", "regular", "sweet"], patience: 0.7, arrive: 0.45, group: 0.45, h2: 9, h3: 14, breakAt: 120, breakLen: 150,
      note: "Everyone has heard of your pani puri. Survive the biggest crowd, restock during Preparation Time and finish as the street star.",
      stock: { puris: 34, potato: 14, chana: 14, chutney: 12, mintLeaves: 9, tamarind: 9, spices: 7, water: 22, serving: 12 },
    },
  ];
  STAGES.forEach((x) => { if (!x.lv) { x.lv = 1; x.n = x.id; } });
  const LEVEL2 = {
    name: "Popular Street Vendor",
    desc: "Stage 2: your pani puri is the talk of the street. More customers, bigger groups. Spend earnings on better equipment and seating.",
    chips: ["More customers", "Better equipment", "More seating"],
  };
  const LEVEL1 = {
    name: "Small roadside stall",
    desc: "Your first stall: a basic cart, a small set of ingredients and every pani puri made by hand.",
    chips: ["Basic cart only", "Limited ingredients", "Manual cooking"],
  };
  const LV = { 1: LEVEL1, 2: LEVEL2 };
  const stagesOf = (lv) => STAGES.filter((x) => x.lv === lv);
  let curLv = 1;

  /* ---------- progress ---------- */
  const blank = () => ({ v: 1, coins: 0, stars: {}, unlocked: 1, mk: {}, l2: { eq: { cart: 0, stove: 0, pot: 0, trays: 0 }, stool: 0, bench: 0 } });
  let P = blank();
  try {
    const j = JSON.parse(localStorage.getItem(KEY) || "null");
    if (j && j.v === 1) P = Object.assign(blank(), j);
  } catch (e) {}
  P.l2 = Object.assign({ stool: 0, bench: 0 }, P.l2);
  P.l2.eq = Object.assign({ cart: 0, stove: 0, pot: 0, trays: 0 }, P.l2.eq);
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) {} };
  const totalStars = () => Object.values(P.stars).reduce((a, b) => a + (b | 0), 0);
  const starOf = (id) => P.stars[id] | 0;
  let DEV = /[?&]dev(=1|&|$)/.test(location.search) || localStorage.getItem("pani-puri-dev") === "1";
  const stageOpen = (id) => DEV || id <= P.unlocked;
  const lvCleared = (lv) => stagesOf(lv).every((x) => starOf(x.id) > 0);
  const lvStars = (lv) => stagesOf(lv).reduce((a, x) => a + starOf(x.id), 0);

  /* ---------- Level 2: equipment + seating ---------- */
  const EQ = [
    { k: "cart", up: "dispenser", name: "Cart", blurb: "A smoother cart: pour pani faster at the counter.", costs: [120, 260, 450], val: (l) => (l ? `Pour ${l * 15}% faster` : "Standard pouring") },
    { k: "stove", up: "fryer", name: "Stove & fryer", blurb: "A stronger stove keeps frying fresh puris while you serve.", costs: [140, 300, 520], val: (l) => (l ? `+1 fresh puri every ${[0, 16, 10, 6][l]}s` : "Puris from stock only") },
    { k: "pot", up: "pani", name: "Water pot", blurb: "A bigger pot: more pani water and spices before refilling.", costs: [100, 220, 400], val: (l) => (l ? `+${l * 10} water, +${l * 4} spices at start` : "Standard pot") },
    { k: "trays", up: "puriStore", name: "Puri trays", blurb: "More trays: more puris, so more plates before restocking.", costs: [90, 200, 360], val: (l) => (l ? `+${l * 18} puris at start` : "Standard trays") },
  ];
  const SEAT = [
    { k: "stool", name: "Stool", seats: 1, max: 4, costs: [60, 75, 90, 105], blurb: "One more customer can wait and eat." },
    { k: "bench", name: "Bench", seats: 2, max: 2, costs: [150, 220], blurb: "Two more customers can wait and eat." },
  ];
  const SEAT_MILES = [
    [1, "Clear Stage 1: free stool"], [2, "Clear Stage 2: free stool"], [3, "Clear Stage 3: free stool"], [4, "Clear Stage 4: free bench"],
  ];
  const l2Done = () => stagesOf(2).filter((x) => starOf(x.id) > 0).length;
  const freeSeats = (d = l2Done()) => 1 + Math.min(3, d) + (d >= 4 ? 2 : 0);
  const seatsTotal = () => freeSeats() + P.l2.stool + 2 * P.l2.bench;
  const eqSum = () => Object.values(P.l2.eq).reduce((a, b) => a + b, 0);
  const shopTier = () => (eqSum() < 3 ? 1 : eqSum() < 8 ? 2 : 3);
  const imgOf = (x) => (x.lv === 2 ? "stall-p" + shopTier() : x.img || "stall-" + x.id);
  const MK = () => (window.__market ? window.__market.fx() : null);
  const mkUp = (u) => {
    const f = MK();
    if (!f) return u;
    const o = Object.assign({}, u);
    for (const k of ["fryer", "dispenser"]) o[k] = Math.min(3, (o[k] | 0) + f[k]);
    return o;
  };
  const upgradesNow = () => ({ dispenser: P.l2.eq.cart, fryer: P.l2.eq.stove, pani: P.l2.eq.pot, puriStore: P.l2.eq.trays, seating: Math.min(3, Math.ceil(seatsTotal() / 3)) });
  const stockBonus = (k) => (k === "water" ? 10 * P.l2.eq.pot : k === "spices" || k === "mintLeaves" || k === "tamarind" ? 4 * P.l2.eq.pot : k === "puris" ? 18 * P.l2.eq.trays : 0);
  const SSVG = '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 5l8.4 17.2 19 2.7-13.7 13.3 3.2 18.9L32 48.2l-16.9 8.9 3.2-18.9L4.6 24.9l19-2.7z"/></svg>';
  const starsHtml = (n, max = 3) => Array.from({ length: max }, (_, i) => `<i class="s ${i < n ? "on" : ""}" style="--i:${i}">${SSVG}</i>`).join("");

  /* ---------- v18 icons: chunky pani-puri style ---------- */
  const puri = (x, y, r) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="#e39a2e" stroke="#9a5a14" stroke-width="2.2"/>` +
    `<circle cx="${x}" cy="${y + r * 0.08}" r="${r * 0.74}" fill="#f8c864"/>` +
    `<ellipse cx="${x - r * 0.32}" cy="${y - r * 0.38}" rx="${r * 0.24}" ry="${r * 0.14}" fill="#fff" opacity=".6" transform="rotate(-30 ${x - r * 0.32} ${y - r * 0.38})"/>` +
    `<ellipse cx="${x + r * 0.12}" cy="${y - r * 0.62}" rx="${r * 0.3}" ry="${r * 0.13}" fill="#6b3608"/>`;
  const drop = (x, y, s) =>
    `<path d="M${x} ${y - 7 * s}c${4 * s} ${5 * s} ${6 * s} ${8 * s} ${6 * s} ${11 * s}a${6 * s} ${6 * s} 0 0 1-${12 * s} 0c0-${3 * s} ${2 * s}-${6 * s} ${6 * s}-${11 * s}z" fill="#5fae3b" stroke="#2f6d1c" stroke-width="2"/>` +
    `<circle cx="${x - 2 * s}" cy="${y + 1 * s}" r="${1.6 * s}" fill="#fff" opacity=".7"/>`;
  const sparkle = (x, y, r, c) => `<path d="M${x} ${y - r}l${r * 0.28} ${r * 0.72} ${r * 0.72} ${r * 0.28}-${r * 0.72} ${r * 0.28}-${r * 0.28} ${r * 0.72}-${r * 0.28}-${r * 0.72}-${r * 0.72}-${r * 0.28} ${r * 0.72}-${r * 0.28}z" fill="${c || "#fff6c8"}" stroke="#d99a1c" stroke-width="1.2" stroke-linejoin="round"/>`;
  const LEVEL_ART =
    '<svg viewBox="0 0 64 64" class="art">' +
    '<path d="M8 36h48c0 12-9 21-24 21S8 48 8 36z" fill="#4f9a38" stroke="#2c6a1c" stroke-width="2.4" stroke-linejoin="round"/>' +
    '<path d="M14 40h36" stroke="#8fd16a" stroke-width="3" stroke-linecap="round" opacity=".7"/>' +
    puri(19, 31, 10) + puri(45, 31, 10) + puri(32, 22, 11.5) +
    drop(32, 46, 0.9) + sparkle(54, 10, 5) + sparkle(9, 11, 4) + "</svg>";
  const LOCK_BADGE = '<svg viewBox="0 0 24 24" class="lk"><path fill="#fff" d="M12 2a5 5 0 0 0-5 5v3H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-1V7a5 5 0 0 0-5-5zm-3 8V7a3 3 0 0 1 6 0v3z"/></svg>';
  const CHECK_BADGE = '<svg viewBox="0 0 24 24" class="ck"><path d="M5 12.5 10 17l9-10" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const STAGE_ART = [
    '<svg viewBox="0 0 48 48" class="art">' + puri(23, 28, 13) + sparkle(38, 11, 7) + sparkle(9, 40, 4) + '</svg>',
    '<svg viewBox="0 0 48 48" class="art">' + puri(15, 29, 10) + puri(33, 29, 10) + drop(24, 14, 0.8) + "</svg>",
    '<svg viewBox="0 0 48 48" class="art"><path d="M3 18h9M1 26h11M4 34h8" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".85"/>' + puri(29, 28, 13) +
      '<path d="M35 3 27 14h6l-3 9 9-12h-6z" fill="#ffd93b" stroke="#b9780a" stroke-width="1.8" stroke-linejoin="round"/></svg>',
    '<svg viewBox="0 0 48 48" class="art"><path d="M16 10c-3 3 3 5 0 8M24 8c-3 3 3 5 0 8M32 10c-3 3 3 5 0 8" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".85"/>' +
      '<path d="M5 24h38c0 10-8 18-19 18S5 34 5 24z" fill="#4a3a33" stroke="#241711" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<ellipse cx="24" cy="24" rx="19" ry="4.6" fill="#5fae3b" stroke="#2f6d1c" stroke-width="2"/><path d="M2 23h6M40 23h6" stroke="#241711" stroke-width="3.4" stroke-linecap="round"/>' +
      '<ellipse cx="18" cy="30" rx="4" ry="2" fill="#fff" opacity=".28"/></svg>',
    '<svg viewBox="0 0 48 48" class="art">' + puri(24, 22, 10) + puri(12, 33, 8) + puri(36, 33, 8) + sparkle(40, 9, 5) + "</svg>",
    '<svg viewBox="0 0 48 48" class="art"><circle cx="24" cy="26" r="15" fill="#fff6c8" stroke="#d99a1c" stroke-width="2.4"/><path d="M24 16v10l7 4" fill="none" stroke="#b9780a" stroke-width="3" stroke-linecap="round"/>' + puri(38, 10, 6) + "</svg>",
    '<svg viewBox="0 0 48 48" class="art"><path d="M17 8h14l3 6v18c0 5-5 8-10 8s-10-3-10-8V14z" fill="#ff5a3c" stroke="#9a1f10" stroke-width="2.4" stroke-linejoin="round"/><path d="M24 8v32M14 20h20M14 30h20" stroke="#ffd93b" stroke-width="2.4" opacity=".8"/>' + sparkle(40, 10, 5) + "</svg>",
    '<svg viewBox="0 0 48 48" class="art"><path d="M33 8a16 16 0 1 0 8 26A14 14 0 0 1 33 8z" fill="#fff6c8" stroke="#d99a1c" stroke-width="2.4" stroke-linejoin="round"/>' + puri(15, 32, 8) + sparkle(36, 30, 5) + sparkle(9, 11, 4) + "</svg>",
    '<svg viewBox="0 0 48 48" class="art"><path d="M6 36 4 14l10 9 10-15 10 15 10-9-2 22z" fill="#ffd93b" stroke="#b9780a" stroke-width="2.4" stroke-linejoin="round"/><circle cx="24" cy="26" r="4" fill="#e2483d" stroke="#9a1f10" stroke-width="1.6"/><rect x="6" y="36" width="36" height="5" rx="2" fill="#f0a31c" stroke="#b9780a" stroke-width="2"/></svg>',
  ];
  let celebrate = 0;
  const burst = () => `<span class="burst" aria-hidden="true">${Array.from({ length: 10 }, (_, k) => `<i style="--a:${k * 36}deg;--k:${k % 3}"></i>`).join("")}</span>`;
  const stageTile = (s, state, unlock) =>
    `<span class="si ${state}${unlock ? " unlock" : ""}" data-testid="stage-${s.id}-icon" style="--i:${s.id}">${unlock ? burst() : ""}` +
    `<span class="fl">${STAGE_ART[s.id - 1]}</span>` +
    (state === "locked" ? `<b class="bd">${LOCK_BADGE}</b>` : state === "done" ? `<b class="bd">${CHECK_BADGE}</b>` : "") +
    `<em class="no">${s.id}</em></span>`;

  /* ---------- sound (follows the game's Sound toggle) ---------- */
  let ac = null;
  const soundOn = () => { const b = $("sound-toggle"); return !b || !/off/i.test(b.textContent); };
  function tone(f, d, type, vol, slide, delay) {
    if (!soundOn()) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === "suspended") ac.resume();
      const t = ac.currentTime + (delay || 0), o = ac.createOscillator(), g = ac.createGain();
      o.type = type || "triangle";
      o.frequency.setValueAtTime(f, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + d);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol || 0.07, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g).connect(ac.destination);
      o.start(t);
      o.stop(t + d + 0.03);
    } catch (e) {}
  }
  const sfx = {
    click: () => tone(620, 0.09, "square", 0.04, 940),
    coin: () => { tone(988, 0.1, "triangle", 0.08); tone(1319, 0.18, "triangle", 0.08, null, 0.09); },
    goal: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, "triangle", 0.08, null, i * 0.1)),
    star: (i) => tone(660 + i * 220, 0.35, "triangle", 0.09, null, i * 0.28),
    lose: () => { tone(330, 0.25, "sawtooth", 0.05, 200); tone(247, 0.35, "sawtooth", 0.05, 150, 0.2); },
    locked: () => tone(200, 0.15, "square", 0.04, 140),
  };

  /* ---------- UI ---------- */
  let root, hud;
  const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
  const topBar = (back, backLabel, backId) =>
    `<div class="lv-top"><button class="lv-btn ghost" data-act="${back}" data-testid="${backId}">‹ ${backLabel}</button><div class="lv-chips">` +
    `<div class="lv-chip" data-testid="level-coins"><i class="coin"></i><b>${P.coins}</b></div>` +
    `<div class="lv-chip" data-testid="level-stars"><i class="star">★</i><b>${totalStars()}</b><em>/ ${STAGES.length * 3}</em></div></div></div>`;

  function build() {
    if (root) return;
    root = el("div", "lv-hidden");
    root.id = "lv-root";
    root.setAttribute("data-testid", "level-root");
    document.body.appendChild(root);
    root.addEventListener("click", onClick);
    hud = el("div", "lv-hidden");
    hud.id = "lv-hud";
    hud.setAttribute("data-testid", "level-hud");
    hud.innerHTML =
      '<div class="lv-hcard"><div class="lv-hname" id="lvh-name" data-testid="hud-stage-name"></div>' +
      '<div class="lv-hbar"><i id="lvh-bar"></i></div>' +
      '<div class="lv-hrow"><span id="lvh-coins" data-testid="hud-coins"></span><span id="lvh-time" data-testid="hud-time"></span><span id="lvh-happy" data-testid="hud-happy"></span></div>' +
      '<div class="lv-hstars" id="lvh-stars" data-testid="hud-stars"></div></div>' +
      '<div class="lv-coach lv-hidden" id="lv-coach" data-testid="coach-banner"></div>';
    document.body.appendChild(hud);
  }
  const show = (html, cls) => { build(); root.className = cls || ""; root.innerHTML = html; };
  const hideRoot = () => { if (root) { root.className = "lv-hidden"; root.innerHTML = ""; } };

  function openMap() {
    sfx.click();
    const pin = (n, x, y, open, name) => {
      const done = open && lvCleared(n);
      return (
        `<button class="lv-pin ${open ? (done ? "open done" : "open current") : "locked"}" style="left:${x}%;top:${y}%" data-act="${open ? "level" : "locked"}" data-n="${n}" data-testid="level-${n}-pin">` +
        `<span class="mk"><span class="fl">${LEVEL_ART}</span>${open ? (done ? `<b class="bd">${CHECK_BADGE}</b>` : "") : `<b class="bd">${LOCK_BADGE}</b>`}<em class="no">${n}</em></span>` +
        `<span class="lb"><b>Level ${n}</b><small>${name}</small>${open ? `<em data-testid="level-${n}-stars">★ ${lvStars(n)}/${stagesOf(n).length * 3}</em>` : "<em>" + (n === 2 ? "Finish Level 1" : "Coming soon") + "</em>"}</span></button>`
      );
    };
    show(
      `<section class="lv-screen lv-map" data-testid="level-map">${topBar("menu", "Menu", "map-back-button")}` +
        `<div class="lv-mapwrap"><img src="./assets/img/levels/map.jpg" alt="Island map" draggable="false">` +
        `<svg class="lv-path" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M30 66 C 40 60, 44 56, 50 50 S 64 38, 70 30"/></svg>` +
        pin(1, 30, 66, true, LEVEL1.name) + pin(2, 50, 50, stageOpen(5), LEVEL2.name) + pin(3, 70, 30, false, "Grand stall") +
        `</div><button class="lv-btn ghost dev-btn ${DEV ? "on" : ""}" data-act="dev" data-testid="dev-mode-toggle">Dev mode: ${DEV ? "On (all stages unlocked)" : "Off"}</button><div class="lv-toast" id="lv-toast" data-testid="level-toast"></div></section>`,
      "lv-on"
    );
  }

  function openIntro(lvN) {
    sfx.click();
    const lv = lvN || curLv;
    curLv = lv;
    const list = stagesOf(lv), LVD = LV[lv];
    const next = list.find((s) => stageOpen(s.id) && starOf(s.id) === 0) || list[list.length - 1];
    const cleared = lvCleared(lv);
    const rows = list.map((s, n) => {
      const open = stageOpen(s.id);
      const state = !open ? "locked" : starOf(s.id) > 0 ? "done" : s.id === next.id && !cleared ? "current" : "open";
      return (
        `<div class="ls-row ${open ? "" : "locked"} st-${state}" style="--d:${(0.8 + n * 0.12).toFixed(2)}s" data-testid="stage-${s.id}-card">${stageTile(s, state, celebrate === s.id)}` +
        `<div class="inf"><b>${s.name}</b><small>${s.tag}</small><span class="goal" data-testid="stage-${s.id}-goal">Goal: ${s.goal} coins</span></div>` +
        `<div class="stars" data-testid="stage-${s.id}-stars">${starsHtml(starOf(s.id))}</div>` +
        (open
          ? `<button class="ls-play" data-act="brief" data-n="${s.id}" data-testid="stage-${s.id}-play-button">${starOf(s.id) ? "Replay" : "Play"}</button>`
          : `<div class="lock" data-testid="stage-${s.id}-locked">Locked</div>`) +
        `</div>`
      );
    }).join("");
    const sparkles = Array.from({ length: 8 }, (_, i) => `<i class="lc-spark k${i}"></i>`).join("");
    show(
      `<section class="lv-screen lc-screen ls-screen" data-testid="level-intro">` +
        `<div class="lc-bg"></div><div class="lc-rays"></div><div class="lc-vignette"></div>` +
        `<div class="lv-top lc-top"><button class="lc-pill" data-act="map" data-testid="intro-back-button"><b>←</b> Map</button><div class="lv-chips">` +
        `<div class="lc-pill lcchip" data-testid="level-coins"><i class="coin"></i><b>${P.coins}</b></div>` +
        `<div class="lc-pill lcchip" data-testid="level-stars"><i class="lc-mini">${STAR_SVG}</i><b>${totalStars()} / ${STAGES.length * 3}</b></div></div></div>` +
        `<div class="lc-wrap">` +
          `<header class="lc-head"><div class="lc-tag">Level ${lv}</div>` +
          `<div class="lc-ribbon ls-ribbon"><i class="tail l"></i><i class="tail r"></i><i class="side-star l">${STAR_SVG}</i><i class="side-star r">${STAR_SVG}</i>` +
          `<h2 data-testid="level-${lv}-title">${LVD.name}</h2></div>` +
          `<p class="lc-sub ls-sub" data-testid="level-${lv}-description">${LVD.desc}</p>` +
          `<div class="ls-chips">${LVD.chips.map((c) => `<span>${c}</span>`).join("")}</div></header>` +
          `<div class="lc-body">` +
            `<div class="lc-art"><div class="lc-glow"></div><i class="lc-burst a"></i><i class="lc-burst b"></i>${sparkles}` +
            `<img src="./assets/img/levels/${imgOf(next)}.webp" alt="${LVD.name}" draggable="false" data-testid="level-${lv}-stall-image"></div>` +
            `<div class="lc-cardcol"><div class="lc-card ls-card" data-testid="stage-list-card"><div class="ls-list">${rows}</div></div>` +
              (cleared ? `<p class="lc-note" style="--d:1.6s" data-testid="level-${lv}-complete">${lv === 1 ? "Level 1 complete! Level 2: Popular Street Vendor is unlocked." : "Level 2 complete! Level 3 is coming soon."}</p>` : "") +
              `<div class="lc-actions" style="--d:1.5s"><button class="lc-btn brown" data-act="map" data-testid="intro-map-button">${ICO.home}<span>Back to Map</span></button>` +
              (lv === 2 ? `<button class="lc-btn brown sp-shopbtn" data-act="shop" data-testid="intro-shop-button">${ICO.cart}<span>Stall Shop</span></button>` : "") +
              `<button class="lc-btn yellow" data-act="brief" data-n="${next.id}" data-testid="level-${lv}-play-button"><span>${cleared ? "Play again" : next.n === 1 && !starOf(next.id) ? "Play Level " + lv : "Play Stage " + next.n}</span>${ICO.play}</button></div>` +
            `</div></div></div></section>`,
      "lv-on"
    );
    setTimeout(() => { celebrate = 0; }, 60);
  }

  function openBrief(id) {
    celebrate = 0;
    sfx.click();
    const s = STAGES[id - 1];
    curLv = s.lv;
    const rules = [
      [1, `Reach the coin goal`],
      [2, `…and serve ${s.h2} happy customers`],
      [3, `…and serve ${s.h3} happy customers`],
    ].map(([n, t], k) => `<div class="lb-row" style="--d:${(0.8 + k * 0.12).toFixed(2)}s"><span class="stars">${starsHtml(n)}</span><span class="tx">${t}</span></div>`).join("");
    const sparkles = Array.from({ length: 8 }, (_, i) => `<i class="lc-spark k${i}"></i>`).join("");
    show(
      `<section class="lv-screen lc-screen ls-screen lb-screen" data-testid="level-intro">` +
        `<div class="lc-bg"></div><div class="lc-rays"></div><div class="lc-vignette"></div>` +
        `<div class="lv-top lc-top"><button class="lc-pill" data-act="intro" data-testid="brief-back-button"><b>←</b> Stages</button><div class="lv-chips">` +
        `<div class="lc-pill lcchip" data-testid="level-coins"><i class="coin"></i><b>${P.coins}</b></div>` +
        `<div class="lc-pill lcchip" data-testid="level-stars"><i class="lc-mini">${STAR_SVG}</i><b>${totalStars()} / ${STAGES.length * 3}</b></div></div></div>` +
        `<div class="lc-wrap" data-testid="stage-brief">` +
          `<header class="lc-head"><div class="lc-tag">Level ${s.lv} · Stage ${s.n}</div>` +
          `<div class="lc-ribbon ls-ribbon"><i class="tail l"></i><i class="tail r"></i><i class="side-star l">${STAR_SVG}</i><i class="side-star r">${STAR_SVG}</i>` +
          `<h2 data-testid="brief-title">${s.name}</h2></div>` +
          `<p class="lc-sub ls-sub">${s.note}</p></header>` +
          `<div class="lc-body">` +
            `<div class="lc-art"><div class="lc-glow"></div><i class="lc-burst a"></i><i class="lc-burst b"></i>${sparkles}` +
            `<img src="./assets/img/levels/${imgOf(s)}.webp" alt="${s.name} stall" draggable="false"></div>` +
            `<div class="lc-cardcol"><div class="lc-card ls-card lb-card">` +
              `<div class="lb-goal" data-testid="brief-goal"><i class="coin big"></i><span><small>Goal</small><b>Earn ${s.goal} coins</b></span></div>` +
              `<div class="ls-list">${rules}</div>` +
              `<p class="lb-small">Happy customers = plates scored 70% or better. ${s.lv === 2 ? `Your shop upgrades are active: ${seatsTotal()} seats, queue up to ${Math.min(12, s.maxQueue + seatsTotal())}.` : "Basic cart, hand-made plates, no market or upgrades in Level 1."}</p></div>` +
              `<div class="lc-actions" style="--d:1.3s"><button class="lc-btn brown" data-act="intro" data-testid="brief-stages-button">${ICO.home}<span>Stages</span></button>` +
              (s.lv === 2 ? `<button class="lc-btn brown sp-shopbtn" data-act="shop" data-testid="brief-shop-button">${ICO.cart}<span>Stall Shop</span></button>` : "") +
              `<button class="lc-btn yellow" data-act="start" data-n="${s.id}" data-testid="brief-start-button"><span>Start Stage</span>${ICO.play}</button></div>` +
            `</div></div></div></section>`,
      "lv-on"
    );
  }

  /* ---------- Level Complete screen ---------- */
  const ICO = {
    cart: '<svg viewBox="0 0 48 48"><path d="M6 14 24 6l18 8v4H6z" fill="#e2483d"/><path d="M10 14h6l-2 4h-6zm12 0h6l-2 4h-6zm12 0h6l-2 4h-6z" fill="#fff4e0"/><rect x="10" y="18" width="2.5" height="14" fill="#7a4520"/><rect x="35.5" y="18" width="2.5" height="14" fill="#7a4520"/><rect x="7" y="30" width="34" height="9" rx="2" fill="#a8622e"/><circle cx="14" cy="41" r="4" fill="#5b3415"/><circle cx="34" cy="41" r="4" fill="#5b3415"/><circle cx="20" cy="27" r="3" fill="#f4b63d"/><circle cx="27" cy="27" r="3" fill="#f4b63d"/></svg>',
    smile: '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="19" fill="#ffd25a" stroke="#c98a0a" stroke-width="2.5"/><circle cx="17.5" cy="20" r="2.6" fill="#5b3415"/><circle cx="30.5" cy="20" r="2.6" fill="#5b3415"/><path d="M15 28c3 5 15 5 18 0" fill="none" stroke="#5b3415" stroke-width="3" stroke-linecap="round"/><circle cx="13" cy="27" r="2.5" fill="#ff8a6a" opacity=".6"/><circle cx="35" cy="27" r="2.5" fill="#ff8a6a" opacity=".6"/></svg>',
    heart: '<svg viewBox="0 0 48 48"><path d="M24 41S7 30.5 7 18.5A9 9 0 0 1 24 13a9 9 0 0 1 17 5.5C41 30.5 24 41 24 41z" fill="#ff6a4d" stroke="#b8321f" stroke-width="2.5"/><path d="M14 17a4 4 0 0 1 5-3" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".7"/></svg>',
    home: '<svg viewBox="0 0 24 24"><path d="M12 3 2 11.5h3V21h5.5v-6h3v6H19v-9.5h3z"/></svg>',
    play: '<svg viewBox="0 0 24 24"><path d="M7 4v16l13-8z"/></svg>',
    retry: '<svg viewBox="0 0 24 24"><path d="M12 5V2L7 6l5 4V7a5 5 0 1 1-5 5H5a7 7 0 1 0 7-7z"/></svg>',
    check: '<svg viewBox="0 0 24 24"><path d="M5 12.5 10 17l9-10" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    cross: '<svg viewBox="0 0 24 24"><path d="M7 7l10 10M17 7 7 17" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>',
  };
  const BONUS = [50, 30, 20];
  const goalsOf = (s) => [
    { ico: ICO.cart, text: `Earn ${s.goal} coins`, bonus: BONUS[0] },
    { ico: ICO.smile, text: `Serve ${s.h2} happy customers`, bonus: BONUS[1] },
    { ico: ICO.heart, text: `Keep ${s.h3} customers happy`, bonus: BONUS[2] },
  ];
  const STAR_SVG = '<svg viewBox="0 0 64 64"><path d="M32 4l8.6 17.6 19.4 2.8-14 13.6 3.3 19.3L32 48.2l-17.3 9.1L18 38 4 24.4l19.4-2.8z"/></svg>';

  function countUp(node, from, to, ms) {
    if (!node) return;
    const t0 = performance.now();
    const step = (t) => {
      const k = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - k, 3);
      node.textContent = Math.round(from + (to - from) * e);
      if (k < 1 && document.body.contains(node)) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function confetti(host) {
    if (!host) return;
    const cols = ["#ffd25a", "#ff6a4d", "#7dffb0", "#fff1d6", "#ff9f1c", "#5ec8ff"];
    for (let i = 0; i < 70; i++) {
      const c = el("i", "lc-conf");
      const a = Math.random() * Math.PI * 2, d = 160 + Math.random() * 380;
      c.style.cssText = `--x:${Math.cos(a) * d}px;--y:${Math.sin(a) * d * 0.7 - 120}px;--r:${Math.random() * 720 - 360}deg;--c:${cols[i % cols.length]};--d:${(Math.random() * 0.25).toFixed(2)}s;--w:${6 + Math.random() * 7}px`;
      host.appendChild(c);
    }
    setTimeout(() => { host.innerHTML = ""; }, 2600);
  }

  function openResult(r) {
    const s = r.st, next = STAGES[s.id];
    const nextSame = !!next && next.lv === s.lv;
    const allDone = r.win && !nextSame;
    const goals = goalsOf(s), met = (i) => r.stars > i;
    const T = { stars: 1.15, goal: 2.15, count: 3.05, btn: 3.85 };
    const goalRows = goals.map((g, i) =>
      `<div class="lc-goal ${met(i) ? "met" : "miss"}" style="--d:${(T.goal + i * 0.28).toFixed(2)}s" data-testid="result-goal-${i + 1}">` +
      `<span class="ic">${g.ico}</span><span class="tx">${g.text}</span>` +
      `<span class="bn"><i class="coin"></i>+${g.bonus}</span><span class="ck">${met(i) ? ICO.check : ICO.cross}</span></div>`
    ).join("");
    const stars = [0, 1, 2].map((i) =>
      `<span class="lc-star ${i < r.stars ? "on" : ""} p${i}" style="--d:${(T.stars + i * 0.32).toFixed(2)}s">${STAR_SVG}<i class="shine"></i></span>`
    ).join("");
    const primary = r.win && next
      ? `<button class="lc-btn yellow" data-act="brief" data-n="${next.id}" data-testid="result-next-button"><span>${nextSame ? "Next Stage" : "Start Level " + next.lv}</span>${ICO.play}</button>`
      : `<button class="lc-btn yellow" data-act="start" data-n="${s.id}" data-testid="result-retry-button"><span>${r.win ? "Play Again" : "Try Again"}</span>${ICO.retry}</button>`;
    const sub0 = r.win && next && r.unlockNew && nextSame ? "" : allDone && next ? `Level ${s.lv} complete! Level ${next.lv}: ${LV[next.lv].name} unlocked.` : r.win && next ? `Stage ${next.n} unlocked` : allDone ? `Level ${s.lv} complete! Level ${s.lv + 1} is coming soon.` : !r.win ? `Reach ${s.goal} coins to clear this stage` : "";
    const sub = [r.seatNote, sub0].filter(Boolean).join(" · ");
    const sparkles = Array.from({ length: 9 }, (_, i) => `<i class="lc-spark k${i}"></i>`).join("");
    show(
      `<section class="lv-screen lc-screen ${r.win ? "win" : "lose"}" data-testid="stage-result">` +
        `<div class="lc-bg"></div><div class="lc-rays"></div><div class="lc-vignette"></div>` +
        `<div class="lv-top lc-top"><button class="lc-pill" data-act="map" data-testid="result-back-button"><b>←</b> Map</button><div class="lv-chips">` +
        `<div class="lc-pill lcchip" data-testid="level-coins"><i class="coin"></i><b id="lc-total-coins">${P.coins - r.reward}</b></div>` +
        `<div class="lc-pill lcchip" data-testid="level-stars"><i class="lc-mini">${STAR_SVG}</i><b>${totalStars()} / ${STAGES.length * 3}</b></div></div></div>` +
        `<div class="lc-wrap">` +
          `<header class="lc-head"><div class="lc-tag" data-testid="result-level-tag">Level ${s.lv} · Stage ${s.n}</div>` +
          `<div class="lc-ribbon"><i class="tail l"></i><i class="tail r"></i><i class="side-star l">${STAR_SVG}</i><i class="side-star r">${STAR_SVG}</i>` +
          `<h2 data-testid="result-title">${r.win ? "Stage Complete!" : "Goal Missed"}</h2></div>` +
          `<p class="lc-sub" data-testid="result-stall-name">${LV[s.lv].name} · ${s.name}</p></header>` +
          `<div class="lc-body">` +
            `<div class="lc-art"><div class="lc-glow"></div><i class="lc-burst a"></i><i class="lc-burst b"></i>${sparkles}` +
            `<img src="./assets/img/levels/${imgOf(s)}.webp" alt="${s.name} stall" draggable="false" data-testid="result-stall-image">${r.win && next && r.unlockNew && nextSame ? `<div class="lc-unlock" data-testid="result-note" style="--d:${T.stars + 0.9}s">${stageTile(next, "current", true)}<span><small>New stage unlocked</small><b data-testid="result-unlocked-name">${next.name}</b></span></div>` : ""}</div>` +
            `<div class="lc-cardcol"><div class="lc-card" data-testid="result-card-panel">` +
              `<div class="lc-stars" data-testid="result-stars" data-stars="${r.stars}">${stars}</div>` +
              `<div class="lc-goals">${goalRows}</div>` +
              `<div class="lc-stats"><span data-testid="result-coins">Coins ${r.coins} / ${s.goal}</span><span data-testid="result-happy">Happy ${r.happy}</span><span>Served ${r.served}</span><span>Walked away ${r.lost}</span></div>` +
              `<div class="lc-rewards" style="--d:${T.count}s"><h3>Rewards</h3><div class="row">` +
                `<span data-testid="result-reward-coins"><i class="coin big"></i>+<b id="lc-reward-coins">0</b></span>` +
                `<span data-testid="result-reward-stars"><i class="lc-mini big">${STAR_SVG}</i>+${r.newStars}</span></div></div>` +
            `</div>` +
            `<div class="lc-actions" style="--d:${T.btn}s"><button class="lc-btn brown" data-act="map" data-testid="result-map-button">${ICO.home}<span>Back to Map</span></button>${primary}</div>` +
            `<div class="lc-links" style="--d:${T.btn + 0.15}s">${r.win && next ? `<button data-act="start" data-n="${s.id}" data-testid="result-replay-button">↻ Replay stage</button>` : ""}` +
              (s.lv === 2 ? `<button data-act="shop" data-testid="result-shop-button">Stall Shop</button>` : "") + `<button data-act="intro" data-n="${s.lv}" data-testid="result-stages-button">All stages</button></div>` +
            (sub ? `<p class="lc-note" data-testid="result-note" style="--d:${T.btn + 0.25}s">${sub}</p>` : "") +
          `</div></div></div>` +
        `<div class="lc-confetti" id="lc-confetti"></div></section>`,
      "lv-on"
    );
    const timers = [];
    const at = (sec, fn) => timers.push(setTimeout(fn, sec * 1000));
    for (let i = 0; i < r.stars; i++) at(T.stars + i * 0.32 + 0.15, () => tone(660 + i * 220, 0.35, "triangle", 0.09));
    if (!r.stars) at(T.stars, sfx.lose);
    goals.forEach((_, i) => met(i) && at(T.goal + i * 0.28 + 0.2, () => tone(880 + i * 120, 0.12, "triangle", 0.06)));
    at(T.count, () => { countUp($("lc-reward-coins"), 0, r.reward, 900); countUp($("lc-total-coins"), P.coins - r.reward, P.coins, 900); if (r.reward) sfx.coin(); });
    if (r.win && next && r.unlockNew && nextSame) at(T.stars + 1.15, () => { tone(784, 0.14, "triangle", 0.08); tone(1047, 0.14, "triangle", 0.08, null, 0.1); tone(1568, 0.3, "triangle", 0.07, null, 0.2); });
    if (r.win) at(T.count - 0.1, () => { confetti($("lc-confetti")); sfx.goal(); });
  }

  /* ---------- Level 2: Stall Shop ---------- */
  const PIPS = (l, m) => Array.from({ length: m }, (_, i) => `<i class="${i < l ? "on" : ""}"></i>`).join("");
  function shopRows() {
    const eq = EQ.map((x) => {
      const l = P.l2.eq[x.k], max = x.costs.length, cost = x.costs[l];
      return (
        `<div class="sp-row" data-testid="shop-eq-${x.k}"><div class="inf"><b>${x.name}</b><small>${x.blurb}</small>` +
        `<span class="fx" data-testid="shop-eq-${x.k}-effect">${x.val(l)}${l < max ? ` → ${x.val(l + 1)}` : " (max)"}</span></div>` +
        `<div class="pips" data-testid="shop-eq-${x.k}-level">${PIPS(l, max)}</div>` +
        (l < max
          ? `<button class="ls-play sp-buy ${P.coins < cost ? "poor" : ""}" data-act="buy" data-t="eq" data-k="${x.k}" data-testid="shop-buy-${x.k}"><i class="coin"></i>${cost}</button>`
          : `<div class="lock" data-testid="shop-max-${x.k}">Maxed</div>`) +
        `</div>`
      );
    }).join("");
    const seat = SEAT.map((x) => {
      const n = P.l2[x.k], cost = x.costs[n];
      return (
        `<div class="sp-row" data-testid="shop-seat-${x.k}"><div class="inf"><b>${x.name} <em>+${x.seats} seat${x.seats > 1 ? "s" : ""}</em></b><small>${x.blurb}</small>` +
        `<span class="fx" data-testid="shop-seat-${x.k}-owned">Owned ${n} / ${x.max}</span></div>` +
        `<div class="pips">${PIPS(n, x.max)}</div>` +
        (n < x.max
          ? `<button class="ls-play sp-buy ${P.coins < cost ? "poor" : ""}" data-act="buy" data-t="seat" data-k="${x.k}" data-testid="shop-buy-${x.k}"><i class="coin"></i>${cost}</button>`
          : `<div class="lock" data-testid="shop-max-${x.k}">Full</div>`) +
        `</div>`
      );
    }).join("");
    const d = l2Done();
    const miles = SEAT_MILES.map(([n, t]) => `<li class="${d >= n ? "on" : ""}" data-testid="shop-milestone-${n}">${t}</li>`).join("");
    return (
      `<h4 class="sp-h">Equipment</h4>${eq}<h4 class="sp-h">Seating</h4>${seat}` +
      `<h4 class="sp-h">Free seats from milestones</h4><ul class="sp-miles"><li class="on">Starter stool</li>${miles}</ul>`
    );
  }
  function shopSummary() {
    const t = seatsTotal();
    return `<span data-testid="shop-seat-total">Seats ${t}</span><span data-testid="shop-queue-size">Queue up to ${Math.min(12, 2 + t)}</span><span data-testid="shop-stall-tier">Stall look ${shopTier()} / 3</span>`;
  }
  function refreshShop() {
    const l = $("sp-list"); if (!l) return;
    const top = l.scrollTop;
    l.innerHTML = shopRows();
    l.scrollTop = top;
    $("sp-sum").innerHTML = shopSummary();
    $("sp-img").src = `./assets/img/levels/${imgOf({ lv: 2 })}.webp`;
    document.querySelectorAll("[data-sp-coins]").forEach((n) => { n.textContent = P.coins; });
  }
  function buy(k, t) {
    const it = t === "eq" ? EQ.find((x) => x.k === k) : SEAT.find((x) => x.k === k);
    if (!it) return;
    const have = t === "eq" ? P.l2.eq[k] : P.l2[k], cost = it.costs[have];
    if (cost == null) return;
    if (P.coins < cost) { sfx.locked(); toast(`You need ${cost - P.coins} more coins`); return; }
    P.coins -= cost;
    if (t === "eq") P.l2.eq[k]++; else P.l2[k]++;
    save();
    sfx.coin();
    toast(`${it.name} upgraded`);
    refreshShop();
  }
  function openShop() {
    sfx.click();
    curLv = 2;
    const nextS = stagesOf(2).find((x) => stageOpen(x.id) && starOf(x.id) === 0) || stagesOf(2)[stagesOf(2).length - 1];
    show(
      `<section class="lv-screen lc-screen ls-screen sp-screen" data-testid="stall-shop">` +
        `<div class="lc-bg"></div><div class="lc-rays"></div><div class="lc-vignette"></div>` +
        `<div class="lv-top lc-top"><button class="lc-pill" data-act="intro" data-n="2" data-testid="shop-back-button"><b>←</b> Stages</button><div class="lv-chips">` +
        `<div class="lc-pill lcchip" data-testid="shop-coins"><i class="coin"></i><b data-sp-coins>${P.coins}</b></div>` +
        `<div class="lc-pill lcchip" data-testid="level-stars"><i class="lc-mini">${STAR_SVG}</i><b>${totalStars()} / ${STAGES.length * 3}</b></div></div></div>` +
        `<div class="lc-wrap"><header class="lc-head"><div class="lc-tag">Level 2 · Popular Street Vendor</div>` +
        `<div class="lc-ribbon ls-ribbon"><i class="tail l"></i><i class="tail r"></i><i class="side-star l">${STAR_SVG}</i><i class="side-star r">${STAR_SVG}</i><h2 data-testid="shop-title">Stall Shop</h2></div>` +
        `<p class="lc-sub ls-sub">Spend your earnings on better equipment and more seats.</p></header>` +
        `<div class="lc-body"><div class="lc-art"><div class="lc-glow"></div>` +
        `<img id="sp-img" src="./assets/img/levels/${imgOf({ lv: 2 })}.webp" alt="Your stall" draggable="false" data-testid="shop-stall-image"><div class="sp-sum" id="sp-sum">${shopSummary()}</div></div>` +
        `<div class="lc-cardcol"><div class="lc-card ls-card sp-card"><div class="sp-list" id="sp-list" data-testid="shop-list">${shopRows()}</div></div>` +
        `<div class="lc-actions" style="--d:.3s"><button class="lc-btn brown" data-act="intro" data-n="2" data-testid="shop-stages-button">${ICO.home}<span>Stages</span></button>` +
        `<button class="lc-btn yellow" data-act="brief" data-n="${nextS.id}" data-testid="shop-play-button"><span>Play Stage ${nextS.n}</span>${ICO.play}</button></div></div></div></div>` +
        `<div class="lv-toast" id="lv-toast" data-testid="level-toast"></div></section>`,
      "lv-on"
    );
  }

  let toastT = 0;
  function toast(msg) {
    const t = $("lv-toast");
    if (!t) return;
    t.textContent = msg;
    t.classList.add("on");
    clearTimeout(toastT);
    toastT = setTimeout(() => t.classList.remove("on"), 2200);
  }

  function onClick(e) {
    const b = e.target.closest("[data-act]");
    if (!b) return;
    const n = +b.dataset.n || 0;
    switch (b.dataset.act) {
      case "level": openIntro(n); break;
      case "locked": sfx.locked(); toast(n === 2 ? "Finish Level 1 to unlock Level 2" : `Level ${n} is coming soon`); break;
      case "intro": openIntro(n); break;
      case "shop": openShop(); break;
      case "dev": DEV = !DEV; try { localStorage.setItem("pani-puri-dev", DEV ? "1" : "0"); } catch (x) {} openMap(); break;
      case "buy": buy(b.dataset.k, b.dataset.t); break;
      case "map": openMap(); break;
      case "brief": openBrief(n); break;
      case "start": begin(STAGES[n - 1]); break;
      case "menu": toMenu(); break;
    }
  }

  /* ---------- game session ---------- */
  let S = null, run = 0, plate0 = null, ready = false;
  window.__ppUnlimited = () => !!(S && S.on && S.st && S.st.unlimited);

  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const rnd = ([a, b]) => a + Math.random() * (b - a);
  const fmtT = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

  function resetObjects() {
    const o = G().objects;
    try {
      o.release();
      if (o.hand) { o.disposePuri(o.hand); o.hand = null; o.rig.visible = false; o.onHeldChange && o.onHeldChange(false); }
      const pl = o.plate;
      for (const p of pl.puris) { try { o.disposePuri(p); } catch (e) {} }
      pl.puris = []; pl.active = false; pl.carried = false;
      o.root.add(pl.group); pl.group.visible = false;
      if (plate0) pl.group.position.copy(plate0);
      pl.group.scale.setScalar(1);
      o.carrying = false; o.busy = false; o.action = null; o.pouring = null; o.pourHeld = false; o.flights = [];
      o.syncVisuals(true);
    } catch (e) { console.warn("levels: resetObjects", e); }
  }

  function clearCustomers() {
    const g = G(), c = g.customers;
    for (const x of c.list) { try { g.sm.scene.remove(x.group); x.dispose && x.dispose(); } catch (e) {} }
    c.list = [];
    c.version++;
    (PP().gy || []).forEach((s) => (s.user = null));
  }

  function prepare(st) {
    const g = G(), e = g.economy, pp = PP(), SH = window.__shift, RS = window.__rs;
    e.save = function () {};
    const P9 = pp.P9;
    if (P9 && !P9.__mkTip) {
      P9.__mkTip = true;
      const tip0 = P9.tipK;
      P9.tipK = function (...a) { return tip0.apply(this, a) * (MK() ? MK().tipK : 1); };
    }
    if (P9) {
      P9.save = function () {}; P9.tickEvents = function () {}; P9.check = function () {};
      if (P9.s) { P9.s.ev = []; P9.s.areas = {}; P9.s.decor = {}; P9.s.work = {}; P9.s.buffT = 0; }
    }
    const L2 = st.lv === 2;
    e.money = 100; e.level = 0; e.served = 0; e.lost = 0; e.totalEarned = 0; e.pending = 0; e.up = mkUp(L2 ? upgradesNow() : {});
    e.dayLen = st.duration;
    run++;
    e.daily = e.newDay(1000 + run);
    for (const k of Object.keys(e.stock)) {
      const base = st.unlimited ? Math.max(st.stock[k] || 0, e.cap(k)) : st.stock[k] || 0;
      e.stock[k] = L2 ? Math.min(e.cap(k), base + stockBonus(k)) : base;
      const mf = MK();
      if (mf && mf.stock[k]) e.stock[k] = Math.min(e.cap(k), e.stock[k] + mf.stock[k]);
    }
    if (!e.__unl) {
      e.__unl = true;
      const use0 = e.use;
      e.use = function (id, n) {
        if (S && S.on && S.st.unlimited) {
          const d = this.daily; if (d) d.used[id] = (d.used[id] || 0) + n;
          return n;
        }
        return use0.call(this, id, n);
      };
    }
    const dc = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e), "cfg");
    Object.defineProperty(e, "cfg", { configurable: true, get() { return Object.assign({}, dc.get.call(this), { price: 30 + (L2 ? Math.floor(seatsTotal() / 4) : 0) + (MK() ? MK().price : 0), maxQueue: S && S.st === st ? S.maxQ : st.maxQueue }); } });
    Object.defineProperty(e, "patienceMult", { configurable: true, get() { return S ? S.st.patience * (S.st.lv === 2 ? 1 + 0.02 * S.seats : 1) * (MK() ? MK().patience : 1) : 1; } });
    try {
      const tier = L2 ? (eqSum() < 3 ? 0 : eqSum() < 8 ? 1 : 2) : 0, sg = g.stall;
      sg.setLevel(tier);
      if (sg.extRight) sg.extRight.visible = tier >= 1;
      if (sg.extLeft) sg.extLeft.visible = tier >= 2;
      g.applyUpgrades();
    } catch (x) {}
    if (SH) {
      SH.phase = "open"; SH.day = e.daily.day; SH.tasks = SH.freshTasks(); SH.tasks.forEach((t) => (t.done = true));
      SH.cur = null; SH.peel = false; SH.closedT = 0; SH.CLOSED_LEN = 300; SH.hudKey = "";
    }
    if (RS) { RS.active = false; RS.outT = 0; }
    resetObjects();
    clearCustomers();
    const c = g.customers;
    c.seeded = true; c.timer = 1.2; c.offscreenWaiters = 0; c.nextId = 1; c.refreshOrders && c.refreshOrders();
    g.objects.tutorial = !!st.coach;
    g.objects.inventory.version++;
    g.objects.syncVisuals(true);
    g.ui.setEconomy(e);
    try { g.player.reset(); } catch (x) {}
    const seats = L2 ? seatsTotal() : 0;
    S = { on: true, st, coins: 0, spent: 0, served: 0, happy: 0, lost: 0, spawned: 0, goalHit: false, needFirst: true, breakActive: false, breakDone: false, done: false, seats, maxQ: Math.min(12, st.maxQueue + seats + (MK() ? MK().queue : 0)), groupLeft: 0 };
  }

  const spendable = () => P.coins + (S && S.on ? Math.max(0, S.coins - (S.spent | 0)) : 0);
  function spend(n) {
    if (spendable() < n) return false;
    const b = Math.min(P.coins, n);
    P.coins -= b;
    if (n > b) S.spent = (S.spent | 0) + (n - b);
    save();
    return true;
  }

  function begin(st) {
    celebrate = 0;
    sfx.click();
    const g = G();
    if (!g || !ready) return;
    hideRoot();
    prepare(st);
    curLv = st.lv;
    document.body.classList.add("lv-mode", "lv-playing");
    g.start();
    setTimeout(() => G().ui.popup(`Stage ${st.n}: ${st.name}`, `Goal: ${st.goal} coins`, false), 400);
    if (st.id === 2) setTimeout(() => { if (S && S.on && S.st === st) G().ui.popup("Heads up: stock is limited now", "Training stock was unlimited. From here, every plate uses up your supplies, so use them wisely!", false); }, 2800);
  }

  function leaveGame(state) {
    const g = G();
    try { window.__kitchen && window.__kitchen.hide(); } catch (e) {}
    g.state = state;
    g.halt();
    g.input.setEnabled(false);
    g.input.releaseLock();
    g.ui.hud.classList.add("hidden");
    g.ui.touch.classList.add("hidden");
    resetObjects();
    document.body.classList.remove("lv-playing");
    hud.className = "lv-hidden";
  }

  function finish() {
    if (!S || !S.on || S.done) return;
    S.done = true;
    S.on = false;
    const st = S.st, win = S.coins >= st.goal;
    let stars = win ? 1 : 0;
    if (win && S.happy >= st.h2) stars = 2;
    if (win && S.happy >= st.h3) stars = 3;
    const spent = S.spent | 0;
    const bonus = BONUS.slice(0, stars).reduce((a, b) => a + b, 0), reward = S.coins + bonus - spent;
    const newStars = Math.max(0, stars - starOf(st.id));
    const d0 = l2Done();
    P.coins += reward;
    if (stars > starOf(st.id)) P.stars[st.id] = stars;
    const unlockNew = win && st.id < STAGES.length && P.unlocked < st.id + 1;
    if (unlockNew) { P.unlocked = st.id + 1; celebrate = st.id + 1; }
    let seatNote = "";
    if (st.lv === 2) {
      const d1 = l2Done();
      if (d1 > d0 && d1 <= 4) seatNote = d1 === 4 ? "New seats unlocked: +1 bench" : "New seat unlocked: +1 stool";
    }
    save();
    leaveGame("levelend");
    openResult({ st, win, stars, coins: S.coins, happy: S.happy, served: S.served, lost: S.lost, reward, newStars, unlockNew, seatNote });
  }

  function abandon() {
    if (S) S.on = false;
    leaveGame("menu");
    const g = G();
    g.ui.showStart({ touch: g.input.isTouch });
    openMap();
  }

  function toMenu() {
    sfx.click();
    hideRoot();
    const g = G();
    g.state = "menu";
    document.body.classList.remove("lv-mode", "lv-playing");
    g.ui.showStart({ touch: g.input.isTouch });
  }

  function startBreak() {
    const g = G(), SH = window.__shift, c = g.customers;
    S.breakActive = true;
    resetObjects();
    clearCustomers();
    try { g.ui.renderTickets(c.ticketData()); } catch (e) {}
    SH.CLOSED_LEN = S.st.breakLen;
    SH.begin(g);
    sfx.goal();
  }

  function endBreakCheck() {
    const SH = window.__shift;
    if (S.breakActive && SH.phase === "open") {
      S.breakActive = false;
      S.breakDone = true;
      G().customers.timer = 1.5;
    }
  }

  /* ---------- patches (installed once the game is ready) ---------- */
  function install() {
    const g = G(), pp = PP(), SH = window.__shift, V = pp.vy.prototype, T = pp.tb.prototype;
    plate0 = g.objects.plate.group.position.clone();

    const oSpawn = V.spawn;
    V.spawn = function (t, seat) {
      if (!S || !S.on) return oSpawn.call(this, t, seat);
      if (!seat) {
        if (S.breakActive || this.queue.length >= S.maxQ || S.spawned >= S.st.total) return false;
        t = pick(S.st.types);
      }
      const ok = oSpawn.call(this, t, seat);
      if (ok) S.spawned++;
      return ok;
    };
    const oUpd = V.update;
    V.update = function (dt) {
      if (!S || !S.on || !S.st.arrive) return oUpd.call(this, dt);
      const before = this.timer, sp = S.spawned;
      const r = oUpd.call(this, dt);
      if (this.timer > before + 0.3) {
        if (S.spawned > sp && S.groupLeft > 0) { S.groupLeft--; this.timer = 1.3; }
        else if (S.spawned > sp && Math.random() < S.st.group) { S.groupLeft = Math.random() < 0.4 ? 2 : 1; this.timer = 1.3; }
        else this.timer *= S.st.arrive;
      }
      return r;
    };
    const oBegin = V.beginOrder;
    V.beginOrder = function (t) {
      oBegin.call(this, t);
      if (S && S.on && t.order && !t.human && t.order.count > S.st.maxPuris) {
        try { t.order = pp.Ls(t.order.specs.slice(0, S.st.maxPuris), t.order.kind); } catch (e) {}
      }
    };
    const oServe = V.serve;
    V.serve = function (pl) {
      const r = oServe.call(this, pl);
      if (S && S.on && r) {
        S.served++;
        S.coins += r.total | 0;
        if (r.mood === "happy") S.happy++;
        sfx.coin();
        if (!S.goalHit && S.coins >= S.st.goal) {
          S.goalHit = true;
          sfx.goal();
          G().ui.popup("Goal reached!", "Keep serving happy customers for more stars", false);
        }
        checkTotal();
      }
      return r;
    };
    const oTimeout = V.timeout;
    V.timeout = function (t) {
      oTimeout.call(this, t);
      if (S && S.on) { S.lost++; checkTotal(); }
    };
    const oEnd = T.endDay;
    T.endDay = function () {
      if (S && S.on) return finish();
      return oEnd.call(this);
    };
    const oShop = T.openShop;
    T.openShop = function (d) {
      if (S && S.on) { this.ui.popup("Market closed", S.st.lv === 2 ? "Buy upgrades in the Stall Shop between stages" : "Level 1 uses only your stall stock", true); return; }
      return oShop.call(this, d);
    };
    const oOpen = SH.openStall;
    SH.openStall = function (gg) {
      if (S && S.on && S.breakActive) {
        this.phase = "open"; this.cur = null; this.hudKey = "";
        for (const c of gg.customers.list) c.group.visible = true;
        gg.audio.bell();
        gg.ui.popup("Customers are back!", "Serve them to reach the coin goal", false);
        return;
      }
      return oOpen.call(this, gg);
    };
    if (window.__rs) {
      const oOut = window.__rs.outList;
      window.__rs.outList = function () { return S && S.on ? [] : oOut.call(this); };
    }
    const ui = g.ui, oSR = ui.showResult;
    ui.showResult = function (...a) {
      const r = oSR.apply(this, a);
      if (S && S.on && S.st.coach) setTimeout(() => { G().objects.tutorial = true; }, 60);
      return r;
    };
    const oSS = ui.showStart;
    ui.showStart = function (o) {
      oSS.call(this, o);
      if (!(o && o.resume)) startLabel();
    };
    startLabel();

    window.addEventListener("keydown", (e) => {
      if (S && S.on && (e.code === "KeyB" || e.code === "KeyG" || e.code === "KeyV")) { e.stopImmediatePropagation(); e.preventDefault(); }
    }, true);

    document.addEventListener("click", (e) => {
      const sb = e.target.closest && e.target.closest("#start-button");
      if (!sb || /resume/i.test(sb.textContent)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      openMap();
    }, true);

    const exit = setInterval(() => {
      const list = $("pause-list");
      if (!list) return;
      clearInterval(exit);
      const b = el("button", "p-row lv-exit", '<i class="mb-ico" style="--m:var(--i-home)"></i><span>Exit to Level Map</span>');
      b.setAttribute("data-testid", "pause-level-map-button");
      b.addEventListener("click", abandon);
      list.prepend(b);
    }, 300);

    ready = true;
    setInterval(tick, 200);
    requestAnimationFrame(frame);
    window.__levels = { save, spendable, spend, inStage: () => !!(S && S.on), STAGES, shop: openShop, l2: () => P.l2, seats: seatsTotal, progress: () => P, session: () => S, begin: (n) => begin(STAGES[n - 1]), finish, openMap, openResult, reset: () => { P = blank(); save(); } };
  }

  function startLabel() {
    const sb = $("start-button");
    if (!sb || /resume/i.test(sb.textContent)) return;
    for (const n of sb.childNodes) if (n.nodeType === 3) { n.nodeValue = "Start"; return; }
  }

  function checkTotal() {
    if (S && S.on && isFinite(S.st.total) && S.served + S.lost >= S.st.total && !S.ending) {
      S.ending = true;
      setTimeout(() => S && S.on && finish(), 2400);
    }
  }

  /* ---------- per-frame / HUD ---------- */
  function frame() {
    requestAnimationFrame(frame);
    if (!S || !S.on) return;
    const g = G(), SH = window.__shift;
    if (g.state !== "playing") return;
    if (S.needFirst) {
      S.needFirst = false;
      g.customers.spawn(pick(S.st.types), { x: 7, z: -1.7, front: true });
    }
    if (S.st.breakAt && !S.breakDone && !S.breakActive && g.economy.daily.time >= S.st.breakAt) startBreak();
    if (S.breakActive) endBreakCheck();
    if (SH) SH.boardKeep = true;
  }

  function tick() {
    if (!hud) return;
    const g = G();
    if (!S || !S.on || g.state !== "playing") { hud.className = "lv-hidden"; return; }
    hud.className = "";
    const st = S.st, e = g.economy;
    $("lvh-name").textContent = `Stage ${st.n} · ${st.name}`;
    $("lvh-coins").innerHTML = `<i class="coin"></i>${S.coins} / ${st.goal}`;
    $("lvh-bar").style.width = Math.min(100, (S.coins / st.goal) * 100) + "%";
    $("lvh-time").textContent = isFinite(st.total) ? `${S.served + S.lost}/${st.total} customers` : S.breakActive ? "Break" : `⏱ ${fmtT(Math.max(0, e.dayLen - (e.daily.time || 0)))}`;
    $("lvh-happy").textContent = st.lv === 2 ? `☺ ${S.happy} · Seats ${S.seats}` : `☺ ${S.happy}`;
    const stars = S.coins >= st.goal ? (S.happy >= st.h3 ? 3 : S.happy >= st.h2 ? 2 : 1) : 0;
    $("lvh-stars").innerHTML = starsHtml(stars);
    const coach = $("lv-coach"), SH = window.__shift;
    let msg = "";
    if (S.breakActive && SH) {
      msg = `PREPARATION TIME · stall closed · customers return in ${fmtT(Math.max(0, SH.CLOSED_LEN - SH.closedT))}. Finish the prep list (top left) to restock.`;
      const sk = $("sh-skip"), tt = document.querySelector("#sh-title span"), hint = $("sh-hint");
      if (sk) sk.textContent = "Open the stall now";
      if (tt) tt.textContent = "Preparation Time";
      if (hint && /3 PM|3:00/.test(hint.textContent)) hint.textContent = "All prep done. Open the stall now or wait.";
    } else if (st.coach) {
      const cur = document.querySelector('[data-testid="current-step"]');
      msg = "TUTORIAL · " + (cur ? cur.textContent.replace(/\s+/g, " ").replace(/Follow the orange arrow.*$/, "").trim() : "Wait for your customer");
    }
    coach.textContent = msg;
    coach.classList.toggle("lv-hidden", !msg);
  }

  function boot() {
    const g = G(), pp = PP();
    if (!g || !pp || !g.economy || !g.customers || !g.objects || !g.ui || !window.__shift || !window.__rs || !g.economy.__pp || !g.customers.__pp || g.state === "loading") return false;
    build();
    install();
    return true;
  }
  const iv = setInterval(() => { try { if (boot()) clearInterval(iv); } catch (e) { console.error("levels boot", e); } }, 300);
})();

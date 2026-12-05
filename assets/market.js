/* v21 Market: press Tab to open the upgrade / buy menu. Spends the level coins (pani-puri-levels-v1); levels saved in the same save under "mk". */
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const LV = () => window.__levels;
  const G = () => window.__game;
  const SAVE = () => LV() && LV().progress();

  const ICON = {
    fryer: '<svg viewBox="0 0 64 64"><ellipse cx="32" cy="42" rx="24" ry="10" fill="#3b2a22" stroke="#1d130f" stroke-width="2"/><ellipse cx="32" cy="38" rx="20" ry="7" fill="#e8a43a"/><circle cx="24" cy="36" r="5" fill="#f8c864" stroke="#9a5a14" stroke-width="1.6"/><circle cx="36" cy="38" r="5.5" fill="#f8c864" stroke="#9a5a14" stroke-width="1.6"/><circle cx="31" cy="32" r="4" fill="#f8c864" stroke="#9a5a14" stroke-width="1.6"/><path d="M14 52h36" stroke="#ff7a1c" stroke-width="4" stroke-linecap="round"/><path d="M22 20c-3-4 3-6 0-10M32 20c-3-4 3-6 0-10M42 20c-3-4 3-6 0-10" fill="none" stroke="#fff" stroke-width="2" opacity=".6" stroke-linecap="round"/></svg>',
    pourer: '<svg viewBox="0 0 64 64"><rect x="14" y="8" width="36" height="22" rx="5" fill="#bfe6f2" stroke="#4a7d8e" stroke-width="2"/><rect x="17" y="17" width="30" height="10" rx="3" fill="#6fae4a"/><rect x="28" y="30" width="8" height="12" fill="#c9c9c9" stroke="#777" stroke-width="1.6"/><path d="M32 46c4 5 5 7 5 9a5 5 0 0 1-10 0c0-2 1-4 5-9z" fill="#6fae4a" stroke="#2f6d1c" stroke-width="1.6"/></svg>',
    trays: '<svg viewBox="0 0 64 64"><rect x="8" y="40" width="48" height="12" rx="3" fill="#a86a2c" stroke="#5c3510" stroke-width="2"/><rect x="12" y="28" width="40" height="10" rx="3" fill="#c98a42" stroke="#5c3510" stroke-width="2"/><circle cx="20" cy="22" r="7" fill="#f8c864" stroke="#9a5a14" stroke-width="2"/><circle cx="33" cy="20" r="8" fill="#f8c864" stroke="#9a5a14" stroke-width="2"/><circle cx="46" cy="22" r="7" fill="#f8c864" stroke="#9a5a14" stroke-width="2"/></svg>',
    counter: '<svg viewBox="0 0 64 64"><rect x="6" y="30" width="52" height="8" rx="2" fill="#d79a4a" stroke="#5c3510" stroke-width="2"/><rect x="10" y="38" width="44" height="18" fill="#a86a2c" stroke="#5c3510" stroke-width="2"/><ellipse cx="22" cy="26" rx="9" ry="4" fill="#fff6e0" stroke="#999" stroke-width="1.6"/><ellipse cx="42" cy="26" rx="9" ry="4" fill="#fff6e0" stroke="#999" stroke-width="1.6"/><ellipse cx="32" cy="22" rx="9" ry="4" fill="#fff6e0" stroke="#999" stroke-width="1.6"/></svg>',
    filling: '<svg viewBox="0 0 64 64"><path d="M10 30h44c0 14-9 24-22 24S10 44 10 30z" fill="#c2561e" stroke="#6b2a0a" stroke-width="2"/><ellipse cx="32" cy="30" rx="22" ry="6" fill="#e0b25a"/><circle cx="24" cy="29" r="3" fill="#8b5a2b"/><circle cx="34" cy="31" r="3.4" fill="#8b5a2b"/><circle cx="41" cy="28" r="2.6" fill="#a86a2c"/><circle cx="29" cy="27" r="2" fill="#5fae3b"/></svg>',
    flavour: '<svg viewBox="0 0 64 64"><path d="M20 14h24l4 40a6 6 0 0 1-6 6H22a6 6 0 0 1-6-6z" fill="#bfe6f2" stroke="#4a7d8e" stroke-width="2"/><path d="M19 30h26l2 24a4 4 0 0 1-4 4H21a4 4 0 0 1-4-4z" fill="#5fae3b"/><circle cx="28" cy="42" r="3" fill="#c8f2a0"/><circle cx="38" cy="48" r="2.4" fill="#c8f2a0"/><rect x="24" y="8" width="16" height="6" rx="2" fill="#7a4a1a"/></svg>',
    sev: '<svg viewBox="0 0 64 64"><circle cx="32" cy="34" r="22" fill="#f8c864" stroke="#9a5a14" stroke-width="2"/><path d="M16 30c6-6 12 6 18 0s10-4 14 0M18 38c6-6 12 6 18 0s8-4 12 0M22 22c5-4 9 4 14 0" fill="none" stroke="#e8a43a" stroke-width="3" stroke-linecap="round"/><circle cx="24" cy="44" r="3.4" fill="#b266a8"/><circle cx="40" cy="42" r="3" fill="#b266a8"/><circle cx="32" cy="48" r="2.6" fill="#5fae3b"/></svg>',
    bulk: '<svg viewBox="0 0 64 64"><path d="M14 22c0-6 8-10 18-10s18 4 18 10l4 28c0 4-8 6-22 6S10 54 10 50z" fill="#c9a26a" stroke="#6b4a1e" stroke-width="2"/><path d="M14 22c4 4 32 4 36 0" fill="none" stroke="#6b4a1e" stroke-width="2"/><ellipse cx="26" cy="40" rx="6" ry="5" fill="#b8884a"/><ellipse cx="38" cy="42" rx="6" ry="5" fill="#d9b072"/><circle cx="32" cy="34" r="4" fill="#e0c066"/></svg>',
    lights: '<svg viewBox="0 0 64 64"><path d="M4 14c14 14 42 14 56 0" fill="none" stroke="#5c3510" stroke-width="2.4"/><circle cx="14" cy="22" r="5" fill="#ff5d5d"/><circle cx="26" cy="28" r="5" fill="#ffd25a"/><circle cx="38" cy="28" r="5" fill="#5fd0ff"/><circle cx="50" cy="22" r="5" fill="#8be05a"/><circle cx="14" cy="22" r="9" fill="#ff5d5d" opacity=".25"/><circle cx="26" cy="28" r="9" fill="#ffd25a" opacity=".25"/><circle cx="38" cy="28" r="9" fill="#5fd0ff" opacity=".25"/><circle cx="50" cy="22" r="9" fill="#8be05a" opacity=".25"/></svg>',
    plants: '<svg viewBox="0 0 64 64"><path d="M20 38h24l-3 18H23z" fill="#c2561e" stroke="#6b2a0a" stroke-width="2"/><path d="M32 38C22 36 14 26 16 14c10 2 16 10 16 24zM32 38c10-2 18-12 16-24-10 2-16 10-16 24z" fill="#4f9a38" stroke="#2c6a1c" stroke-width="2"/><path d="M32 38V16" stroke="#2c6a1c" stroke-width="2"/></svg>',
    banner: '<svg viewBox="0 0 64 64"><rect x="6" y="12" width="52" height="30" rx="3" fill="#d63a1f" stroke="#7a1a08" stroke-width="2"/><path d="M6 12h52" stroke="#ffd25a" stroke-width="4"/><path d="M14 27h36M20 34h24" stroke="#fff1d6" stroke-width="3.4" stroke-linecap="round"/><path d="M12 42v14M52 42v14" stroke="#5c3510" stroke-width="3"/></svg>',
    cushion: '<svg viewBox="0 0 64 64"><rect x="12" y="36" width="40" height="18" rx="6" fill="#b266a8" stroke="#6a2a62" stroke-width="2"/><path d="M12 36c0-10 10-14 20-14s20 4 20 14z" fill="#d68ad0" stroke="#6a2a62" stroke-width="2"/><circle cx="32" cy="24" r="3" fill="#ffd25a"/></svg>',
  };
  const FX = {
    bolt: '<svg viewBox="0 0 24 24"><path d="M13 2 4 14h6l-1 8 9-12h-6z" fill="#fff"/></svg>',
    up: '<svg viewBox="0 0 24 24"><path d="M12 3 4 13h5v8h6v-8h5z" fill="#fff"/></svg>',
    heart: '<svg viewBox="0 0 24 24"><path d="M12 21s-8-5.3-8-11a4.6 4.6 0 0 1 8-3 4.6 4.6 0 0 1 8 3c0 5.7-8 11-8 11z" fill="#fff"/></svg>',
    coin: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="none" stroke="#fff" stroke-width="3"/><path d="M12 7v10M9.5 9.5h4a2 2 0 0 1 0 3h-3a2 2 0 0 0 0 3h4" fill="none" stroke="#fff" stroke-width="1.8"/></svg>',
  };

  const ITEMS = [
    { id: "fryer", cat: "app", name: "Puri Fryer", icon: "fryer", fx: "bolt", desc: "Faster frying: fresh puris appear on their own", costs: [150, 320, 560], val: (l) => (l ? `+1 fresh puri every ${[0, 16, 10, 6][l]}s` : "Fry puris by hand") },
    { id: "pourer", cat: "app", name: "Pani Dispenser", icon: "pourer", fx: "bolt", desc: "Pour pani faster and waste less water", costs: [130, 280, 480], val: (l) => (l ? `Pour ${l * 15}% faster` : "Pour by pot") },
    { id: "trays", cat: "app", name: "Puri Trays", icon: "trays", fx: "up", desc: "More puris on hand at the start of a stage", costs: [90, 200, 360], val: (l) => (l ? `+${l * 18} puris at start` : "Standard trays") },
    { id: "counter", cat: "app", name: "Serving Counter", icon: "counter", fx: "up", desc: "More serving capacity: longer queue and more plates", costs: [120, 260, 440], val: (l) => (l ? `+${l} queue slot, +${l * 6} serving sets` : "Standard counter") },
    { id: "filling", cat: "food", name: "Spiced Filling", icon: "filling", fx: "coin", desc: "Premium masala filling earns more on every plate", costs: [60, 120, 200, 320], val: (l) => (l ? `+₹${l} per plate` : "Plain filling") },
    { id: "flavour", cat: "food", name: "Flavoured Pani", icon: "flavour", fx: "up", desc: "New water flavours: extra pani ingredients and a better price", costs: [80, 180, 320], val: (l) => (l ? `+${l * 4} mint, tamarind & spices, +₹${l >> 1 || 1}/plate` : "Classic pani") },
    { id: "sev", cat: "food", name: "Sev & Onion Topping", icon: "sev", fx: "coin", desc: "A crunchy topping that makes customers tip more", costs: [70, 160, 300], val: (l) => (l ? `+${l * 40}% tips` : "No topping") },
    { id: "bulk", cat: "food", name: "Bulk Potato & Chana", icon: "bulk", fx: "up", desc: "Buy in bulk: more potato, chana and chutney each stage", costs: [70, 150, 260], val: (l) => (l ? `+${l * 4} potato, chana & chutney` : "Small packs") },
    { id: "lights", cat: "decor", name: "Fairy Lights", icon: "lights", fx: "heart", desc: "A cosy glow keeps customers waiting longer", costs: [80, 170, 300], val: (l) => (l ? `+${l * 6}% patience` : "No lights") },
    { id: "plants", cat: "decor", name: "Green Plants", icon: "plants", fx: "coin", desc: "A fresh, pretty stall: customers tip more", costs: [60, 140, 250], val: (l) => (l ? `+${l * 30}% tips` : "No plants") },
    { id: "banner", cat: "decor", name: "Painted Banner", icon: "banner", fx: "coin", desc: "A bold banner draws a higher price per plate", costs: [90, 200, 350], val: (l) => (l ? `+₹${l} per plate` : "No banner") },
    { id: "cushion", cat: "decor", name: "Cushioned Stools", icon: "cushion", fx: "heart", desc: "Comfortable seating: customers are more patient", costs: [70, 150, 280], val: (l) => (l ? `+${l * 5}% patience` : "Hard stools") },
  ];
  const CATS = [
    { id: "app", label: "Appliances", sub: "Upgrade your equipment" },
    { id: "food", label: "Ingredients", sub: "Better food, better profit" },
    { id: "decor", label: "Decor", sub: "Make your stall shine" },
  ];
  const TAB_ICON = { app: ICON.fryer, food: ICON.filling, decor: ICON.lights };

  const lvl = (id) => { const p = SAVE(); return p && p.mk ? p.mk[id] | 0 : 0; };
  const fx = () => {
    const L = lvl;
    return {
      fryer: L("fryer"), dispenser: L("pourer"),
      price: L("filling") + (L("flavour") >> 1 || (L("flavour") ? 1 : 0)) + L("banner"),
      patience: 1 + 0.06 * L("lights") + 0.05 * L("cushion"),
      tipK: 1 + 0.4 * L("sev") + 0.3 * L("plants"),
      queue: L("counter"),
      stock: { puris: 18 * L("trays"), serving: 6 * L("counter"), mintLeaves: 4 * L("flavour"), tamarind: 4 * L("flavour"), spices: 4 * L("flavour"), potato: 4 * L("bulk"), chana: 4 * L("bulk"), chutney: 4 * L("bulk") },
    };
  };

  let root, cat = "app", open = false, mode = null, toastT = 0, prev = null;
  const coins = () => (LV() ? LV().spendable() | 0 : 0);

  function tone(c, f, t, d, type, v) {
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, c.currentTime + t);
    g.gain.exponentialRampToValueAtTime(v, c.currentTime + t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + t + d);
    o.connect(g); g.connect(c.destination); o.start(c.currentTime + t); o.stop(c.currentTime + t + d + 0.02);
  }
  function beep(kind) {
    try {
      const a = G() && G().audio;
      if (a && a.enabled === false) return;
      const A = window.AudioContext || window.webkitAudioContext;
      const c = (beep.c = beep.c || new A());
      if (c.state === "suspended") c.resume();
      if (kind === "bad") { tone(c, 190, 0, 0.18, "square", 0.05); tone(c, 140, 0.1, 0.2, "square", 0.05); }
      else if (kind === "max") {
        [784, 988, 1175, 1568, 1976, 2349].forEach((f, i) => { tone(c, f, i * 0.07, 0.28, "triangle", 0.09); tone(c, f * 2, i * 0.07, 0.2, "sine", 0.03); });
        tone(c, 3136, 0.5, 0.5, "sine", 0.04);
      } else {
        tone(c, 1568, 0, 0.16, "triangle", 0.09); tone(c, 2093, 0.07, 0.3, "triangle", 0.09);
        tone(c, 3136, 0.07, 0.2, "sine", 0.03); tone(c, 2637, 0.16, 0.25, "sine", 0.04);
      }
    } catch (e) {}
  }

  function burst(el, big) {
    if (!el) return;
    const n = big ? 22 : 12, cols = ["#fff3a8", "#ffd25a", "#ffffff", big ? "#7bff8a" : "#ffc42e"];
    for (let i = 0; i < n; i++) {
      const p = document.createElement("i");
      p.className = "mk-spark" + (i % 3 === 0 ? " star" : "");
      const ang = (i / n) * Math.PI * 2 + Math.random() * 0.5, d = (big ? 90 : 60) + Math.random() * 40;
      p.style.setProperty("--dx", Math.cos(ang) * d + "px");
      p.style.setProperty("--dy", Math.sin(ang) * d - 20 + "px");
      p.style.background = cols[i % cols.length];
      p.style.animationDelay = Math.random() * 0.1 + "s";
      el.appendChild(p);
      setTimeout(() => p.remove(), 1000);
    }
    if (big) {
      const t = document.createElement("b");
      t.className = "mk-maxfx"; t.textContent = "MAXED!";
      el.appendChild(t);
      setTimeout(() => t.remove(), 1300);
    }
  }

  function card(it) {
    const l = lvl(it.id), max = it.costs.length, maxed = l >= max, cost = it.costs[l], poor = !maxed && coins() < cost;
    return (
      `<article class="mk-card ${maxed ? "maxed" : ""}" data-testid="market-item-${it.id}">` +
      `<div class="mk-badge" data-testid="market-level-${it.id}">${l}/${max}</div>` +
      `<div class="mk-pic ${it.cat === "decor" ? "prevable" : ""}" ${it.cat === "decor" ? `data-prev="${it.id}" data-testid="market-preview-${it.id}" role="button" tabindex="0" aria-label="Preview ${it.name}"` : ""}>${ICON[it.icon]}${it.cat === "decor" ? '<span class="mk-eye"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>Preview</span>' : ""}</div>` +
      `<div class="mk-info"><h3>${it.name}</h3><i class="mk-fx">${FX[it.fx]}</i>` +
      `<p class="mk-desc">${it.desc}</p>` +
      `<p class="mk-eff" data-testid="market-effect-${it.id}">${it.val(l)}${maxed ? "" : ` <b>›</b> ${it.val(l + 1)}`}</p></div>` +
      (maxed
        ? `<button class="mk-buy done" disabled data-testid="market-buy-${it.id}">MAXED</button>`
        : `<button class="mk-buy ${poor ? "poor" : ""}" data-buy="${it.id}" data-testid="market-buy-${it.id}"><i class="mk-coin"></i>${cost}</button>`) +
      `</article>`
    );
  }

  function bulbs(n, hl) {
    const cols = ["#ff5d5d", "#ffd25a", "#5fd0ff", "#8be05a", "#ff9ad5"];
    let s = "";
    for (let k = 0; k < n; k++) {
      const y = 58 + k * 13;
      s += `<path d="M62 ${y}Q200 ${y + 26} 338 ${y}" fill="none" stroke="#3a2412" stroke-width="1.6"/>`;
      for (let i = 0; i < 9; i++) {
        const t = (i + 0.5) / 9, x = 62 + 276 * t, yy = y + 26 * 2 * t * (1 - t) * 1 + 2;
        s += `<circle cx="${x}" cy="${yy + 4}" r="4.2" fill="${cols[(i + k) % 5]}"/><circle cx="${x}" cy="${yy + 4}" r="9" fill="${cols[(i + k) % 5]}" opacity=".28" class="${hl ? "tw" : ""}" style="animation-delay:${(i * 0.13).toFixed(2)}s"/>`;
      }
    }
    return s;
  }
  function plants(n) {
    const xs = [48, 352, 100];
    let s = "";
    for (let i = 0; i < n; i++) {
      const x = xs[i];
      s += `<g transform="translate(${x} 188)"><path d="M-12 0h24l-3 22h-18z" fill="#c2561e" stroke="#6b2a0a" stroke-width="1.6"/><path d="M0 0C-12-2-20-14-18-28-8-26 0-16 0 0zM0 0C12-2 20-14 18-28 8-26 0-16 0 0zM0 0C-3-10-3-22 0-34 3-22 3-10 0 0z" fill="#4f9a38" stroke="#2c6a1c" stroke-width="1.4"/></g>`;
    }
    return s;
  }
  function banner(n) {
    if (!n) return "";
    const w = 90 + n * 26, x = 200 - w / 2;
    let s = `<g><rect x="${x}" y="22" width="${w}" height="26" rx="3" fill="#d63a1f" stroke="${n >= 2 ? "#ffd25a" : "#7a1a08"}" stroke-width="${n >= 2 ? 3 : 2}"/><path d="M${x + 12} 31h${w - 24}M${x + 22} 40h${w - 44}" stroke="#fff1d6" stroke-width="3" stroke-linecap="round"/><path d="M${x + 10} 22V12M${x + w - 10} 22V12" stroke="#5c3510" stroke-width="2"/>`;
    if (n >= 3) for (let i = 0; i < 7; i++) s += `<path d="M${x + 8 + i * ((w - 16) / 6)} 49l-6 11h12z" fill="${["#ffd25a", "#5fd0ff", "#ff5d5d"][i % 3]}"/>`;
    return s + "</g>";
  }
  function stools(n) {
    let s = "";
    [110, 200, 290].forEach((x, i) => {
      s += `<g transform="translate(${x} 232)"><rect x="-4" y="0" width="8" height="18" fill="#5c3510"/><ellipse cx="0" cy="0" rx="22" ry="7" fill="${i < n ? "#d68ad0" : "#8a5a2a"}" stroke="${i < n ? "#6a2a62" : "#4a2a0a"}" stroke-width="2"/>${i < n ? '<circle cx="0" cy="-3" r="2.4" fill="#ffd25a"/>' : ""}</g>`;
    });
    return s;
  }
  function scene(lv, hlId) {
    const g = (id, inner) => `<g class="${hlId === id ? "mk-new" : ""}">${inner}</g>`;
    return (
      `<svg viewBox="0 0 400 270" class="mk-scene" data-testid="market-preview-scene"><defs><linearGradient id="mkSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c2646"/><stop offset="1" stop-color="#4a3a5a"/></linearGradient></defs>` +
      `<rect width="400" height="270" fill="url(#mkSky)"/><rect y="204" width="400" height="66" fill="#3b2f2a"/><rect y="204" width="400" height="5" fill="#5a4a40"/>` +
      `<path d="M50 52h300l24 30H26z" fill="#e4572e"/><path d="M50 52h37l-12 30H26zM124 52h37l-9 30h-37zM198 52h37l-3 30h-37zM272 52h37l3 30h-37zM346 52h4l24 30h-33z" fill="#fff1d6" opacity=".92"/>` +
      `<rect x="62" y="82" width="8" height="120" fill="#6b4a2a"/><rect x="330" y="82" width="8" height="120" fill="#6b4a2a"/>` +
      `<rect x="70" y="150" width="260" height="14" rx="3" fill="#c98a42" stroke="#5c3510" stroke-width="2"/><rect x="76" y="164" width="248" height="38" fill="#a86a2c" stroke="#5c3510" stroke-width="2"/>` +
      `<ellipse cx="150" cy="146" rx="22" ry="7" fill="#c2561e"/><ellipse cx="205" cy="146" rx="17" ry="6" fill="#f8c864" stroke="#9a5a14" stroke-width="1.5"/><ellipse cx="250" cy="146" rx="16" ry="6" fill="#6fae4a"/>` +
      g("lights", bulbs(lv.lights, hlId === "lights")) + g("banner", banner(lv.banner)) + g("plants", plants(lv.plants)) + g("cushion", stools(lv.cushion)) +
      `</svg>`
    );
  }
  function renderPrev() {
    const it = ITEMS.find((x) => x.id === prev.id), l = lvl(it.id), max = it.costs.length;
    const shown = prev.after ? Math.min(max, l + 1) : l;
    const lv = { lights: lvl("lights"), banner: lvl("banner"), plants: lvl("plants"), cushion: lvl("cushion") };
    if (it.id in lv) lv[it.id] = shown;
    const maxed = l >= max, cost = it.costs[l], poor = !maxed && coins() < cost;
    const el = root.querySelector(".mk-prev");
    el.innerHTML =
      `<div class="mk-prev-card" data-testid="market-preview-panel"><button class="mk-x sm" data-prev-close data-testid="market-preview-close" aria-label="Close preview">×</button>` +
      `<h3>${it.name} <small>Level ${shown}/${max}</small></h3>` +
      `<div class="mk-prev-view">${scene(lv, prev.after && !maxed ? it.id : null)}</div>` +
      `<div class="mk-prev-sw"><button class="${!prev.after ? "on" : ""}" data-prev-mode="before" data-testid="market-preview-before">Now</button><button class="${prev.after ? "on" : ""}" data-prev-mode="after" data-testid="market-preview-after">After buying</button></div>` +
      `<p class="mk-eff">${it.val(l)}${maxed ? "" : ` <b>›</b> ${it.val(l + 1)}`}</p>` +
      (maxed ? `<button class="mk-buy done" disabled>MAXED</button>` : `<button class="mk-buy ${poor ? "poor" : ""}" data-buy="${it.id}" data-testid="market-preview-buy"><i class="mk-coin"></i>${cost}</button>`) +
      `</div>`;
  }
  function openPrev(id) { prev = { id, after: true }; root.querySelector(".mk-prev").classList.add("on"); renderPrev(); }
  function closePrev() { prev = null; root.querySelector(".mk-prev").classList.remove("on"); }

  function render() {
    if (!root) return;
    const list = ITEMS.filter((x) => x.cat === cat);
    const c = CATS.find((x) => x.id === cat);
    root.querySelector(".mk-grid").innerHTML = list.map(card).join("");
    root.querySelector(".mk-sub").textContent = c.sub;
    root.querySelectorAll(".mk-tab").forEach((t) => t.classList.toggle("on", t.dataset.cat === cat));
    root.querySelector("[data-mk-coins]").textContent = coins();
    root.querySelector(".mk-coins").title = LV().inStage() ? "Includes coins earned this stage" : "Your coins";
    root.querySelector(".mk-live").classList.toggle("on", LV().inStage());
  }

  function toast(msg, bad) {
    const t = root.querySelector(".mk-toast");
    t.textContent = msg;
    t.className = "mk-toast on" + (bad ? " bad" : "");
    clearTimeout(toastT);
    toastT = setTimeout(() => t.classList.remove("on"), 2200);
  }

  function buy(id) {
    const it = ITEMS.find((x) => x.id === id), p = SAVE();
    if (!it || !p) return;
    p.mk = p.mk || {};
    const l = p.mk[id] | 0, cost = it.costs[l];
    if (cost == null) return;
    if (coins() < cost) { beep("bad"); toast(`You need ${cost - coins()} more coins`, true); return; }
    if (!LV().spend(cost)) return;
    p.mk[id] = l + 1;
    LV().save();
    const maxed = l + 1 >= it.costs.length;
    beep(maxed ? "max" : "buy");
    render();
    if (prev) renderPrev();
    const el = root.querySelector(`[data-testid="market-item-${id}"]`);
    if (el) { el.classList.add(maxed ? "bought-max" : "bought"); setTimeout(() => el.classList.remove("bought", "bought-max"), 900); burst(el, maxed); }
    if (prev) burst(root.querySelector(".mk-prev-card"), maxed);
    toast(maxed ? `${it.name} is fully upgraded!` : `${it.name} upgraded to level ${l + 1}!`);
  }

  function build() {
    root = document.createElement("div");
    root.id = "market-root";
    root.className = "mk-hidden";
    root.setAttribute("data-testid", "market-menu");
    root.innerHTML =
      `<div class="mk-dim"></div><div class="mk-panel">` +
      `<div class="mk-ribbon"><h2 data-testid="market-title">MARKET</h2></div>` +
      `<button class="mk-x" data-mk-close data-testid="market-close-button" aria-label="Close market">×</button>` +
      `<div class="mk-coins" data-testid="market-coins"><i class="mk-coin"></i><b data-mk-coins>0</b><small class="mk-live">incl. this stage</small></div>` +
      `<p class="mk-sub"></p><div class="mk-grid" data-testid="market-grid"></div>` +
      `<div class="mk-tabs">${CATS.map((c) => `<button class="mk-tab" data-cat="${c.id}" data-testid="market-tab-${c.id}"><span>${TAB_ICON[c.id]}</span><em>${c.label}</em></button>`).join("")}</div>` +
      `<p class="mk-hint">Press <kbd>Tab</kbd> or <kbd>Esc</kbd> to close · <kbd>←</kbd><kbd>→</kbd> switch tab</p>` +
      `<div class="mk-prev" data-testid="market-preview"></div><div class="mk-toast" data-testid="market-toast"></div></div>`;
    document.body.appendChild(root);
    root.addEventListener("click", (e) => {
      e.stopPropagation();
      const b = e.target.closest("[data-buy]"), t = e.target.closest("[data-cat]"), pv = e.target.closest("[data-prev]"), pm = e.target.closest("[data-prev-mode]");
      if (b) buy(b.dataset.buy);
      else if (pv) openPrev(pv.dataset.prev);
      else if (pm) { prev.after = pm.dataset.prevMode === "after"; renderPrev(); }
      else if (e.target.closest("[data-prev-close]") || e.target.classList.contains("mk-prev")) closePrev();
      else if (t) { cat = t.dataset.cat; render(); }
      else if (e.target.closest("[data-mk-close]") || e.target.classList.contains("mk-dim")) close();
    });
  }

  function lvVisible() {
    const r = $("lv-root");
    return !!r && !r.classList.contains("lv-hidden") && r.className.trim() !== "" && r.innerHTML !== "";
  }

  function openMenu() {
    const g = G();
    if (!g || !LV() || open) return;
    if (g.state === "playing") {
      mode = "game";
      g.state = "market";
      g.halt(); g.input.setEnabled(false); g.input.releaseLock();
    } else if (lvVisible()) mode = "overlay";
    else return;
    if (!root) build();
    open = true;
    render();
    root.className = "";
    root.querySelector(".mk-panel").classList.remove("pop"); void root.offsetWidth; root.querySelector(".mk-panel").classList.add("pop");
  }

  function close() {
    if (!open) return;
    open = false;
    closePrev();
    root.className = "mk-hidden";
    const g = G();
    if (mode === "game" && g.state === "market") {
      g.state = "playing";
      g.ui.showHud(g.input.isTouch);
      g.input.setEnabled(true);
      g.input.requestLock();
    }
    mode = null;
  }

  window.addEventListener("keydown", (e) => {
    if (e.code === "Tab") {
      e.preventDefault(); e.stopImmediatePropagation();
      if (!e.repeat) (open ? close : openMenu)();
    } else if (open) {
      if (e.code === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); prev ? closePrev() : close(); }
      else if (e.code === "ArrowLeft" || e.code === "ArrowRight") {
        const i = CATS.findIndex((c) => c.id === cat), n = (i + (e.code === "ArrowRight" ? 1 : CATS.length - 1)) % CATS.length;
        cat = CATS[n].id; render(); e.preventDefault();
      }
    }
  }, true);

  function touchBtn() {
    const tc = $("touch-controls");
    if (!tc || $("mk-btn")) return;
    const b = document.createElement("button");
    b.id = "mk-btn"; b.className = "touch-btn mk-touch"; b.setAttribute("data-testid", "touch-market-button");
    b.setAttribute("aria-label", "Open Market");
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="#fff6e5" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9h18l-1.5 10a2 2 0 0 1-2 1.7H6.500a2 2 0 0 1-2-1.700z"/><path d="M8 9V6a4 4 0 0 1 8 0v3"/></svg><span>Market</span>';
    const act = (e) => { e.preventDefault(); e.stopPropagation(); open ? close() : openMenu(); };
    b.addEventListener("pointerdown", act);
    b.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); });
    tc.appendChild(b);
  }
  touchBtn();
  window.addEventListener("load", touchBtn);

  window.__market = { fx, items: ITEMS, open: openMenu, close, isOpen: () => open, buy };
})();

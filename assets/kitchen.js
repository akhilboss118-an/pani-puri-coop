/* v14 kitchen host: DOM, SVG stations, audio, and hooks into the v13 game (stall hours / stock / economy) */
(function () {
  const E = window.CookEngine;
  if (!E) return;
  const A = E.actions, CFG = E.CFG;
  const ORDER = ["boil", "fry", "chutney"];
  const PREP_TASK = { boil: "boil", fry: "fry", chutney: "pani" };
  const SPOT_NAME = { boil: "Aloo Boil Shop", fry: "Puri Fry Shop", chutney: "chutney spot at your stall" };
  const GOAL = { boil: ["potato", 4], fry: ["puris", 12], chutney: ["chutney", 4] };
  const $ = (s, r = document) => r.querySelector(s);
  let k = E.createKitchen();
  let cur = "boil", open = false, collected = {}, lastT = 0, day = null, toastT = 0;
  let bar, panel, nearEl, els = {};

  const lerp = (a, b, t) => a + (b - a) * t;
  function hex(c) { return [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)); }
  function colorAt(stops, p) {
    if (p <= stops[0][0]) return stops[0][1];
    for (let i = 1; i < stops.length; i++) {
      if (p <= stops[i][0]) {
        const [p0, c0] = stops[i - 1], [p1, c1] = stops[i], t = (p - p0) / (p1 - p0), a = hex(c0), b = hex(c1);
        return "rgb(" + a.map((v, j) => Math.round(lerp(v, b[j], t))).join(",") + ")";
      }
    }
    return stops[stops.length - 1][1];
  }
  const PURI = [[0, "#efe0b8"], [0.6, "#e8c27a"], [1, "#d9902f"], [1.3, "#8a4a1a"], [1.5, "#2a1608"]];
  const POTATO = [[0, "#d8c48a"], [0.6, "#e9d79a"], [1, "#f2e3a8"], [1.35, "#c9a56a"], [1.7, "#6a4a2a"]];
  const CHUT = [[0, "#b96a2a"], [1, "#7a3b14"], [1.4, "#4a2008"], [1.8, "#1a0a04"]];

  /* ---------- audio ---------- */
  const AU = {
    ctx: null, nodes: null,
    on() { const t = document.getElementById("sound-toggle"); return !t || /on/i.test(t.textContent); },
    init() {
      if (this.ctx) { if (this.ctx.state === "suspended") this.ctx.resume(); return; }
      try {
        const C = window.AudioContext || window.webkitAudioContext, ctx = new C(), len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        const mk = (type, freq) => { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = buf; s.loop = true; f.type = type; f.frequency.value = freq; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(ctx.destination); s.start(); return g; };
        this.ctx = ctx;
        this.nodes = { flame: mk("bandpass", 700), bubble: mk("lowpass", 380), sizzle: mk("highpass", 3200) };
      } catch (e) { this.ctx = null; }
    },
    loops(st) {
      if (!this.ctx || !this.nodes) return;
      const on = this.on() && open && st && !document.hidden, t = this.ctx.currentTime;
      let fl = 0, bu = 0, si = 0;
      if (on) {
        if (E.lit(k, st)) fl = 0.012 * st.knob;
        if (st.type !== "fry" && st.liquid > 0.05) bu = clamp01((st.temp - 70) / 30) * (0.05 + (st.temp >= 99 ? 0.05 : 0));
        if (st.type === "fry" && st.food) si = clamp01((st.temp - 140) / 70) * 0.09;
      }
      this.nodes.flame.gain.setTargetAtTime(fl, t, 0.1);
      this.nodes.bubble.gain.setTargetAtTime(bu, t, 0.15);
      this.nodes.sizzle.gain.setTargetAtTime(si, t, 0.1);
    },
    beep(freq, dur, type = "sine", vol = 0.08, freq2) {
      if (!this.on()) return;
      this.init();
      if (!this.ctx) return;
      const c = this.ctx, o = c.createOscillator(), g = c.createGain(), t = c.currentTime;
      o.type = type; o.frequency.setValueAtTime(freq, t);
      if (freq2) o.frequency.linearRampToValueAtTime(freq2, t + dur);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + 0.02);
    },
    tap() { this.beep(520, 0.05, "triangle", 0.05); },
    ok() { this.beep(660, 0.12, "sine", 0.08, 990); },
    bad() { this.beep(220, 0.35, "sawtooth", 0.07, 110); },
    deny() { this.beep(180, 0.12, "square", 0.04); },
    ding() { this.beep(1200, 0.25, "sine", 0.07); },
  };
  const clamp01 = (v) => Math.max(0, Math.min(1, v));

  /* ---------- svg scenes ---------- */
  function bubbles(n, x0, x1, y) {
    let s = "";
    for (let i = 0; i < n; i++) s += `<circle class="kc-bub" cx="${x0 + ((x1 - x0) * (i + 0.5)) / n}" cy="${y - (i % 3) * 6}" r="${3 + (i % 3)}" fill="#fff" fill-opacity=".7" style="animation-delay:${(i * 0.17).toFixed(2)}s"/>`;
    return s;
  }
  function scene(type) {
    const fry = type === "fry";
    const liquidCol = fry ? "#e8b830" : type === "chutney" ? "#8a4a1c" : "#7ec8e3";
    const vessel = fry
      ? `<path d="M150 92 L312 92 Q300 172 231 172 Q162 172 150 92 Z" fill="#2c2c30" stroke="#101012" stroke-width="3"/><rect x="138" y="90" width="18" height="8" rx="3" fill="#2c2c30"/><rect x="306" y="90" width="18" height="8" rx="3" fill="#2c2c30"/>`
      : `<rect x="166" y="92" width="130" height="80" rx="10" fill="#b9bec6" stroke="#6b7078" stroke-width="3"/><rect x="152" y="104" width="16" height="9" rx="4" fill="#6b7078"/><rect x="294" y="104" width="16" height="9" rx="4" fill="#6b7078"/>`;
    const clipPath = fry ? "M158 98 L304 98 Q293 166 231 166 Q169 166 158 98 Z" : "M172 98 H290 V166 H172 Z";
    let food = "";
    if (type === "boil") for (let i = 0; i < 6; i++) food += `<ellipse class="kc-food" cx="${190 + (i % 3) * 22 + (i > 2 ? 11 : 0)}" cy="${146 + (i > 2 ? 12 : 0)}" rx="10" ry="8" />`;
    if (fry) for (let i = 0; i < 7; i++) food += `<circle class="kc-food" cx="${186 + (i % 4) * 20 + (i > 3 ? 10 : 0)}" cy="${118 + (i > 3 ? 18 : 0)}" r="9"/>`;
    if (type === "chutney") food = `<rect class="kc-food" x="174" y="100" width="114" height="64" rx="6" style="opacity:0"/>`;
    const lid = fry || type === "chutney" ? "" : `<g class="kc-lid" id="kc-lid"><ellipse cx="231" cy="90" rx="74" ry="9" fill="#9aa0a8" stroke="#6b7078" stroke-width="2"/><rect x="224" y="76" width="14" height="8" rx="3" fill="#333"/></g>`;
    const tools = {
      boil: `<g class="kc-tool" id="kc-t-strainer"><path d="M326 120 a24 24 0 0 0 48 0 Z" fill="#c9ccd2" stroke="#6b7078" stroke-width="2"/><path d="M332 126h36M338 134h24M350 114v32" stroke="#6b7078" stroke-width="1.5"/><path d="M374 120 l16 -22" stroke="#6b7078" stroke-width="5" stroke-linecap="round"/></g><text x="350" y="168" text-anchor="middle" font-size="11" fill="#d9c9a8">Strainer</text>`,
      fry: `<g class="kc-tool" id="kc-t-tongs"><path d="M334 92 L346 166 M358 92 L346 166" stroke="#c9ccd2" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M342 160 q4 8 8 0" stroke="#c9ccd2" stroke-width="4" fill="none"/></g><g class="kc-tool" id="kc-t-jhara"><ellipse cx="381" cy="146" rx="13" ry="16" fill="#c9ccd2" stroke="#6b7078" stroke-width="2"/><circle cx="376" cy="140" r="1.6" fill="#6b7078"/><circle cx="386" cy="140" r="1.6" fill="#6b7078"/><circle cx="381" cy="148" r="1.6" fill="#6b7078"/><circle cx="376" cy="154" r="1.6" fill="#6b7078"/><circle cx="386" cy="154" r="1.6" fill="#6b7078"/><path d="M381 130 V92" stroke="#6b7078" stroke-width="4" stroke-linecap="round"/></g><text x="334" y="180" font-size="10" fill="#d9c9a8">Tongs</text><text x="365" y="180" font-size="10" fill="#d9c9a8">Jhara</text>`,
      chutney: `<g class="kc-tool" id="kc-t-ladle"><circle cx="350" cy="152" r="16" fill="#c9ccd2" stroke="#6b7078" stroke-width="2"/><path d="M350 136 L372 92" stroke="#6b7078" stroke-width="5" stroke-linecap="round"/></g><text x="350" y="180" text-anchor="middle" font-size="11" fill="#d9c9a8">Ladle</text>`,
    }[type];
    return `<svg class="kc-svg" viewBox="0 0 400 260" role="img" aria-label="${E.TYPES[type].label} station" data-testid="station-svg-${type}">
<rect width="400" height="260" fill="#3a2316"/><rect x="0" y="206" width="400" height="54" fill="#6b4226"/><rect x="0" y="202" width="400" height="8" fill="#8a5a33"/>
<path d="M44 68 C44 14 128 14 142 120 S196 206 226 204" stroke="#1d1d1f" stroke-width="5" fill="none" stroke-linecap="round"/>
<g data-testid="gas-cylinder"><rect x="16" y="94" width="56" height="116" rx="18" fill="#d8392b"/><rect x="30" y="76" width="28" height="24" rx="5" fill="#8f8f95"/><circle cx="44" cy="70" r="9" fill="#3a3a3e"/><text x="44" y="150" text-anchor="middle" fill="#fff" font-size="14" font-weight="700">GAS</text><rect x="24" y="170" width="40" height="9" rx="4" fill="#00000066"/><rect id="kc-cylfill" x="24" y="170" width="40" height="9" rx="4" fill="#ffd23f"/></g>
<ellipse cx="231" cy="206" rx="64" ry="9" fill="#2a2a2e"/>
<g class="kc-flame" id="kc-flame"><path d="M204 204 Q207 190 215 194 Q219 178 231 170 Q243 178 247 194 Q255 190 258 204 Z" fill="#ff8a1d"/><path d="M216 204 Q221 188 231 180 Q241 188 246 204 Z" fill="#ffd54a"/><path d="M224 204 Q231 192 238 204 Z" fill="#5fb8ff"/></g>
<rect x="188" y="172" width="86" height="5" rx="2" fill="#18181a"/><rect x="194" y="177" width="5" height="26" fill="#18181a"/><rect x="263" y="177" width="5" height="26" fill="#18181a"/>
${vessel}
<clipPath id="kc-clip-${type}"><path d="${clipPath}"/></clipPath>
<g clip-path="url(#kc-clip-${type})"><rect id="kc-liquid" x="150" y="166" width="170" height="0" fill="${liquidCol}" fill-opacity="${fry ? 0.92 : 0.75}"/>${food}<g>${bubbles(8, 176, 286, 150)}</g></g>
${lid}
<g class="kc-steam" id="kc-steam"><path d="M200 74 q-8 -14 0 -26 t0 -26" stroke="#fff" stroke-opacity=".55" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M232 70 q-8 -14 0 -26 t0 -26" stroke="#fff" stroke-opacity=".55" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M264 74 q-8 -14 0 -26 t0 -26" stroke="#fff" stroke-opacity=".55" stroke-width="5" fill="none" stroke-linecap="round"/></g>
<g class="kc-smoke" id="kc-smoke"><path d="M205 84 q-10 -14 0 -26 t0 -26" stroke="#222" stroke-opacity=".7" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M250 84 q-10 -14 0 -26 t0 -26" stroke="#222" stroke-opacity=".7" stroke-width="8" fill="none" stroke-linecap="round"/></g>
${tools}
<g id="kc-knobg" data-testid="burner-knob-visual"><circle cx="360" cy="228" r="20" fill="#d0d0d4" stroke="#333" stroke-width="3"/><g id="kc-knobneedle" style="transform-origin:360px 228px;transition:transform .25s"><rect x="357" y="210" width="6" height="16" rx="3" fill="#d8392b"/></g><text x="318" y="250" font-size="10" fill="#d9c9a8">OFF</text><text x="388" y="250" font-size="10" fill="#d9c9a8" text-anchor="end">HIGH</text></g>
</svg>`;
  }

  /* ---------- DOM ---------- */
  const ACTIONS = {
    boil: [
      { id: "water", label: "Add water", sub: "+ a jug", fn: () => A.addLiquid(k, "boil") },
      { id: "food", label: "Add potatoes", sub: "into the pot", fn: () => A.addFood(k, "boil") },
      { id: "lid", label: "Lid", sub: "on / off", fn: () => A.toggleLid(k, "boil"), tog: (s) => s.lid },
      { id: "lift", label: "Strain", sub: "to the tray", fn: () => A.lift(k, "boil"), go: true },
    ],
    fry: [
      { id: "oil", label: "Pour oil", sub: "into kadhai", fn: () => A.addLiquid(k, "fry") },
      { id: "food", label: "Add puris", sub: "from the tray", fn: () => A.addFood(k, "fry") },
      { id: "flip", label: "Tongs", sub: "flip once", fn: () => A.flip(k, "fry") },
      { id: "lift", label: "Jhara", sub: "lift to tray", fn: () => A.lift(k, "fry"), go: true },
    ],
    chutney: [
      { id: "water", label: "Add water", sub: "+ a jug", fn: () => A.addLiquid(k, "chutney") },
      { id: "food", label: "Add tamarind", sub: "and jaggery", fn: () => A.addFood(k, "chutney") },
      { id: "stir", label: "Ladle", sub: "stir", fn: () => A.stir(k, "chutney") },
      { id: "lift", label: "Pour out", sub: "to the tray", fn: () => A.lift(k, "chutney"), go: true },
    ],
  };

  function build() {
    bar = document.createElement("div");
    bar.id = "kc-bar";
    bar.className = "hidden";
    bar.setAttribute("data-testid", "kitchen-bar");
    bar.innerHTML = `<div class="kc-gas" data-testid="gas-level"><span>GAS</span><span class="gauge"><i id="kcb-gas"></i></span><span id="kcb-gas-n">100%</span></div>` +
      ORDER.map((id) => `<button class="kc-chip" data-st="${id}" data-testid="station-chip-${id}"><b>${E.TYPES[id].short}</b><span class="s">Idle</span></button>`).join("");
    document.body.appendChild(bar);
    panel = document.createElement("div");
    panel.id = "kc-panel";
    nearEl = document.createElement("div");
    nearEl.id = "kc-near";
    nearEl.setAttribute("data-testid", "station-near-prompt");
    document.body.appendChild(nearEl);
    panel.className = "hidden";
    panel.setAttribute("data-testid", "kitchen-panel");
    panel.innerHTML = `<div class="kc-head"><h3 id="kc-title" data-testid="station-title"></h3><div class="kc-gas" data-testid="panel-gas"><span class="gauge"><i id="kcp-gas"></i></span><span id="kcp-gas-n"></span></div><button class="kc-btn danger" style="min-height:44px;flex-direction:row" id="kc-swap" data-testid="swap-cylinder-button">Swap gas</button><button class="kc-x" id="kc-close" aria-label="Close kitchen" data-testid="kitchen-close-button">&times;</button></div>
<div class="kc-chips" id="kc-chips"></div>
<div class="kc-prompt" id="kc-prompt" data-testid="quest-prompt" role="status" aria-live="polite"></div>
<div class="kc-stage" id="kc-stage"><div class="kc-toast" id="kc-toast" data-testid="kitchen-toast"></div><div class="kc-pause">Paused</div></div>
<div class="kc-meters"><div class="kc-meter" data-testid="temp-meter"><div class="lab"><span id="kc-temp-l">Temperature</span><b id="kc-temp-v"></b></div><div class="kc-track" id="kc-temp"></div></div><div class="kc-meter" data-testid="cook-meter"><div class="lab"><span>Cooking</span><b id="kc-cook-v"></b></div><div class="kc-track" id="kc-cook"></div></div></div>
<div class="kc-knob"><span>Heat</span>${["Off", "Low", "Med", "High"].map((n, i) => `<button class="kc-btn" data-knob="${i}" data-testid="burner-level-${n.toLowerCase()}">${n}<small>${i + 1 > 3 ? "" : "key " + i}</small></button>`).join("")}</div>
<div class="kc-actions" id="kc-actions"></div>
<div class="kc-tray"><div class="slots" id="kc-slots" data-testid="serving-tray"></div><button class="kc-btn go" id="kc-collect" data-testid="collect-tray-button">Send to stall<small id="kc-collect-s"></small></button></div>`;
    document.body.appendChild(panel);
    els = { title: $("#kc-title"), prompt: $("#kc-prompt"), stage: $("#kc-stage"), toast: $("#kc-toast"), temp: $("#kc-temp"), cook: $("#kc-cook"), tempV: $("#kc-temp-v"), cookV: $("#kc-cook-v"), actions: $("#kc-actions"), slots: $("#kc-slots"), collectS: $("#kc-collect-s") };
    $("#kc-chips").innerHTML = ORDER.map((id) => `<button class="kc-chip" data-st="${id}" data-testid="panel-chip-${id}"><b>${E.TYPES[id].short}</b><span class="s">Idle</span></button>`).join("");
    bar.addEventListener("click", (ev) => { const c = ev.target.closest(".kc-chip"); if (c) tryShow(c.dataset.st); });
    panel.addEventListener("click", (ev) => {
      const c = ev.target.closest(".kc-chip");
      if (c) return show(c.dataset.st);
      const kb = ev.target.closest("[data-knob]");
      if (kb) return act(() => A.setKnob(k, cur, +kb.dataset.knob));
      const ab = ev.target.closest("[data-act]");
      if (ab) return act(ACTIONS[cur][+ab.dataset.act].fn);
    });
    $("#kc-close").addEventListener("click", hide);
    $("#kc-collect").addEventListener("click", () => act(() => A.collect(k)));
    $("#kc-swap").addEventListener("click", () => act(() => A.swapCylinder(k)));
    window.addEventListener("keydown", (ev) => {
      if (!open) return;
      if (ev.key === "Escape" || ev.key.toLowerCase() === "x") { hide(); ev.preventDefault(); }
      else if (/^[0-3]$/.test(ev.key)) act(() => A.setKnob(k, cur, +ev.key));
      ev.stopPropagation(); ev.stopImmediatePropagation();
    }, true);
    window.addEventListener("keyup", (ev) => { if (open) { ev.stopPropagation(); ev.stopImmediatePropagation(); } }, true);
  }

  function act(fn) {
    AU.init();
    const r = fn();
    if (r) AU.tap();
    handle(E.drain(k));
    render();
  }

  function renderStage() {
    els.stage.querySelectorAll("svg").forEach((s) => s.remove());
    els.stage.insertAdjacentHTML("afterbegin", scene(cur));
    els.actions.innerHTML = ACTIONS[cur].map((a, i) => `<button class="kc-btn ${a.go ? "go" : ""}" data-act="${i}" data-testid="action-${cur}-${a.id}"><span>${a.label}</span><small>${a.sub}</small></button>`).join("");
    const cf = CFG[cur], zones = [];
    if (cur === "fry") { els.tempRange = [20, 300]; zones.push([160, 200, "#4fe07f"], [235, 300, "#ff5a43"]); els.tempIdeal = "Ideal 160-200°C"; }
    else if (cur === "boil") { els.tempRange = [20, 105]; zones.push([96, 105, "#4fe07f"]); els.tempIdeal = "Boils at 100°C"; }
    else { els.tempRange = [20, 105]; zones.push([80, 99, "#4fe07f"]); els.tempIdeal = "Simmer 80-99°C"; }
    const [a, b] = els.tempRange;
    els.temp.innerHTML = zones.map(([z0, z1, c]) => `<i class="z" style="left:${((z0 - a) / (b - a)) * 100}%;width:${((z1 - z0) / (b - a)) * 100}%;background:${c}"></i>`).join("") + `<i class="mk" id="kc-temp-mk"></i>`;
    const max = cf.burnt || cf.mush || 1.7;
    els.cookMax = max;
    els.cook.innerHTML = `<i class="z" style="left:0;width:${(cf.good / max) * 100}%;background:#8a6a3a"></i><i class="z" style="left:${(cf.good / max) * 100}%;width:${((cf.over - cf.good) / max) * 100}%;background:#4fe07f"></i><i class="z" style="left:${(cf.over / max) * 100}%;right:0;background:#ff5a43"></i><i class="mk" id="kc-cook-mk" style="left:0"></i>`;
  }

  function prompt(s) {
    const t = s.type, f = s.food, nm = t === "fry" ? "kadhai" : "pot";
    if (s.state === "burnt") return ["bad", `${s.cause}. Tap Clean to reset the ${nm}.`];
    if (s.state === "cleaning") return ["warn", "Scrubbing..."];
    if (k.swap > 0) return ["warn", "Swapping the gas cylinder..."];
    if (k.gas <= 0) return ["bad", "Gas cylinder is empty: tap Swap gas"];
    if (s.warn) return ["warn", s.warn];
    if (t === "boil") {
      if (s.liquid < 0.3) return ["", "Add water to the pot"];
      if (!f) return s.temp < CFG.water.cookAt ? ["", s.knob < 2 ? "Light the burner on Medium or High and put the lid on" : "Wait for the water to boil, then add potatoes"] : ["ok", "Water is boiling: add the potatoes"];
      if (f.progress >= CFG.boil.over) return ["warn", "Overcooking! Strain now"];
      if (f.progress >= CFG.boil.good) return ["ok", "Potatoes are done: Strain them now!"];
      return s.temp < CFG.water.cookAt ? ["", "Waiting for the water to boil again"] : ["", "Boiling... lower to Medium to avoid boil-over"];
    }
    if (t === "fry") {
      if (s.liquid < 0.5) return ["", "Pour oil into the kadhai"];
      if (!f) return s.temp >= CFG.oil.fryMin ? ["ok", s.temp > 215 ? "Oil is very hot: drop to Medium, then add puris" : "Oil is ready: add the puris"] : ["", s.knob === 0 ? "Light the burner on High to heat the oil" : "Heating the oil... wait for 160°C"];
      if (f.progress >= CFG.fry.over) return ["warn", "Puris are getting dark: lift with the jhara now!"];
      if (f.progress >= CFG.fry.good) return ["ok", "Golden! Lift with the jhara" + (f.flipped ? "" : " (flip first for even colour)")];
      return ["", f.flipped ? "Frying... watch the colour" : "Frying: flip once with the tongs"];
    }
    if (s.liquid < 0.3) return ["", "Add water to the pot"];
    if (!f) return s.temp < CFG.chutney.simmerAt ? ["", "Heat the water on Medium"] : ["ok", "Add tamarind and jaggery"];
    if (f.progress >= CFG.chutney.over) return ["warn", "Chutney is over-reducing: pour it out"];
    if (f.progress >= CFG.chutney.good) return ["ok", "Chutney is thick: pour it out"];
    return ["", "Simmering: stir with the ladle every few seconds"];
  }

  function render() {
    const gp = Math.round((k.gas / CFG.gasMax) * 100), low = gp <= 20;
    document.querySelectorAll("#kcb-gas,#kcp-gas").forEach((i) => { i.style.width = gp + "%"; });
    document.querySelectorAll(".kc-gas").forEach((g) => g.classList.toggle("low", low));
    $("#kcb-gas-n").textContent = gp + "%";
    $("#kcp-gas-n").textContent = k.swap > 0 ? "swapping" : gp + "%";
    for (const c of document.querySelectorAll(".kc-chip")) {
      const st = E.status(k.stations[c.dataset.st]);
      c.className = "kc-chip t-" + st.tone + (open && c.dataset.st === cur ? " cur" : "");
      c.querySelector(".s").textContent = st.label;
    }
    if (!open) return;
    const s = k.stations[cur], fry = cur === "fry";
    els.title.textContent = E.TYPES[cur].label;
    const [pt, pm] = prompt(s);
    els.prompt.className = "kc-prompt " + pt;
    els.prompt.textContent = pm;
    const svg = els.stage.querySelector("svg");
    if (!svg) return;
    const lit = E.lit(k, s), lv = lit ? s.knob : 0;
    const f = svg.querySelector("#kc-flame");
    f.style.setProperty("--fx", lv ? 0.7 + lv * 0.18 : 0);
    f.style.setProperty("--fy", lv ? 0.35 + lv * 0.32 : 0);
    svg.querySelector("#kc-knobneedle").style.transform = `rotate(${-90 + s.knob * 60}deg)`;
    svg.querySelector("#kc-cylfill").setAttribute("width", Math.max(0, 40 * (k.gas / CFG.gasMax)).toFixed(1));
    const h = s.liquid * (fry ? 70 : 72), lq = svg.querySelector("#kc-liquid");
    lq.setAttribute("y", (166 - h).toFixed(1)); lq.setAttribute("height", h.toFixed(1));
    const bub = fry ? (s.liquid > 0 ? clamp01((s.temp - 130) / 60) * (s.food ? 1 : 0.35) : 0) : s.liquid > 0.05 ? clamp01((s.temp - 85) / 15) : 0;
    svg.style.setProperty("--bub", bub.toFixed(2));
    svg.style.setProperty("--steam", fry ? "0" : clamp01((s.temp - 70) / 30).toFixed(2));
    svg.style.setProperty("--smoke", fry ? clamp01((s.temp - 215) / 30).toFixed(2) : "0");
    const lid = svg.querySelector("#kc-lid");
    if (lid) lid.style.transform = s.lid ? "none" : "translate(70px,-34px) rotate(24deg)";
    const foods = svg.querySelectorAll(".kc-food"), p = s.food ? s.food.progress : 0;
    const col = cur === "fry" ? colorAt(PURI, p) : cur === "boil" ? colorAt(POTATO, p) : colorAt(CHUT, p);
    foods.forEach((n) => { n.style.fill = col; n.style.opacity = s.food ? 1 : 0; n.style.stroke = "rgba(0,0,0,.3)"; });
    for (const id of ["strainer", "tongs", "jhara", "ladle"]) { const t = svg.querySelector("#kc-t-" + id); if (t) t.classList.toggle("hint", !!s.food && ((id === "tongs" && !s.food.flipped && p > 0.3) || (id !== "tongs" && p >= (CFG[cur].good || 0.95)))); }
    const [a, b] = els.tempRange;
    $("#kc-temp-mk", els.temp).style.left = clamp01((s.temp - a) / (b - a)) * 100 + "%";
    els.tempV.textContent = Math.round(s.temp) + "°C";
    $("#kc-temp-l").textContent = els.tempIdeal;
    $("#kc-cook-mk", els.cook).style.left = clamp01(p / els.cookMax) * 100 + "%";
    els.cookV.textContent = s.food ? E.status(s).label : "-";
    panel.querySelectorAll("[data-knob]").forEach((b2) => b2.classList.toggle("on", +b2.dataset.knob === s.knob));
    ACTIONS[cur].forEach((a2, i) => { const b3 = els.actions.children[i]; if (a2.tog) b3.classList.toggle("on", a2.tog(s)); });
    if (s.state === "burnt") els.actions.children[0].parentNode.dataset.burnt = "1"; else delete els.actions.dataset.burnt;
    const cb = $("#kc-burnt-btn");
    if (s.state === "burnt" && !cb) els.actions.insertAdjacentHTML("beforeend", `<button class="kc-btn danger" id="kc-burnt-btn" style="grid-column:1/-1" data-testid="clean-station-button">Clean the ${cur === "fry" ? "kadhai" : "pot"} (takes a moment)</button>`);
    else if (s.state !== "burnt" && cb) cb.remove();
    els.slots.innerHTML = [0, 1, 2].map((i) => { const t = k.tray[i]; return t ? `<div class="kc-slot full ${t.drain <= 0 ? "ready" : ""}" data-testid="tray-slot-${i}"><b>${Object.entries(t.give).map(([n, v]) => v + " " + n).join(", ")}</b>${t.drain > 0 ? "draining " + t.drain.toFixed(1) + "s" : t.label}</div>` : `<div class="kc-slot" data-testid="tray-slot-${i}">empty</div>`; }).join("");
    els.collectS.textContent = k.tray.filter((t) => t.drain <= 0).length + " ready";
    $("#kc-swap").disabled = k.swap > 0;
    panel.classList.toggle("paused", paused());
  }

  panelClickHack();
  function panelClickHack() {
    document.addEventListener("click", (ev) => {
      if (ev.target && ev.target.id === "kc-burnt-btn") act(() => A.clean(k, cur));
    });
  }

  function toast(msg, bad) {
    if (open) {
      els.toast.textContent = msg;
      els.toast.className = "kc-toast show" + (bad ? " bad" : "");
      clearTimeout(toastT);
      toastT = setTimeout(() => els.toast.classList.remove("show"), 2600);
    } else {
      const g = window.__game;
      try { g.ui.popup(msg, "Kitchen", !!bad); } catch (e) {}
    }
  }

  /* ---------- game hooks ---------- */
  function penalize(ev) {
    const g = window.__game, SH = window.__shift;
    if (!g) return;
    const e = g.economy;
    if (ev.money) {
      e.money = Math.max(0, e.money - ev.money);
      try { e.save(); g.ui.setEconomy(e); } catch (x) {}
    }
    if (ev.seconds && SH) {
      if (SH.closed()) SH.closedT = Math.min(SH.CLOSED_LEN - 1, SH.closedT + ev.seconds);
      else e.daily.time = Math.min(e.dayLen - 1, (e.daily.time || 0) + ev.seconds);
    }
  }
  function handle(evs) {
    const g = window.__game, SH = window.__shift;
    for (const ev of evs) {
      if (ev.type === "collect") {
        if (SH && g) {
          SH.addStock(g, ev.give);
          for (const kk in ev.give) collected[kk] = (collected[kk] || 0) + ev.give[kk];
          checkPrep(g, SH);
        }
        AU.ding();
        toast("Sent to the stall: " + Object.entries(ev.give).map(([n, v]) => v + " " + n).join(", "));
      } else if (ev.type === "burnt" || ev.type === "boilover" || ev.type === "swap" || ev.type === "gas-empty") {
        penalize(ev);
        AU.bad();
        const cost = [ev.money ? "-₹" + ev.money : "", ev.seconds ? "-" + ev.seconds + "s" : ""].filter(Boolean).join(" ");
        toast(ev.msg + (cost ? " (" + cost + ")" : ""), true);
        if (open) { els.stage.classList.remove("kc-shake"); void els.stage.offsetWidth; els.stage.classList.add("kc-shake"); }
      } else if (ev.type === "warn") { AU.deny(); toast(ev.msg, true); }
      else if (ev.type === "deny") { AU.deny(); toast(ev.msg, true); }
      else if (ev.type === "lifted") { AU.ok(); toast(ev.msg + ": on the tray, draining"); }
      else if (ev.type === "info") { AU.ok(); toast(ev.msg); }
    }
  }
  function checkPrep(g, SH) {
    if (!SH.closed()) return;
    for (const id of ORDER) {
      const [key, need] = GOAL[id], t = SH.tasks.find((x) => x.id === PREP_TASK[id]);
      if (!t || t.done || (collected[key] || 0) < need) continue;
      if (t.give) { const rest = {}; for (const kk in t.give) if (!(kk in { potato: 1, chana: 1, puris: 1, chutney: 1 })) rest[kk] = t.give[kk]; t.give = Object.keys(rest).length ? rest : null; }
      SH.completeTask(g, t);
    }
  }

  function paused() {
    const g = window.__game, pp = window.__pp;
    return document.hidden || !g || !pp || g.state !== pp.pe.PLAYING;
  }

  function spot(id) {
    const SH = window.__shift;
    return SH && SH.tasks.find((x) => x.id === PREP_TASK[id]);
  }
  function nearSpot(id) {
    const g = window.__game, SH = window.__shift, t = spot(id);
    return !!(g && SH && t && SH.dist(g, t) < t.r);
  }
  function gate(id) {
    const SH = window.__shift, t = spot(id);
    if (!t) return "";
    if (!nearSpot(id)) return "Walk to the " + SPOT_NAME[id] + " to cook this";
    if (SH.closed() && !t.done && !SH.unlocked(t)) return SH.lockMsg(t);
    return "";
  }
  function say(msg) {
    const SH = window.__shift;
    if (SH && SH.closed()) SH.say(msg);
    else toast(msg, true);
    AU.deny();
  }
  function tryShow(id) {
    const m = gate(id);
    if (m) return say(m);
    show(id);
  }
  function show(id) {
    AU.init();
    cur = id;
    const first = !open;
    open = true;
    panel.classList.remove("hidden");
    bar.classList.add("hidden");
    window.__kcOpen = true;
    document.body.classList.add("kc-open");
    try { document.exitPointerLock && document.exitPointerLock(); } catch (e) {}
    renderStage();
    render();
    if (first) { try { window.__game.input.reset(); } catch (e) {} }
  }
  function hide() {
    open = false;
    window.__kcOpen = false;
    document.body.classList.remove("kc-open");
    panel.classList.add("hidden");
    AU.loops(null);
    render();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - (lastT || now)) / 1000);
    lastT = now;
    const g = window.__game, SH = window.__shift;
    if (!g || !SH || !bar) return;
    const playing = !paused();
    if (g.state === window.__pp.pe.PLAYING && day !== g.economy.daily.day) {
      day = g.economy.daily.day;
      k = E.createKitchen();
      collected = {};
      if (open) renderStage();
    }
    bar.classList.toggle("hidden", open || g.state !== window.__pp.pe.PLAYING);
    const nid = !open && g.state === window.__pp.pe.PLAYING ? ORDER.find((i) => nearSpot(i) && (SH.closed() || i !== "chutney")) : null;
    const nm = nid ? (gate(nid) ? "" : "Press E · " + E.TYPES[nid].label + " (" + SPOT_NAME[nid] + ")") : "";
    if (nearEl.textContent !== nm) nearEl.textContent = nm;
    nearEl.classList.toggle("on", !!nm);
    if (g.state !== window.__pp.pe.PLAYING && open) hide();
    if (playing) {
      E.step(k, dt);
      handle(E.drain(k));
    }
    render();
    AU.loops(playing ? k.stations[cur] : null);
  }

  function init() {
    if (!window.__shift || !window.__game || !window.__pp) return setTimeout(init, 300);
    build();
    const SH = window.__shift, orig = SH.interact.bind(SH);
    SH.interact = function (g) {
      if (!this.peel && !window.__rs?.active) {
        const id = ORDER.filter((i) => nearSpot(i) && (this.closed() || i !== "chutney")).sort((a, b) => this.dist(g, spot(a)) - this.dist(g, spot(b)))[0];
        const other = id && this.closed() && this.tasks.find((t) => !t.done && !Object.values(PREP_TASK).includes(t.id) && this.dist(g, t) < t.r && this.dist(g, t) < this.dist(g, spot(id)));
        if (id && !other) {
          const m = gate(id);
          if (m) say(m); else show(id);
          return true;
        }
      }
      return orig(g);
    };
    requestAnimationFrame(frame);
    window.__kitchen = { get k() { return k; }, show, hide, E };
  }
  init();
})();

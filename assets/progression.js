/* v15 Progression: milestones, reward upgrades, decorations, gentle difficulty ramp. Saves in localStorage. */
(function () {
  const KEY = "pani-puri-progression-v1";
  const fmt = (n) => "₹" + Math.round(n).toLocaleString("en-IN");

  const MILESTONES = [
    { id: "serve3", kind: "served", target: 3, reward: 30, name: "First Customers", desc: "Serve 3 customers" },
    { id: "upg1", kind: "upgrades", target: 1, reward: 50, name: "Shop Investor", desc: "Buy your first upgrade" },
    { id: "earn250", kind: "earned", target: 250, reward: 60, name: "Pocket Change", desc: "Earn ₹250 from sales" },
    { id: "serve20", kind: "served", target: 20, reward: 100, name: "Street Favourite", desc: "Serve 20 customers" },
    { id: "upg3", kind: "upgrades", target: 3, reward: 120, name: "Growing Stall", desc: "Buy 3 upgrades" },
    { id: "earn1500", kind: "earned", target: 1500, reward: 250, name: "Rising Star", desc: "Earn ₹1,500 from sales" },
  ];

  const TRACKS = {
    pat: {
      name: "Chai-Break Comfort",
      blurb: "Free chai and cushions keep customers happy, so they wait longer in the queue.",
      costs: [80, 160, 260, 400, 600],
      val: (l) => `+${l * 5}% customer patience`,
    },
    rew: {
      name: "Premium Plating",
      blurb: "Fancier plates and a friendly pitch raise what each served plate pays.",
      costs: [100, 200, 320, 480, 700],
      val: (l) => `+₹${l} base plate price`,
    },
  };

  const DECOR = [
    { id: "garland", name: "Marigold Garland", cost: 70, blurb: "A fresh orange garland draped along the awning." },
    { id: "lights", name: "Fairy Lights", cost: 140, blurb: "Warm twinkling bulbs strung over the stall sign." },
    { id: "bunting", name: "Festival Bunting", cost: 220, blurb: "Bright triangular flags along the front of the stall." },
    { id: "banner", name: "Painted Banner", cost: 320, blurb: "A hand-painted 'Garam Pani Puri' banner on the front of the cart." },
    { id: "lanterns", name: "Paper Lanterns", cost: 450, blurb: "Two glowing red lanterns hang from the awning corners." },
  ];

  const blank = () => ({ v: 1, stats: { served: 0, earned: 0, upgrades: 0 }, done: {}, lv: { pat: 0, rew: 0 }, decor: {} });
  let S = blank();
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "null");
    if (raw && raw.v === 1) {
      S = { ...blank(), ...raw, stats: { ...blank().stats, ...raw.stats }, lv: { ...blank().lv, ...raw.lv } };
    }
  } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };

  let G = null;
  const eco = () => G && G.economy;

  /* ---------- difficulty: forgiving start, gentle capped ramp ---------- */
  const day = () => (eco() && eco().daily && eco().daily.day) || 1;
  const patRamp = (d) => (d <= 2 ? 1.15 : Math.max(0.88, 1.15 - 0.04 * (d - 2)));
  const spawnRamp = (d) => (d <= 2 ? 1.3 : Math.max(0.85, 1.3 - 0.07 * (d - 2)));
  const patBonus = () => 1 + 0.05 * S.lv.pat;
  const priceBonus = () => S.lv.rew;

  /* ---------- milestones ---------- */
  const value = (m) => S.stats[m.kind] || 0;
  const doneCount = () => MILESTONES.filter((m) => S.done[m.id]).length;
  const nextGoal = () => MILESTONES.find((m) => !S.done[m.id]) || null;

  function check() {
    let any = false;
    for (const m of MILESTONES) {
      if (S.done[m.id] || value(m) < m.target) continue;
      S.done[m.id] = Date.now();
      any = true;
      const e = eco();
      if (e) { e.money += m.reward; e.save && e.save(); }
      save();
      celebrate("milestone", m.name, `${m.desc} · +${fmt(m.reward)} added to your cash`);
    }
    if (any) refreshUI();
  }

  /* ---------- purchases ---------- */
  function nextUnlock() {
    const c = [];
    for (const k of Object.keys(TRACKS)) {
      const t = TRACKS[k], l = S.lv[k];
      if (l < t.costs.length) c.push({ name: `${t.name} ${l + 1}`, cost: t.costs[l] });
    }
    for (const d of DECOR) if (!S.decor[d.id]) c.push({ name: d.name, cost: d.cost });
    c.sort((a, b) => a.cost - b.cost);
    return c[0] || null;
  }

  function spend(cost) {
    const e = eco();
    if (!e || e.money < cost) return false;
    e.money -= cost;
    e.rollDay && e.rollDay();
    if (e.daily) e.daily.upgradeSpend = (e.daily.upgradeSpend | 0) + cost;
    if (e.life) e.life.upgrades = (e.life.upgrades | 0) + cost;
    S.stats.upgrades++;
    e.save && e.save();
    return true;
  }

  function buyTrack(k) {
    const t = TRACKS[k], l = S.lv[k];
    if (!t || l >= t.costs.length || !spend(t.costs[l])) return;
    S.lv[k] = l + 1;
    save();
    celebrate("buy", `${t.name} level ${l + 1}`, t.val(l + 1));
    check();
    refreshUI();
  }

  function buyDecor(id) {
    const d = DECOR.find((x) => x.id === id);
    if (!d || S.decor[id] || !spend(d.cost)) return;
    S.decor[id] = 1;
    save();
    buildDecor();
    celebrate("buy", d.name, "Now showing on your stall");
    check();
    refreshUI();
  }

  /* ---------- celebration toasts ---------- */
  let stack = null;
  const ICON = {
    milestone: '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/></svg>',
    buy: '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/></svg>',
  };
  let ac = null;
  function chime(kind) {
    try {
      const a = G && G.audio;
      if (a && (a.enabled === false || a.muted === true)) return;
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === "suspended") ac.resume();
      const notes = kind === "milestone" ? [523, 659, 784, 1047, 1319] : [784, 1175];
      notes.forEach((f, i) => {
        const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * 0.09;
        o.type = "triangle";
        o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.09, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
        o.connect(g);
        g.connect(ac.destination);
        o.start(t);
        o.stop(t + 0.5);
      });
      window.__ppChimes = (window.__ppChimes || 0) + 1;
    } catch (e) {}
  }
  function celebrate(kind, title, sub) {
    chime(kind);
    if (!stack) {
      stack = document.createElement("div");
      stack.id = "pp-toasts";
      stack.setAttribute("data-testid", "progress-toasts");
      document.body.appendChild(stack);
    }
    const t = document.createElement("div");
    t.className = `pp-toast ${kind}`;
    t.setAttribute("data-testid", kind === "milestone" ? "milestone-complete-toast" : "purchase-toast");
    let spark = "";
    for (let i = 0; i < 10; i++) spark += `<u style="--a:${i * 36}deg;--d:${(i % 3) * 40}ms"></u>`;
    t.innerHTML = `<div class="pp-ic">${ICON[kind]}${spark}</div><div><small>${kind === "milestone" ? "Milestone complete!" : "Purchased!"}</small><b>${title}</b><span>${sub}</span></div>`;
    stack.appendChild(t);
    while (stack.children.length > 3) stack.firstChild.remove();
    setTimeout(() => t.classList.add("out"), 4200);
    setTimeout(() => t.remove(), 4700);
    if (G && G.ui && G.ui.shopToast) G.ui.shopToast(kind === "milestone" ? `Milestone: ${title}` : `Bought: ${title}`);
  }

  /* ---------- Rewards tab (inside the existing shop) ---------- */
  const pct = (m) => Math.min(100, Math.round((value(m) / m.target) * 100));
  const money = (m) => (m.kind === "earned" ? fmt(Math.min(value(m), m.target)) + " / " + fmt(m.target) : `${Math.min(value(m), m.target)} / ${m.target}`);

  function summaryHTML(compact) {
    const nu = nextUnlock(), e = eco(), cash = e ? e.money : 0;
    const nuTxt = nu ? `${nu.name} · ${fmt(nu.cost)}${cash >= nu.cost ? " · ready to buy" : ` · need ${fmt(nu.cost - cash)} more`}` : "Everything unlocked";
    return `<div class="pp-sum${compact ? " compact" : ""}" data-testid="${compact ? "day-progress-summary" : "progress-summary"}"><div><span>Earned from sales</span><b data-testid="${compact ? "day-summary-earned" : "summary-earned"}">${fmt(S.stats.earned)}</b></div><div><span>Milestones</span><b data-testid="${compact ? "day-summary-milestones" : "summary-milestones"}">${doneCount()} / ${MILESTONES.length}</b></div><div class="wide"><span>Next unlock</span><b data-testid="${compact ? "day-summary-next-unlock" : "summary-next-unlock"}">${nuTxt}</b></div></div>`;
  }

  function goalCardHTML() {
    const g = nextGoal();
    if (!g) return `<div class="pp-goalcard done" data-testid="rewards-next-goal"><h3>All milestones complete</h3><p>You have finished every starter goal. Keep serving to afford the next unlock.</p></div>`;
    return `<div class="pp-goalcard" data-testid="rewards-next-goal"><div class="pp-gh"><h3>Next goal: ${g.name}</h3><em data-testid="rewards-next-goal-reward">Reward ${fmt(g.reward)}</em></div><p>${g.desc}</p><div class="pp-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct(g)}" data-testid="rewards-next-goal-progress"><i style="width:${pct(g)}%"></i></div><small>${money(g)}</small></div>`;
  }

  function tabHTML() {
    const e = eco(), cash = e ? e.money : 0;
    let h = summaryHTML(false) + goalCardHTML();
    h += `<h3 class="pg-h up-grp" data-testid="rewards-group-tracks">Reward upgrades</h3><p class="up-grp-d">Spend your rupee cash on lasting advantages. Each level costs more than the last.</p>`;
    for (const k of Object.keys(TRACKS)) {
      const t = TRACKS[k], l = S.lv[k], max = t.costs.length, c = t.costs[l], poor = l < max && cash < c;
      let pips = "";
      for (let i = 0; i < max; i++) pips += `<i class="${i < l ? "on" : ""}"></i>`;
      h += `<div class="up-card${l >= max ? " owned" : ""}${poor ? " locked" : ""}" data-testid="reward-card-${k}"><div><h3>${t.name}</h3><p>${t.blurb}</p><div class="up-fx" data-testid="reward-effect-${k}">Now: <b>${t.val(l)}</b>${l < max ? ` → <b>${t.val(l + 1)}</b>` : ""}</div></div><div class="up-side"><div class="pips" data-testid="reward-level-${k}" title="Level ${l} of ${max}">${pips}</div>${l >= max ? '<span class="tag">Max level</span>' : `<button class="buy-btn" data-pp="track" data-key="${k}" data-testid="buy-reward-${k}" ${poor ? "disabled" : ""}>${poor ? `Need ${fmt(c - cash)} more` : `Upgrade ${fmt(c)}`}</button>`}</div></div>`;
    }
    const own = DECOR.filter((d) => S.decor[d.id]).length;
    h += `<h3 class="pg-h up-grp" data-testid="rewards-group-decor">Shop decorations</h3><p class="up-grp-d">Purely for looks. Decorations appear on your stall: ${own} of ${DECOR.length} owned.</p>`;
    for (const d of DECOR) {
      const has = !!S.decor[d.id], poor = !has && cash < d.cost;
      h += `<div class="up-card${has ? " owned" : ""}${poor ? " locked" : ""}" data-testid="decor-card-${d.id}"><div><h3>${d.name}</h3><p>${d.blurb}</p></div><div class="up-side">${has ? '<span class="tag" data-testid="decor-owned-' + d.id + '">Owned</span>' : `<button class="buy-btn" data-pp="decor" data-key="${d.id}" data-testid="buy-decor-${d.id}" ${poor ? "disabled" : ""}>${poor ? `Need ${fmt(d.cost - cash)} more` : `Buy ${fmt(d.cost)}`}</button>`}</div></div>`;
    }
    h += `<h3 class="pg-h up-grp" data-testid="rewards-group-milestones">Milestones</h3><p class="up-grp-d">Each reward is paid once, the moment you complete the goal.</p>`;
    for (const m of MILESTONES) {
      const dn = !!S.done[m.id];
      h += `<div class="up-card pp-ms${dn ? " owned" : ""}" data-testid="milestone-${m.id}"><div><h3>${m.name}</h3><p>${m.desc}</p>${dn ? "" : `<div class="pp-bar sm"><i style="width:${pct(m)}%"></i></div><small>${money(m)}</small>`}</div><div class="up-side">${dn ? '<span class="tag" data-testid="milestone-done-' + m.id + '">Done</span>' : `<span class="pp-rw">${fmt(m.reward)}</span>`}</div></div>`;
    }
    return h;
  }

  function hookShop() {
    const ui = G.ui;
    if (ui.__ppShop) return;
    ui.__ppShop = true;
    const orig = ui.renderShop.bind(ui);
    ui.renderShop = function (t) {
      orig(t);
      if (ui.tab !== "rewards") return;
      const body = ui.shopList, sc = body.scrollTop;
      body.innerHTML = tabHTML();
      body.scrollTop = sc;
    };
    ui.shopList.addEventListener("click", (ev) => {
      const b = ev.target.closest("[data-pp]");
      if (!b || b.disabled) return;
      b.dataset.pp === "track" ? buyTrack(b.dataset.key) : buyDecor(b.dataset.key);
    });
  }

  function refreshUI() {
    const ui = G && G.ui;
    if (ui && ui.tab === "rewards" && ui.eco && !document.getElementById("shop-screen").classList.contains("hidden")) ui.renderShop(ui.eco);
    hud(true);
  }

  /* ---------- HUD next-goal chip ---------- */
  let chip = null, chipHTML = "";
  function hud(force) {
    if (!chip) {
      chip = document.createElement("div");
      chip.id = "pp-goal";
      chip.setAttribute("data-testid", "next-goal-chip");
      document.body.appendChild(chip);
    }
    const playing = G && G.state === "playing";
    chip.classList.toggle("on", !!playing);
    if (!playing && !force) return;
    const g = nextGoal();
    const h = g
      ? `<div class="pp-gt"><span>Next goal</span><em>+${fmt(g.reward)}</em></div><b data-testid="next-goal-title">${g.desc}</b><div class="pp-bar sm" data-testid="next-goal-progress"><i style="width:${pct(g)}%"></i></div><small data-testid="next-goal-count">${money(g)}</small>`
      : `<div class="pp-gt"><span>Milestones</span><em>${doneCount()}/${MILESTONES.length}</em></div><b data-testid="next-goal-title">All starter goals complete</b>`;
    if (h !== chipHTML) { chipHTML = h; chip.innerHTML = h; }
  }

  /* ---------- day-end summary block ---------- */
  function watchDayScreen() {
    const ds = document.getElementById("day-screen");
    if (!ds) return;
    new MutationObserver(() => {
      const panel = ds.querySelector(".day-panel");
      if (!panel || panel.querySelector("#pp-day-sum")) return;
      const wrap = document.createElement("div");
      wrap.id = "pp-day-sum";
      wrap.innerHTML = `<div class="day-biz-title">Progress</div>${summaryHTML(true)}`;
      const actions = panel.querySelector(".day-actions");
      actions ? panel.insertBefore(wrap, actions) : panel.appendChild(wrap);
    }).observe(ds, { childList: true });
  }

  /* ---------- economy + customer hooks ---------- */
  function protoDesc(obj, name) {
    for (let p = Object.getPrototypeOf(obj); p; p = Object.getPrototypeOf(p)) {
      const d = Object.getOwnPropertyDescriptor(p, name);
      if (d) return d;
    }
  }
  function patchEco(e) {
    if (e.__pp) return;
    e.__pp = true;
    const cfg = protoDesc(e, "cfg"), pm = protoDesc(e, "patienceMult");
    Object.defineProperty(e, "cfg", {
      configurable: true,
      get() { const c = cfg.get.call(this); return { ...c, price: c.price + priceBonus() }; },
    });
    Object.defineProperty(e, "patienceMult", {
      configurable: true,
      get() { return pm.get.call(this) * patBonus() * patRamp(day()); },
    });
    const wrap = (name, fn) => {
      const o = e[name];
      e[name] = function (...a) { const r = o.apply(this, a); fn(r, a); return r; };
    };
    wrap("earn", (r, a) => { if (a[0] > 0) { S.stats.served++; S.stats.earned += a[0]; save(); check(); hud(true); } });
    wrap("buyUp", (r) => { if (r) { S.stats.upgrades++; save(); check(); hud(true); } });
    wrap("buyNext", (r) => { if (r) { S.stats.upgrades++; save(); check(); hud(true); } });
  }
  function patchCustomers(c) {
    if (c.__pp) return;
    c.__pp = true;
    const o = c.update;
    c.update = function (t) {
      const before = this.timer;
      o.call(this, t);
      if (this.timer > before + 0.5) this.timer *= spawnRamp(day());
    };
  }

  /* ---------- 3D decorations on the stall sign ---------- */
  let decorGroup = null, decorKey = "";
  function buildDecor() {
    const P = window.__pp, st = G && G.stall;
    if (!P || !P.Group || !st || !st.group) return;
    const key = Object.keys(S.decor).sort().join(",");
    if (decorGroup && decorGroup.parent === st.group && key === decorKey) return;
    if (decorGroup && decorGroup.parent) decorGroup.parent.remove(decorGroup);
    decorKey = key;
    decorGroup = new P.Group();
    decorGroup.name = "pp-decor";
    const M = P.mat, add = (geo, mat, p, s, r) => {
      const m = new P.Mesh(geo, mat);
      m.position.set(...p);
      m.scale.set(...s);
      if (r) m.rotation.set(...r);
      decorGroup.add(m);
      return m;
    };
    const ball = new P.Sphere(1, 10, 8), box = new P.Box(1, 1, 1), cone = new P.Cyl(0, 1, 1, 4), cyl = new P.Cyl(1, 1, 1, 10);
    const sag = (x0, x1, y, depth, n, fn) => {
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        fn(x0 + (x1 - x0) * t, y - depth * Math.sin(Math.PI * t), i);
      }
    };
    if (S.decor.garland) {
      const o = M("#ff8a1f", { rough: 0.7 }), y = M("#ffc21a", { rough: 0.7 }), g = M("#3d7a2a", { rough: 0.8 });
      sag(-1.6, 1.6, 2.76, 0.24, 18, (x, yy, i) => add(ball, i % 2 ? y : o, [x, yy, -0.98], [0.09, 0.09, 0.09]));
      sag(-1.6, 1.6, 2.76, 0.24, 9, (x, yy) => add(ball, g, [x + 0.08, yy + 0.02, -0.97], [0.045, 0.045, 0.045]));
    }
    if (S.decor.lights) {
      const cols = ["#ffd27a", "#ff7a7a", "#7affb0", "#7ac8ff"];
      sag(-1.2, 1.2, 3.86, 0.14, 13, (x, yy, i) => {
        const c = cols[i % 4];
        add(ball, M(c, { emissive: c, emissiveIntensity: 3 }), [x, yy, -0.06], [0.05, 0.05, 0.05]);
      });
    }
    if (S.decor.bunting) {
      const cols = ["#e63946", "#ffd23f", "#2a9d8f", "#f4a261", "#9b5de5"];
      sag(-1.55, 1.55, 2.4, 0.1, 11, (x, yy, i) => add(cone, M(cols[i % 5], { rough: 0.8 }), [x, yy - 0.15, -1.0], [0.15, 0.3, 0.15], [0, Math.PI / 4, Math.PI]));
    }
    if (S.decor.banner && P.banner) {
      const map = P.banner({ text: "GARAM PANI PURI", sub: "Crisp · Spicy · Fresh", bg: "#7a1410", fg: "#ffe9a8", border: "#ffd23f", w: 1024, h: 256 });
      const face = new P.Mesh(new P.Plane(2.0, 0.5), new P.StdMat({ map, roughness: 0.7 }));
      face.position.set(0, 0.62, -0.86);
      face.rotation.y = Math.PI;
      decorGroup.add(face);
    }
    if (S.decor.lanterns) {
      const gold = M("#ffd23f", { metal: 0.6, rough: 0.4 });
      for (const x of [-1.72, 1.72]) {
        add(cyl, M("#3a2418"), [x, 2.55, -0.95], [0.01, 0.3, 0.01]);
        add(cyl, gold, [x, 2.26, -0.95], [0.08, 0.025, 0.08]);
        add(ball, M("#d62828", { emissive: "#ff3a1a", emissiveIntensity: 1.6 }), [x, 2.08, -0.95], [0.17, 0.22, 0.17]);
        add(cyl, gold, [x, 1.88, -0.95], [0.08, 0.025, 0.08]);
        add(cyl, gold, [x, 1.76, -0.95], [0.012, 0.1, 0.012]);
      }
    }
    st.group.add(decorGroup);
  }

  /* ---------- boot ---------- */
  function boot() {
    const g = window.__game;
    if (!g || !g.economy || !g.ui || !g.customers) return false;
    G = g;
    patchEco(g.economy);
    patchCustomers(g.customers);
    hookShop();
    watchDayScreen();
    hud(true);
    return true;
  }
  const iv = setInterval(() => { if (boot()) clearInterval(iv); }, 300);
  setInterval(() => {
    if (!G) return;
    if (G.economy && !G.economy.__pp) patchEco(G.economy);
    if (G.customers && !G.customers.__pp) patchCustomers(G.customers);
    buildDecor();
    hud(false);
  }, 1000);

  window.__progression = { state: () => S, MILESTONES, TRACKS, DECOR, check, nextGoal, buyTrack, buyDecor, reset: () => { localStorage.removeItem(KEY); } };
})();

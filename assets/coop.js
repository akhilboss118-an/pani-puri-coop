/* Pani Puri Co-op: rooms, vendor sync, customer view. Needs index-sector09.js (exposes window.__game / window.__pp). */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const h = (tag, attrs, kids) => {
    const n = document.createElement(tag);
    if (attrs) for (const k in attrs) {
      if (attrs[k] === null || attrs[k] === undefined || attrs[k] === false) continue;
      if (k === 'class') n.className = attrs[k];
      else if (k === 'html') n.innerHTML = attrs[k];
      else if (k === 'text') n.textContent = attrs[k];
      else if (k.startsWith('on')) n.addEventListener(k.slice(2), attrs[k]);
      else n.setAttribute(k, attrs[k]);
    }
    (kids || []).forEach((c) => c && n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c));
    return n;
  };

  const FLAVOURS = {
    classic: { name: 'Classic spicy', spice: 2, blurb: 'Tangy, peppery pani', col: '#c2561e' },
    mint: { name: 'Mint cooler', spice: 1, blurb: 'Fresh and mild', col: '#6fae4a' },
    sweet: { name: 'Sweet tamarind', spice: 0, blurb: 'No heat at all', col: '#8b5a2b' },
    xspicy: { name: 'Extra spicy', spice: 3, blurb: 'Fire in a puri', col: '#b3121a' },
  };
  const MAX_PURIS = 6;

  const C = {
    ws: null, pid: null, code: null, room: null, name: localStorage.getItem('coop-name') || '',
    role: '', mode: null, inGame: false, snap: null, ents: {}, price: 5,
  };
  const G = () => window.__game;
  const PP = () => window.__pp;

  /* ---------- audio ---------- */
  let ac = null;
  const actx = () => (ac = ac || new (window.AudioContext || window.webkitAudioContext)());
  function crunch() {
    try {
      const a = actx(); if (a.state === 'suspended') a.resume();
      const len = Math.floor(a.sampleRate * 0.16), buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.2) * (Math.random() < 0.15 ? 1 : 0.35);
      const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
      f.type = 'highpass'; f.frequency.value = 1400; g.gain.value = 0.55;
      s.buffer = buf; s.connect(f).connect(g).connect(a.destination); s.start();
    } catch (e) { /* no audio */ }
  }
  function chime(freqs) {
    try {
      const a = actx(); if (a.state === 'suspended') a.resume();
      (freqs || [660, 880]).forEach((fr, i) => {
        const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + i * 0.11;
        o.type = 'triangle'; o.frequency.value = fr;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
        o.connect(g).connect(a.destination); o.start(t); o.stop(t + 0.4);
      });
    } catch (e) { /* no audio */ }
  }

  /* ---------- network ---------- */
  function wsUrl() {
    const base = (localStorage.getItem('coopServer') || window.COOP_SERVER || location.origin).replace(/\/$/, '');
    return base.replace(/^http/, 'ws') + '/api/coop/ws';
  }
  function connect() {
    return new Promise((res, rej) => {
      if (C.ws && C.ws.readyState === 1) return res();
      let ws;
      try { ws = new WebSocket(wsUrl()); } catch (e) { return rej(e); }
      const to = setTimeout(() => { try { ws.close(); } catch (e) { /* */ } rej(new Error('timeout')); }, 30000);
      ws.onopen = () => { clearTimeout(to); C.ws = ws; res(); };
      ws.onerror = () => { clearTimeout(to); rej(new Error('Cannot reach the co-op server.')); };
      ws.onmessage = (ev) => { let m; try { m = JSON.parse(ev.data); } catch (e) { return; } onMsg(m); };
      ws.onclose = () => { if (C.ws === ws) { C.ws = null; if (C.code) onDisconnected(); } };
    });
  }
  const send = (o) => { if (C.ws && C.ws.readyState === 1) C.ws.send(JSON.stringify(o)); };
  const sendTo = (to, d) => send({ t: 'to', to, d });
  setInterval(() => send({ t: 'ping' }), 20000);

  function onDisconnected() {
    C.code = null; C.room = null;
    if (C.inGame) { toast('Connection lost. Reload to rejoin.', true); return; }
    showScreen('home'); setStatus('Disconnected from the room.', true);
  }

  function onMsg(m) {
    if (m.t === 'joined') { C.pid = m.pid; C.code = m.code; }
    else if (m.t === 'room') { C.room = m.room; onRoom(); }
    else if (m.t === 'err') { setStatus(m.msg, true); toast(m.msg, true); }
    else if (m.t === 'start') { C.room = m.room; onStart(); }
    else if (m.t === 'lobby') { C.room = m.room; if (!C.inGame) showScreen('lobby'); }
    else if (m.t === 'msg') {
      const d = m.d || {};
      if (C.mode === 'vendor') vendorMsg(m.from, d); else if (C.mode === 'customer') customerMsg(d);
    }
  }

  /* ---------- toasts ---------- */
  function toast(text, bad) {
    let box = $('coop-toasts');
    if (!box) { box = h('div', { id: 'coop-toasts', 'data-testid': 'coop-toasts' }); document.body.appendChild(box); }
    const t = h('div', { class: 'coop-toast' + (bad ? ' bad' : ''), text });
    box.appendChild(t); setTimeout(() => t.remove(), 3800);
  }

  /* ---------- overlay screens (home / lobby) ---------- */
  let root;
  function buildRoot() {
    root = h('div', { id: 'coop-root', 'data-testid': 'coop-root' });
    document.body.appendChild(root);
  }
  function setStatus(text, bad) {
    const s = $('coop-status'); if (s) { s.textContent = text || ''; s.className = 'coop-status' + (bad ? ' bad' : ''); }
  }
  function showScreen(name) {
    root.style.display = 'flex'; root.innerHTML = '';
    root.appendChild(name === 'home' ? homeScreen() : lobbyScreen());
  }
  function hideRoot() { root.style.display = 'none'; root.innerHTML = ''; }

  function homeScreen() {
    const q = new URLSearchParams(location.search);
    const nameIn = h('input', { id: 'coop-name', class: 'coop-in', maxlength: 14, placeholder: 'Your name', value: C.name, 'data-testid': 'coop-name-input' });
    const codeIn = h('input', { id: 'coop-code', class: 'coop-in code', maxlength: 4, placeholder: 'ROOM', value: (q.get('room') || '').toUpperCase(), 'data-testid': 'coop-code-input' });
    const getName = () => {
      const n = nameIn.value.trim();
      if (!n) { setStatus('Enter your name first.', true); nameIn.focus(); return null; }
      C.name = n; localStorage.setItem('coop-name', n); return n;
    };
    const go = async (msg) => {
      const n = getName(); if (!n) return;
      setStatus('Connecting...');
      const slow = setTimeout(() => setStatus('Waking up co-op server, please wait...'), 3500);
      try { await connect(); clearTimeout(slow); msg.name = n; send(msg); } catch (e) { clearTimeout(slow); setStatus('Cannot reach the co-op server. Check your internet.', true); }
    };
    return h('div', { class: 'coop-card home', 'data-testid': 'coop-home' }, [
      h('div', { class: 'coop-eyebrow', text: 'Co-op mode' }),
      h('h1', { class: 'coop-title', html: 'Pani Puri <em>Co-op</em>' }),
      h('p', { class: 'coop-sub', text: 'One friend runs the stall. The rest queue up, order how they like it, and eat.' }),
      h('label', { class: 'coop-lab', text: 'Your name' }), nameIn,
      h('button', { class: 'coop-btn primary', 'data-testid': 'coop-create-room-btn', text: 'Create a room', onclick: () => go({ t: 'create' }) }),
      h('div', { class: 'coop-or', text: 'or join friends' }),
      h('div', { class: 'coop-row' }, [codeIn,
        h('button', { class: 'coop-btn', 'data-testid': 'coop-join-room-btn', text: 'Join', onclick: () => { const c = codeIn.value.trim().toUpperCase(); if (c.length !== 4) return setStatus('Room codes have 4 letters.', true); go({ t: 'join', code: c }); } })]),
      h('p', { id: 'coop-status', class: 'coop-status', 'data-testid': 'coop-status' }),
      h('button', { class: 'coop-link', 'data-testid': 'coop-solo-btn', text: 'Back to main menu', onclick: () => { hideRoot(); } }),
    ]);
  }

  function lobbyScreen() {
    const R = C.room || { players: [], code: C.code, host: null };
    const me = R.players.find((p) => p.pid === C.pid) || {};
    C.role = me.role || '';
    const isHost = R.host === C.pid;
    const hasVendor = R.players.some((p) => p.role === 'vendor');
    const vendorIsMe = me.role === 'vendor';
    const rows = R.players.map((p) => h('li', { class: 'coop-player', 'data-testid': 'lobby-player-' + p.name.toLowerCase().replace(/\W+/g, '-') }, [
      h('span', { class: 'pn', text: p.name + (p.pid === C.pid ? ' (you)' : '') }),
      R.host === p.pid ? h('span', { class: 'tag host', text: 'Host' }) : null,
      h('span', { class: 'tag role ' + (p.role || 'none'), text: p.role === 'vendor' ? 'Vendor' : p.role === 'customer' ? 'Customer' : 'Must choose a role' }),
    ]));
    const share = location.origin + location.pathname + '?room=' + R.code;
    const canStart = isHost && hasVendor && R.players.some((p) => p.role === 'customer') && R.players.every((p) => p.role);
    return h('div', { class: 'coop-card lobby', 'data-testid': 'coop-lobby' }, [
      h('div', { class: 'coop-eyebrow', text: 'Room code' }),
      h('div', { class: 'coop-code', 'data-testid': 'room-code', text: R.code }),
      h('button', { class: 'coop-link', 'data-testid': 'copy-invite-btn', text: 'Copy invite link', onclick: () => { (navigator.clipboard ? navigator.clipboard.writeText(share) : Promise.reject()).then(() => toast('Invite link copied'), () => toast(share)); } }),
      h('ul', { class: 'coop-players', 'data-testid': 'lobby-players' }, rows),
      h('div', { class: 'coop-lab', text: 'Pick your role' }),
      h('div', { class: 'coop-roles' }, [
        h('button', { class: 'coop-role' + (me.role === 'vendor' ? ' on' : ''), 'data-testid': 'role-vendor-btn', onclick: () => send({ t: 'role', role: 'vendor' }) }, [h('b', { text: 'Panipuri vendor' }), h('small', { text: hasVendor && !vendorIsMe ? 'Taken by ' + R.players.find((p) => p.role === 'vendor').name + ' - tap to take over' : 'Run the stall, build plates, earn money' })]),
        h('button', { class: 'coop-role' + (me.role === 'customer' ? ' on' : ''), 'data-testid': 'role-customer-btn', onclick: () => send({ t: 'role', role: 'customer' }) }, [h('b', { text: 'Customer' }), h('small', { text: 'Order your own plate and eat it' })]),
      ]),
      isHost
        ? h('button', { class: 'coop-btn primary', 'data-testid': 'start-coop-btn', disabled: canStart ? null : 'true', text: canStart ? 'Start the game' : (R.players.some((p) => !p.role) ? 'Everyone must choose a role' : 'Need 1 vendor + at least 1 customer'), onclick: () => send({ t: 'start' }) })
        : h('p', { class: 'coop-sub', 'data-testid': 'waiting-host', text: 'Waiting for the host to start...' }),
      h('p', { id: 'coop-status', class: 'coop-status', 'data-testid': 'coop-status' }),
      h('button', { class: 'coop-link', 'data-testid': 'leave-room-btn', text: 'Leave room', onclick: () => { C.code = null; try { C.ws.close(); } catch (e) { /* */ } C.ws = null; showScreen('home'); } }),
    ]);
  }

  function onRoom() {
    if (C.inGame) {
      if (C.mode === 'vendor') vendorRoomSync();
      if (C.mode === 'customer') { const v = (C.room.players || []).find((p) => p.role === 'vendor'); if (!v) showCenter('The vendor left the room.', 'Back to lobby', () => location.reload()); }
      return;
    }
    showScreen('lobby');
  }

  /* ---------- start / enter ---------- */
  function onStart() {
    const me = C.room.players.find((p) => p.pid === C.pid) || {};
    C.role = me.role;
    root.style.display = 'flex'; root.innerHTML = '';
    const isV = C.role === 'vendor';
    root.appendChild(h('div', { class: 'coop-card', 'data-testid': 'coop-enter' }, [
      h('div', { class: 'coop-eyebrow', text: isV ? 'You are the vendor' : 'You are a customer' }),
      h('h2', { class: 'coop-title sm', text: isV ? 'Open your stall' : 'Hungry? Head to the street' }),
      h('p', { class: 'coop-sub', text: isV ? 'Customers will walk up and place orders. Build each plate and serve it (E to interact, mouse to look).' : 'Walk up to the stall, choose your puris, flavour and spice, then eat when it is served.' }),
      h('button', { class: 'coop-btn primary', 'data-testid': 'enter-game-btn', text: isV ? 'Enter the stall' : 'Enter the street', onclick: enterGame }),
    ]));
  }
  async function enterGame() {
    const g = G();
    if (!g || g.state !== 'menu') { toast('Game is still loading...'); return; }
    C.inGame = true; C.mode = C.role;
    g.customers.spawn = () => false;
    hideRoot();
    if (C.mode === 'vendor') { vendorSetup(); g.start(); }
    else customerSetup();
  }

  /* =====================  VENDOR  ===================== */
  let vendorPanel, lastSnap = 0;
  function vendorSetup() {
    const pp = PP();
    while (pp.gy.length < 3) pp.gy.push({ x: -5, z: -1.7, user: null });
    const P = pp.vy.prototype, J = pp.jv.prototype;
    const oSet = J.setBubble; J.setBubble = function (a, b, c) { this._bub = a ? [a, b || '', c || 'order'] : null; return oSet.call(this, a, b, c); };
    const oEmo = J.popEmote; J.popEmote = function (k) { this._ek = k; this._en = (this._en || 0) + 1; return oEmo.call(this, k); };
    const oServe = P.serve;
    P.serve = function (t) {
      const f = this.front(); const r = oServe.call(this, t);
      if (r && f && f.human) {
        sendTo(f.pid, { k: 'served', res: { pay: r.pay, tip: r.tip, ok: r.ok, count: r.count, mood: r.mood, react: r.react, q: t.quality, a: t.accuracy, sat: t.satisfaction, issues: t.issues || {}, lines: f.order.lines } });
        toast(f.cfg.label + ' got their plate: ' + r.count + ' puris');
      }
      return r;
    };
    const oLeave = P.leave;
    P.leave = function (t, e, n, i) {
      if (t.human && !t.leftSent) { t.leftSent = true; sendTo(t.pid, { k: 'left', timeout: !!i, mood: e }); }
      return oLeave.call(this, t, e, n, i);
    };
    window.__coop.onAtCounter = (c) => { sendTo(c.pid, { k: 'counter' }); toast(c.cfg.label + ' is at the counter'); };
    vendorPanel = h('div', { id: 'coop-vpanel', 'data-testid': 'vendor-coop-panel' });
    document.body.appendChild(vendorPanel);
    setInterval(renderVendorPanel, 700);
    renderVendorPanel();
  }
  function humans() { return G().customers.list.filter((c) => c.human); }
  function renderVendorPanel() {
    if (!vendorPanel) return;
    const rows = humans().map((c) => `<li><b>${c.cfg.label}</b><span>${({ arriving: 'walking up', queued: 'in line', approaching: 'stepping up', ordering: c.awaitOrder ? 'choosing...' : 'ordering', waiting: 'waiting', toEat: 'sitting', eating: 'eating', reacting: 'reacting', leaving: 'leaving' })[c.state] || c.state}</span></li>`).join('');
    const ppl = (C.room ? C.room.players : []).filter((p) => p.role === 'customer').map((p) => p.name).join(', ');
    vendorPanel.innerHTML = `<div class="vp-h">Co-op room <b data-testid="vendor-room-code">${C.code || ''}</b></div><div class="vp-s">Customers: ${ppl || 'none'}</div><ul>${rows}</ul>`;
  }
  function vendorRoomSync() {
    const ids = new Set((C.room.players || []).map((p) => p.pid));
    humans().forEach((c) => { if (!ids.has(c.pid) && c.state !== 'leaving') { c.awaitOrder = false; G().customers.leave(c, 'sad', 'Bye!'); } });
  }
  function spawnHuman(pid, name) {
    const g = G(), pp = PP();
    if (humans().some((c) => c.pid === pid && c.state !== 'leaving')) return;
    const c = new pp.jv(g.customers.nextId++, 'regular');
    c.human = true; c.pid = pid;
    c.cfg = Object.assign({}, c.cfg, { label: name });
    c.lastMeter = ''; c.drawMeter(1);
    c.maxPatience = c.patience = 420;
    c.group.position.set(22 + humans().length * 1.6, 0.16, -1.7);
    c.group.rotation.y = -Math.PI / 2; c.anim = 'walk';
    g.sm.scene.add(c.group); g.customers.list.push(c); g.customers.version++;
    toast(name + ' is walking up to the stall');
  }
  function vendorMsg(from, d) {
    const g = G(), pp = PP();
    const pl = (C.room.players || []).find((p) => p.pid === from);
    if (!pl) return;
    if (d.k === 'spawn') spawnHuman(from, pl.name);
    else if (d.k === 'order') {
      const c = humans().find((x) => x.pid === from && x.awaitOrder);
      if (!c) return;
      const lines = (d.lines || []).slice(0, 4).filter((l) => FLAVOURS[l.recipe] && l.qty > 0);
      let left = MAX_PURIS; const specs = []; const kinds = new Set();
      for (const l of lines) {
        const notes = (l.notes || []).map((id) => pp.wi[id]).filter(Boolean);
        for (let i = 0; i < Math.min(l.qty | 0, left); i++) specs.push(pp.ty(l.recipe, notes));
        left -= Math.min(l.qty | 0, left); kinds.add(l.recipe + (l.notes || []).join());
      }
      if (!specs.length) return;
      const anyNotes = lines.some((l) => (l.notes || []).length);
      c.order = pp.Ls(specs, kinds.size > 1 ? 'mixed' : anyNotes ? 'custom' : 'plain');
      const ex = (c.order.count - 4) * 40 * c.cfg.patience; c.maxPatience += ex; c.patience += ex;
      c.awaitOrder = false; c.orderT = 0; c.shown = false; g.customers.version++;
      toast(c.cfg.label + ' ordered ' + c.order.count + ' puris');
    } else if (d.k === 'eatdone') {
      const c = humans().find((x) => x.pid === from && (x.state === 'eating' || x.state === 'toEat'));
      if (!c) return;
      const stars = Math.max(1, Math.min(5, d.stars | 0 || 3));
      const kind = stars >= 4 ? 'happy' : stars === 3 ? 'sad' : 'angry';
      c.reaction = { kind, text: String(d.comment || (kind === 'happy' ? 'Tasty!' : kind === 'sad' ? 'Hmm, not great...' : 'Terrible!')).slice(0, 26) };
      c.humanDone = true;
      toast(c.cfg.label + ' rated you ' + '★'.repeat(stars) + '☆'.repeat(5 - stars));
    } else if (d.k === 'cancel') {
      const c = humans().find((x) => x.pid === from && x.state !== 'leaving');
      if (c && !c.served) { c.awaitOrder = false; g.customers.leave(c, 'sad', 'Maybe later'); }
    }
  }
  function vendorFrame(g, dt) {
    const now = performance.now(); if (now - lastSnap < 100) return; lastSnap = now;
    const p = g.player;
    const list = humans().map((c) => ({
      id: c.pid, x: +c.group.position.x.toFixed(2), z: +c.group.position.z.toFixed(2), ry: +c.group.rotation.y.toFixed(2),
      w: c.walking ? 1 : 0, an: c.anim, f: c.food ? 1 : 0, s: c.state, ao: c.awaitOrder ? 1 : 0, m: c.mood,
      p: +Math.max(0, c.patience / c.maxPatience).toFixed(2), b: c._bub || null, en: c._en || 0, ek: c._ek || '',
      q: g.customers.queue.indexOf(c), cnt: c.order ? c.order.count : 0,
    }));
    sendTo('customers', { k: 'snap', st: g.state, pp: Math.max(5, Math.round(g.economy.price / 4)), v: { x: +p.position.x.toFixed(2), z: +p.position.z.toFixed(2), yaw: +p.yaw.toFixed(2), sp: +p.speed.toFixed(2) }, c: list });
  }

  /* =====================  CUSTOMER  ===================== */
  const U = { phase: 'idle', order: [{ recipe: 'classic', qty: 2, chana: true, chutney: 'normal', masala: 'normal' }], left: 0, total: 0, res: null, stars: 0, seen: false, lostT: 0, look: { yaw: 0, pitch: 0 }, cam: null, eatCnt: 0 };
  let hud, modal;
  function customerSetup() {
    document.body.classList.add('coop-customer');
    const g = G();
    g.state = 'coopc';
    hud = h('div', { id: 'coop-hud', 'data-testid': 'customer-hud' });
    modal = h('div', { id: 'coop-modal', 'data-testid': 'customer-modal' });
    document.body.appendChild(hud); document.body.appendChild(modal);
    let drag = null;
    g.canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY }; });
    window.addEventListener('pointerup', () => { drag = null; });
    window.addEventListener('pointermove', (e) => {
      if (!drag) return;
      U.look.yaw = Math.max(-1.5, Math.min(1.5, U.look.yaw - (e.clientX - drag.x) * 0.005));
      U.look.pitch = Math.max(-0.5, Math.min(0.45, U.look.pitch - (e.clientY - drag.y) * 0.004));
      drag = { x: e.clientX, y: e.clientY };
    });
    g.sm.camera.rotation.order = 'YXZ';
    setPhase('idle');
  }
  function setPhase(p) { U.phase = p; renderHud(); }
  function me() { return C.snap && C.snap.c.find((e) => e.id === C.pid); }

  function renderHud() {
    if (!hud) return;
    const s = C.snap, m = me(); let body = '';
    const room = `<div class="hud-room">Room <b data-testid="customer-room-code">${C.code}</b></div>`;
    if (s && s.st !== 'playing' && s.st !== 'menu') body = '<div class="hud-banner">The vendor is on a break...</div>';
    else if (U.phase === 'idle') body = `<div class="hud-banner"><b>Hungry?</b> Walk up to the stall to order.</div><button class="coop-btn primary hud-act" data-testid="walk-to-stall-btn" id="hud-walk">Walk up to the stall</button>`;
    else if (U.phase === 'walking') {
      const q = m ? m.q : 0;
      body = `<div class="hud-banner" data-testid="customer-status">${m && m.s === 'queued' ? `In line, ${q} ahead of you...` : 'Walking up to the stall...'}</div>`;
    } else if (U.phase === 'waiting') {
      body = `<div class="hud-banner" data-testid="customer-status">Order in! Your vendor is preparing ${U.total} puri${U.total > 1 ? 's' : ''}...</div><div class="hud-bar"><i id="hud-pat" style="width:${m ? Math.round(m.p * 100) : 100}%"></i></div><small class="hud-hint">Patience: if it runs out you walk away hungry.</small>`;
    } else if (U.phase === 'done') {
      body = `<div class="hud-banner" data-testid="customer-status">${U.doneText || 'All done!'}</div><button class="coop-btn primary hud-act" data-testid="order-again-btn" id="hud-again">Order again</button>`;
    }
    hud.innerHTML = room + body;
    const w = $('hud-walk'); if (w) w.onclick = () => { sendTo('vendor', { k: 'spawn' }); setPhase('walking'); chime([523, 659]); };
    const a = $('hud-again'); if (a) a.onclick = () => { U.res = null; sendTo('vendor', { k: 'spawn' }); setPhase('walking'); };
  }

  function showCenter(title, btn, fn) {
    if (!modal) { modal = h('div', { id: 'coop-modal' }); document.body.appendChild(modal); }
    modal.className = 'show';
    modal.innerHTML = '';
    modal.appendChild(h('div', { class: 'coop-card' }, [h('h2', { class: 'coop-title sm', text: title }), h('button', { class: 'coop-btn primary', text: btn, onclick: fn })]));
  }
  const closeModal = () => { modal.className = ''; modal.innerHTML = ''; };

  function customerMsg(d) {
    if (d.k === 'snap') {
      C.snap = d;
      const m = me();
      if (m) {
        U.seen = true; U.lostT = 0;
        if (m.ao && U.phase === 'walking') openMenu();
        else if (!m.ao && U.phase === 'ordering' && modal.className === 'show' && U.submitted) { /* wait */ }
        if (U.phase === 'ordering' && !m.ao) { /* order accepted */ }
      }
      if (U.phase === 'waiting') { const pb = $('hud-pat'); if (pb && m) pb.style.width = Math.round(m.p * 100) + '%'; }
      else if (U.phase === 'walking') { const st = $('coop-hud') && $('coop-hud').querySelector('[data-testid="customer-status"]'); if (st && m) st.textContent = m.s === 'queued' ? `In line, ${m.q} ahead of you...` : 'Walking up to the stall...'; }
      if (!hud.dataset.st || hud.dataset.st !== d.st) { hud.dataset.st = d.st; renderHud(); }
    } else if (d.k === 'served') {
      U.res = d.res; U.eatCnt = d.res.count; startEating();
    } else if (d.k === 'left') {
      if (U.phase === 'walking' || U.phase === 'waiting' || U.phase === 'ordering') {
        closeModal(); U.doneText = d.timeout ? 'You waited too long and walked off hungry.' : 'You left the stall.'; setPhase('done');
      }
    }
  }

  function openMenu() {
    U.phase = 'ordering'; U.submitted = false; renderHud(); chime([784, 988]);
    modal.className = 'show'; modal.innerHTML = ''; modal.appendChild(menuCard());
  }
  const totalQty = () => U.order.reduce((a, l) => a + l.qty, 0);
  function menuCard() {
    const card = h('div', { class: 'coop-card menu', 'data-testid': 'order-menu' });
    const draw = () => {
      card.innerHTML = '';
      card.appendChild(h('div', { class: 'coop-eyebrow', text: 'At the counter' }));
      card.appendChild(h('h2', { class: 'coop-title sm', text: 'What would you like?' }));
      const rows = h('div', { class: 'menu-rows' });
      U.order.forEach((l, i) => {
        const fl = FLAVOURS[l.recipe];
        const row = h('div', { class: 'menu-row', 'data-testid': 'order-row-' + i });
        const chips = h('div', { class: 'chips fl' }, Object.keys(FLAVOURS).map((k) => h('button', { class: 'chip' + (l.recipe === k ? ' on' : ''), 'data-testid': `flavour-${k}-${i}`, onclick: () => { l.recipe = k; if (k === 'sweet') l.chana = false; else l.chana = true; draw(); } }, [h('b', { text: FLAVOURS[k].name }), h('span', { class: 'spice', html: [0, 1, 2, 3].map((n) => `<i class="${n < FLAVOURS[k].spice ? 'on' : ''}"></i>`).join('') })])));
        const qty = h('div', { class: 'qty' }, [
          h('button', { 'data-testid': `qty-minus-${i}`, text: '-', onclick: () => { if (l.qty > 1) { l.qty--; draw(); } } }),
          h('span', { 'data-testid': `qty-val-${i}`, text: String(l.qty) }),
          h('button', { 'data-testid': `qty-plus-${i}`, text: '+', onclick: () => { if (totalQty() < MAX_PURIS) { l.qty++; draw(); } } }),
        ]);
        const opt = (label, key, vals) => h('div', { class: 'opt' }, [h('small', { text: label }), h('div', { class: 'chips' }, vals.map(([v, t]) => h('button', { class: 'chip sm' + (l[key] === v ? ' on' : ''), 'data-testid': `opt-${key}-${v}-${i}`, text: t, onclick: () => { l[key] = v; draw(); } })))]);
        row.appendChild(h('div', { class: 'row-top' }, [h('div', { class: 'row-name', html: `<b>${fl.name}</b><small>${fl.blurb}</small>` }), qty, U.order.length > 1 ? h('button', { class: 'rm', 'data-testid': 'remove-row-' + i, text: 'Remove', onclick: () => { U.order.splice(i, 1); draw(); } }) : null]));
        row.appendChild(chips);
        const ex = h('div', { class: 'extras' });
        if (l.recipe !== 'sweet') ex.appendChild(opt('Chickpeas', 'chana', [[true, 'Yes'], [false, 'None']]));
        ex.appendChild(opt('Chutney', 'chutney', [['none', 'None'], ['normal', 'Normal'], ['extra', 'Extra']]));
        ex.appendChild(opt('Masala', 'masala', [['normal', 'Normal'], ['extra', 'Extra']]));
        row.appendChild(ex);
        rows.appendChild(row);
      });
      card.appendChild(rows);
      const full = totalQty() >= MAX_PURIS || U.order.length >= 4;
      card.appendChild(h('button', { class: 'coop-btn ghost', 'data-testid': 'add-flavour-btn', disabled: full ? 'true' : null, text: '+ Add another flavour', onclick: () => { U.order.push({ recipe: 'mint', qty: 1, chana: true, chutney: 'normal', masala: 'normal' }); draw(); } }));
      const price = Math.max(5, totalQty() * (C.snap ? C.snap.pp : 5));
      card.appendChild(h('div', { class: 'menu-foot' }, [
        h('div', { class: 'tot', 'data-testid': 'order-total', html: `<b>${totalQty()}</b> puris<span>about ₹${price}</span>` }),
        h('button', { class: 'coop-btn primary', 'data-testid': 'place-order-btn', text: 'Place order', onclick: placeOrder }),
      ]));
    };
    draw();
    return card;
  }
  function placeOrder() {
    const lines = U.order.map((l) => {
      const notes = [];
      if (l.recipe !== 'sweet' && !l.chana) notes.push('noChana');
      if (l.chutney === 'none') notes.push('noChutney'); else if (l.chutney === 'extra') notes.push('extraChutney');
      if (l.masala === 'extra') notes.push('extraMasala');
      return { recipe: l.recipe, qty: l.qty, notes };
    });
    U.total = totalQty(); U.submitted = true;
    sendTo('vendor', { k: 'order', lines });
    closeModal(); setPhase('waiting'); chime([659, 784]);
  }

  /* ---- eating ---- */
  function startEating() {
    closeModal(); U.phase = 'eating'; renderHud(); chime([880, 1047, 1319]);
    const r = U.res;
    const flavs = []; U.order.forEach((l) => { for (let i = 0; i < l.qty; i++) flavs.push(l.recipe); });
    let left = flavs.slice(0, U.eatCnt || flavs.length);
    while (left.length < r.count) left.push('classic');
    left = left.slice(0, r.count);
    const qPct = Math.round((r.q || 0) * 100), aPct = Math.round((r.a || 0) * 100);
    const issues = Object.keys(r.issues || {});
    modal.className = 'show eat'; modal.innerHTML = '';
    const card = h('div', { class: 'coop-card eatcard', 'data-testid': 'eat-card' });
    const say = h('div', { class: 'say', 'data-testid': 'eat-say', text: 'Tap a puri to take a bite!' });
    const plate = h('div', { class: 'plate', 'data-testid': 'eat-plate' });
    const counter = h('div', { class: 'eat-left', 'data-testid': 'eat-left' });
    const upd = () => { counter.textContent = left.length + ' left'; };
    const reacts = { classic: ['Ahh, that kick!', 'So tangy!'], mint: ['So fresh!', 'Cool and minty!'], sweet: ['Mmm, sweet!', 'Tamarind heaven!'], xspicy: ['WHOA, fire!!', 'My tongue!!', 'So hot!'] };
    const bite = (pu, i) => {
      if (pu.classList.contains('gone')) return;
      pu.classList.add('gone'); crunch();
      const f = left.shift(); const arr = reacts[f] || reacts.classic;
      say.textContent = arr[Math.floor(Math.random() * arr.length)];
      if (f === 'xspicy') card.classList.add('shake');
      setTimeout(() => card.classList.remove('shake'), 400);
      upd();
      if (!left.length) setTimeout(rate, 700);
    };
    const puris = [];
    for (let i = 0; i < r.count; i++) {
      const pu = h('button', { class: 'puri', 'data-testid': 'puri-' + i, 'aria-label': 'Eat puri', onclick: () => bite(pu, i) }, [h('i', { style: 'background:' + FLAVOURS[left[i]].col })]);
      puris.push(pu); plate.appendChild(pu);
    }
    card.appendChild(h('div', { class: 'coop-eyebrow', text: 'Your plate is ready' }));
    card.appendChild(h('h2', { class: 'coop-title sm', text: 'Eat up!' }));
    card.appendChild(h('p', { class: 'coop-sub', 'data-testid': 'plate-result', html: `Vendor quality <b>${qPct}%</b> · accuracy <b>${aPct}%</b>${issues.length ? ' · ' + issues.join(', ') : ''}<br/>You paid <b>₹${r.pay}</b>` }));
    card.appendChild(plate); card.appendChild(say); card.appendChild(counter);
    card.appendChild(h('button', { class: 'coop-btn primary', 'data-testid': 'eat-next-btn', text: 'Eat next puri', onclick: () => { const p = puris.find((x) => !x.classList.contains('gone')); if (p) p.click(); } }));
    modal.appendChild(card); upd();
  }
  function rate() {
    U.phase = 'rating'; U.stars = 0;
    modal.className = 'show'; modal.innerHTML = '';
    const sug = ['Tasty!', 'Too spicy!', 'Needs more chutney', 'Great service!', 'Too slow...'];
    let comment = '';
    const card = h('div', { class: 'coop-card rate', 'data-testid': 'rate-card' });
    const stars = h('div', { class: 'stars' }, [1, 2, 3, 4, 5].map((n) => h('button', { class: 'star', 'data-testid': 'star-' + n, 'aria-label': n + ' stars', text: '★', onclick: () => { U.stars = n; [...stars.children].forEach((s, i) => s.classList.toggle('on', i < n)); sub.disabled = false; } })));
    const chips = h('div', { class: 'chips' }, sug.map((s) => h('button', { class: 'chip sm', 'data-testid': 'comment-chip', text: s, onclick: (e) => { comment = s; [...chips.children].forEach((c) => c.classList.remove('on')); e.currentTarget.classList.add('on'); } })));
    const sub = h('button', { class: 'coop-btn primary', 'data-testid': 'submit-rating-btn', text: 'Send rating to vendor', disabled: 'true', onclick: () => { sendTo('vendor', { k: 'eatdone', stars: U.stars, comment }); closeModal(); U.doneText = 'Thanks for eating! You rated the vendor ' + '★'.repeat(U.stars) + '.'; setPhase('done'); chime([784, 988, 1175]); } });
    card.appendChild(h('div', { class: 'coop-eyebrow', text: 'That was delicious' }));
    card.appendChild(h('h2', { class: 'coop-title sm', text: 'Rate your plate' }));
    card.appendChild(stars); card.appendChild(chips); card.appendChild(sub);
    modal.appendChild(card);
  }

  /* ---- customer render frame ---- */
  const lerp = (a, b, k) => a + (b - a) * k;
  const lerpAng = (a, b, k) => { let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI; if (d < -Math.PI) d += Math.PI * 2; return a + d * k; };
  function syncEnt(g, key, e, label, isVendor, dt) {
    const pp = PP();
    let en = C.ents[key];
    if (!en) {
      const j = new pp.jv(5000 + Object.keys(C.ents).length, 'regular');
      j.cfg = Object.assign({}, j.cfg, { label, accent: isVendor ? '#ffb347' : j.cfg.accent });
      j.lastMeter = ''; j.drawMeter(1);
      j.group.position.set(e.x, 0.16, e.z); j.group.rotation.y = e.ry;
      g.sm.scene.add(j.group);
      en = C.ents[key] = { j, emo: 0 };
    }
    const j = en.j, k = 1 - Math.exp(-12 * dt);
    j.group.position.x = lerp(j.group.position.x, e.x, k); j.group.position.z = lerp(j.group.position.z, e.z, k);
    j.group.position.y = pp.za(j.group.position.z);
    j.group.rotation.y = lerpAng(j.group.rotation.y, e.ry, k);
    j.walking = !!e.w; j.anim = e.an || 'idle'; j.food = !!e.f;
    if (!isVendor) {
      j.setMood(e.m || 'content', false); j.drawMeter(e.p == null ? 1 : e.p);
      const bs = JSON.stringify(e.b); if (bs !== en.bs) { en.bs = bs; if (e.b) j.setBubble(e.b[0], e.b[1], e.b[2]); else j.setBubble(null); }
      if (e.en > en.emo) { en.emo = e.en; if (e.ek) j.popEmote(e.ek); }
    }
    j.animate(dt);
    en.seen = performance.now();
  }
  function customerFrame(g, dt) {
    const cam = g.sm.camera, s = C.snap, pp = PP();
    const t = performance.now();
    if (s) {
      syncEnt(g, 'vendor', { x: s.v.x, z: s.v.z, ry: s.v.yaw + Math.PI, w: s.v.sp > 0.3 ? 1 : 0, an: 'idle', f: 0 }, C.room ? ((C.room.players.find((p) => p.role === 'vendor') || {}).name || 'Vendor') + ' · Vendor' : 'Vendor', true, dt);
      s.c.forEach((e) => { if (e.id !== C.pid) { const pl = C.room && C.room.players.find((p) => p.pid === e.id); syncEnt(g, e.id, e, pl ? pl.name : 'Guest', false, dt); } });
    }
    for (const key in C.ents) {
      const en = C.ents[key];
      if (key !== 'vendor' && (!s || !s.c.some((e) => e.id === key) || key === C.pid) && t - en.seen > 600) { g.sm.scene.remove(en.j.group); en.j.dispose(); delete C.ents[key]; }
    }
    const m = me();
    let tgt;
    if (m) {
      const bob = m.w ? Math.sin(t / 110) * 0.03 : 0;
      tgt = { x: m.x, y: pp.za(m.z) + 1.55 + bob, z: m.z, yaw: m.ry + Math.PI + U.look.yaw, pitch: -0.04 + U.look.pitch };
      if (!U.cam) U.cam = { x: m.x, y: 1.7, z: m.z, yaw: tgt.yaw, pitch: 0 };
      U.cam.yaw = lerpAng(U.cam.yaw, tgt.yaw, 1 - Math.exp(-9 * dt));
    } else {
      const tt = t / 1000;
      tgt = { x: 3.2 + Math.sin(tt * 0.2) * 0.6, y: 1.7, z: -0.4, yaw: lerpAng(0, Math.PI + 0.35 + U.look.yaw, 1), pitch: -0.05 + U.look.pitch };
      if (!U.cam) U.cam = { x: tgt.x, y: tgt.y, z: tgt.z, yaw: tgt.yaw, pitch: 0 };
      U.cam.yaw = lerpAng(U.cam.yaw, tgt.yaw, 1 - Math.exp(-3 * dt));
      if (U.seen && U.phase !== 'idle') { U.lostT += dt; if (U.lostT > 2 && ['walking', 'waiting', 'ordering'].includes(U.phase)) { closeModal(); U.doneText = 'You left the stall.'; setPhase('done'); U.seen = false; } }
    }
    const kk = 1 - Math.exp(-(m ? 14 : 3) * dt);
    U.cam.x = lerp(U.cam.x, tgt.x, kk); U.cam.y = lerp(U.cam.y, tgt.y, kk); U.cam.z = lerp(U.cam.z, tgt.z, kk);
    U.cam.pitch = lerp(U.cam.pitch, tgt.pitch, 1 - Math.exp(-10 * dt));
    cam.position.set(U.cam.x, U.cam.y, U.cam.z);
    cam.rotation.set(U.cam.pitch, U.cam.yaw, 0);
  }

  window.__coop = {
    onAtCounter: null,
    frame(g, dt) {
      if (!C.inGame) return;
      if (C.mode === 'vendor') vendorFrame(g, dt); else if (C.mode === 'customer') customerFrame(g, dt);
    },
    state: C,
  };

  /* ---------- boot ---------- */
  function boot() {
    buildRoot();
    const q = new URLSearchParams(location.search);
    if (q.get('server')) localStorage.setItem('coopServer', q.get('server'));
    root.style.display = 'none';
    injectMenuButton();
    if (q.get('room')) showScreen('home');
  }
  function injectMenuButton() {
    const t = setInterval(() => {
      const sb = $('start-button');
      if (!sb || !sb.parentNode) return;
      clearInterval(t);
      if ($('coop-menu-btn')) return;
      const b = h('button', { id: 'coop-menu-btn', class: 'mm-only', 'data-testid': 'menu-coop-button', onclick: () => showScreen('home') }, [
        h('span', { class: 'cm-ico', html: '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><path d="M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm8 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM8 13c-2.7 0-6 1.3-6 4v2h12v-2c0-2.7-3.3-4-6-4zm8 0c-.4 0-.9 0-1.3.1 1.2.9 2 2.2 2 3.9v2h6v-2c0-2.7-3.3-4-6.7-4z"/></svg>' }),
        h('span', { text: 'Play Co-op with Friends' }),
      ]);
      sb.after(b);
    }, 300);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();

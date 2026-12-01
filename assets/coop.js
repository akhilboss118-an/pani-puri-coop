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
  const MAX_PURIS = 6; // each customer can eat up to six, served one at a time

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
    const codeIn = h('input', { id: 'coop-code', class: 'coop-in code', maxlength: 6, placeholder: 'ROOM CODE', value: (q.get('room') || '').toUpperCase(), 'data-testid': 'coop-code-input' });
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
      h('p', { class: 'coop-sub', text: 'One friend runs the stall. Everyone else takes turns ordering and eating one puri at a time.' }),
      h('label', { class: 'coop-lab', for: 'coop-name', 'data-testid': 'coop-name-label', text: 'Your name' }), nameIn,
      h('button', { class: 'coop-btn primary', 'data-testid': 'coop-create-room-btn', text: 'Create a room', onclick: () => go({ t: 'create' }) }),
      h('div', { class: 'coop-or', text: 'or join friends' }),
      h('div', { class: 'coop-row' }, [codeIn,
        h('button', { class: 'coop-btn', 'data-testid': 'coop-join-room-btn', text: 'Join', onclick: () => { const c = codeIn.value.trim().toUpperCase(); if (c.length !== 6) return setStatus('Enter the 6-character room code.', true); go({ t: 'join', code: c }); } })]),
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
    const share = location.origin + (window.parent !== window ? '/' : location.pathname) + '?room=' + R.code;
    const canStart = isHost && hasVendor && R.players.some((p) => p.role === 'customer') && R.players.every((p) => p.role);
    return h('div', { class: 'coop-card lobby', 'data-testid': 'coop-lobby' }, [
      h('div', { class: 'coop-eyebrow', text: 'Room code' }),
      h('div', { class: 'coop-code', 'data-testid': 'room-code', text: R.code }),
      h('button', { class: 'coop-link', 'data-testid': 'copy-invite-btn', text: 'Copy invite link', onclick: () => { (navigator.clipboard ? navigator.clipboard.writeText(share) : Promise.reject()).then(() => toast('Invite link copied'), () => toast(share)); } }),
      h('ul', { class: 'coop-players', 'data-testid': 'lobby-players' }, rows),
      h('div', { class: 'coop-lab', text: 'Pick your role' }),
      h('div', { class: 'coop-roles' }, [
        h('button', { class: 'coop-role' + (me.role === 'vendor' ? ' on' : ''), 'data-testid': 'role-vendor-btn', onclick: () => send({ t: 'role', role: 'vendor' }) }, [h('b', { text: 'Panipuri vendor' }), h('small', { text: hasVendor && !vendorIsMe ? 'Taken by ' + R.players.find((p) => p.role === 'vendor').name + ' - tap to take over' : 'Run the stall, build plates, earn money' })]),
        h('button', { class: 'coop-role' + (me.role === 'customer' ? ' on' : ''), 'data-testid': 'role-customer-btn', onclick: () => send({ t: 'role', role: 'customer' }) }, [h('b', { text: 'Customer' }), h('small', { text: 'Take turns eating one puri; request the next after each bite' })]),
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
      if (C.room.finished) { showFinal(); return; }
      if (C.mode === 'vendor') vendorRoomSync();
      if (C.mode === 'customer') {
        const v = (C.room.players || []).find((p) => p.role === 'vendor');
        if (!v) { showCenter('The vendor left the room.', 'Back to menu', () => location.reload()); return; }
        if (C.room.turn === C.pid && C.room.phase === 'ready' && U.phase === 'turnwait') setPhase('idle');
        else renderHud();
        maybeApproach();
      }
      return;
    }
    if (C.room.started) onStart(); else showScreen('lobby');
  }

  const COUNTER = { x: 0, z: -1.7 };
  function myTurnReady() {
    return C.inGame && C.mode === 'customer' && U.phase === 'idle' && C.room && C.room.turn === C.pid && C.room.phase === 'ready' &&
      C.room.players.some((p) => p.role === 'vendor' && p.ready);
  }
  function maybeApproach() {
    const m = me();
    if (!myTurnReady() || !m || m.s !== 'free' || Math.hypot(m.x - COUNTER.x, m.z - COUNTER.z) > 1.6) return;
    setPhase('walking');
    sendTo('vendor', { k: 'spawn' });
    chime([523, 659]);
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
      h('p', { class: 'coop-sub', text: isV ? 'Prepare and serve just ONE puri for the current customer. Their next request arrives only after they eat.' : 'Choose your first flavour, eat one puri, then tell Bhaiya your extra preferences for the next.' }),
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
    send({ t: 'ready' });
  }

  /* =====================  VENDOR  ===================== */
  let vendorPanel, lastSnap = 0;
  function vendorSetup() {
    document.body.classList.add('coop-vendor');
    const pp = PP();
    while (pp.gy.length < 3) pp.gy.push({ x: -5, z: -1.7, user: null });
    const P = pp.vy.prototype, J = pp.jv.prototype;
    const oSet = J.setBubble; J.setBubble = function (a, b, c) { this._bub = a ? [a, b || '', c || 'order'] : null; return oSet.call(this, a, b, c); };
    const oEmo = J.popEmote; J.popEmote = function (k) { this._ek = k; this._en = (this._en || 0) + 1; return oEmo.call(this, k); };
    const oServe = P.serve;
    P.serve = function (t) {
      const f = this.front(); const r = oServe.call(this, t);
      if (r && f && f.human) {
        sendTo(f.pid, { k: 'served', res: { pay: r.pay, tip: r.tip, ok: r.ok, count: 1, mood: r.mood, react: r.react, q: t.quality, a: t.accuracy, sat: t.satisfaction, issues: t.issues || {}, lines: f.order.lines } });
        toast(f.cfg.label + ' received a puri');
      }
      return r;
    };
    const oLeave = P.leave;
    P.leave = function (t, e, n, i) {
      if (t.human && !t.forceLeave) {
        if (t.spot) { t.spot.user = null; t.spot = null; }
        t.state = 'free'; t.ready = false; t.food = false; t.anim = 'idle'; t.order = null; t.awaitOrder = false;
        t.setMood('content', true); t.setBubble(null);
        if (!t.served) sendTo(t.pid, { k: 'left', timeout: !!i, mood: e });
        this.version++;
        return;
      }
      return oLeave.call(this, t, e, n, i);
    };
    window.__coop.moveFree = moveFree;
    window.__coop.onAtCounter = (c) => { sendTo(c.pid, { k: 'counter' }); toast(c.cfg.label + ' is at the counter'); };
    vendorPanel = h('div', { id: 'coop-vpanel', 'data-testid': 'vendor-coop-panel' });
    document.body.appendChild(vendorPanel);
    setInterval(() => { vendorRoomSync(); renderVendorPanel(); }, 700);
    renderVendorPanel();
  }
  function humans() { return G().customers.list.filter((c) => c.human); }
  function renderVendorPanel() {
    if (!vendorPanel) return;
    vendorPanel.replaceChildren();
    const active = C.room && C.room.players.find((p) => p.pid === C.room.turn);
    vendorPanel.appendChild(h('div', { class: 'vp-h', text: 'Co-op room ' }, [h('b', { 'data-testid': 'vendor-room-code', text: C.code || '' })]));
    vendorPanel.appendChild(h('div', { class: 'vp-s', 'data-testid': 'vendor-current-turn', text: active ? 'Current turn: ' + active.name + ' · puri ' + (active.eaten + 1) : 'Waiting for customers...' }));
    const list = h('ul', { 'data-testid': 'vendor-customer-list' });
    humans().filter((c) => c.state !== 'leaving').forEach((c) => {
      const state = ({ arriving: 'walking up', queued: 'seated by the stall', approaching: 'stepping up', ordering: c.awaitOrder ? 'choosing...' : 'ordering', waiting: 'waiting for food', toEat: 'going to eat', eating: 'eating', reacting: 'reacting', free: 'by the stall' })[c.state] || c.state;
      list.appendChild(h('li', { 'data-testid': 'vendor-guest-' + c.pid }, [h('b', { text: c.cfg.label }), h('span', { text: state })]));
      if (c.specNote) list.appendChild(h('li', { class: 'vp-note', 'data-testid': 'vendor-customer-note', text: 'Bhaiya: ' + c.specNote }));
    });
    vendorPanel.appendChild(list);
  }
  function vendorRoomSync() {
    const ids = new Set((C.room.players || []).map((p) => p.pid));
    humans().forEach((c) => { if (!ids.has(c.pid) && c.state !== 'leaving') { c.awaitOrder = false; c.forceLeave = true; G().customers.leave(c, 'sad', 'Bye!'); } });
    if (G().state === 'playing') {
      // Ready guests sit on the bench in room order until their turn comes.
      C.room.players.filter((p) => p.role === 'customer' && p.ready && !p.ended)
        .forEach((p) => spawnHuman(p.pid, p.name));
    }
  }
  function spawnHuman(pid, name) {
    const g = G(), pp = PP();
    if (humans().some((c) => c.pid === pid && c.state !== 'leaving')) return;
    const c = new pp.jv(g.customers.nextId++, 'regular');
    c.human = true; c.pid = pid;
    c.cfg = Object.assign({}, c.cfg, { label: name });
    c.lastMeter = ''; c.drawMeter(1);
    c.maxPatience = c.patience = 420;
    const seat = pp.waitingSeats[humans().length % pp.waitingSeats.length];
    c.group.position.set(seat.x, pp.za(seat.z), seat.z);
    c.group.rotation.y = Math.PI;
    c.state = 'free'; c.anim = 'idle';
    g.sm.scene.add(c.group); g.customers.list.push(c); g.customers.version++;
    toast(name + ' is by the stall');
  }
  function vendorMsg(from, d) {
    const g = G(), pp = PP();
    const pl = (C.room.players || []).find((p) => p.pid === from);
    if (!pl) return;
    if (d.k === 'spawn') {
      spawnHuman(from, pl.name);
      const c = humans().find((x) => x.pid === from && x.state === 'free');
      if (!c) return;
      Object.assign(c, { served: false, reaction: null, humanDone: false, order: null, ready: false, awaitOrder: false, shown: false, t0: 0, orderT: 0, leftSent: false, waited: 0, mv: null });
      c.maxPatience = c.patience = 420;
      c.setMood('content', false); c.setBubble(null);
      c.state = 'approaching'; c.anim = 'walk'; g.customers.version++;
      toast(c.cfg.label + ' is stepping up to the counter');
    } else if (d.k === 'mv') {
      const c = humans().find((x) => x.pid === from);
      if (c) c.mv = { dx: +d.dx || 0, dz: +d.dz || 0, t: performance.now() };
    } else if (d.k === 'order') {
      const c = humans().find((x) => x.pid === from && x.awaitOrder);
      if (!c) return;
      const one = (d.lines || [])[0];
      if (!one || !FLAVOURS[one.recipe] || one.qty !== 1) return;
      const notes = (one.notes || []).map((id) => pp.wi[id]).filter(Boolean);
      c.order = pp.Ls([pp.ty(one.recipe, notes)], notes.length ? 'custom' : 'plain');
      c.specNote = String(one.note || '').slice(0, 120);
      const ex = (c.order.count - 4) * 40 * c.cfg.patience; c.maxPatience += ex; c.patience += ex;
      c.awaitOrder = false; c.orderT = 0; c.shown = false; g.customers.version++;
      toast(c.cfg.label + ' ordered one ' + FLAVOURS[one.recipe].name + ' puri' + (c.specNote ? ' · ' + c.specNote : ''));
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
  function moveFree(c, dt) {
    const mv = c.mv, p = c.group.position;
    if (c.human && mv && performance.now() - mv.t < 450 && (mv.dx || mv.dz)) {
      const len = Math.hypot(mv.dx, mv.dz) || 1, sp = 2.7;
      p.x = Math.max(-14, Math.min(16, p.x + (mv.dx / len) * sp * dt));
      p.z = Math.max(-3, Math.min(5, p.z + (mv.dz / len) * sp * dt));
      c.group.rotation.y = lerpAng(c.group.rotation.y, Math.atan2(mv.dx, mv.dz), Math.min(1, dt * 10));
      c.walking = true; c.anim = 'walk';
    } else { c.walking = false; c.anim = 'idle'; }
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
    sendTo('customers', { k: 'snap', st: g.state, pp: Math.max(5, Math.round(g.economy.price / 4)), v: { x: +p.position.x.toFixed(2), z: +p.position.z.toFixed(2), yaw: +p.yaw.toFixed(2), sp: +p.speed.toFixed(2), carry: !!g.objects.carrying }, c: list });
  }

  /* =====================  CUSTOMER  ===================== */
  const U = { phase: 'idle', order: { recipe: 'classic', chana: true, chutney: 'normal', masala: 'normal' }, nextPref: null, total: 1, res: null, seen: false, lostT: 0, look: { yaw: 0, pitch: 0 }, cam: null };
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
      if (U.fy != null) U.fy -= (e.clientX - drag.x) * 0.005;
      else U.look.yaw = Math.max(-1.5, Math.min(1.5, U.look.yaw - (e.clientX - drag.x) * 0.005));
      U.look.pitch = Math.max(-0.5, Math.min(0.45, U.look.pitch - (e.clientY - drag.y) * 0.004));
      drag = { x: e.clientX, y: e.clientY };
    });
    g.sm.camera.rotation.order = 'YXZ';
    buildControls();
    setPhase('idle');
  }
  const keys = new Set();
  let ctrl, lastMv = '';
  const ARROW = '<svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor"><path d="M12 4l8 10h-5v6H9v-6H4z"/></svg>';
  function buildControls() {
    const pad = h('div', { id: 'coop-dpad', 'data-testid': 'customer-dpad', 'aria-label': 'Walking D-pad' });
    [['up', 'Walk forward', 'dpad-up'], ['left', 'Step left', 'dpad-left'], ['right', 'Step right', 'dpad-right'], ['down', 'Walk back', 'dpad-down']].forEach(([k, label, tid]) => {
      const b = h('button', { class: 'dp ' + k, 'aria-label': label, 'data-testid': tid, html: ARROW });
      const on = (e) => { e.preventDefault(); e.stopPropagation(); keys.add(k); b.classList.add('on'); try { b.setPointerCapture(e.pointerId); } catch (x) { /* */ } };
      const off = (e) => { e.stopPropagation(); keys.delete(k); b.classList.remove('on'); };
      b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off);
      b.addEventListener('contextmenu', (e) => e.preventDefault());
      pad.appendChild(b);
    });
    pad.appendChild(h('div', { class: 'dp mid' }));
    ctrl = h('div', { id: 'coop-ctrl', 'data-testid': 'customer-controls' }, [
      h('div', { id: 'coop-guide', 'data-testid': 'stall-guide' }, [h('span', { class: 'ga', html: ARROW }), h('span', { class: 'gt', 'data-testid': 'stall-guide-text', text: 'Stall' })]),
      h('div', { class: 'ctrl-btns' }, [
        h('button', { class: 'coop-btn sm', 'data-testid': 'change-role-btn', text: 'Change role', onclick: () => leaveGame(true) }),
        h('button', { class: 'coop-btn sm danger', 'data-testid': 'leave-game-btn', text: 'Leave game', onclick: () => leaveGame(false) }),
      ]),
    ]);
    document.body.appendChild(pad); document.body.appendChild(ctrl);
    const map = { arrowup: 'up', w: 'up', arrowdown: 'down', s: 'down', arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right' };
    window.addEventListener('keydown', (e) => {
      const k = map[e.key.toLowerCase()]; if (!k || e.ctrlKey || e.metaKey || e.altKey) return;
      if (/INPUT|TEXTAREA/.test((document.activeElement || {}).tagName || '')) return;
      keys.add(k); e.preventDefault();
    });
    window.addEventListener('keyup', (e) => { const k = map[e.key.toLowerCase()]; if (k) keys.delete(k); });
    window.addEventListener('blur', () => keys.clear());
    setInterval(sendMove, 100);
  }
  function leaveGame(changeRole) {
    const ok = window.confirm(changeRole
      ? 'Change role? You will leave this room and can create or join a room to pick Vendor or Customer again.'
      : 'Leave the game? Your customer will walk away from the stall.');
    if (!ok) return;
    send({ t: 'leave' });
    setTimeout(() => { location.href = location.pathname + (changeRole ? '?coop=1' : ''); }, 250);
  }
  function canWalk() {
    const m = me();
    return !!m && m.s === 'free' && !(modal && modal.className.includes('show'));
  }
  function sendMove() {
    if (!C.inGame || C.mode !== 'customer') return;
    let dx = 0, dz = 0;
    if (canWalk() && U.cam) {
      const y = U.cam.yaw, f = [-Math.sin(y), -Math.cos(y)], r = [Math.cos(y), -Math.sin(y)];
      const fw = (keys.has('up') ? 1 : 0) - (keys.has('down') ? 1 : 0), st = (keys.has('right') ? 1 : 0) - (keys.has('left') ? 1 : 0);
      dx = f[0] * fw + r[0] * st; dz = f[1] * fw + r[1] * st;
      const l = Math.hypot(dx, dz); if (l > 1) { dx /= l; dz /= l; }
    }
    const key = dx.toFixed(2) + ',' + dz.toFixed(2);
    if (dx || dz || key !== lastMv) { lastMv = key; sendTo('vendor', { k: 'mv', dx: +dx.toFixed(3), dz: +dz.toFixed(3) }); }
  }
  function setPhase(p) { U.phase = p; renderHud(); }
  function me() { return C.snap && C.snap.c.find((e) => e.id === C.pid); }

  function renderHud() {
    if (!hud) return;
    const s = C.snap, m = me(); let body = '';
    const room = `<div class="hud-room">Room <b data-testid="customer-room-code">${C.code}</b></div>`;
    const active = C.room && C.room.players.find((p) => p.pid === C.room.turn);
    const vendor = C.room && C.room.players.find((p) => p.role === 'vendor');
    const meP = (C.room && C.room.players.find((p) => p.pid === C.pid)) || {};
    if (C.room && C.room.turn !== C.pid) body = `<div class="hud-banner" data-testid="waiting-player-banner">${meP.ended ? 'You are done eating · stay and chat, or leave below.' : `<b>${active ? active.name : 'Your friend'}</b> is ordering.`} You have eaten ${meP.eaten || 0}.</div>`;
    else if (U.phase === 'turnwait') body = '<div class="hud-banner" data-testid="waiting-player-banner">Passing the turn...</div>';
    else if (!vendor || !vendor.ready) body = '<div class="hud-banner" data-testid="waiting-vendor-banner">Waiting for the vendor to enter the stall...</div>';
    else if (s && s.st !== 'playing' && s.st !== 'menu') body = '<div class="hud-banner">The vendor is on a break...</div>';
    else if (U.phase === 'idle') body = `<div class="hud-banner" data-testid="active-turn-banner"><b>Your turn!</b> Use the D-pad (or WASD / arrow keys) to walk to the stall counter.</div>`;
    else if (U.phase === 'walking') {
      body = `<div class="hud-banner" data-testid="customer-status">Stepping up to the counter...</div>`;
    } else if (U.phase === 'waiting') {
      body = `<div class="hud-banner" data-testid="customer-status">${s?.v?.carry ? 'Your plate is coming outside…' : 'Your puri is being prepared…'}</div><div class="hud-bar"><i id="hud-pat" style="width:${m ? Math.round(m.p * 100) : 100}%"></i></div>`;
    }
    hud.innerHTML = room + body;
  }

  function showCenter(title, btn, fn) {
    if (!modal) { modal = h('div', { id: 'coop-modal', 'data-testid': 'customer-modal' }); document.body.appendChild(modal); }
    modal.className = 'show';
    modal.innerHTML = '';
    modal.appendChild(h('div', { class: 'coop-card' }, [h('h2', { class: 'coop-title sm', text: title }), h('button', { class: 'coop-btn primary', 'data-testid': 'customer-modal-action', text: btn, onclick: fn })]));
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
      if (U.phase === 'waiting') {
        const pb = $('hud-pat'); if (pb && m) pb.style.width = Math.round(m.p * 100) + '%';
        const status = $('coop-hud')?.querySelector('[data-testid="customer-status"]');
        if (status) status.textContent = d.v?.carry ? 'Your plate is coming outside…' : 'Your puri is being prepared…';
      }
      
      maybeApproach();
      const fs = m && m.s === 'free' ? '1' : '0';
      if (!hud.dataset.st || hud.dataset.st !== d.st || hud.dataset.fs !== fs) { hud.dataset.st = d.st; hud.dataset.fs = fs; renderHud(); }
    } else if (d.k === 'served') {
      U.res = d.res; startEating();
    } else if (d.k === 'left') {
      if (U.phase === 'walking' || U.phase === 'waiting' || U.phase === 'ordering') {
        closeModal(); toast(d.timeout ? 'Your order timed out. Try this puri again.' : 'Your order was interrupted. Try again.', true); setPhase('idle');
      }
    }
  }

  function openMenu() {
    U.phase = 'ordering'; U.submitted = false; renderHud(); chime([784, 988]);
    if (U.nextPref) { U.order = { ...U.nextPref }; placeSingleOrder(); return; }
    modal.className = 'show'; modal.innerHTML = ''; modal.appendChild(singleMenuCard());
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
    return showSinglePuri();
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

  /* Co-op only: each visit orders exactly one puri. Extras are requested AFTER it is eaten. */
  function singleMenuCard() {
    const card = h('div', { class: 'coop-card first-order', 'data-testid': 'order-menu' });
    const draw = () => card.replaceChildren(
      h('div', { class: 'coop-eyebrow', text: 'At the counter · first puri' }),
      h('h2', { class: 'coop-title sm', text: 'Pick your first flavour' }),
      h('p', { class: 'coop-sub', text: 'The vendor will prepare one puri. Ask for extras after you eat it.' }),
      h('div', { class: 'chips fl', 'data-testid': 'first-flavour-options' }, Object.keys(FLAVOURS).map((k) => h('button', {
        class: 'chip' + (U.order.recipe === k ? ' on' : ''), 'aria-pressed': String(U.order.recipe === k),
        'data-testid': `flavour-${k}-0`, onclick: () => { U.order.recipe = k; draw(); },
      }, [h('b', { text: FLAVOURS[k].name }), h('small', { text: FLAVOURS[k].blurb })]))),
      h('div', { class: 'menu-foot' }, [
        h('div', { class: 'tot', 'data-testid': 'order-total', text: '1 puri · about ₹' + (C.snap ? C.snap.pp : 5) }),
        h('button', { class: 'coop-btn primary', 'data-testid': 'place-order-btn', text: 'Order this puri', onclick: placeSingleOrder }),
      ])
    );
    draw(); return card;
  }
  function placeSingleOrder() {
    const l = U.nextPref || U.order;
    const notes = [];
    if (l.recipe !== 'sweet' && !l.chana) notes.push('noChana');
    if (l.chutney === 'none') notes.push('noChutney'); else if (l.chutney === 'extra') notes.push('extraChutney');
    if (l.masala === 'extra') notes.push('extraMasala');
    U.order = { ...l }; U.nextPref = null; U.submitted = true;
    sendTo('vendor', { k: 'order', lines: [{ recipe: l.recipe, qty: 1, notes, note: l.note || '' }] });
    closeModal(); setPhase('waiting'); chime([659, 784]);
  }
  function showSinglePuri() {
    closeModal(); U.phase = 'eating'; renderHud(); chime([880, 1047, 1319]);
    const r = U.res;
    const card = h('div', { class: 'coop-card eatcard', 'data-testid': 'eat-card' });
    const say = h('div', { class: 'say', 'data-testid': 'eat-say', text: 'Tap the puri to eat it!' });
    const plate = h('div', { class: 'plate', 'data-testid': 'eat-plate' });
    const pu = h('button', { class: 'puri', 'data-testid': 'puri-0', 'aria-label': 'Eat this puri' }, [h('i', { style: 'background:' + FLAVOURS[U.order.recipe].col })]);
    const bite = () => {
      if (pu.classList.contains('gone')) return;
      pu.classList.add('gone'); crunch();
      say.textContent = ({ classic: 'Ahh, that kick!', mint: 'So fresh!', sweet: 'Mmm, sweet!', xspicy: 'Whoa, fire!' })[U.order.recipe];
      if (U.order.recipe === 'xspicy') card.classList.add('shake');
      setTimeout(openSpecifications, 500);
    };
    pu.onclick = bite; plate.appendChild(pu);
    card.append(
      h('div', { class: 'coop-eyebrow', text: 'Your plate is ready' }),
      h('h2', { class: 'coop-title sm', text: 'One puri, one bite' }),
      h('p', { class: 'coop-sub', 'data-testid': 'plate-result', text: `Vendor quality ${Math.round((r.q || 0) * 100)}% · accuracy ${Math.round((r.a || 0) * 100)}% · you paid ₹${r.pay}` }),
      plate, say,
      h('button', { class: 'coop-btn primary', 'data-testid': 'eat-next-btn', text: 'Eat this puri', onclick: bite })
    );
    modal.className = 'show eat'; modal.replaceChildren(card);
  }
  function openSpecifications() {
    U.phase = 'specs';
    const pref = { ...U.order, note: '' };
    const eaten = (C.room.players.find((p) => p.pid === C.pid) || {}).eaten || 0;
    const card = h('div', { class: 'coop-card specs', 'data-testid': 'spec-modal-container', role: 'dialog', 'aria-modal': 'true' });
    const options = (label, key, vals) => {
      const wrap = h('div', { class: 'spec-group' }, [h('div', { class: 'coop-lab', text: label })]);
      const row = h('div', { class: 'chips' });
      vals.forEach(([value, title]) => {
        const btn = h('button', { class: 'chip sm' + (pref[key] === value ? ' on' : ''),
          'aria-pressed': String(pref[key] === value), 'data-testid': `spec-${key}-${String(value)}`, text: title,
          onclick: () => { pref[key] = value; [...row.children].forEach((b) => { b.classList.toggle('on', b === btn); b.setAttribute('aria-pressed', String(b === btn)); }); },
        });
        row.appendChild(btn);
      });
      wrap.appendChild(row); return wrap;
    };
    const note = h('textarea', { id: 'spec-note', class: 'coop-in spec-note', maxlength: 120, rows: 2,
      placeholder: 'e.g. Bhaiya, a little more mint please', 'data-testid': 'spec-custom-note-input' });
    const submit = (finish) => {
      if (U.phase !== 'specs' || !C.ws || C.ws.readyState !== 1) return;
      pref.note = note.value.trim();
      U.nextPref = finish ? null : { ...pref };
      U.phase = 'turnwait'; closeModal(); renderHud();
      send({ t: 'turn', finish, prefs: finish ? null : pref }); chime([784, 988, 1175]);
    };
    card.append(
      h('div', { class: 'coop-eyebrow', text: `Puri #${eaten} enjoyed · co-op only` }),
      h('h2', { class: 'coop-title sm', text: 'One more? Tell Bhaiya how.' }),
      h('p', { class: 'coop-sub', text: 'Your choices and note will be used for your next puri, after the next player takes their turn.' }),
      options('Choose your next flavour / spice', 'recipe', Object.keys(FLAVOURS).map((k) => [k, FLAVOURS[k].name])),
      options('Chickpeas', 'chana', [[true, 'Add'], [false, 'No chickpeas']]),
      options('Chutney', 'chutney', [['none', 'None'], ['normal', 'Normal'], ['extra', 'Extra']]),
      options('Masala', 'masala', [['normal', 'Normal'], ['extra', 'Extra']]),
      h('label', { class: 'coop-lab', for: 'spec-note', text: 'Anything else? (optional)' }), note,
      h('div', { class: 'spec-actions' }, [
        h('button', { class: 'coop-btn primary', 'data-testid': 'spec-submit-next-turn-btn', disabled: eaten >= MAX_PURIS ? 'true' : null, text: 'Order my next puri', onclick: () => submit(false) }),
        h('button', { class: 'coop-btn ghost', 'data-testid': 'spec-finish-round-btn', text: 'I’m done eating', onclick: () => submit(true) }),
      ])
    );
    modal.className = 'show'; modal.replaceChildren(card); note.focus();
  }
  function showFinal() {
    if (!C.room || !C.room.finished || root.dataset.final === C.code) return;
    root.dataset.final = C.code; root.style.display = 'flex'; root.replaceChildren(); closeModal();
    const card = h('div', { class: 'coop-card finale', 'data-testid': 'game-summary-card' });
    card.append(
      h('div', { class: 'coop-eyebrow', text: 'Co-op round complete' }),
      h('h2', { class: 'coop-title', text: 'That was a good round!' }),
      h('p', { class: 'coop-sub', 'data-testid': 'final-score-puri-count', text: `${C.room.history.length} puris served, one by one.` }),
      h('div', { class: 'final-players', 'data-testid': 'final-player-scores' }, C.room.players.filter((p) => p.role === 'customer').map((p) => h('div', { text: `${p.name} · ${p.eaten} puris` }))),
      h('div', { class: 'coop-lab', text: 'Bhaiya’s next-puri requests' }),
      h('ol', { class: 'final-notes', 'data-testid': 'all-specifications-timeline' }, C.room.history.map((event) => h('li', { text: `${event.name}: ${event.recipe} puri · ${event.next_request || 'finished'}` })))
    );
    if (location.pathname.startsWith('/game/')) card.appendChild(h('a', { href: '/downloads/pani-puri-queue-game-updated.zip', download: 'pani-puri-queue-game-updated.zip', class: 'coop-btn primary download-btn', 'data-testid': 'btn-download-game-zip', text: 'Download complete game (.zip)' }));
    card.appendChild(h('button', { class: 'coop-link', 'data-testid': 'btn-play-again', text: 'Back to main menu', onclick: () => { location.href = location.pathname; } }));
    root.appendChild(card);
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
      syncEnt(g, 'vendor', { x: s.v.x, z: s.v.z, ry: s.v.yaw + Math.PI, w: s.v.sp > 0.3 ? 1 : 0, an: 'idle', f: s.v.carry ? 1 : 0 }, C.room ? ((C.room.players.find((p) => p.role === 'vendor') || {}).name || 'Vendor') + ' · Vendor' : 'Vendor', true, dt);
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
      const free = m.s === 'free';
      if (free && U.fy == null) U.fy = U.cam ? U.cam.yaw : m.ry + Math.PI;
      if (!free) U.fy = null;
      tgt = { x: m.x, y: pp.za(m.z) + 1.55 + bob, z: m.z, yaw: free ? U.fy : m.ry + Math.PI + U.look.yaw, pitch: -0.04 + U.look.pitch };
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
    updateGuide(m);
  }
  function updateGuide(m) {
    const pad = $('coop-dpad'), box = $('coop-guide');
    if (!pad || !box) return;
    const walk = canWalk(); pad.classList.toggle('off', !walk);
    const show = walk && myTurnReady() && U.cam;
    box.style.display = show ? 'flex' : 'none';
    if (!show) return;
    const vx = COUNTER.x - m.x, vz = COUNTER.z - m.z, y = U.cam.yaw;
    const ang = Math.atan2(vx * Math.cos(y) - vz * Math.sin(y), -vx * Math.sin(y) - vz * Math.cos(y));
    box.firstChild.style.transform = 'rotate(' + ang + 'rad)';
    box.lastChild.textContent = 'Stall counter · ' + Math.max(0, Math.hypot(vx, vz) - 1).toFixed(1) + ' m';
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
    if (q.get('room') || q.get('coop')) showScreen('home');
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
      if (location.pathname.startsWith('/game/')) {
        b.after(h('a', { href: '/downloads/pani-puri-queue-game-updated.zip', download: 'pani-puri-queue-game-updated.zip', class: 'menu-download mm-only', 'data-testid': 'menu-download-game-zip', text: '↓  Download complete game (.zip)' }));
      }
    }, 300);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();

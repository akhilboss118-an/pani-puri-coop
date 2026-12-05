/* Pani Puri Simulator - clean HUD layer (v25). Reads the game's existing DOM/state; gameplay code is untouched. */
(function () {
  const $ = (id) => document.getElementById(id);
  const isTouch = matchMedia('(pointer: coarse)').matches;
  const key = (code) => window.dispatchEvent(new KeyboardEvent('keydown', { code, key: code, bubbles: true }));
  const el = (tag, cls, html) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  };
  const text = (id) => (($(id) || {}).textContent || '').trim();

  const STAR = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 2.5l4 8.6 9.4 1.1-7 6.4 1.9 9.3L16 23.2l-8.3 4.7 1.9-9.3-7-6.4 9.4-1.1z" fill="#ffc83a" stroke="#c58a10" stroke-width="1.8" stroke-linejoin="round"/><path d="M16 7.5l2.3 5 5.4.6" fill="none" stroke="#fff0b0" stroke-width="1.6" stroke-linecap="round"/></svg>';
  const COIN = '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="13" fill="#ffc83a" stroke="#c58a10" stroke-width="2"/><circle cx="16" cy="16" r="8.5" fill="none" stroke="#e0a21a" stroke-width="2"/><path d="M11 10c2-2 6-2.600 9-.5" fill="none" stroke="#fff0b0" stroke-width="2" stroke-linecap="round"/></svg>';
  const PAUSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="4" width="5" height="16" rx="1.800" fill="currentColor"/><rect x="14" y="4" width="5" height="16" rx="1.800" fill="currentColor"/></svg>';
  const MOUSE = '<svg viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" fill="#f3d9a8"/><circle cx="12" cy="18" r="11" fill="#e8742f"/><circle cx="12" cy="18" r="6.500" fill="#f7b9a2"/><circle cx="52" cy="18" r="11" fill="#e8742f"/><circle cx="52" cy="18" r="6.500" fill="#f7b9a2"/><ellipse cx="32" cy="38" rx="21" ry="20" fill="#ef8138"/><ellipse cx="32" cy="46" rx="12" ry="9" fill="#ffe8cc"/><circle cx="23" cy="33" r="4.200" fill="#2a160d"/><circle cx="41" cy="33" r="4.200" fill="#2a160d"/><circle cx="24.400" cy="31.600" r="1.400" fill="#fff"/><circle cx="42.400" cy="31.600" r="1.400" fill="#fff"/><ellipse cx="32" cy="41" rx="3.400" ry="2.600" fill="#c8442a"/><path d="M27 47q5 4 10 0" fill="none" stroke="#7a3a1d" stroke-width="2" stroke-linecap="round"/><path d="M6 52h52v12H6z" fill="#3fa24a"/><path d="M14 52l6 6 6-6zM38 52l6 6 6-6z" fill="#ffd23f"/></svg>';
  const PLATE = '<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="20" cy="27" rx="17" ry="7.500" fill="#c9ccd2" stroke="#8d929c" stroke-width="1.600"/><ellipse cx="20" cy="25.500" rx="12.500" ry="4.600" fill="#e8eaee"/><circle cx="14" cy="20" r="6.200" fill="#f1b24a" stroke="#c98a22" stroke-width="1.400"/><circle cx="26" cy="20" r="6.200" fill="#f1b24a" stroke="#c98a22" stroke-width="1.400"/><circle cx="20" cy="14.500" r="6.200" fill="#f6c25f" stroke="#c98a22" stroke-width="1.400"/></svg>';
  const PURI = '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="21" r="12.500" fill="#f1b24a" stroke="#c98a22" stroke-width="1.600"/><circle cx="16" cy="17" r="4" fill="#ffd886" opacity=".85"/></svg>';

  const ref = {};
  const cache = {};
  const setText = (k, node, v) => { if (cache[k] !== v) { cache[k] = v; node.textContent = v; } };
  const setHtml = (k, node, v) => { if (cache[k] !== v) { cache[k] = v; node.innerHTML = v; } };

  function build() {
    const hud = $('hud');
    if (!hud || $('hc-root')) return !!$('hc-root');
    const root = el('div');
    root.id = 'hc-root';
    root.innerHTML =
      `<div id="hc-stage" class="hc-pill" data-testid="hc-stage-pill">${STAR}<span id="hc-stage-n">Stage 1</span><i class="hc-div"></i><span id="hc-stage-p" data-testid="hc-stage-progress">0 / 0</span></div>` +
      `<div id="hc-top-r"><div id="hc-coins" class="hc-pill" data-testid="hc-coins">${COIN}<b id="hc-coins-n">0</b></div>` +
      `<button id="hc-pause" class="hc-round" type="button" aria-label="Pause" title="Pause (Esc or P)" data-testid="hc-pause-button">${PAUSE}</button></div>` +
      `<div id="hc-prompt" data-testid="hc-prompt" role="status"><kbd id="hc-p-key">E</kbd><span class="hc-p-txt"><span id="hc-p-act" class="hc-p-act"></span><small id="hc-p-sub" class="hc-p-sub"></small></span></div>` +
      `<div id="hc-me" data-testid="hc-player"><div class="hc-av">${MOUSE}</div><div class="hc-side">` +
      `<div id="hc-bubble" class="hc-bubble empty" data-testid="hc-held-item"><span id="hc-ico">${PLATE}</span><b id="hc-held-n">x1</b></div>` +
      `<div class="hc-bar" data-testid="hc-held-progress"><i id="hc-bar-i"></i></div></div></div>`;
    hud.appendChild(root);
    for (const k of ['hc-stage-n', 'hc-stage-p', 'hc-coins', 'hc-coins-n', 'hc-pause', 'hc-prompt', 'hc-p-key', 'hc-p-act',
      'hc-p-sub', 'hc-bubble', 'hc-ico', 'hc-held-n', 'hc-bar-i'])
      ref[k] = $(k);
    ref['hc-pause'].addEventListener('click', (e) => { e.stopPropagation(); key('Escape'); });

    const order = $('ui-order');
    if (order) {
      order.addEventListener('click', () => order.classList.toggle('hc-open'));
      order.setAttribute('title', 'Tap to show or hide the order steps' + (isTouch ? '' : ' (O)'));
    }
    return true;
  }

  function buildPauseInfo() {
    const panel = document.querySelector('#start-screen .start-panel');
    if (!panel || $('hc-pause-info')) return;
    const info = el('div');
    info.id = 'hc-pause-info';
    info.setAttribute('data-testid', 'pause-info');
    info.innerHTML =
      `<div class="hc-pi-card" data-testid="pause-quest"><h4><i>!</i>Main Quest<em id="hc-pi-lv">Lv 1</em></h4><p id="hc-pi-qtext" data-testid="pause-quest-text">Serve customers</p>` +
      `<div class="hc-pi-q"><b id="hc-pi-qcount">0 / 0</b><u><s id="hc-pi-qbar"></s></u></div></div>` +
      `<div class="hc-pi-card"><h4>Stage</h4><div class="hc-pi-stats">` +
      `<div><small id="hc-pi-tl">Time left</small><b id="hc-pi-time" data-testid="pause-timer">-</b></div>` +
      `<div><small>Seats</small><b id="hc-pi-seats" data-testid="pause-seats">-</b></div>` +
      `<div><small>Happy</small><b id="hc-pi-happy" data-testid="pause-happy">0</b></div>` +
      `<div><small>Rating</small><b id="hc-pi-stars" class="s" data-testid="pause-stars"></b></div></div></div>` +
      (isTouch ? '' :
        `<div class="hc-pi-card"><h4>Controls</h4><div class="hc-pi-keys">` +
        `<div><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>Move</div><div><kbd>E</kbd>Interact</div>` +
        `<div><kbd>1-4</kbd>Pani</div><div><kbd>Q</kbd>Bin puri</div>` +
        `<div><kbd>B</kbd>Market</div><div><kbd>G</kbd>Goals</div>` +
        `<div><kbd>V</kbd>Map</div><div><kbd>O</kbd>Order steps</div>` +
        `<div><kbd>Esc</kbd>/<kbd>P</kbd>Pause</div><div><kbd>H</kbd>All controls</div></div></div>`);
    const head = panel.querySelector('.pause-head');
    if (head) head.after(info); else panel.prepend(info);
    panel.classList.add('hc-wide');
  }

  function heldState() {
    const o = window.__game && window.__game.objects;
    if (!o) return null;
    const pl = o.plate || {};
    if (o.carrying) return { icon: PLATE, n: Math.max(1, pl.count || 1), plate: true };
    if (o.hand) return { icon: PURI, n: 1, plate: false };
    if (pl.active) return { icon: PLATE, n: pl.count || 0, plate: true };
    return null;
  }


  /* ---------- recipe prompt (bottom-left bubble): shows ONE step at a time ---------- */
  const ING = { potato: ['Masala', '#e8c75c'], chana: ['Chickpeas', '#7a4a22'], chutney: ['Chutney', '#4a2410'] };
  const PANI = { spicy: ['Spicy pani', '#c2561e', 1], mint: ['Mint pani', '#6fae4a', 2], sweet: ['Sweet pani', '#8b5a2b', 3], xspicy: ['X-spicy pani', '#b3121a', 4] };
  const dot = (c) => `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="14" fill="${c}" stroke="rgba(0,0,0,.35)" stroke-width="2"/><circle cx="15" cy="15" r="4" fill="rgba(255,255,255,.4)"/></svg>`;

  function recipeStep() {
    const o = window.__game && window.__game.objects;
    if (!o || !o.order || typeof o.currentStep !== 'function') return null;
    let cs;
    try { cs = o.currentStep(); } catch (e) { return null; }
    if (!cs || !cs.spec) return null;
    const sp = cs.spec, h = o.hand, n = cs.n;
    const pani = PANI[sp.pani] || PANI.spicy;
    const total = (sp.potato || 0) + (sp.chana || 0) + (sp.chutney || 0) + 1;
    let done = 0;
    if (h && h.cracked) {
      done = Math.min(h.potato, sp.potato) + Math.min(h.chana, sp.chana) + Math.min(h.chutney, sp.chutney) +
        Math.min(1, (h.level || 0) / 0.8);
    }
    let r;
    if (n === 0) r = { key: 'bin', icon: PURI, label: 'Bin the puri (Q)', qty: '' };
    else if (n === 1) r = { key: 'plate', icon: PLATE, label: 'Take a plate', qty: '' };
    else if (n === 2) r = { key: 'puri' + o.plate.count, icon: PURI, label: 'Take a puri', qty: '' };
    else if (n === 3) r = { key: 'crack', icon: PURI, label: 'Crack the puri', qty: '' };
    else if (n >= 4 && n <= 6) {
      const id = ['potato', 'chana', 'chutney'][n - 4];
      const rem = Math.max(1, (sp[id] || 0) - (h ? h[id] : 0));
      r = { key: id + rem, icon: dot(ING[id][1]), label: ING[id][0], qty: '\u00d7' + rem };
    } else if (n === 7) r = { key: 'sel' + sp.pani, icon: dot(pani[1]), label: 'Select ' + pani[0], qty: '[' + pani[2] + ']' };
    else if (n === 8) r = { key: 'pour' + sp.pani, icon: dot(pani[1]), label: pani[0], qty: '\u00d71' };
    else if (n === 9) { r = { key: 'place', icon: PLATE, label: 'Place puri on plate', qty: '' }; done = total; }
    else if (n === 10) { r = { key: 'pick', icon: PLATE, label: 'Pick up the plate', qty: '' }; done = total; }
    else { r = { key: 'serve', icon: PLATE, label: 'Serve the customer', qty: '' }; done = total; }
    r.pct = Math.min(100, Math.round((done / total) * 100));
    return r;
  }

  function ghostOut(bub) {
    const g = el('span', 'hc-ghost', bub.innerHTML);
    bub.appendChild(g);
    setTimeout(() => g.remove(), 450);
  }

  let lastCoins = null;
  function sync() {
    if (!ref['hc-stage-n']) return;
    const playing = document.body.classList.contains('lv-playing');
    if (!playing) return;

    // stage + coin goal, cash
    const nm = text('lvh-name').match(/Stage\s*\d+/i);
    setText('stage', ref['hc-stage-n'], nm ? nm[0] : text('lvh-name') || 'Stage');
    setText('prog', ref['hc-stage-p'], text('lvh-coins') || '0 / 0');
    // single source of truth: the same spendable balance the Market and upgrade shop check
    const LV = window.__levels;
    const cash = LV && typeof LV.spendable === 'function' ? String(LV.spendable() | 0)
      : (text('money-value').replace(/[^\d.,-]/g, '') || '0');
    if (cache.cash !== cash) {
      if (cache.cash !== undefined) { const c = ref['hc-coins']; c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); }
      cache.cash = cash;
      ref['hc-coins-n'].textContent = cash;
    }

    // customer present -> order ticket
    const cc = $('customer-card');
    const hasCust = !!cc && !cc.classList.contains('hidden');
    if (cache.cust !== hasCust) { cache.cust = hasCust; document.body.classList.toggle('hc-has-cust', hasCust); }

    // recipe prompt bubble + progress (falls back to held-plate count when no customer order)
    const rs = recipeStep();
    const bub = ref['hc-bubble'];
    if (rs) {
      if (cache.rkey !== rs.key) {
        if (cache.rkey) ghostOut(bub);
        cache.rkey = rs.key;
        bub.classList.remove('hc-swap'); void bub.offsetWidth; bub.classList.add('hc-swap');
      }
      bub.classList.remove('empty'); bub.classList.add('hc-recipe');
      cache.heldOn = null;
      setHtml('ico', ref['hc-ico'], rs.icon);
      setText('hn', ref['hc-held-n'], rs.label + (rs.qty ? ' ' + rs.qty : ''));
      if (cache.bar !== rs.pct + '%') { cache.bar = rs.pct + '%'; ref['hc-bar-i'].style.width = rs.pct + '%'; }
    } else {
      cache.rkey = null;
      bub.classList.remove('hc-recipe', 'hc-swap');
      const h = heldState();
      if (cache.heldOn !== !!h) { cache.heldOn = !!h; bub.classList.toggle('empty', !h); }
      setHtml('ico', ref['hc-ico'], h ? h.icon : PLATE);
      setText('hn', ref['hc-held-n'], h ? 'x' + h.n : 'Empty');
      const pm = ((cc && cc.querySelector('[data-testid="order-progress"]')) || {}).textContent;
      const m = pm && pm.match(/(\d+)\s*\/\s*(\d+)/);
      const total = m ? Math.max(1, +m[2]) : 6;
      const cnt = h && h.plate ? h.n : 0;
      const w = Math.min(100, Math.round((cnt / total) * 100)) + '%';
      if (cache.bar !== w) { cache.bar = w; ref['hc-bar-i'].style.width = w; }
    }

    // stove bar only near the stove
    const near = $('kc-near');
    const stove = !!near && near.classList.contains('on');
    if (cache.stove !== stove) { cache.stove = stove; document.body.classList.toggle('hc-stove', stove); }

    // contextual prompt: stove > aimed object
    const lbl = $('ui-label');
    const aimed = !!lbl && lbl.classList.contains('on');
    let act = '', sub = '', k = '', state = '';
    if (stove) {
      act = near.textContent.replace(/^Press\s*E\s*[\u00b7:-]\s*/i, '').replace(/\s*\(.*\)\s*$/, '');
      k = 'E';
    } else if (aimed) {
      act = text('ui-label-action');
      const title = text('ui-label-title');
      sub = text('ui-label-sub');
      if (!act) act = title;
      else if (title && /storage|container/i.test(title) === false && title.length <= 22 && !sub) sub = title;
      k = (text('ui-label-key') || '').replace(/Hold\s*/i, '');
      state = lbl.dataset.state || '';
    }
    const on = !!act && !$('kc-panel')?.offsetParent;
    if (cache.pOn !== on) { cache.pOn = on; ref['hc-prompt'].classList.toggle('on', on); }
    if (on) {
      setText('pact', ref['hc-p-act'], act);
      setText('psub', ref['hc-p-sub'], sub);
      setText('pkey', ref['hc-p-key'], k || 'E');
      ref['hc-p-key'].classList.toggle('none', !k);
      if (cache.pstate !== state) { cache.pstate = state; ref['hc-prompt'].dataset.state = state; }
    }

    syncPause();
  }

  function syncPause() {
    const sc = $('start-screen');
    if (!sc || sc.dataset.mode !== 'pause' || !$('hc-pi-qtext')) return;
    setText('pq', $('hc-pi-qtext'), text('ui-quest-text') || 'Keep serving customers');
    setText('pqc', $('hc-pi-qcount'), text('ui-quest-count') || '0 / 0');
    setText('pqlv', $('hc-pi-lv'), text('ui-lv') || 'Lv 1');
    const bar = $('ui-quest-bar');
    const bw = bar ? bar.style.width || '0%' : '0%';
    if (cache.pqb !== bw) { cache.pqb = bw; $('hc-pi-qbar').style.width = bw; }
    const t = text('lvh-time');
    const isCust = /customers/i.test(t);
    setText('ptl', $('hc-pi-tl'), isCust ? 'Customers' : 'Time left');
    setText('pt', $('hc-pi-time'), t.replace(/^[^\d]*/, '').replace(/\s*customers/i, '') || '-');
    const hp = text('lvh-happy');
    const seats = hp.match(/Seats\s*(\d+)/i);
    setText('ps', $('hc-pi-seats'), seats ? seats[1] : '-');
    const hap = hp.match(/\u263a?\s*(\d+)/);
    setText('ph', $('hc-pi-happy'), hap ? hap[1] : '0');
    const st = $('lvh-stars');
    setHtml('pst', $('hc-pi-stars'), st ? st.innerHTML : '');
  }

  function init() {
    if (!build()) { setTimeout(init, 400); return; }
    buildPauseInfo();
    sync();
    setInterval(sync, 150);
    window.addEventListener('keydown', (e) => {
      if (e.code === 'KeyO' && !e.repeat && !e.ctrlKey && !e.metaKey) {
        const o = $('ui-order');
        if (o && document.body.classList.contains('hc-has-cust')) o.classList.toggle('hc-open');
      }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(init, 0));
  else setTimeout(init, 0);
})();

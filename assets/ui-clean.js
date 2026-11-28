/* Pani Puri Simulator - clean UI layer (HUD, main menu, pause menu, mobile controls).
   Reads the game's existing DOM; the game code itself is untouched. */
(function () {
  const $ = (id) => document.getElementById(id);
  const isTouch = matchMedia('(pointer: coarse)').matches;
  const key = (code) =>
    window.dispatchEvent(new KeyboardEvent('keydown', { code, key: code, bubbles: true }));
  const el = (tag, cls, html) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  };

  /* ---------- icons ---------- */
  const P = {
    sound: '<path d="M3 9v6h4l5 4V5L7 9H3zm13.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z"/>',
    music: '<path d="M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6z"/>',
    gear: '<path d="M19.4 13a7.6 7.6 0 0 0 0-2l2-1.6a.5.5 0 0 0 .1-.6l-1.9-3.3a.5.5 0 0 0-.6-.2l-2.4 1a7.4 7.4 0 0 0-1.7-1l-.4-2.5a.5.5 0 0 0-.5-.4h-3.8a.5.5 0 0 0-.5.4l-.4 2.5a7.4 7.4 0 0 0-1.7 1l-2.4-1a.5.5 0 0 0-.6.2L2.6 8.8a.5.5 0 0 0 .1.6l2 1.6a7.6 7.6 0 0 0 0 2l-2 1.6a.5.5 0 0 0-.1.6l1.9 3.3a.5.5 0 0 0 .6.2l2.4-1a7.4 7.4 0 0 0 1.7 1l.4 2.5a.5.5 0 0 0 .5.4h3.8a.5.5 0 0 0 .5-.4l.4-2.5a7.4 7.4 0 0 0 1.7-1l2.4 1a.5.5 0 0 0 .6-.2l1.9-3.3a.5.5 0 0 0-.1-.6zM12 15.5A3.5 3.5 0 1 1 12 8.5a3.5 3.5 0 0 1 0 7z"/>',
    quit: '<path d="M5 3h8a2 2 0 0 1 2 2v3h-2V5H5v14h8v-3h2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm11.6 5.6L21 12l-4.4 3.4-1.2-1.5L17.2 13H9v-2h8.2l-1.8-1.9 1.2-1.5z"/>',
    play: '<path d="M7 4.5v15l12.5-7.5z"/>',
    pad: '<path d="M7 7h10a5 5 0 0 1 4.9 4.1l.9 5.2A2.8 2.8 0 0 1 18.4 18l-2.2-2.6H7.8L5.6 18a2.8 2.8 0 0 1-4.4-1.7l.9-5.2A5 5 0 0 1 7 7zm.2 2.8v1.5H5.700v1.600H7.200v1.500h1.600v-1.500h1.500v-1.600H8.800V9.800H7.200zm9.300 1a1.100 1.100 0 1 0 0 2.200 1.100 1.100 0 0 0 0-2.200zm2.600 2a1.100 1.100 0 1 0 0 2.200 1.100 1.100 0 0 0 0-2.200z"/>',
    home: '<path d="M12 3 2 12h3v8h5v-6h4v6h5v-8h3L12 3z"/>',
    star: '<path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3 6.1 20.600l1.300-6.600L2.500 9.400l6.600-.8L12 2.500z"/>',
  };
  const svgUrl = (path) =>
    'url("data:image/svg+xml,' +
    encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#000">' + path + '</svg>') + '")';
  const icon = (name, cls) =>
    `<svg class="ico ${cls || ''}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${P[name]}</svg>`;
  for (const k of ['sound', 'music', 'gear', 'quit', 'play', 'pad', 'home'])
    document.documentElement.style.setProperty('--i-' + k, svgUrl(P[k]));

  const PIN =
    '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 2.500a9.500 9.500 0 0 0-9.500 9.500c0 6.800 9.500 17.500 9.500 17.500S25.500 18.800 25.500 12A9.500 9.500 0 0 0 16 2.500z" fill="#ffc42e" stroke="#c98200" stroke-width="1.500"/><circle cx="16" cy="12" r="3.600" fill="#3a2214"/></svg>';
  const GIFT =
    '<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="5" y="12" width="22" height="16" rx="2.500" fill="#ff8a1f"/><rect x="3" y="8.500" width="26" height="6" rx="2" fill="#ffab3d"/><rect x="14" y="8.500" width="4" height="19.500" fill="#ffe08a"/><path d="M16 8.500c-2-5-8-5-8-1.800 0 2 4 2 8 1.800zm0 0c2-5 8-5 8-1.800 0 2-4 2-8 1.800z" fill="#ffe08a"/></svg>';
  const MOUSE =
    '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="31" fill="#4a2c1b"/><circle cx="14" cy="17" r="10" fill="#d9622b"/><circle cx="14" cy="17" r="6" fill="#f7b9a2"/><circle cx="50" cy="17" r="10" fill="#d9622b"/><circle cx="50" cy="17" r="6" fill="#f7b9a2"/><ellipse cx="32" cy="35" rx="19" ry="18" fill="#ec7d3c"/><ellipse cx="32" cy="42" rx="11" ry="8.500" fill="#ffe3c4"/><circle cx="24.500" cy="31" r="3.600" fill="#2a160d"/><circle cx="39.500" cy="31" r="3.600" fill="#2a160d"/><circle cx="25.700" cy="29.800" r="1.200" fill="#fff"/><circle cx="40.700" cy="29.800" r="1.200" fill="#fff"/><ellipse cx="32" cy="38" rx="3" ry="2.300" fill="#c8442a"/><path d="M27.500 44.500q4.500 3.500 9 0" fill="none" stroke="#7a3a1d" stroke-width="1.800" stroke-linecap="round"/></svg>';
  const PURI =
    '<svg class="puri-art" viewBox="0 0 64 64" aria-hidden="true"><path d="M8 38h48c0 12-10 20-24 20S8 50 8 38z" fill="#6a8f3a"/><ellipse cx="32" cy="38" rx="24" ry="7" fill="#8fb552"/><circle cx="32" cy="26" r="15" fill="#f1b24a"/><circle cx="27" cy="21" r="5" fill="#ffd886" opacity=".8"/><ellipse cx="32" cy="14" rx="5" ry="2.800" fill="#7a4a12"/><path d="M50 8c6 2 8 8 4 12-4-2-6-8-4-12z" fill="#7bb04a"/><path d="M14 10c-5 3-5 9-1 11 3-3 4-8 1-11z" fill="#7bb04a"/></svg>';
  const CHEV = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const MIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l5 5M10 6v4H6M19 5l-5 5M14 6v4h4M5 19l5-5M10 18v-4H6M19 19l-5-5M14 18v-4h4" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  /* ---------- HUD ---------- */
  const ui = {};
  function buildHud() {
    const hud = $('hud');
    if (!hud || $('ui-left')) return;

    // top-left: location + main quest
    const left = el('div', null);
    left.id = 'ui-left';
    left.setAttribute('data-testid', 'ui-left');
    left.innerHTML =
      `<div id="ui-loc" class="ui-panel" data-testid="location-card"><span class="ui-pin">${PIN}</span>` +
      `<div class="ui-loc-txt"><b>Sector 09</b><span>Progress: <i id="ui-pct" data-testid="sector-progress">0%</i></span></div>` +
      `<em id="ui-lv" data-testid="level-chip">Lv 1</em></div>` +
      `<div id="ui-quest" class="ui-panel" data-testid="main-quest">` +
      `<div class="q-head"><span class="q-badge">!</span><b>Main Quest</b><button id="ui-quest-min" class="q-min" aria-label="Collapse quest" data-testid="quest-collapse">${MIN}</button></div>` +
      `<div class="q-body"><div class="q-txt"><span class="q-chev">${CHEV}</span><p id="ui-quest-text" data-testid="quest-objective">Loading goal...</p></div><span class="q-gift">${GIFT}</span></div>` +
      `<div class="q-count"><span class="q-chev dim">${CHEV}</span><b id="ui-quest-count" data-testid="quest-counter">0 / 0</b><u><s id="ui-quest-bar"></s></u></div></div>`;

    // top-centre prompt + floating object label
    const press = el('div', null,
      '<span class="p-arr">&lsaquo;</span>Press<kbd id="ui-press-key">E</kbd>to interact<span class="p-arr">&rsaquo;</span>');
    press.id = 'ui-press';
    press.setAttribute('data-testid', 'press-to-interact');
    const label = el('div', null,
      '<b id="ui-label-title" data-testid="object-label-title"></b><small id="ui-label-sub"></small><div class="l-act"><kbd id="ui-label-key">E</kbd><span id="ui-label-action" data-testid="object-label-action"></span></div>');
    label.id = 'ui-label';
    label.setAttribute('data-testid', 'object-label');

    // top-right: coins + stars + settings
    const right = el('div', null);
    right.id = 'ui-right';
    right.setAttribute('data-testid', 'ui-right');
    const cur = el('div', null);
    cur.id = 'ui-currency';
    cur.className = 'ui-panel';
    const money = $('money-panel');
    if (money) cur.appendChild(money);
    cur.appendChild(el('div', 'ui-stars', `${icon('star')}<b id="ui-star-val" data-testid="star-count">0</b>`));
    cur.appendChild(el('div', 'ui-tray hidden', ''));
    cur.lastChild.id = 'ui-tray';
    cur.lastChild.setAttribute('data-testid', 'cash-tray-chip');

    const btn = el('button', 'ui-panel', icon('gear'));
    btn.id = 'hud-menu-btn';
    btn.setAttribute('aria-label', 'Menu');
    btn.setAttribute('data-testid', 'menu-button');
    const menu = el('div', 'ui-panel');
    menu.id = 'quick-menu';
    menu.setAttribute('data-testid', 'quick-menu');
    menu.appendChild(el('div', 'qm-day', 'Day 1'));
    menu.firstChild.id = 'ui-day';
    const items = [
      ['Market & stock', 'B', 'shop-btn', 'KeyB'],
      ['Goals', 'G', 'pg-goals-btn', 'KeyG'],
      ['Street map', 'V', 'pg-map-btn', 'KeyV'],
      ['Daily stats', 'N', 'daily-btn', 'KeyN'],
      ['Controls', 'H', null, 'KeyH'],
      null,
      ['Pause', 'Esc', null, 'Escape'],
    ];
    for (const it of items) {
      if (!it) { menu.appendChild(el('div', 'qm-sep')); continue; }
      const b = el('button', null, `${it[0]}<kbd>${isTouch ? '' : it[1]}</kbd>`);
      b.setAttribute('data-testid', 'quick-menu-' + it[0].toLowerCase().replace(/[^a-z]+/g, '-'));
      b.addEventListener('click', () => {
        menu.classList.remove('open');
        const t = it[2] && $(it[2]);
        if (it[3] === 'KeyH') showControls();
        else if (isTouch && t) t.click(); else key(it[3]);
      });
      menu.appendChild(b);
    }
    btn.addEventListener('click', (e) => { e.stopPropagation(); menu.classList.toggle('open'); });
    document.addEventListener('pointerdown', (e) => {
      if (!menu.contains(e.target) && !btn.contains(e.target)) menu.classList.remove('open');
    });
    right.append(cur, btn, menu);

    // bottom-left: one compact order panel (customer + plate progress + current step)
    const mascot = el('div', 'ui-panel');
    mascot.id = 'ui-order';
    mascot.setAttribute('data-testid', 'order-panel');
    mascot.innerHTML =
      `<div id="ui-o-cust" class="o-cust hidden" data-testid="order-panel-customer">` +
      `<div class="o-head"><i class="o-dot"></i><b id="ui-o-type" data-testid="order-panel-type"></b><span id="ui-o-queue"></span></div>` +
      `<div id="ui-o-lines" class="o-lines" data-testid="order-panel-lines"></div>` +
      `<div class="o-prog"><span id="ui-o-count" data-testid="order-panel-progress"></span><u><s id="ui-o-bar"></s></u></div>` +
      `<div id="ui-o-plate" class="o-plate" data-testid="plate-tracker"></div>` +
      `<div class="o-pat" title="Customer patience"><i id="ui-o-pat"></i></div></div>` +
      `<div id="ui-carry" class="o-carry hidden" data-testid="carrying-plate-status" role="status">● PLATE IN HAND · Find the customer outside</div>` +
      `<div class="o-step"><b id="ui-m-title" data-testid="order-panel-step">Welcome to Pani Puri Simulator!</b>` +
      `<p id="ui-m-sub" data-testid="order-panel-step-detail"></p></div>` +
      `<div id="ui-o-warn" class="o-warn hidden" data-testid="low-stock-chip"></div>` +
      `<button id="ui-m-toggle" class="m-toggle" aria-label="Collapse order panel" data-testid="order-panel-toggle">${CHEV}</button>`;

    hud.append(left, press, label, right, mascot);

    // bottom-right control cheat-sheet (PC)
    if (!isTouch) {
      const l = el('div', 'ui-panel',
        '<div><span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></span>Move</div>' +
        '<div><span><kbd>E</kbd></span>Interact</div>' +
        '<div><span><kbd class="wide">1-4</kbd></span>Pani</div>' +
        '<div><span><kbd class="wide">Mouse</kbd></span>Look</div>' +
        '<div><span><kbd class="wide">Esc</kbd></span>Menu</div>');
      l.id = 'ctl-legend';
      l.insertAdjacentHTML('beforeend', '<div class="cl-more"><span><kbd>H</kbd></span>Controls</div>');
      l.setAttribute('data-testid', 'controls-legend');
      hud.appendChild(l);
    }

    $('ui-quest-min').addEventListener('click', () => $('ui-quest').classList.toggle('min'));
    $('ui-m-toggle').addEventListener('click', () => mascot.classList.toggle('min'));

    const lvChip = $('ui-lv');
    if (lvChip) $('ui-quest').querySelector('.q-head b').after(lvChip);

    for (const k of ['ui-pct', 'ui-lv', 'ui-quest-text', 'ui-quest-count', 'ui-quest-bar', 'ui-press', 'ui-press-key',
      'ui-label', 'ui-label-title', 'ui-label-sub', 'ui-label-key', 'ui-label-action', 'ui-star-val', 'ui-tray',
      'ui-day', 'ui-m-title', 'ui-m-sub', 'ui-o-cust', 'ui-o-type', 'ui-o-queue', 'ui-o-lines', 'ui-o-count',
      'ui-o-bar', 'ui-o-plate', 'ui-o-pat', 'ui-o-warn'])
      ui[k] = $(k);
  }

  const cache = {};
  const setText = (k, v) => { if (cache[k] !== v) { cache[k] = v; ui[k].textContent = v; } };
  const setHtml = (k, v) => { if (cache[k] !== v) { cache[k] = v; ui[k].innerHTML = v; } };
  const toggle = (k, node, on) => { if (cache[k] !== on) { cache[k] = on; node.classList.toggle('on', on); } };

  const esc = (v) => String(v).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let legendTimer = 0;
  function flashLegend(ms) {
    const l = $('ctl-legend');
    if (!l) return;
    l.classList.add('show');
    clearTimeout(legendTimer);
    if (ms) legendTimer = setTimeout(() => l.classList.remove('show'), ms);
  }
  function showControls() {
    const l = $('ctl-legend');
    if (!l) return openControls();
    if (l.classList.contains('show')) { l.classList.remove('show'); clearTimeout(legendTimer); } else flashLegend(0);
  }
  const shortAction = (a) => a.replace(/^STEP\s*\d+\s*[\u00b7:\-]\s*/i, '').replace(/\s*\u00b7\s*\d+\/\d+\s*on plate.*$/i, '');

  let dailySeen = false;
  let legendShown = false;
  function syncHud() {
    if (!ui['ui-pct']) return;
    if (!legendShown && !isTouch && !$('hud').classList.contains('hidden')) { legendShown = true; flashLegend(9000); }
    const dp = $('daily-panel');
    if (dp && !dailySeen && !dp.classList.contains('hidden')) { dp.classList.add('hidden'); dailySeen = true; }
    const carrying = !!window.__game?.objects?.carrying;
    $('ui-carry')?.classList.toggle('hidden', !carrying);

    // sector progress, level, quest
    const strip = $('pg-strip');
    const goalSpan = strip && strip.querySelector('.pg-goal span');
    const bar = strip && strip.querySelector('.pg-goal s');
    const pct = bar ? Math.min(100, parseInt(bar.style.width, 10) || 0) : 0;
    const done = !goalSpan || /complete/i.test(goalSpan.textContent) && !/^Goal:/i.test(goalSpan.textContent);
    setText('ui-pct', (done && goalSpan ? 100 : pct) + '%');
    const lv = strip && strip.querySelector('[data-testid="strip-level"]');
    setText('ui-lv', lv ? (lv.textContent.match(/Lv\s*\d+/) || ['Lv 1'])[0] : 'Lv 1');
    const goal = goalSpan ? goalSpan.textContent.replace(/^Goal:\s*/i, '') : 'Start serving customers';
    setText('ui-quest-text', goal);
    const nums = goal.replace(/,/g, '').match(/\d+/);
    const n = nums ? parseInt(nums[0], 10) : 1;
    const cur = done && goalSpan ? n : Math.round((pct / 100) * n);
    const rupee = goal.includes('₹') ? '₹' : '';
    setText('ui-quest-count', done && goalSpan ? 'All done!' : `${rupee}${cur} / ${rupee}${n}`);
    const w = (done && goalSpan ? 100 : pct) + '%';
    if (cache.qbar !== w) { cache.qbar = w; ui['ui-quest-bar'].style.width = w; }

    // stars (reputation) + day + cash tray
    const rep = strip && strip.querySelector('[data-testid="strip-rep"]');
    setText('ui-star-val', rep ? (rep.textContent.match(/\d+/) || ['0'])[0] : '0');
    const day = $('day-label');
    setText('ui-day', day ? day.textContent : 'Day 1');
    const pend = $('pending-label');
    const has = !!pend && pend.classList.contains('has-cash');
    if (cache.tray !== has) { cache.tray = has; ui['ui-tray'].classList.toggle('hidden', !has); }
    if (has) setText('ui-tray', pend.textContent);

    // interact prompt + floating label
    const hint = $('interact-hint');
    const vis = !!hint && !hint.classList.contains('hidden');
    const ready = vis && /state-(ready|prep)/.test(hint.className);
    const kbd = hint && hint.querySelector('kbd');
    const title = (hint && hint.querySelector('[data-testid="interact-hint-title"]') || {}).textContent || '';
    const sub = (hint && hint.querySelector('[data-testid="interact-hint-sub"]') || {}).textContent || '';
    const act = (hint && hint.querySelector('[data-testid="interact-hint-action"]') || {}).textContent || '';
    toggle('press', ui['ui-press'], ready && !isTouch);
    setText('ui-press-key', kbd ? kbd.textContent : 'E');
    toggle('label', ui['ui-label'], vis);
    ui['ui-label'].classList.toggle('has-title', !!title);
    ui['ui-label'].dataset.state = vis ? (hint.className.match(/state-(\w+)/) || [, 'ready'])[1] : '';
    setText('ui-label-title', title);
    setText('ui-label-sub', sub.length <= 26 ? sub : '');
    setText('ui-label-action', shortAction(act));
    setText('ui-label-key', kbd ? kbd.textContent.replace(/Hold\s*/i, '') : '');
    ui['ui-label-key'].style.display = kbd ? '' : 'none';

    // order panel: customer + plate progress + current step + low stock
    const cc = $('customer-card');
    const hasCust = !!cc && !cc.classList.contains('hidden');
    if (cache.cust !== hasCust) { cache.cust = hasCust; ui['ui-o-cust'].classList.toggle('hidden', !hasCust); }
    if (hasCust) {
      const q = (sel) => cc.querySelector(sel);
      const txt = (sel) => (q(sel) || {}).textContent || '';
      const accent = cc.style.getPropertyValue('--accent');
      if (cache.accent !== accent) { cache.accent = accent; ui['ui-o-cust'].style.setProperty('--accent', accent); }
      setText('ui-o-type', txt('[data-testid="customer-type"]'));
      setText('ui-o-queue', txt('.cc-queue'));
      const lines = Array.from(cc.querySelectorAll('.cc-lines li')).map((li) => esc(li.textContent)).join('<br>');
      const pending = txt('.cc-pending');
      setHtml('ui-o-lines', lines || esc(pending));
      const m = txt('[data-testid="order-progress"]').match(/(\d+)\s*\/\s*(\d+)/);
      const prog = ui['ui-o-count'].parentNode;
      if (cache.hasProg !== !!m) { cache.hasProg = !!m; prog.classList.toggle('hidden', !m); ui['ui-o-plate'].classList.toggle('hidden', !m); }
      if (m) {
        setText('ui-o-count', `${m[1]}/${m[2]} on plate`);
        const total = Math.min(12, +m[2]), got = Math.min(+m[1], total);
        let ic = '';
        for (let i = 0; i < total; i++)
          ic += `<i class="${i < got ? 'on' : ''}" data-testid="plate-puri-${i + 1}${i < got ? '-filled' : ''}"></i>`;
        setHtml('ui-o-plate', ic);
        const w2 = Math.min(100, Math.round((+m[1] / Math.max(1, +m[2])) * 100)) + '%';
        if (cache.obar !== w2) { cache.obar = w2; ui['ui-o-bar'].style.width = w2; }
      }
      const pb = q('[data-testid="customer-patience-bar"]');
      if (pb) {
        const pw = pb.style.width || '100%';
        if (cache.opat !== pw) { cache.opat = pw; ui['ui-o-pat'].style.width = pw; }
        const pc = pb.className || '';
        if (cache.opatc !== pc) { cache.opatc = pc; ui['ui-o-pat'].className = pc; }
      }
    }

    const sp = $('steps-panel');
    const now = sp && sp.querySelector('.step-now');
    const pr = $('prompt');
    const promptTxt = pr && !pr.classList.contains('hidden') ? pr.textContent : '';
    if (now) {
      const small = now.querySelector('small:not(.tut)');
      const tut = now.querySelector('.tut');
      const txt = Array.from(now.childNodes).filter((c) => c.nodeType === 3).map((c) => c.textContent).join('').trim();
      setText('ui-m-title', txt || 'Keep serving!');
      setText('ui-m-sub', small ? small.textContent : tut ? tut.textContent : '');
    } else if (promptTxt) {
      setText('ui-m-title', promptTxt);
      setText('ui-m-sub', '');
    } else {
      setText('ui-m-title', 'Welcome to Pani Puri Simulator!');
      setText('ui-m-sub', 'Serve tasty Pani Puri to keep customers happy!');
    }

    const lowEl = $('inventory') && $('inventory').querySelector('.inv-warn');
    const warn = lowEl ? lowEl.textContent.replace(/^Low stock:\s*/i, '') : '';
    if (cache.warn !== warn) {
      cache.warn = warn;
      ui['ui-o-warn'].classList.toggle('hidden', !warn);
      ui['ui-o-warn'].textContent = warn ? 'Low: ' + warn : '';
    }
  }

  /* ---------- menus ---------- */
  function modal(title, body) {
    closeModal();
    const previousFocus = document.activeElement;
    const m = el('div', 'ui-modal');
    m.id = 'ui-modal';
    m.setAttribute('data-testid', 'ui-modal');
    m.setAttribute('role', 'dialog');
    m.setAttribute('aria-modal', 'true');
    m.setAttribute('aria-labelledby', 'ui-modal-title');
    const card = el('div', 'ui-modal-card' + (body.classList.contains('settings-layout') ? ' settings-card' : ''));
    const heading = el('h3', null, title);
    heading.id = 'ui-modal-title';
    heading.setAttribute('data-testid', 'modal-title');
    card.appendChild(heading);
    card.appendChild(body);
    const x = el('button', 'btn-ghost sm modal-dismiss', '&times;');
    x.setAttribute('aria-label', 'Close ' + title);
    x.setAttribute('title', 'Close');
    x.setAttribute('data-testid', 'modal-close-button');
    x.addEventListener('click', closeModal);
    card.appendChild(x);
    m.appendChild(card);
    m.addEventListener('pointerdown', (e) => { if (e.target === m) closeModal(); });
    m.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab') return;
      const focusable = Array.from(card.querySelectorAll('button:not([disabled]), input:not([disabled])'));
      if (!focusable.length) return;
      if (e.shiftKey && document.activeElement === focusable[0]) { e.preventDefault(); focusable.at(-1).focus(); }
      else if (!e.shiftKey && document.activeElement === focusable.at(-1)) { e.preventDefault(); focusable[0].focus(); }
    });
    document.body.appendChild(m);
    x.focus();
    m._restoreFocus = previousFocus;
  }
  function closeModal() {
    const m = $('ui-modal');
    if (m) {
      const previousFocus = m._restoreFocus;
      m.remove();
      if (previousFocus && previousFocus.isConnected && previousFocus.offsetParent !== null) previousFocus.focus();
    }
  }

  function controlsList() {
    const src = $(isTouch ? 'controls-touch' : 'controls-desktop');
    const ul = el('ul', 'ui-controls', src ? src.innerHTML : '');
    return ul;
  }
  function toggleRow(label, btnId, ic) {
    const orig = $(btnId);
    const row = el('button', 'set-row', `<i class="set-ico" style="--m:var(--i-${ic})"></i><span>${label}</span><em></em>`);
    row.setAttribute('data-testid', 'settings-' + btnId);
    const sync = () => {
      const on = /on/i.test(orig.textContent);
      row.classList.toggle('on', on);
      row.querySelector('em').textContent = on ? 'On' : 'Off';
    };
    sync();
    row.addEventListener('click', () => { orig.click(); setTimeout(sync, 60); });
    return row;
  }
  const QUALITY = [
    ['low', 'Low', 'Smoothest, softer picture'],
    ['medium', 'Medium', 'Balanced'],
    ['high', 'High', 'Sharpest, needs a strong device'],
  ];
  function qualityRow() {
    const dflt = matchMedia('(pointer: coarse)').matches ? 'medium' : 'high';
    let cur = localStorage.getItem('pani-quality');
    if (!QUALITY.some((q) => q[0] === cur)) cur = dflt;
    const saved = cur;
    const wrap = el('div', 'q-set');
    wrap.setAttribute('data-testid', 'graphics-setting');
    wrap.innerHTML = '<div class="q-set-t">Graphics</div><div class="q-seg"></div><p class="q-note"></p>';
    const seg = wrap.querySelector('.q-seg');
    const note = wrap.querySelector('.q-note');
    const apply = el('button', 'btn-ghost sm q-apply hidden', 'Apply &amp; restart');
    apply.setAttribute('data-testid', 'graphics-apply-button');
    const sync = () => {
      for (const b of seg.children) b.classList.toggle('on', b.dataset.q === cur);
      note.textContent = QUALITY.find((q) => q[0] === cur)[2] + (cur === dflt ? ' (default)' : '');
      apply.classList.toggle('hidden', cur === saved);
    };
    for (const q of QUALITY) {
      const b = el('button', null, q[1]);
      b.dataset.q = q[0];
      b.setAttribute('data-testid', 'graphics-' + q[0]);
      b.addEventListener('click', () => { cur = q[0]; sync(); });
      seg.appendChild(b);
    }
    apply.addEventListener('click', () => { localStorage.setItem('pani-quality', cur); location.reload(); });
    wrap.appendChild(apply);
    sync();
    return wrap;
  }
  function openSettings() {
    const body = el('div', 'settings-layout');
    const prefs = el('div', 'settings-prefs set-list');
    const controls = el('div', 'settings-controls');
    const audioTitle = el('h4', null, 'AUDIO');
    const graphicsTitle = el('h4', null, 'PICTURE');
    const controlsTitle = el('h4', null, 'HOW TO PLAY');
    prefs.append(audioTitle, toggleRow('Sound', 'sound-toggle', 'sound'), toggleRow('Music', 'music-toggle', 'music'), graphicsTitle, qualityRow());
    controls.append(controlsTitle, controlsList());
    body.append(prefs, controls);
    modal('Settings', body);
  }
  function openControls() { modal('Controls', controlsList()); }
  function quitGame() {
    window.close();
    setTimeout(() => modal('Thanks for playing!', el('p', 'ui-bye', 'Your progress is saved. You can close this tab now.')), 150);
  }

  function menuBtn(cls, label, ic, testid, fn) {
    const b = el('button', cls, `<i class="mb-ico" style="--m:var(--i-${ic})"></i><span>${label}</span>`);
    b.setAttribute('data-testid', testid);
    b.addEventListener('click', fn);
    return b;
  }

  function buildMenu() {
    const sc = $('start-screen');
    const panel = sc && sc.querySelector('.start-panel');
    if (!panel || $('pause-list')) return;
    if (!panel.querySelector('.pause-head')) {
      const head = el('div', 'pause-head', `${PURI}<h2 class="pause-title">Game Paused</h2>`);
      panel.prepend(head);
    }
    const logo = panel.querySelector('.logo.big');
    if (logo && !logo.querySelector('.puri-art')) logo.insertAdjacentHTML('beforeend', PURI);

    const actions = panel.querySelector('.start-actions');
    actions.append(
      menuBtn('btn-ghost mm-only', 'Settings', 'gear', 'menu-settings-button', openSettings),
      menuBtn('btn-ghost mm-only', 'Quit', 'quit', 'menu-quit-button', quitGame));

    const list = el('div', 'pause-list');
    list.id = 'pause-list';
    list.append(
      menuBtn('p-row', 'Settings', 'gear', 'pause-settings-button', openSettings),
      menuBtn('p-row', 'Controls', 'pad', 'pause-controls-button', openControls),
      menuBtn('p-row', 'Main Menu', 'home', 'pause-main-menu-button', () => location.reload()),
      menuBtn('p-row', 'Quit Game', 'quit', 'pause-quit-button', quitGame));
    actions.after(list);
    if (!panel.querySelector('.resume-ico')) $('start-button').dataset.ready = '1';
  }

  function syncMenu() {
    const sb = $('start-button'), sc = $('start-screen');
    if (!sb || !sc) return;
    sc.dataset.mode = /resume/i.test(sb.textContent) ? 'pause' : 'main';
    for (const id of ['sound-toggle', 'music-toggle']) {
      const b = $(id);
      if (b) b.dataset.on = /on/i.test(b.textContent) ? '1' : '0';
    }
  }

  function init() {
    document.documentElement.classList.toggle('is-touch', isTouch);
    buildHud();
    buildMenu();
    const sb = $('start-button');
    const obs = new MutationObserver(syncMenu);
    for (const id of ['start-button', 'sound-toggle', 'music-toggle']) {
      const n = $(id);
      if (n) obs.observe(n, { childList: true, characterData: true, subtree: true });
    }
    syncMenu();
    syncHud();
    setInterval(syncHud, 200);
    const gear = $('hud-menu-btn');
    if (gear) {
      gear.title = isTouch ? 'Menu' : 'Menu / Pause (Esc or P)';
      setInterval(() => gear.classList.toggle('locked', !!document.pointerLockElement), 250);
    }
    window.addEventListener('keydown', (e) => {
      if (e.code === 'KeyP' && !e.repeat && !isTouch && !$('ui-modal')) {
        const sc = $('start-screen');
        if (sc && !sc.classList.contains('hidden')) {
          if (sc.dataset.mode === 'pause') $('start-button').click();
        } else if ($('hud') && !$('hud').classList.contains('hidden')) key('Escape');
        return;
      }
      if (e.code === 'Escape') closeModal();
      else if (e.code === 'KeyH' && !e.repeat && !isTouch) showControls();
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

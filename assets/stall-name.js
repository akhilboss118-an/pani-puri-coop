/* Stall naming: asks for the player's name before the first game starts and names the stall "<NAME> PANIPURI STALL". */
(function () {
  const KEY = 'pani-stall-owner';
  const clean = (v) => String(v || '').replace(/[^\p{L}\p{N} .'\-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14).toUpperCase();
  const load = () => { try { return clean(localStorage.getItem(KEY)); } catch (e) { return ''; } };
  let name = load();
  let passing = false;
  const full = () => (name ? name + ' PANIPURI STALL' : 'PANI PURI STALL');

  window.__stallOwner = () => name;
  window.__stallTitle = () => (name ? full() : 'PANI PURI');
  window.__stallFullName = full;

  const $ = (id) => document.getElementById(id);

  function redrawSigns() {
    const make = window.__Ry0;
    if (!make || !window.__stallSigns) return;
    for (const s of window.__stallSigns) {
      try {
        const t = make({ ...s.o, text: name ? full() : s.o.text });
        s.tex.image = t.image;
        s.tex.needsUpdate = true;
      } catch (e) { /* sign keeps its old text */ }
    }
  }

  function apply() {
    document.title = name ? full() : 'Pani Puri Simulator';
    redrawSigns();
    renderChip();
    window.dispatchEvent(new CustomEvent('stallname', { detail: { name, full: full() } }));
  }

  function save(v) {
    name = clean(v);
    try { localStorage.setItem(KEY, name); } catch (e) { /* private mode: name lasts for this session */ }
    apply();
  }

  function renderChip() { const c = $('sn-chip'); if (c) c.remove(); }

  function openModal(onDone) {
    if ($('sn-modal')) return;
    const m = document.createElement('div');
    m.id = 'sn-modal';
    m.setAttribute('role', 'dialog');
    m.setAttribute('aria-modal', 'true');
    m.setAttribute('data-testid', 'stall-name-modal');
    m.innerHTML =
      '<div class="sn-card"><h2>Name your stall</h2><p>What should the street call you?</p>' +
      '<input id="sn-input" type="text" maxlength="14" autocomplete="off" spellcheck="false" placeholder="YOUR NAME" data-testid="stall-name-input">' +
      '<div class="sn-preview empty" id="sn-prev">YOUR NAME PANIPURI STALL</div>' +
      '<div class="sn-actions"><button class="sn-btn ghost" id="sn-cancel" type="button">Cancel</button>' +
      '<button class="sn-btn" id="sn-ok" type="button" data-testid="stall-name-confirm">Open Stall</button></div></div>';
    document.body.appendChild(m);
    const input = $('sn-input'), prev = $('sn-prev'), card = m.firstChild;
    input.value = name;
    const upd = () => {
      const v = clean(input.value);
      prev.textContent = (v || 'YOUR NAME') + ' PANIPURI STALL';
      prev.classList.toggle('empty', !v);
    };
    upd();
    const close = () => m.remove();
    const ok = () => {
      if (!clean(input.value)) {
        card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake'); input.focus(); return;
      }
      save(input.value);
      close();
      if (onDone) onDone();
    };
    input.addEventListener('input', upd);
    // keep typing away from the game's key bindings
    for (const t of ['keydown', 'keyup', 'keypress']) input.addEventListener(t, (e) => {
      e.stopPropagation();
      if (t === 'keydown' && e.key === 'Enter') { e.preventDefault(); ok(); }
      if (t === 'keydown' && e.key === 'Escape') { e.preventDefault(); close(); }
    });
    $('sn-ok').addEventListener('click', ok);
    $('sn-cancel').addEventListener('click', close);
    setTimeout(() => input.focus(), 30);
  }

  // every Start press: open the name screen first, then start the game
  document.addEventListener('click', (e) => {
    const sb = e.target.closest && e.target.closest('#start-button');
    if (!sb || passing || /resume/i.test(sb.textContent)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    openModal(() => { passing = true; try { sb.click(); } finally { passing = false; } });
  }, true);

  const boot = () => { apply(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();

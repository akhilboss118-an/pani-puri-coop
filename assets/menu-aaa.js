/* Pani Puri Simulator - AAA main menu skin: logo, festive animated background, UI sounds. */
(function () {
  const $ = (id) => document.getElementById(id);
  const el = (tag, cls, html) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  };

  /* ---------- UI sounds (WebAudio, follows the Sound toggle) ---------- */
  let ac = null;
  const soundOn = () => { const b = $('sound-toggle'); return !b || !/off/i.test(b.textContent); };
  function tone(freq, dur, type, vol, slide) {
    if (!soundOn()) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume();
      const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(ac.destination);
      o.start(t);
      o.stop(t + dur + 0.02);
    } catch (e) { /* audio unavailable */ }
  }
  const hoverSfx = () => tone(880, 0.07, 'triangle', 0.05, 1320);
  const clickSfx = () => { tone(520, 0.12, 'square', 0.04, 1040); setTimeout(() => tone(1560, 0.16, 'sine', 0.05), 60); };
  const startSfx = () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.06), i * 70));

  /* ---------- festive background ---------- */
  function lights() {
    const W = 1600, cols = ['#ffd23a', '#ff8a3d', '#ff4f7b', '#7dffb0', '#fff3d4'];
    const strings = [[-20, 30, 1620, 70, 120], [300, -10, 1620, 160, 90]];
    let svg = `<svg class="aaa-lights" viewBox="0 0 ${W} 220" preserveAspectRatio="none" aria-hidden="true"><defs><radialGradient id="aaaG"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>`;
    strings.forEach(([x1, y1, x2, y2, sag], s) => {
      const cx = (x1 + x2) / 2, cy = Math.max(y1, y2) + sag;
      svg += `<path d="M${x1} ${y1} Q${cx} ${cy} ${x2} ${y2}" stroke="#2a140a" stroke-width="2.5" fill="none" opacity=".8"/>`;
      for (let i = 1; i < 22; i++) {
        const t = i / 22, x = (1 - t) ** 2 * x1 + 2 * (1 - t) * t * cx + t * t * x2,
          y = (1 - t) ** 2 * y1 + 2 * (1 - t) * t * cy + t * t * y2, c = cols[(i + s) % cols.length];
        svg += `<g class="bulb" style="animation-delay:${((i * 37 + s * 13) % 24) / 10}s"><circle cx="${x}" cy="${y + 12}" r="16" fill="${c}" opacity=".35"/><circle cx="${x}" cy="${y + 12}" r="6" fill="${c}"/><circle cx="${x - 1.5}" cy="${y + 10}" r="2" fill="url(#aaaG)"/></g>`;
      }
    });
    return svg + '</svg>';
  }

  function particles(cv) {
    const ctx = cv.getContext('2d');
    const cols = ['#ffd23a', '#ff9a2e', '#ff5a7a', '#fff3d4'];
    let w = 0, h = 0, ps = [], raf = 0;
    const resize = () => {
      const d = Math.min(devicePixelRatio || 1, 1.5);
      w = cv.clientWidth; h = cv.clientHeight;
      cv.width = w * d; cv.height = h * d;
      ctx.setTransform(d, 0, 0, d, 0, 0);
    };
    const spawn = (y) => ({
      x: Math.random() * w, y: y ?? h + 10, r: 1 + Math.random() * 2.6, vy: 0.2 + Math.random() * 0.5,
      vx: -0.2 + Math.random() * 0.4, ph: Math.random() * 6.28, petal: Math.random() < 0.35,
      c: cols[(Math.random() * cols.length) | 0], rot: Math.random() * 6.28,
    });
    resize();
    for (let i = 0; i < 70; i++) ps.push(spawn(Math.random() * h));
    addEventListener('resize', resize);
    const sc = $('start-screen');
    const frame = (t) => {
      raf = requestAnimationFrame(frame);
      if (sc.classList.contains('hidden') || sc.dataset.mode === 'pause') return;
      ctx.clearRect(0, 0, w, h);
      for (const p of ps) {
        p.y -= p.vy; p.x += p.vx + Math.sin(t / 900 + p.ph) * 0.25; p.rot += 0.01;
        if (p.y < -12) Object.assign(p, spawn());
        const a = 0.35 + 0.45 * Math.abs(Math.sin(t / 700 + p.ph));
        ctx.globalAlpha = a;
        ctx.fillStyle = p.c;
        if (p.petal) {
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
          ctx.beginPath(); ctx.ellipse(0, 0, p.r * 2.2, p.r, 0, 0, 6.28); ctx.fill(); ctx.restore();
        } else {
          ctx.shadowBlur = 10; ctx.shadowColor = p.c;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.28); ctx.fill(); ctx.shadowBlur = 0;
        }
      }
      ctx.globalAlpha = 1;
    };
    raf = requestAnimationFrame(frame);
  }

  function build() {
    const sc = $('start-screen');
    const panel = sc && sc.querySelector('.start-panel');
    if (!panel || $('aaa-fx')) return;

    const fx = el('div', 'aaa-fx aaa-only', `<div class="aaa-sun"></div>${lights()}<canvas data-testid="menu-particles"></canvas><img class="aaa-leaves" src="./assets/img/leaves.webp" alt=""><div class="aaa-bars"></div>`);
    fx.id = 'aaa-fx';
    sc.prepend(fx);
    particles(fx.querySelector('canvas'));

    const logo = el('h1', 'aaa-logo aaa-only', '<img src="./assets/img/logo.webp" alt="Pani Puri Simulator" data-testid="menu-logo">');
    const sub = el('div', 'aaa-sub aaa-only', 'Serve<i>&bull;</i>Manage<i>&bull;</i>Grow');
    sub.setAttribute('data-testid', 'menu-subtitle');
    const h1 = panel.querySelector('.logo.big');
    (h1 || panel.firstChild).after(logo, sub);
    const overline = el('p', 'menu-overline aaa-only', '<span aria-hidden="true">✦</span> THE STREET IS YOURS <span aria-hidden="true">✦</span>');
    overline.setAttribute('data-testid', 'menu-overline');
    logo.before(overline);

    const tag = panel.querySelector('.tagline');
    if (tag) {
      tag.textContent = 'Serve the street. Build your stall. Make every puri count.';
      tag.setAttribute('data-testid', 'menu-tagline');
    }

    const actions = panel.querySelector('.start-actions');
    const divider = el('div', 'menu-divider aaa-only', '<span>THE LITTLE DETAILS</span>');
    divider.setAttribute('data-testid', 'menu-details-label');
    actions.insertBefore(divider, $('sound-toggle'));

    const sb = $('start-button');
    const shine = el('span', 'aaa-shine aaa-only');
    const rays = () => el('span', 'aaa-rays aaa-only', '<i></i><i></i><i></i>');
    sb.append(shine);
    const rl = rays(), rr = rays();
    rl.classList.add('l'); rr.classList.add('r');
    sb.append(rl, rr);
    // the game rewrites the button text; keep the decorations attached
    new MutationObserver(() => {
      if (!sb.contains(shine)) sb.append(shine, rl, rr);
    }).observe(sb, { childList: true });

    const quit = panel.querySelector('[data-testid="menu-quit-button"] span');
    if (quit) quit.textContent = 'Quit Game';

    const foot = el('div', 'aaa-foot aaa-only', '<span>THE EVENING SHIFT</span><span>SECTOR 09 &middot; BUILD 1.0</span>');
    foot.setAttribute('data-testid', 'menu-version');
    sc.append(foot);

    let last = null;
    sc.addEventListener('pointerover', (e) => {
      const b = e.target.closest('button');
      if (b && b !== last && sc.dataset.mode !== 'pause') hoverSfx();
      last = b;
    });
    sc.addEventListener('pointerdown', (e) => {
      const b = e.target.closest('button');
      if (!b || sc.dataset.mode === 'pause') return;
      if (b === sb) startSfx(); else clickSfx();
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
})();

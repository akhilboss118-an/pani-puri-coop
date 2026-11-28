(function () {
  var TIPS = [
    'Always pour the pani last. Puris get emotional when soggy.',
    'A happy customer is worth five stars. A spicy one is worth a glass of water.',
    'Mint pani lovers will fight you if you hand them sweet pani.',
    'Never count the puris out loud. They get nervous.',
    'The first puri is always a taste test. Purely for quality control.',
    'Extra chutney = extra smiles. Extra extra chutney = extra tissues.',
    'Keep your stock full. Nobody queues for an empty plate of dreams.',
    'The food critic always arrives when you drop a puri. Always.',
    'Upgrade the signboard. Even puris judge a stall by its neon.',
    'Spicy lovers say "medium". They mean "make me cry".',
    'A crispy puri has one rule: do not think about the pani too long.',
    'Fry fast, pour faster, smile fastest.'
  ];
  function ready(fn) { document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', fn) : fn(); }
  ready(function () {
    var scr = document.getElementById('loading-screen'), label = document.getElementById('loading-label');
    if (!scr || !label) return;
    var tip = document.createElement('p');
    tip.id = 'loading-tip'; tip.setAttribute('data-testid', 'loading-tip');
    label.insertAdjacentElement('afterend', tip);
    var last = -1;
    function pick() { var i; do { i = Math.floor(Math.random() * TIPS.length); } while (i === last); last = i; return TIPS[i]; }
    tip.textContent = pick();
    var iv = setInterval(function () {
      if (scr.classList.contains('hidden')) { clearInterval(iv); return; }
      tip.classList.add('swap');
      setTimeout(function () { tip.textContent = pick(); tip.classList.remove('swap'); }, 350);
    }, 3800);

    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    var ctx, master, nodes = [], timer, stopped = false;
    function noiseBuf() {
      var n = ctx.sampleRate * 3, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0), l = 0;
      for (var i = 0; i < n; i++) { var w = Math.random() * 2 - 1; l = (l + 0.04 * w) / 1.04; d[i] = l * 6; }
      return b;
    }
    function tink() {
      if (stopped || ctx.state !== 'running') return;
      var t = ctx.currentTime, f = [1568, 1760, 2093, 1319][Math.floor(Math.random() * 4)];
      [1, 2.76].forEach(function (m, k) {
        var o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'sine'; o.frequency.value = f * m;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(k ? 0.03 : 0.09, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
        o.connect(g); g.connect(master); o.start(t); o.stop(t + 1.2);
      });
    }
    function horn() {
      if (stopped || ctx.state !== 'running') return;
      var t = ctx.currentTime, f = Math.random() < 0.5 ? 392 : 330, g = ctx.createGain(), lp = ctx.createBiquadFilter();
      lp.type = 'lowpass'; lp.frequency.value = 900;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.06, t + 0.05); g.gain.setValueAtTime(0.06, t + 0.22); g.gain.linearRampToValueAtTime(0.0001, t + 0.4);
      [f, f * 1.01].forEach(function (x) { var o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = x; o.connect(lp); o.start(t); o.stop(t + 0.45); });
      lp.connect(g); g.connect(master);
    }
    function sched() {
      if (stopped) return;
      Math.random() < 0.22 ? horn() : tink();
      timer = setTimeout(sched, 1400 + Math.random() * 2800);
    }
    function build() {
      ctx = new AC(); master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
      master.gain.linearRampToValueAtTime(0.9, ctx.currentTime + 1.5);
      var src = ctx.createBufferSource(); src.buffer = noiseBuf(); src.loop = true;
      var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 420; bp.Q.value = 0.7;
      var g = ctx.createGain(); g.gain.value = 0.35;
      var lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.23; lg.gain.value = 0.15;
      lfo.connect(lg); lg.connect(g.gain);
      src.connect(bp); bp.connect(g); g.connect(master); src.start(); lfo.start();
      sched();
    }
    function stop() {
      if (stopped) return; stopped = true; clearTimeout(timer);
      if (ctx) { try { master.gain.cancelScheduledValues(ctx.currentTime); master.gain.setValueAtTime(master.gain.value, ctx.currentTime); master.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.6); } catch (e) {} setTimeout(function () { try { ctx.close(); } catch (e) {} }, 800); }
      ['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) { document.removeEventListener(ev, unlock, true); });
    }
    function unlock() { if (stopped) return; if (ctx && ctx.state === 'suspended') ctx.resume(); }
    ['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) { document.addEventListener(ev, unlock, true); });
    function done() { return scr.classList.contains('fade') || scr.classList.contains('hidden'); }
    new MutationObserver(function () { if (done()) stop(); }).observe(scr, { attributes: true, attributeFilter: ['class'] });
    if (done()) return;
    build();
    if (ctx.state === 'suspended') ctx.resume().catch(function () {});
  });
})();

(function () {
  var el = document.getElementById('intro'), out = document.getElementById('introType');
  if (!el) return;
  var KEY = 'littleHeartsIntroSeen', TEXT = 'Developed by AkhilBoss', timers = [], gone = false, seen = false;
  try { seen = localStorage.getItem(KEY) === '1'; } catch (e) {}
  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
  function leave(fast) {
    if (gone) return; gone = true;
    timers.forEach(clearTimeout);
    try { localStorage.setItem(KEY, '1'); } catch (e) {}
    el.classList.add('out');
    setTimeout(function () { el.remove(); }, fast ? 650 : 850);
  }
  later(function () {
    var i = 0;
    (function tick() { if (gone) return; out.textContent = TEXT.slice(0, ++i); if (i < TEXT.length) later(tick, 75); })();
  }, 2300);
  later(function () { leave(false); }, 6000);
  if (seen) {
    var b = document.createElement('button');
    b.id = 'introSkip'; b.type = 'button'; b.setAttribute('data-testid', 'intro-skip-btn'); b.textContent = 'TAP TO SKIP';
    el.appendChild(b);
    el.addEventListener('pointerdown', function () { leave(true); });
    document.addEventListener('keydown', function onKey() { if (!gone) { leave(true); } document.removeEventListener('keydown', onKey); });
  }
})();

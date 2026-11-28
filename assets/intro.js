(function () {
  var el = document.getElementById('intro'), out = document.getElementById('introType');
  if (!el) return;
  var TEXT = 'Developed by AkhilBoss';
  setTimeout(function () {
    var i = 0;
    (function tick() { out.textContent = TEXT.slice(0, ++i); if (i < TEXT.length) setTimeout(tick, 75); })();
  }, 2300);
  setTimeout(function () { el.classList.add('out'); }, 6000);
  setTimeout(function () { el.remove(); }, 6850);
})();

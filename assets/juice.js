/* v11 JUICE PACK - hooks ui.showResult so every served plate feels great.
   Cosmetic only: no game balance, saves or co-op code is touched. */
(function () {
  "use strict";
  var combo = 0, best = 0, lastAt = 0, comboEl, flashEl, ac;
  try { best = +localStorage.getItem("pp-best-combo") || 0; } catch (e) {}

  function el(cls, txt, x, y, life) {
    var d = document.createElement("div");
    d.className = cls; if (txt != null) d.textContent = txt;
    if (x != null) { d.style.left = x + "px"; d.style.top = y + "px"; }
    document.body.appendChild(d);
    setTimeout(function () { d.remove(); }, life || 1500);
    return d;
  }
  function ensure() {
    if (!flashEl) { flashEl = document.createElement("div"); flashEl.id = "jc-flash"; document.body.appendChild(flashEl); }
    if (!comboEl) {
      comboEl = document.createElement("div"); comboEl.id = "jc-combo";
      comboEl.innerHTML = '<div class="jc-fire"></div><b>0</b><small>COMBO</small>';
      document.body.appendChild(comboEl);
    }
  }
  function shake(big) {
    var c = document.getElementById("game-canvas"); if (!c) return;
    var cls = big ? "jc-shake-b" : "jc-shake-s";
    c.classList.remove("jc-shake-s", "jc-shake-b"); void c.offsetWidth; c.classList.add(cls);
    setTimeout(function () { c.classList.remove(cls); }, big ? 520 : 300);
  }
  function flash(bad) {
    flashEl.classList.remove("go"); flashEl.classList.toggle("bad", !!bad);
    void flashEl.offsetWidth; flashEl.classList.add("go");
  }
  function sparkles(x, y, n) {
    for (var i = 0; i < n; i++) {
      var s = el("jc-spark" + (i % 3 === 0 ? " star" : ""), null, x, y, 950);
      var a = Math.random() * Math.PI * 2, r = 60 + Math.random() * 130;
      s.style.setProperty("--dx", Math.cos(a) * r + "px");
      s.style.setProperty("--dy", Math.sin(a) * r - 30 + "px");
      s.style.animationDelay = Math.random() * 0.12 + "s";
    }
  }
  function ding(level) {
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === "suspended") ac.resume();
      var notes = level >= 5 ? [880, 1108, 1318, 1760] : level >= 4 ? [784, 988, 1175] : level >= 3 ? [660] : [196, 147];
      notes.forEach(function (f, i) {
        var o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * 0.07;
        o.type = level >= 3 ? "triangle" : "sawtooth"; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.07, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
        o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + 0.3);
      });
    } catch (e) {}
  }
  function soundOn(g) {
    try {
      var a = g && g.audio;
      if (a && (a.enabled === false || a.muted === true)) return false;
    } catch (e) {}
    return true;
  }
  function updateCombo(bump) {
    comboEl.classList.remove("lost");
    if (combo < 2) { comboEl.classList.remove("on", "hot"); return; }
    comboEl.classList.add("on"); comboEl.classList.toggle("hot", combo >= 5);
    comboEl.querySelector("b").textContent = "x" + combo;
    comboEl.querySelector(".jc-fire").textContent = combo >= 8 ? "🔥🔥🔥" : combo >= 5 ? "🔥🔥" : combo >= 3 ? "🔥" : "";
    comboEl.querySelector("small").textContent = combo > best ? "NEW BEST!" : "BEST x" + best;
    if (bump) { comboEl.classList.remove("bump"); void comboEl.offsetWidth; comboEl.classList.add("bump"); }
  }
  function loseCombo() {
    if (combo >= 2) { comboEl.classList.add("lost"); setTimeout(function () { comboEl.classList.remove("on", "lost"); }, 500); }
    combo = 0;
  }

  function onResult(g, t, pt) {
    ensure();
    var stars = (t && t.stars) | 0, sale = (t && t.sale) || {};
    var x = pt ? pt.x : innerWidth / 2, y = pt ? pt.y : innerHeight * 0.3;
    var total = Math.round(sale.total || 0), tip = Math.round(sale.tip || 0);
    var snd = soundOn(g);

    if (stars >= 4) { combo++; if (combo > best) { best = combo; try { localStorage.setItem("pp-best-combo", best); } catch (e) {} } }
    else if (stars <= 2) loseCombo();
    lastAt = Date.now();

    setTimeout(function () {
      if (total > 0) el("jc-pop", "+\u20B9" + total, x, y + 30, 1400);
      if (tip > 0) setTimeout(function () { el("jc-pop tip", "TIP +\u20B9" + tip, x + 10, y + 60, 1400); }, 220);
      var emoji = stars >= 5 ? "😋" : stars === 4 ? "😄" : stars === 3 ? "🙂" : stars === 2 ? "😕" : "😡";
      el("jc-react", emoji, x, y - 30, 1450);
      if (stars >= 5) {
        flash(false); shake(true); sparkles(x, y, 26);
        el("jc-banner", combo >= 3 ? "PERFECT!  x" + combo : "PERFECT!", null, null, 1550);
        if (snd) ding(5);
      } else if (stars === 4) {
        shake(false); sparkles(x, y, 10); if (snd) ding(4);
      } else if (stars === 3) {
        if (snd) ding(3);
      } else {
        flash(true); shake(false);
        el("jc-banner bad", stars <= 1 ? "OOPS!" : "MEH...", null, null, 1550);
        if (snd) ding(1);
      }
      updateCombo(stars >= 4);
    }, 650); /* same delay as the star popup so it all lands together */
  }

  function install() {
    var g = window.__game;
    if (!g || !g.ui || typeof g.ui.showResult !== "function") return false;
    if (g.ui.__juiced) return true;
    var orig = g.ui.showResult.bind(g.ui);
    g.ui.showResult = function (t, pt) {
      try { onResult(g, t, pt); } catch (e) { console.warn("juice:", e); }
      return orig(t, pt);
    };
    g.ui.__juiced = true;
    return true;
  }
  var tries = 0, iv = setInterval(function () { if (install() || ++tries > 200) clearInterval(iv); }, 150);

  /* if the player waits too long between plates, the combo cools off */
  setInterval(function () {
    if (combo >= 2 && Date.now() - lastAt > 70000) loseCombo();
  }, 4000);
})();

(function () {
  const KEY = "pani-puri-daily-login-v1";
  const REWARDS = [50, 75, 100, 150, 200, 300, 500];
  const ymd = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  const today = () => ymd(new Date());
  const yesterday = () => { const d = new Date(); d.setDate(d.getDate() - 1); return ymd(d); };

  function status() {
    const s = load();
    if (s.last === today()) return { claimed: true, streak: s.streak || 1 };
    const streak = s.last === yesterday() ? (s.streak || 0) + 1 : 1;
    return { claimed: false, streak };
  }

  function show(streak) {
    if (document.getElementById("dl-overlay")) return;
    const idx = (streak - 1) % 7;
    const ov = document.createElement("div");
    ov.id = "dl-overlay";
    ov.setAttribute("data-testid", "daily-login-modal");
    const days = REWARDS.map((a, i) => {
      const cls = i < idx ? "done" : i === idx ? "today" : "";
      return `<div class="dl-day ${cls} ${i === 6 ? "big" : ""}" data-testid="daily-login-day-${i + 1}"><div class="dl-n">Day ${i + 1}</div><div class="dl-i">${i < idx ? "✔" : i === 6 ? "★" : "₹"}</div><div class="dl-a">₹${a}</div></div>`;
    }).join("");
    ov.innerHTML = `<div id="dl-card"><h2>Daily Login Reward</h2><p class="dl-sub">Welcome back to the street! Come every day for bigger rewards.</p><div id="dl-grid">${days}</div><button id="dl-claim" data-testid="daily-login-claim-button">Claim ₹${REWARDS[idx]}</button><div class="dl-streak" data-testid="daily-login-streak">Login streak: ${streak} day${streak > 1 ? "s" : ""}${idx === 6 ? " · Jackpot day!" : ""}</div></div>`;
    document.body.appendChild(ov);
    if (document.pointerLockElement) document.exitPointerLock();
    requestAnimationFrame(() => ov.classList.add("show"));
    ov.querySelector("#dl-claim").addEventListener("click", () => {
      const eco = window.__game && window.__game.economy;
      if (!eco) return;
      eco.money += REWARDS[idx];
      eco.save && eco.save();
      localStorage.setItem(KEY, JSON.stringify({ last: today(), streak }));
      const g = window.__game;
      g.ui && g.ui.popup && g.ui.popup("Daily reward +₹" + REWARDS[idx], "Day " + (idx + 1) + " of 7");
      ov.classList.remove("show");
      setTimeout(() => ov.remove(), 260);
      syncBadge();
    });
  }

  const badge = document.createElement("button");
  badge.id = "dl-badge";
  badge.type = "button";
  badge.setAttribute("data-testid", "daily-reward-reminder");
  badge.innerHTML = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7M7.5 8a2.5 2.5 0 0 1 0-5C11 3 12 8 12 8s1-5 4.5-5a2.5 2.5 0 0 1 0 5"/></svg><span>Daily reward waiting!</span><i></i>';
  badge.addEventListener("click", () => {
    const st = status();
    if (!st.claimed && window.__game && window.__game.economy) show(st.streak);
  });
  document.body.appendChild(badge);
  function syncBadge() {
    const ss = document.getElementById("start-screen");
    const on = ss && !ss.classList.contains("hidden") && !status().claimed;
    badge.classList.toggle("on", !!on);
  }
  setInterval(syncBadge, 500);
  syncBadge();

  const timer = setInterval(() => {
    const hud = document.getElementById("hud");
    if (!hud || hud.classList.contains("hidden")) return;
    if (!(window.__game && window.__game.economy)) return;
    clearInterval(timer);
    const st = status();
    if (!st.claimed) setTimeout(() => show(st.streak), 800);
  }, 500);

  window.__dailyLogin = { status, REWARDS, key: KEY };
})();

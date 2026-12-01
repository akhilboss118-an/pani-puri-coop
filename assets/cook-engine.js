/* v14 cooking engine: pure state + step functions (no DOM). Works in browser (window.CookEngine) and Node (require). */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.CookEngine = factory();
})(typeof self !== "undefined" ? self : this, function () {
  const CFG = {
    ambient: 28,
    gasMax: 100,
    gasUse: [0, 0.25, 0.5, 0.9],
    swapTime: 4,
    swapCost: 40,
    trayMax: 3,
    drainTime: 2,
    water: { teq: [28, 70, 105, 140], rate: 0.18, boil: 99, cookAt: 96, evapOpen: 0.035, evapLid: 0.012 },
    oil: { teq: [28, 130, 190, 280], rate: 0.12, fryMin: 160, smoke: 235, smokeLimit: 4.5 },
    boil: { cookTime: 7, good: 0.95, over: 1.35, mush: 1.7, yield: 6, foamLimit: 3 },
    fry: { cookTime: 8, minHeat: 135, span: 45, good: 0.95, over: 1.3, burnt: 1.5, yield: 8, dip: 18 },
    chutney: { cookTime: 10, good: 0.95, over: 1.4, burnt: 1.8, yield: 6, stirWarn: 5, stirLimit: 8, simmerAt: 80 },
    penalty: { burnt: { money: 10, seconds: 4 }, boilover: { money: 15, seconds: 5 }, oil: { money: 20, seconds: 4 }, gas: { money: 0, seconds: 0 } },
    idleWarn: 20,
  };

  const TYPES = {
    boil: { label: "Boil potatoes", short: "Boil", liquid: "water" },
    fry: { label: "Fry puris", short: "Fry", liquid: "oil" },
    chutney: { label: "Tamarind chutney", short: "Chutney", liquid: "water" },
  };

  function makeStation(type) {
    return { id: type, type, knob: 0, temp: CFG.ambient, liquid: 0, lid: false, food: null, state: "idle", lock: 0, cause: "", boilT: 0, smokeT: 0, idleOnT: 0, warn: "", wasLit: false };
  }

  function createKitchen() {
    return { gas: CFG.gasMax, swap: 0, gasWarned: false, tray: [], events: [], t: 0, stations: { boil: makeStation("boil"), fry: makeStation("fry"), chutney: makeStation("chutney") } };
  }

  function emit(k, ev) {
    k.events.push(ev);
  }
  function drain(k) {
    const e = k.events;
    k.events = [];
    return e;
  }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function lit(k, s) {
    return s.knob > 0 && k.gas > 0 && k.swap <= 0 && s.state === "idle";
  }

  function burn(k, s, cause, kind) {
    const p = CFG.penalty[kind] || CFG.penalty.burnt;
    s.state = "burnt";
    s.cause = cause;
    s.food = null;
    s.knob = 0;
    s.lid = false;
    s.warn = "";
    emit(k, { type: "burnt", id: s.id, msg: cause, money: p.money, seconds: p.seconds });
  }

  function heat(k, s, dt) {
    const c = s.type === "fry" ? CFG.oil : CFG.water;
    const on = lit(k, s);
    const teq = c.teq[on ? s.knob : 0];
    let rate = c.rate * (s.lid && s.type !== "fry" ? 1.3 : 1) * (s.liquid > 0.05 ? 1 / (0.6 + s.liquid * 0.6) : 2);
    s.temp += (teq - s.temp) * (1 - Math.exp(-rate * dt));
    if (s.type !== "fry" && s.liquid > 0.05 && s.temp > 100) s.temp = 100;
    if (s.temp > 320) s.temp = 320;
    return on;
  }

  function stepStation(k, s, dt) {
    if (s.lock > 0) {
      s.lock = Math.max(0, s.lock - dt);
      if (s.lock === 0 && s.state === "cleaning") Object.assign(s, makeStation(s.type));
      return;
    }
    if (s.state === "burnt") {
      s.temp += (CFG.ambient - s.temp) * (1 - Math.exp(-0.05 * dt));
      return;
    }
    const on = heat(k, s, dt);
    if (s.wasLit && !on && s.knob > 0 && k.gas <= 0 && !k.gasWarned) {
      k.gasWarned = true;
      emit(k, { type: "gas-empty", id: s.id, msg: "Gas cylinder empty! Swap it to relight the burners", money: 0, seconds: 0 });
    }
    s.wasLit = on;
    if (on && !s.food) {
      s.idleOnT += dt;
      if (s.idleOnT > CFG.idleWarn) {
        s.idleOnT = -1e9;
        emit(k, { type: "warn", id: s.id, msg: "Burner left on with nothing cooking: gas is being wasted", money: 0, seconds: 0 });
      }
    } else if (s.idleOnT > -1e8) s.idleOnT = 0;
    s.warn = "";
    if (s.type === "boil") stepBoil(k, s, dt, on);
    else if (s.type === "fry") stepFry(k, s, dt);
    else stepChutney(k, s, dt, on);
  }

  function stepBoil(k, s, dt, on) {
    const w = CFG.water,
      b = CFG.boil;
    if (s.temp >= w.boil && s.liquid > 0) s.liquid = Math.max(0, s.liquid - (s.lid ? w.evapLid : w.evapOpen) * dt);
    if (s.food) {
      if (s.liquid < 0.05 && s.temp > 105) return burn(k, s, "Pot boiled dry", "burnt");
      if (s.liquid >= 0.3 && s.temp >= w.cookAt) s.food.progress += dt / b.cookTime;
      if (s.food.progress > b.mush) return burn(k, s, "Overcooked into mush", "burnt");
    }
    if (s.temp >= w.boil && s.lid && s.knob >= 2 && on && s.liquid > 0.75) {
      s.boilT += dt;
      if (s.boilT > 1.2) s.warn = "Foam rising: lift the lid or lower the heat";
      if (s.boilT >= b.foamLimit) {
        s.boilT = 0;
        s.liquid = Math.max(0, s.liquid - 0.3);
        s.temp -= 12;
        emit(k, { type: "boilover", id: s.id, msg: "Boil-over! Lid on with too much heat and water", money: CFG.penalty.boilover.money, seconds: CFG.penalty.boilover.seconds });
      }
    } else s.boilT = Math.max(0, s.boilT - dt);
    if (s.food && s.liquid < 0.3 && s.liquid >= 0.05 && s.temp >= w.cookAt) s.warn = "Water is low: add more water";
  }

  function stepFry(k, s, dt) {
    const o = CFG.oil,
      f = CFG.fry;
    if (s.temp > o.smoke) {
      s.smokeT += dt;
      s.warn = "Oil too hot: turn the heat down";
      if (s.smokeT >= o.smokeLimit) return burn(k, s, "Oil too hot: it caught fire and is ruined", "oil");
    } else s.smokeT = Math.max(0, s.smokeT - dt * 1.5);
    if (s.food) {
      s.food.progress += (Math.max(0, s.temp - f.minHeat) / f.span / f.cookTime) * dt;
      if (s.food.progress >= 1.1 && !s.food.flipped) s.warn = "Flip with the tongs for even colour";
      if (s.food.progress > f.burnt) return burn(k, s, s.temp > 210 ? "Puris burnt: oil too hot" : "Puris burnt: left in too long", "burnt");
    }
  }

  function stepChutney(k, s, dt, on) {
    const c = CFG.chutney,
      w = CFG.water;
    if (s.temp >= w.boil && s.liquid > 0) s.liquid = Math.max(0, s.liquid - 0.015 * dt);
    if (!s.food) return;
    if (s.liquid < 0.05 && s.temp > 100) return burn(k, s, "Chutney scorched: pot ran dry", "burnt");
    if (s.liquid >= 0.2 && s.temp >= c.simmerAt) {
      s.food.progress += dt / c.cookTime;
      s.food.sinceStir += dt;
    }
    if (s.food.sinceStir > c.stirWarn) s.warn = "Chutney is sticking: stir with the ladle";
    if (s.food.sinceStir > c.stirLimit) return burn(k, s, "Chutney stuck and scorched: stir more often", "burnt");
    if (s.food.progress > c.burnt) return burn(k, s, "Chutney over-reduced and burnt", "burnt");
  }

  function step(k, dt) {
    dt = clamp(dt, 0, 0.25);
    if (dt === 0) return;
    k.t += dt;
    if (k.swap > 0) {
      k.swap = Math.max(0, k.swap - dt);
      if (k.swap === 0) {
        k.gas = CFG.gasMax;
        k.gasWarned = false;
        emit(k, { type: "info", id: null, msg: "New cylinder fitted", money: 0, seconds: 0 });
      }
    }
    let use = 0;
    for (const s of Object.values(k.stations)) if (lit(k, s) && s.lock <= 0) use += CFG.gasUse[s.knob];
    k.gas = Math.max(0, k.gas - use * dt);
    if (k.gas > 0 && k.gas <= 20 && !k.lowWarned) {
      k.lowWarned = true;
      emit(k, { type: "warn", id: null, msg: "Gas is running low (20%)", money: 0, seconds: 0 });
    }
    if (k.gas > 20) k.lowWarned = false;
    for (const s of Object.values(k.stations)) stepStation(k, s, dt);
    for (const t of k.tray) if (t.drain > 0) t.drain = Math.max(0, t.drain - dt);
  }

  function deny(k, s, msg) {
    emit(k, { type: "deny", id: s ? s.id : null, msg, money: 0, seconds: 0 });
    return false;
  }

  function usable(k, s) {
    if (s.state === "burnt") return deny(k, s, "Clean the " + (s.type === "fry" ? "kadhai" : "pot") + " first: " + s.cause);
    if (s.lock > 0) return deny(k, s, "Busy for a moment");
    return true;
  }

  const actions = {
    knob(k, id) {
      const s = k.stations[id];
      if (!usable(k, s)) return false;
      s.knob = (s.knob + 1) % 4;
      if (s.knob > 0 && k.swap > 0) deny(k, s, "Cylinder is being swapped");
      else if (s.knob > 0 && k.gas <= 0) deny(k, s, "Gas cylinder is empty: swap it");
      return true;
    },
    setKnob(k, id, level) {
      const s = k.stations[id];
      if (!usable(k, s)) return false;
      s.knob = clamp(level | 0, 0, 3);
      if (s.knob > 0 && k.gas <= 0) deny(k, s, "Gas cylinder is empty: swap it");
      return true;
    },
    addLiquid(k, id) {
      const s = k.stations[id];
      if (!usable(k, s)) return false;
      if (s.liquid >= 1) return deny(k, s, s.type === "fry" ? "Kadhai already has enough oil" : "Pot is full");
      const add = s.type === "fry" ? 0.5 : 0.35,
        before = s.liquid,
        amt = Math.min(add, 1 - before);
      const cold = s.type === "fry" ? CFG.ambient : CFG.ambient;
      s.temp = (s.temp * before + cold * amt) / (before + amt);
      s.liquid = before + amt;
      return true;
    },
    toggleLid(k, id) {
      const s = k.stations[id];
      if (!usable(k, s) || s.type === "fry") return false;
      s.lid = !s.lid;
      return true;
    },
    addFood(k, id) {
      const s = k.stations[id];
      if (!usable(k, s)) return false;
      if (s.food) return deny(k, s, "Already cooking: finish this batch first");
      if (s.type === "boil") {
        if (s.liquid < 0.3) return deny(k, s, "Add water first");
        s.temp = Math.max(CFG.ambient, s.temp - 8);
        s.food = { progress: 0 };
      } else if (s.type === "fry") {
        if (s.liquid < 0.5) return deny(k, s, "Pour oil into the kadhai first");
        if (s.temp < CFG.oil.fryMin) return deny(k, s, "Oil not hot enough yet (needs " + CFG.oil.fryMin + "°C)");
        s.temp -= CFG.fry.dip;
        s.food = { progress: 0, flipped: false };
      } else {
        if (s.liquid < 0.3) return deny(k, s, "Add water first");
        s.food = { progress: 0, sinceStir: 0 };
      }
      return true;
    },
    flip(k, id) {
      const s = k.stations[id];
      if (!usable(k, s) || s.type !== "fry") return false;
      if (!s.food) return deny(k, s, "No puris to flip");
      if (s.food.flipped) return deny(k, s, "Already flipped");
      if (s.food.progress < 0.3) return deny(k, s, "Too early: wait for the puris to puff");
      s.food.flipped = true;
      return true;
    },
    stir(k, id) {
      const s = k.stations[id];
      if (!usable(k, s) || s.type !== "chutney") return false;
      if (!s.food) return deny(k, s, "Nothing to stir");
      s.food.sinceStir = 0;
      return true;
    },
    lift(k, id) {
      const s = k.stations[id];
      if (!usable(k, s)) return false;
      if (!s.food) return deny(k, s, "Nothing cooking here");
      const p = s.food.progress;
      let q, label, give;
      if (s.type === "boil") {
        if (p < 0.5) return deny(k, s, "Still raw: let it boil longer");
        q = p < CFG.boil.good ? 0.5 : p <= CFG.boil.over ? 1 : 0.7;
        label = q === 1 ? "Perfectly boiled" : q === 0.5 ? "Undercooked" : "Overcooked";
        const n = Math.max(1, Math.round(CFG.boil.yield * q));
        give = { potato: n, chana: n };
      } else if (s.type === "fry") {
        if (p < 0.6) return deny(k, s, "Still raw: keep frying");
        q = p < CFG.fry.good ? 0.6 : p <= CFG.fry.over ? 1 : 0.6;
        label = p < CFG.fry.good ? "Pale" : p <= CFG.fry.over ? "Golden" : "Dark";
        if (!s.food.flipped) {
          q *= 0.85;
          label += ", unevenly cooked";
        }
        give = { puris: Math.max(1, Math.round(CFG.fry.yield * q)) };
      } else {
        if (p < 0.6) return deny(k, s, "Not thick enough yet");
        q = p < CFG.chutney.good ? 0.6 : p <= CFG.chutney.over ? 1 : 0.7;
        label = q === 1 ? "Perfect chutney" : q === 0.6 ? "Thin" : "Over-reduced";
        give = { chutney: Math.max(1, Math.round(CFG.chutney.yield * q)) };
      }
      if (k.tray.length >= CFG.trayMax) return deny(k, s, "Serving tray is full: collect it first");
      k.tray.push({ kind: s.type, give, quality: q, label, drain: CFG.drainTime });
      s.food = null;
      emit(k, { type: "lifted", id: s.id, msg: label, money: 0, seconds: 0 });
      return true;
    },
    collect(k) {
      const ready = k.tray.filter((t) => t.drain <= 0);
      if (!ready.length) return deny(k, null, k.tray.length ? "Still draining..." : "Tray is empty");
      k.tray = k.tray.filter((t) => t.drain > 0);
      const total = {};
      for (const t of ready) for (const key in t.give) total[key] = (total[key] || 0) + t.give[key];
      emit(k, { type: "collect", id: null, msg: "Moved to the stall", give: total, kinds: ready.map((t) => t.kind), money: 0, seconds: 0 });
      return total;
    },
    clean(k, id) {
      const s = k.stations[id];
      if (s.state !== "burnt") return deny(k, s, "Nothing to clean");
      s.state = "cleaning";
      s.lock = 2.5;
      return true;
    },
    swapCylinder(k) {
      if (k.swap > 0) return deny(k, null, "Already swapping");
      if (k.gas > 60) return deny(k, null, "Cylinder is still more than half full");
      k.swap = CFG.swapTime;
      for (const s of Object.values(k.stations)) s.knob = 0;
      emit(k, { type: "swap", id: null, msg: "Swapping the cylinder (₹" + CFG.swapCost + ")", money: CFG.swapCost, seconds: 0 });
      return true;
    },
  };

  function status(s) {
    if (s.state === "cleaning") return { label: "Cleaning", tone: "wait" };
    if (s.state === "burnt") return { label: "Burnt", tone: "bad" };
    if (s.warn) return { label: "Check!", tone: "warn" };
    const f = s.food;
    if (!f) {
      if (s.type === "fry" && s.liquid >= 0.5 && s.temp >= CFG.oil.fryMin) return { label: "Ready to fry", tone: "ok" };
      return s.knob > 0 ? { label: "Heating", tone: "wait" } : { label: "Idle", tone: "idle" };
    }
    const g = CFG[s.type];
    if (f.progress >= g.over) return { label: "Past ideal!", tone: "warn" };
    if (f.progress >= g.good) return { label: "Done!", tone: "ok" };
    return { label: "Cooking " + Math.round(clamp(f.progress, 0, 1) * 100) + "%", tone: "wait" };
  }

  return { CFG, TYPES, createKitchen, step, drain, actions, status, lit, makeStation };
});

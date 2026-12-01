const assert = require("assert");
const E = require("../assets/cook-engine.js");
const A = E.actions;
const run = (k, sec, dt = 0.1) => { for (let t = 0; t < sec; t += dt) E.step(k, dt); };
const types = (k) => E.drain(k).map((e) => e.type);
let n = 0;
const test = (name, fn) => { fn(); n++; console.log("ok -", name); };

test("boil: water boils in time and potatoes finish in ~12-15s", () => {
  const k = E.createKitchen(), s = k.stations.boil;
  A.addLiquid(k, "boil"); A.addLiquid(k, "boil"); A.toggleLid(k, "boil"); A.setKnob(k, "boil", 3);
  run(k, 6); assert(s.temp >= 96, "boiling by 6s: " + s.temp);
  A.setKnob(k, "boil", 2); A.addFood(k, "boil");
  run(k, 8.5); assert(s.food.progress >= 0.95 && s.food.progress < 1.35);
  assert(A.lift(k, "boil")); assert.strictEqual(k.tray[0].give.potato, 6);
});
test("boil: lid + high heat + full pot boils over (penalty, not game over)", () => {
  const k = E.createKitchen();
  A.addLiquid(k, "boil"); A.addLiquid(k, "boil"); A.addLiquid(k, "boil"); A.toggleLid(k, "boil"); A.setKnob(k, "boil", 3);
  run(k, 14); assert(types(k).includes("boilover"));
});
test("boil: dry pot burns food and blocks station until cleaned", () => {
  const k = E.createKitchen(), s = k.stations.boil;
  A.addLiquid(k, "boil"); A.setKnob(k, "boil", 3); A.addFood(k, "boil");
  run(k, 60); assert.strictEqual(s.state, "burnt");
  assert.strictEqual(A.knob(k, "boil"), false);
  A.clean(k, "boil"); run(k, 3); assert.strictEqual(s.state, "idle");
});
test("fry: cannot add puris cold; oil too hot burns with clear cause", () => {
  const k = E.createKitchen(), s = k.stations.fry;
  A.addLiquid(k, "fry"); assert.strictEqual(A.addFood(k, "fry"), false);
  A.setKnob(k, "fry", 3); run(k, 9); assert(s.temp >= 160);
  assert(A.addFood(k, "fry")); run(k, 40);
  assert.strictEqual(s.state, "burnt"); assert(/oil|burnt/i.test(s.cause));
});
test("fry: golden puris lift to tray, drain, collect", () => {
  const k = E.createKitchen(), s = k.stations.fry;
  A.addLiquid(k, "fry"); A.setKnob(k, "fry", 3); run(k, 7); A.setKnob(k, "fry", 2); run(k, 6);
  A.addFood(k, "fry"); let guard = 0;
  while (s.food && s.food.progress < 0.5 && guard++ < 400) E.step(k, 0.1);
  A.flip(k, "fry");
  while (s.food && s.food.progress < 1 && guard++ < 800) E.step(k, 0.1);
  assert(A.lift(k, "fry"), "lift"); assert(k.tray[0].quality > 0.8);
  assert.strictEqual(A.collect(k), false); run(k, 2.1);
  assert(A.collect(k).puris >= 6);
});
test("gas runs out mid-cook, burners die, swap restores", () => {
  const k = E.createKitchen(); k.gas = 1; A.addLiquid(k, "boil"); A.setKnob(k, "boil", 3);
  run(k, 3); assert.strictEqual(k.gas, 0); assert(types(k).includes("gas-empty"));
  assert(!E.lit(k, k.stations.boil));
  assert(A.swapCylinder(k)); run(k, 4.5); assert.strictEqual(k.gas, E.CFG.gasMax);
});
test("tray overflow blocks lifting; rapid taps are safe", () => {
  const k = E.createKitchen(); for (let i = 0; i < 3; i++) k.tray.push({ kind: "fry", give: { puris: 1 }, quality: 1, label: "x", drain: 0 });
  const s = k.stations.boil; A.addLiquid(k, "boil"); A.setKnob(k, "boil", 3); A.addFood(k, "boil"); run(k, 12);
  assert.strictEqual(A.lift(k, "boil"), false);
  for (let i = 0; i < 50; i++) { A.knob(k, "boil"); A.addFood(k, "boil"); A.toggleLid(k, "boil"); }
  assert(s.liquid <= 1);
});
test("burner left on emits a warning", () => {
  const k = E.createKitchen(); A.setKnob(k, "chutney", 1); run(k, 22); assert(types(k).includes("warn"));
});
test("chutney needs stirring", () => {
  const k = E.createKitchen(), s = k.stations.chutney;
  A.addLiquid(k, "chutney"); A.addLiquid(k, "chutney"); A.setKnob(k, "chutney", 3); run(k, 8); A.addFood(k, "chutney");
  run(k, 4); A.stir(k, "chutney"); run(k, 4); A.stir(k, "chutney"); assert.strictEqual(s.state, "idle");
  run(k, 10); assert.strictEqual(s.state, "burnt");
});
console.log(n + " tests passed");

/* ================= Sayısal Tasarım Sınavı Otomatik Puanlayıcı Doğrulama Testi ================= */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const sp = __dirname;
const rd = f => fs.readFileSync(path.join(sp, f), 'utf8');

/* Tarayıcı DOM stub'ı (sim_app.js ve snapState/applySnap için minimal ortam) */
function makeStubEl() {
  return {
    innerHTML: '', textContent: '', className: '', value: '', hidden: false, style: {}, dataset: {},
    setAttribute() {}, getAttribute() { return ''; }, addEventListener() {}, removeEventListener() {},
    querySelector() { return makeStubEl(); }, querySelectorAll() { return []; },
    classList: { toggle() {}, add() {}, remove() {} },
    getBoundingClientRect() { return { left: 0, top: 0, right: 1200, bottom: 600, width: 1200, height: 600 }; },
    createSVGPoint() { return { x: 0, y: 0, matrixTransform() { return { x: 0, y: 0 }; } }; },
    getScreenCTM() { return { inverse() { return {}; } }; }
  };
}

const sandbox = {
  console, Math, Date, JSON, Array, Object, Set, Map, Number, String, Boolean, RegExp, Error,
  parseFloat, parseInt, isNaN, isFinite, Float64Array, Int32Array, Uint8Array,
  performance: { now: () => Date.now() },
  localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
  sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
  requestAnimationFrame() {}, setTimeout() {}, clearTimeout() {}, setInterval() {}, clearInterval() {},
  window: { addEventListener() {}, removeEventListener() {} },
  document: {
    querySelector: () => makeStubEl(),
    querySelectorAll: () => [],
    getElementById: () => makeStubEl(),
    createElement: () => makeStubEl(),
    addEventListener() {}, removeEventListener() {}
  },
  GEN: {
    CH: [{ on: false, wave: 'sine', freq: 1000, amp: 5, off: 0, duty: 50, mod: false }, { on: false, wave: 'sine', freq: 1000, amp: 5, off: 0, duty: 50, mod: false }],
    G: { load: 'HiZ', entry: null },
    outEl: () => null, mark() {}, reset() {}, val: () => 0
  },
  MM: {
    S: { dial: 0, sel: 0, jack: 'vo', hold: false, fuseMA: true, fuseA: true },
    mtype: () => 'OFF', init() {}, render() {}, jackEl: () => null, setDial() {}
  },
  Scope: {
    S: { phys: [1, 1], ch: [{ on: true, probe: 1 }, { on: false, probe: 1 }], trig: { src: 0, slope: 'rise', level: 0 }, ti: 5, status: 'STOP', frame: null },
    COL: ['#ffd166', '#38bdf8'], TD: [1e-6, 2e-6, 5e-6, 1e-5, 2e-5, 5e-5],
    init() {}, reset() {}, measure: () => null, press() {}, siFmt: v => String(v), mfmt: () => ''
  },
  genFmax: () => 1000
};
sandbox.globalThis = sandbox;

const app2Editor = rd('sim_app2.js').split('/* ---------- Deney yardımcıları ---------- */')[0];
const code = [
  rd('sim_solver.js').replace("if(typeof module!=='undefined')module.exports=Solver;", ''),
  rd('sim_ics.js'),
  rd('sim_app.js'),
  app2Editor,
  rd('sinav_sorulari.js').replace("if (typeof module !== 'undefined') {\n  module.exports = { SINAV_AYARLARI, TT_OPTS, SORU_BANKASI, SinavGrader };\n}", ''),
  `globalThis.__API = { SORU_BANKASI, SinavGrader, clearBoard, addEl, pinHoles, H, snapState, Y16 };`
].join('\n;\n');

vm.createContext(sandbox);
vm.runInContext(code, sandbox);

const { SORU_BANKASI, SinavGrader, clearBoard, addEl, pinHoles, H, snapState, Y16 } = sandbox.__API;

/* Test yardımcıları: entegre yerleştir ve pin numarasına göre kablo bağla */
function placeIC(type, col1Based) {
  return addEl(type, { at: [col1Based - 1, 10], rot: 0 });
}
/* Bir entegrenin pinNo (1..np) bacağının aynı sütunundaki uygun boş delik koordinatını döndürür */
const usedRowOffset = {};
function icPin(ic, pinNo) {
  const ph = pinHoles(ic)[pinNo - 1]; // alt sıra [c,10] (f), üst sıra [c,7] (e)
  const key = ph[0] + ':' + ph[1];
  const off = (usedRowOffset[key] = (usedRowOffset[key] || 0) + 1);
  // alt yarı: f=10 -> g=11, h=12, i=13, j=14; üst yarı: e=7 -> d=6, c=5, b=4, a=3
  const r = ph[1] === 10 ? Math.min(14, 10 + off) : Math.max(3, 7 - off);
  return [ph[0], r];
}
function w(a, b) {
  const pa = typeof a === 'string' ? H(a) : a;
  const pb = typeof b === 'string' ? H(b) : b;
  addEl('wire', { pins: [pa, pb], props: { color: '#1d4ed8' } });
}
function resetTestBoard() {
  Object.keys(usedRowOffset).forEach(k => delete usedRowOffset[k]);
  clearBoard();
  Y16.show = true; Y16.on = true;
  w('Y:P5_1', 'TP1'); w('Y:GND_1', 'TN1');
  w('TP2', 'BP2'); w('TN2', 'BN2');
}
function powerIC(ic, vccPin, gndPin, col) {
  w(icPin(ic, vccPin), [col, 1]);   // üst + rayı (TP)
  w(icPin(ic, gndPin), [col, 17]);  // alt - rayı (BN)
}
function fullCorrectTable(qId) {
  const q = SORU_BANKASI[qId];
  const ans = {};
  q.table.rows.forEach((r, ri) => {
    r.ans.forEach((exp, ci) => { ans[`${ri}_${ci}`] = exp; });
  });
  return ans;
}

/* 1) Boş tahta tüm sorularda 0 puan almalı */
Object.keys(SORU_BANKASI).forEach(qId => {
  clearBoard();
  const res = SinavGrader.evaluateQuestion(qId, snapState(), {});
  assert.strictEqual(res.totalPts, 0, `${qId}: Boş devre 0 puan almalıydı, alınan: ${res.totalPts}`);
});
console.log('✓ Tüm 10 soruda boş devre + boş tablo = 0 / 50 puan doğrulandı');

/* 2) Soru 1: kapilar — F = (A·B) + C' */
{
  resetTestBoard();
  const uAnd = placeIC('ic7408', 8);  powerIC(uAnd, 14, 7, 8);
  const uNot = placeIC('ic7404', 20); powerIC(uNot, 14, 7, 20);
  const uOr  = placeIC('ic7432', 32); powerIC(uOr, 14, 7, 32);
  w('Y:A', icPin(uAnd, 1)); w('Y:B', icPin(uAnd, 2));
  w('Y:C', icPin(uNot, 1));
  w(icPin(uAnd, 3), icPin(uOr, 1));
  w(icPin(uNot, 2), icPin(uOr, 2));
  w(icPin(uOr, 3), 'Y:L0');
  const r = SinavGrader.evaluateQuestion('kapilar', snapState(), fullCorrectTable('kapilar'));
  assert.strictEqual(r.totalPts, 50, 'kapilar 50 tam puan almalı: ' + JSON.stringify(r));
  console.log('✓ kapilar: 50 / 50 puan');
}

/* 3) Soru 2: sr_mandal — 74LS02 NOR ile aktif-yüksek SR Mandal */
{
  resetTestBoard();
  const uNor = placeIC('ic7402', 10); powerIC(uNor, 14, 7, 10);
  // 74LS02: Kapı 1 (1Y=1, 1A=2, 1B=3) -> R ve Q̄ alır, Q üretir! Kapı 2 (2Y=4, 2A=5, 2B=6) -> S ve Q alır, Q̄ üretir!
  w('Y:B', icPin(uNor, 2)); // R -> 1A
  w(icPin(uNor, 4), icPin(uNor, 3)); // 2Y (Q̄) -> 1B
  w('Y:A', icPin(uNor, 6)); // S -> 2B
  w(icPin(uNor, 1), icPin(uNor, 5)); // 1Y (Q) -> 2A
  w(icPin(uNor, 1), 'Y:L0'); // Q -> L0
  w(icPin(uNor, 4), 'Y:L1'); // Q̄ -> L1
  const r = SinavGrader.evaluateQuestion('sr_mandal', snapState(), fullCorrectTable('sr_mandal'));
  assert.strictEqual(r.totalPts, 50, 'sr_mandal 50 tam puan almalı: ' + JSON.stringify(r));
  console.log('✓ sr_mandal (74LS02): 50 / 50 puan');
}

/* 4) Soru 3: sr_enable — 74LS00 NAND ile Enable girişli SR Mandal */
{
  resetTestBoard();
  const u = placeIC('ic7400', 10); powerIC(u, 14, 7, 10);
  // Kapı 1 (1,2->3): S̄ = NAND(S, EN); Kapı 2 (4,5->6): R̄ = NAND(R, EN)
  // Kapı 3 (9,10->8): Q = NAND(S̄, Q̄); Kapı 4 (12,13->11): Q̄ = NAND(R̄, Q)
  w('Y:A', icPin(u, 1)); w('Y:C', icPin(u, 2));
  w('Y:B', icPin(u, 4)); w('Y:C', icPin(u, 5));
  w(icPin(u, 3), icPin(u, 9));
  w(icPin(u, 11), icPin(u, 10));
  w(icPin(u, 6), icPin(u, 13));
  w(icPin(u, 8), icPin(u, 12));
  w(icPin(u, 8), 'Y:L0');
  w(icPin(u, 11), 'Y:L1');
  const r = SinavGrader.evaluateQuestion('sr_enable', snapState(), fullCorrectTable('sr_enable'));
  assert.strictEqual(r.totalPts, 50, 'sr_enable 50 tam puan almalı: ' + JSON.stringify(r));
  console.log('✓ sr_enable (74LS00): 50 / 50 puan');
}

/* 5) Soru 4: d_mandal — 74LS75 Seviye Tetiklemeli D Mandal */
{
  resetTestBoard();
  const u = placeIC('ic7475', 12); powerIC(u, 5, 12, 12);
  // Pin 2 = 1D, Pin 13 = 1-2C (EN), Pin 16 = 1Q, Pin 1 = 1Q̄
  w('Y:A', icPin(u, 2));
  w('Y:B', icPin(u, 13));
  w(icPin(u, 16), 'Y:L0');
  w(icPin(u, 1), 'Y:L1');
  const r = SinavGrader.evaluateQuestion('d_mandal', snapState(), fullCorrectTable('d_mandal'));
  assert.strictEqual(r.totalPts, 50, 'd_mandal 50 tam puan almalı: ' + JSON.stringify(r));
  console.log('✓ d_mandal (74LS75): 50 / 50 puan');
}

/* 6) Soru 5: jk_ff — 74LS76 Kenar Tetiklemeli JK FF */
{
  resetTestBoard();
  const u = placeIC('ic7476', 12); powerIC(u, 5, 13, 12);
  // FF1: 1CLK=1, ~1PRE=2, ~1CLR=3, 1J=4, 1K=16, 1Q=15, ~1Q=14
  w(icPin(u, 2), 'TP10'); w(icPin(u, 3), 'TP11');
  w('Y:A', icPin(u, 4));
  w('Y:B', icPin(u, 16));
  w('Y:PLSP', icPin(u, 1));
  w(icPin(u, 15), 'Y:L0');
  w(icPin(u, 14), 'Y:L1');
  const r = SinavGrader.evaluateQuestion('jk_ff', snapState(), fullCorrectTable('jk_ff'));
  assert.strictEqual(r.totalPts, 50, 'jk_ff 50 tam puan almalı: ' + JSON.stringify(r));
  console.log('✓ jk_ff (74LS76): 50 / 50 puan');
}

/* 7) Soru 6: jk_pre_clr — 74LS76 Preset & Clear Girişli JK FF */
{
  resetTestBoard();
  const u = placeIC('ic7476', 12); powerIC(u, 5, 13, 12);
  w('Y:A', icPin(u, 4));   // J
  w('Y:B', icPin(u, 16));  // K
  w('Y:C', icPin(u, 2));   // ~PRE
  w('Y:D', icPin(u, 3));   // ~CLR
  w('Y:PLSP', icPin(u, 1)); // CLK
  w(icPin(u, 15), 'Y:L0');
  w(icPin(u, 14), 'Y:L1');
  const r = SinavGrader.evaluateQuestion('jk_pre_clr', snapState(), fullCorrectTable('jk_pre_clr'));
  assert.strictEqual(r.totalPts, 50, 'jk_pre_clr 50 tam puan almalı: ' + JSON.stringify(r));
  console.log('✓ jk_pre_clr (74LS76): 50 / 50 puan');
}

/* 8) Soru 7 & 8: 3-bit ve 4-bit Asenkron Sayıcı (SADECE 74LS76, Ek kapısız!) */
function buildAsyncCounter(bits, addForbiddenGate = false) {
  resetTestBoard();
  const u1 = placeIC('ic7476', 10); powerIC(u1, 5, 13, 10);
  const u2 = placeIC('ic7476', 24); powerIC(u2, 5, 13, 24);
  if (addForbiddenGate) {
    const g = placeIC('ic7408', 40); powerIC(g, 14, 7, 40);
  }
  // FF0 (u1.1), FF1 (u1.2), FF2 (u2.1), FF3 (u2.2): J=K=~PRE=+5V
  [2, 4, 16, 7, 9, 12].forEach((p, i) => w(icPin(u1, p), [10 + i, 1]));
  [2, 4, 16, 7, 9, 12].forEach((p, i) => w(icPin(u2, p), [24 + i, 1]));
  // Ortak ~CLR = A
  w('Y:A', icPin(u1, 3));
  w(icPin(u1, 3), icPin(u1, 8));
  w(icPin(u1, 8), icPin(u2, 3));
  if (bits === 4) w(icPin(u2, 3), icPin(u2, 8));
  // Dalgalı saat: PLS+ -> FF0.CLK; FF0.Q(15) -> FF1.CLK(6); FF1.Q(11) -> FF2.CLK(1); FF2.Q(15) -> FF3.CLK(6)
  w('Y:PLSP', icPin(u1, 1));
  w(icPin(u1, 15), icPin(u1, 6));
  w(icPin(u1, 11), icPin(u2, 1));
  if (bits === 4) w(icPin(u2, 15), icPin(u2, 6));
  // LED çıkışları
  w(icPin(u1, 15), 'Y:L0');
  w(icPin(u1, 11), 'Y:L1');
  w(icPin(u2, 15), 'Y:L2');
  if (bits === 4) w(icPin(u2, 11), 'Y:L3');
}

{
  buildAsyncCounter(3, false);
  const r3 = SinavGrader.evaluateQuestion('sayici_3bit_asenkron', snapState(), fullCorrectTable('sayici_3bit_asenkron'));
  assert.strictEqual(r3.totalPts, 50, '3-bit asenkron 50 tam puan almalı: ' + JSON.stringify(r3));
  console.log('✓ sayici_3bit_asenkron (yalnızca 74LS76): 50 / 50 puan');

  // Ek kapı yasağı testi: tahtaya 74LS08 konursa tam puan ALMAMALI!
  buildAsyncCounter(3, true);
  const r3Bad = SinavGrader.evaluateQuestion('sayici_3bit_asenkron', snapState(), fullCorrectTable('sayici_3bit_asenkron'));
  assert(r3Bad.setup.items[0].ok === false && r3Bad.totalPts < 30, 'Asenkron sayıcıda yasak ek kapı yakalanmalıydı!');
  console.log(`✓ Asenkron sayıcıda ek kapı yasağı yakalandı (Puan 50 yerine ${r3Bad.totalPts}'e düştü)`);

  // Senkron sayıcı sorusuna gizlice asenkron sayıcı kurulursa yakalanmalı!
  buildAsyncCounter(3, false);
  const rFakeSync = SinavGrader.evaluateQuestion('sayici_3bit_senkron', snapState(), fullCorrectTable('sayici_3bit_senkron'));
  assert(rFakeSync.run.pts === 0, 'Senkron sayıcı sorusunda asenkron bağlantı çalıştırma puanı almamalı!');
  console.log(`✓ Senkron sayıcı sorusunda kopya asenkron devre yakalandı (Çalıştırma puanı: ${rFakeSync.run.pts}/20)`);

  buildAsyncCounter(4, false);
  const r4 = SinavGrader.evaluateQuestion('sayici_4bit_asenkron', snapState(), fullCorrectTable('sayici_4bit_asenkron'));
  assert.strictEqual(r4.totalPts, 50, '4-bit asenkron 50 tam puan almalı: ' + JSON.stringify(r4));
  console.log('✓ sayici_4bit_asenkron (yalnızca 74LS76): 50 / 50 puan');
}

/* 9) Soru 9 & 10: 3-bit ve 4-bit Senkron Sayıcı (74LS76 + 1× 74LS08) */
function buildSyncCounter(bits) {
  resetTestBoard();
  const u1 = placeIC('ic7476', 8);  powerIC(u1, 5, 13, 8);
  const u2 = placeIC('ic7476', 22); powerIC(u2, 5, 13, 22);
  const g  = placeIC('ic7408', 38); powerIC(g, 14, 7, 38);

  // ~PRE=+5V
  [2, 7].forEach((p, i) => w(icPin(u1, p), [8 + i, 1]));
  [2, 7].forEach((p, i) => w(icPin(u2, p), [22 + i, 1]));
  // FF0: J0=K0=1
  w(icPin(u1, 4), [12, 1]); w(icPin(u1, 16), [13, 1]);
  // FF1: J1=K1=Q0 (u1 pin 15)
  w(icPin(u1, 15), icPin(u1, 9));
  w(icPin(u1, 9), icPin(u1, 12));
  // AND1: Q0 · Q1 -> FF2 J2, K2 (u2 pin 4, 16)
  w(icPin(u1, 15), icPin(g, 1));
  w(icPin(u1, 11), icPin(g, 2));
  w(icPin(g, 3), icPin(u2, 4));
  w(icPin(u2, 4), icPin(u2, 16));
  if (bits === 4) {
    // AND2: (Q0·Q1) · Q2 -> FF3 J3, K3 (u2 pin 9, 12)
    w(icPin(g, 3), icPin(g, 4));
    w(icPin(u2, 15), icPin(g, 5));
    w(icPin(g, 6), icPin(u2, 9));
    w(icPin(u2, 9), icPin(u2, 12));
  }
  // Ortak CLK (hepsi aynı düğümde — ayrıca öğrenci OSC'ye bağlasa bile çalışıyor mu test edelim!)
  w('Y:CLK', icPin(u1, 1));
  w(icPin(u1, 1), icPin(u1, 6));
  w(icPin(u1, 6), icPin(u2, 1));
  if (bits === 4) w(icPin(u2, 1), icPin(u2, 6));
  // Ortak ~CLR = A
  w('Y:A', icPin(u1, 3));
  w(icPin(u1, 3), icPin(u1, 8));
  w(icPin(u1, 8), icPin(u2, 3));
  if (bits === 4) w(icPin(u2, 3), icPin(u2, 8));
  // LED çıkışları
  w(icPin(u1, 15), 'Y:L0');
  w(icPin(u1, 11), 'Y:L1');
  w(icPin(u2, 15), 'Y:L2');
  if (bits === 4) w(icPin(u2, 11), 'Y:L3');
}

{
  buildSyncCounter(3);
  const r3 = SinavGrader.evaluateQuestion('sayici_3bit_senkron', snapState(), fullCorrectTable('sayici_3bit_senkron'));
  assert.strictEqual(r3.totalPts, 50, '3-bit senkron 50 tam puan almalı: ' + JSON.stringify(r3));
  console.log('✓ sayici_3bit_senkron (74LS76 + 74LS08, OSC yönlendirmesi dahil): 50 / 50 puan');

  buildSyncCounter(4);
  const r4 = SinavGrader.evaluateQuestion('sayici_4bit_senkron', snapState(), fullCorrectTable('sayici_4bit_senkron'));
  assert.strictEqual(r4.totalPts, 50, '4-bit senkron 50 tam puan almalı: ' + JSON.stringify(r4));
  console.log('✓ sayici_4bit_senkron (74LS76 + 74LS08): 50 / 50 puan');
}

/* 10) Sahte / Eksik Devre Regresyon Testleri (Tek kapı veya boş LED ile bedava çalışma puanı alınmamalı!) */
{
  // a) sr_enable: sadece 1 NAND kapısı (A, B, L0 bağlı; C ve L1 boşta) -> run.pts === 0!
  resetTestBoard();
  const u = placeIC('ic7400', 22); powerIC(u, 14, 7, 22);
  w('Y:A', icPin(u, 1));
  w('Y:B', icPin(u, 2));
  w(icPin(u, 3), 'Y:L0');
  const rFakeSr = SinavGrader.evaluateQuestion('sr_enable', snapState(), {});
  assert.strictEqual(rFakeSr.run.pts, 0, 'Tek NAND kapısı sr_enable çalışma puanı 0 olmalı: ' + JSON.stringify(rFakeSr.run));
  console.log('✓ Sahte tek-kapı sr_enable engellendi (Çalıştırma puanı: 0/20)');

  // b) sr_enable: tüm soketler bağlı ama sadece tek NAND (sabit/kombinasyonel, Reset Q=0,Q̄=1 yok) -> Saklama/Kilitleme 0!
  w('Y:C', icPin(u, 4));
  w(icPin(u, 6), 'Y:L1');
  const rFakeSr2 = SinavGrader.evaluateQuestion('sr_enable', snapState(), {});
  assert.strictEqual(rFakeSr2.run.items[1].pts, 0, 'Reset çalışmadan Saklama puanı 0 olmalı');
  assert.strictEqual(rFakeSr2.run.items[2].pts, 0, 'Reset çalışmadan Enable=0 kilitleme puanı 0 olmalı');
  console.log('✓ Sahte sabit-çıkış sr_enable Saklama/Kilitleme engellendi');

  // c) sayici_3bit_asenkron: sadece besleme var, LED/CLK yok -> run.pts === 0 (bedava sıfırlama puanı yok!)
  resetTestBoard();
  const c1 = placeIC('ic7476', 10); powerIC(c1, 5, 13, 10);
  const c2 = placeIC('ic7476', 24); powerIC(c2, 5, 13, 24);
  const rFakeCnt = SinavGrader.evaluateQuestion('sayici_3bit_asenkron', snapState(), {});
  assert.strictEqual(rFakeCnt.run.pts, 0, 'Boş sayıcı sıfırlama dahil 0 çalışma puanı almalı: ' + JSON.stringify(rFakeCnt.run));
  console.log('✓ Boş sayıcı sahte sıfırlama puanı engellendi (Çalıştırma puanı: 0/20)');

  // d) kapilar: L0 bağlanmadan bedava F=0 puanı alınmamalı
  resetTestBoard();
  const g = placeIC('ic7408', 12); powerIC(g, 14, 7, 12);
  const rFakeGate = SinavGrader.evaluateQuestion('kapilar', snapState(), {});
  assert.strictEqual(rFakeGate.run.pts, 0, 'Bağlantısız kapı 0 çalışma puanı almalı: ' + JSON.stringify(rFakeGate.run));
  console.log('✓ Bağlantısız kapı sahte 0-çıkış puanı engellendi (Çalıştırma puanı: 0/20)');
}

console.log('\nTÜM SINAV SORULARI VE RUBRİK KONTROLLERİ BAŞARIYLA GEÇTİ!');

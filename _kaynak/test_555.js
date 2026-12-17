/* NE555 ≈1 Hz LED devresi ve arıza senaryoları çözücü doğrulama testi */
const S = require('./sim_solver.js');
const assert = require('assert');

function run555({ C1 = 10e-6, R1 = 10000, R2 = 68000, R3 = 470, rstGnd = false, openP6 = false, revLed = false, tmax = 4.0 }) {
  // Düğümler: 0=GND, 1=VCC(+5V), 2=TRIG/C1+, 3=OUT, 4=RESET, 5=CTRL, 6=THRES, 7=DISCH, 8=LED_A, 9=LED_M
  const sim = new S.Sim();
  const st5 = {}, stC1 = {}, stC2 = {}, stC3 = {}, stLed = {}, stDc = {};
  const nThres = openP6 ? 6 : 2;
  const nRst = rstGnd ? 0 : 1;
  const els = [
    S.Vlim(1, 0, () => 5, 0.05, 0.5, stDc),
    S.Timer555([0, 2, 3, nRst, 5, nThres, 7, 1], true, true, st5),
    S.R(1, 7, R1),
    S.R(7, 2, R2),
    S.Cap(2, 0, C1, stC1),
    S.Cap(5, 0, 10e-9, stC2),
    S.Cap(1, 0, 100e-9, stC3),
    S.R(3, 8, R3),
    S.R(8, 9, 8),
    revLed ? S.Diode(0, 9, S.P.led('red'), stLed) : S.Diode(9, 0, S.P.led('red'), stLed),
  ];
  if (openP6) els.push(S.R(6, 0, 1e9));
  const dt = 5e-5;
  sim.setup(10, els, dt);

  let prevQ = 0, rises = [], falls = [];
  let vcMin = 1e9, vcMax = -1e9, v3Hi = 0, ledMaxI = 0;
  const steps = Math.round(tmax / dt);
  for (let k = 0; k < steps; k++) {
    sim.step();
    const q = st5.q ? 1 : 0;
    if (k > 0) {
      if (!prevQ && q) rises.push(sim.t);
      if (prevQ && !q) falls.push(sim.t);
    }
    prevQ = q;
    if (sim.t > tmax * 0.45) {
      const vc = sim.x[2];
      if (vc < vcMin) vcMin = vc;
      if (vc > vcMax) vcMax = vc;
      if (q && sim.x[3] > v3Hi) v3Hi = sim.x[3];
    }
    if ((stLed.i || 0) > ledMaxI) ledMaxI = stLed.i || 0;
  }
  const period = rises.length >= 3 ? (rises[rises.length - 1] - rises[1]) / (rises.length - 2) : null;
  const tHigh = (rises.length >= 2 && falls.length >= 2) ? (falls.find(f => f > rises[1]) - rises[1]) : null;
  return { period, tHigh, vcMin, vcMax, v3Hi, ledMaxI, vcEnd: sim.x[2], v3End: sim.x[3], fails: sim.fails };
}

const r10 = run555({ C1: 10e-6, tmax: 4.0 });
assert(r10.fails === 0, 'Newton yakınsama hatası yok');
assert(Math.abs(r10.period - 1.012) < 0.04, `10 µF periyot hatalı: ${r10.period}`);
assert(Math.abs(r10.tHigh - 0.541) < 0.03, `10 µF t_HIGH hatalı: ${r10.tHigh}`);
assert(r10.vcMin > 1.60 && r10.vcMin < 1.74, `C1 alt eşik hatalı: ${r10.vcMin}`);
assert(r10.vcMax > 3.26 && r10.vcMax < 3.40, `C1 üst eşik hatalı: ${r10.vcMax}`);
assert(r10.v3Hi > 3.45 && r10.v3Hi < 3.75, `Pin 3 HIGH gerilimi hatalı: ${r10.v3Hi}`);
assert(r10.ledMaxI > 0.003 && r10.ledMaxI < 0.005, `LED akımı hatalı: ${r10.ledMaxI}`);
console.log(`✓ C1=10 µF: T = ${r10.period.toFixed(3)} s (t_H=${r10.tHigh.toFixed(3)} s), Vc = ${r10.vcMin.toFixed(2)}..${r10.vcMax.toFixed(2)} V, V3_HI = ${r10.v3Hi.toFixed(2)} V, I_LED = ${(r10.ledMaxI*1e3).toFixed(2)} mA`);

const r22 = run555({ C1: 22e-6, tmax: 8.0 });
assert(Math.abs(r22.period - 2.226) < 0.08, `22 µF periyot hatalı: ${r22.period}`);
console.log(`✓ C1=22 µF: T = ${r22.period.toFixed(3)} s (beklenen ≈2.226 s)`);

const f1 = run555({ rstGnd: true, tmax: 1.5 });
assert(f1.v3End < 0.3 && f1.ledMaxI < 1e-5, 'Arıza 1 (RESET=0V): çıkış LOW ve LED sönük olmalı');
console.log(`✓ Arıza 1 (Pin 4 RESET = 0 V): Pin 3 = ${f1.v3End.toFixed(2)} V, LED sönük`);

const f2 = run555({ openP6: true, tmax: 3.5 });
assert(f2.vcEnd > 4.7 && f2.v3End > 3.4, `Arıza 2 (Pin 6 kopuk): C1 ≈5 V dolmalı (${f2.vcEnd}) ve LED sürekli yanık kalmalı`);
console.log(`✓ Arıza 2 (Pin 6 kopuk): C1 = ${f2.vcEnd.toFixed(2)} V çakılı, Pin 3 = ${f2.v3End.toFixed(2)} V sürekli HIGH`);

const f3 = run555({ revLed: true, tmax: 3.5 });
assert(Math.abs(f3.period - 1.012) < 0.05 && f3.ledMaxI < 1e-6, 'Arıza 3 (Ters LED): osilatör çalışmalı ama LED akımı 0 olmalı');
console.log(`✓ Arıza 3 (Ters LED): osilatör T = ${f3.period.toFixed(3)} s çalışıyor, LED akımı = 0 mA`);
console.log('tüm NE555 testleri geçti');

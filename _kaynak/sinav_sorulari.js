/* ================= Sayısal Tasarım Uygulama Sınavı: Soru Bankası ve Otomatik Puanlayıcı ================= */
/*
  Bu dosya hem öğrenci sınav sayfasında (soru metni + boş doğruluk tablosu + teslim anında gizli puanlama)
  hem de hoca inceleme sayfasında (ayrıntılı rubrik raporu + canlı yeniden test) kullanılır.
  Öğrenci arayüzü puanlama sonuçlarını ASLA ekranda göstermez; yalnızca sunucuya (Google Sheets) gönderir.
*/

const SINAV_AYARLARI = {
  baslik: 'Sayısal Tasarım · Breadboard Uygulama Sınavı',
  sureDakika: 40,
  sebKontrol: true, // Yalnızca Safe Exam Browser (SEB) kabul edilir; normal tarayıcıdan giriş engellenir
  otomatikTelafiDk: 10, // elektrik kesintisi, PC kapanması, donma gibi durumlarda en fazla bu kadar süre otomatik geri verilir
  /* Gözetmen PIN'i ve sınav giriş şifresi burada açık yazılmaz: build_sinav.py derleme sırasında SHA-256 özetlerini gömer */
  gozetmenPinTuz: 'sayisal-sinav-2026|',
  gozetmenPinHash: '',
  girisSifreTuz: 'sayisal-giris-2026|',
  girisSifreHash: '',
  /* Google Apps Script Web App URL'si (sinav/KURULUM_KILAVUZU.md adım 1'de oluşturup buraya yapıştırın) */
  scriptUrl: 'https://script.google.com/macros/s/AKfycbztOCkfX3VhW1AogKGqZw8WLMbKQt9n-9-ty7aVJ_F9_yq6xWYpjggTfFurwHFCyCGq/exec',
  /* Gruplara göre aktif 2 soru (her biri 50 puan, toplam 100 puan). Aşağıdaki SORU_BANKASI anahtarlarından seçilir. */
  gruplar: {
    A: ['sr_enable', 'sayici_3bit_asenkron'],
    B: ['jk_pre_clr', 'sayici_3bit_senkron']
  }
};

/* Doğruluk tablosu hücre seçenekleri */
const TT_OPTS = {
  bit: ['Seç…', '0', '1'],
  latch: ['Seç…', '0', '1', 'Değişiklik yok', 'Toggle', 'Yasak / Belirsiz'],
  ff: ['Seç…', '0', '1', 'Değişiklik yok', 'Toggle', 'Yasak / Belirsiz']
};

/* ---------- Sınav Soruları İçin Kopyasız Mantık Devre Şemaları (SVG) ---------- */
const EX_SCHEM = (() => {
  const svg = (w, h, b) => `<svg viewBox="0 0 ${w} ${h}" class="schem" xmlns="http://www.w3.org/2000/svg" role="img">${b}</svg>`;
  const w = (...p) => { let d = `M${p[0]} ${p[1]}`; for (let i = 2; i < p.length; i += 2) d += `L${p[i]} ${p[i + 1]}`; return `<path d="${d}" class="sw"/>`; };
  const dot = (x, y) => `<circle cx="${x}" cy="${y}" r="2.6" class="sd"/>`;
  const t = (x, y, s, a = 'start', c = 'st') => `<text x="${x}" y="${y}" text-anchor="${a}" class="${c}">${s}</text>`;
  const gAnd = (x, y, nand) => `<path d="M${x - 42} ${y - 8}H${x - 30}M${x - 42} ${y + 8}H${x - 30}${nand ? '' : `M${x - 6} ${y}H${x}`}" class="sw"/><path d="M${x - 30} ${y - 12}H${x - 18}A12 12 0 0 1 ${x - 18} ${y + 12}H${x - 30}Z" class="sc"/>` + (nand ? `<circle cx="${x - 3}" cy="${y}" r="3" class="sc"/>` : '');
  const gOr = (x, y, nor) => `<path d="M${x - 42} ${y - 8}H${x - 28}M${x - 42} ${y + 8}H${x - 28}${nor ? '' : `M${x - 6} ${y}H${x}`}" class="sw"/><path d="M${x - 32} ${y - 12}Q${x - 18} ${y - 12} ${x - 6} ${y}Q${x - 18} ${y + 12} ${x - 32} ${y + 12}Q${x - 24} ${y} ${x - 32} ${y - 12}Z" class="sc"/>` + (nor ? `<circle cx="${x - 3}" cy="${y}" r="3" class="sc"/>` : '');
  const gNot = (x, y) => `<path d="M${x - 34} ${y}H${x - 24}" class="sw"/><path d="M${x - 24} ${y - 10}L${x - 6} ${y}L${x - 24} ${y + 10}Z" class="sc"/><circle cx="${x - 3}" cy="${y}" r="3" class="sc"/>`;
  const ff = (x, y, l, pc) => `<rect x="${x}" y="${y}" width="58" height="76" rx="4" class="sc" style="fill:#f5f3ff"/>` +
    t(x + 5, y + 18, 'J', 'start', 'sv') + t(x + 5, y + 66, 'K', 'start', 'sv') + t(x + 53, y + 18, 'Q', 'end', 'sv') + t(x + 53, y + 66, 'Q̄', 'end', 'sv') +
    `<path d="M${x} ${y + 32}l8 6-8 6" class="sw sa"/><circle cx="${x - 3.4}" cy="${y + 38}" r="3.2" class="sc"/>` +
    t(x + 29, y + 43, l, 'middle', 'sp') +
    (pc ? `<circle cx="${x + 29}" cy="${y - 3.4}" r="3.2" class="sc"/>` + t(x + 29, y + 11, 'PRE', 'middle', 'sv') : '') +
    `<circle cx="${x + 29}" cy="${y + 79.4}" r="3.2" class="sc"/>` + t(x + 29, y + 72, 'CLR', 'middle', 'sv');

  const asyncCnt = n => {
    const W = 54 + n * 102;
    let s = w(26, 20, W, 20) + t(26, 14, '+5 V (J = K = 1)', 'start', 'sv') + w(10, 86, 48, 86) + t(8, 80, 'OSC (CLK)', 'start', 'sp');
    for (let i = 0; i < n; i++) {
      const x = 54 + i * 102, y = 48;
      s += ff(x, y, 'FF' + i, false) + w(x, 62, x - 12, 62, x - 12, 110, x, 110) + w(x - 12, 62, x - 12, 20) + dot(x - 12, 20);
      s += t(x + 62, y + 10, 'Q' + i + ' (L' + i + ')', 'start', 'sv');
      if (i < n - 1) s += w(x + 58, 62, x + 76, 62, x + 76, 86, x + 95, 86);
      s += w(x + 29, 130, x + 29, 144);
    }
    s += w(83, 144, 54 + (n - 1) * 102 + 29, 144) + t(60, 158, '~CLR (A)', 'start', 'sp');
    return svg(W + 46, 168, s);
  };
  const syncCnt = n => {
    const W = 56 + n * 116;
    let s = w(10, 156, W, 156) + t(10, 150, 'OSC (Ortak CLK)', 'start', 'sp');
    for (let i = 0; i < n; i++) {
      const x = 58 + i * 116, y = 52;
      s += ff(x, y, 'FF' + i, false) + w(x, 66, x - 12, 66, x - 12, 114, x, 114) + w(x - 7, 90, x - 22, 90, x - 22, 156) + dot(x - 22, 156);
      s += t(x + 62, y + 12, 'Q' + i + ' (L' + i + ')', 'start', 'sv');
      if (i === 0) s += w(x - 12, 66, x - 12, 34) + t(x - 12, 28, '+5 V', 'middle', 'sv');
      else if (i === 1) s += w(x - 12, 66, x - 12, 34) + t(x - 12, 28, 'Q0', 'middle', 'sv');
      else s += w(x - 12, 66, x - 12, 26) + gAnd(x - 12, 26, 0) + t(x - 58, 22, i === 2 ? 'Q0' : 'Q0·Q1', 'end', 'sv') + t(x - 58, 38, 'Q' + (i - 1), 'end', 'sv');
    }
    return svg(W + 46, 168, s);
  };

  return {
    kapilar: svg(400, 178,
      gAnd(218, 34, 0) + gOr(218, 90, 0) + gNot(218, 146) +
      w(58, 26, 176, 26) + w(58, 42, 176, 42) +
      w(104, 26, 104, 82, 176, 82) + w(124, 42, 124, 98, 176, 98) +
      w(104, 82, 104, 146, 184, 146) + dot(104, 26) + dot(124, 42) + dot(104, 82) +
      w(218, 34, 304, 34) + w(218, 90, 304, 90) + w(218, 146, 304, 146) +
      t(50, 30, 'A', 'end', 'sp') + t(50, 46, 'B', 'end', 'sp') +
      t(312, 38, 'L0 (AND)', 'start', 'sp') + t(312, 94, 'L1 (OR)', 'start', 'sp') + t(312, 150, 'L2 (NOT A)', 'start', 'sp') +
      t(196, 16, '74LS08', 'middle', 'sv') + t(196, 72, '74LS32', 'middle', 'sv') + t(202, 130, '74LS04', 'middle', 'sv')),
    sr_mandal: svg(400, 172,
      gOr(218, 46, 1) + gOr(218, 126, 1) +
      w(176, 38, 62, 38) + w(176, 134, 62, 134) +
      w(218, 46, 308, 46) + w(218, 126, 308, 126) +
      w(258, 46, 258, 78, 150, 96, 150, 118, 176, 118) + w(258, 126, 258, 102, 150, 78, 150, 54, 176, 54) +
      dot(258, 46) + dot(258, 126) +
      t(54, 42, 'R (B)', 'end', 'sp') + t(54, 138, 'S (A)', 'end', 'sp') + t(314, 50, 'Q (L0)', 'start', 'sp') + t(314, 130, 'Q̄ (L1)', 'start', 'sp') +
      t(196, 24, '74LS02 NOR 1', 'middle', 'sv') + t(196, 158, '74LS02 NOR 2', 'middle', 'sv')),
    sr_enable: svg(430, 172,
      gAnd(156, 46, 1) + gAnd(156, 126, 1) + gAnd(286, 46, 1) + gAnd(286, 126, 1) +
      w(54, 38, 114, 38) + w(54, 134, 114, 134) +
      w(54, 86, 94, 86) + w(94, 54, 94, 118) + w(94, 54, 114, 54) + w(94, 118, 114, 118) + dot(94, 86) +
      w(156, 46, 244, 38) + w(156, 126, 244, 134) +
      w(286, 46, 362, 46) + w(286, 126, 362, 126) +
      w(318, 46, 318, 76, 218, 96, 218, 118, 244, 118) + w(318, 126, 318, 102, 218, 76, 218, 54, 244, 54) +
      dot(318, 46) + dot(318, 126) +
      t(48, 42, 'S (A)', 'end', 'sp') + t(48, 90, 'EN (C)', 'end', 'sp') + t(48, 138, 'R (B)', 'end', 'sp') +
      t(368, 50, 'Q (L0)', 'start', 'sp') + t(368, 130, 'Q̄ (L1)', 'start', 'sp') +
      t(220, 162, '74LS00 (4× NAND)', 'middle', 'sv')),
    d_mandal: svg(380, 146,
      `<rect x="136" y="28" width="108" height="84" rx="5" class="sc" style="fill:#ecfeff"/>` +
      t(190, 66, '74LS75', 'middle', 'sp') + t(190, 82, 'D Mandal', 'middle', 'sv') +
      w(62, 48, 136, 48) + w(62, 92, 136, 92) + w(244, 48, 316, 48) + w(244, 92, 316, 92) +
      t(144, 52, 'D', 'start', 'sv') + t(144, 96, 'C (EN)', 'start', 'sv') + t(236, 52, 'Q', 'end', 'sv') + t(236, 96, 'Q̄', 'end', 'sv') +
      t(54, 52, 'D (A)', 'end', 'sp') + t(54, 96, 'EN (B)', 'end', 'sp') +
      t(322, 52, 'Q (L0)', 'start', 'sp') + t(322, 96, 'Q̄ (L1)', 'start', 'sp')),
    jk_ff: svg(390, 168,
      ff(166, 44, '74LS76', true) +
      w(80, 62, 166, 62) + w(80, 82, 159, 82) + w(80, 110, 166, 110) +
      w(224, 62, 304, 62) + w(224, 110, 304, 110) +
      w(195, 37, 195, 20) + w(195, 127, 195, 146) +
      t(72, 66, 'J (A)', 'end', 'sp') + t(72, 86, 'PULSE (↓)', 'end', 'sp') + t(72, 114, 'K (B)', 'end', 'sp') +
      t(310, 66, 'Q (L0)', 'start', 'sp') + t(310, 114, 'Q̄ (L1)', 'start', 'sp') +
      t(195, 14, '~PRE → +5 V', 'middle', 'sv') + t(195, 160, '~CLR → +5 V', 'middle', 'sv')),
    jk_pre_clr: svg(390, 168,
      ff(166, 44, '74LS76', true) +
      w(80, 62, 166, 62) + w(80, 82, 159, 82) + w(80, 110, 166, 110) +
      w(224, 62, 304, 62) + w(224, 110, 304, 110) +
      w(195, 37, 195, 20) + w(195, 127, 195, 146) +
      t(72, 66, 'J (A)', 'end', 'sp') + t(72, 86, 'PULSE (↓)', 'end', 'sp') + t(72, 114, 'K (B)', 'end', 'sp') +
      t(310, 66, 'Q (L0)', 'start', 'sp') + t(310, 114, 'Q̄ (L1)', 'start', 'sp') +
      t(195, 14, '~PRE (C)', 'middle', 'sp') + t(195, 160, '~CLR (D)', 'middle', 'sp')),
    sayici_3bit_asenkron: asyncCnt(3),
    sayici_4bit_asenkron: asyncCnt(4),
    sayici_3bit_senkron: syncCnt(3),
    sayici_4bit_senkron: syncCnt(4)
  };
})();

/* ---------- Simülasyon Test Yardımcıları ---------- */
const SinavGrader = (() => {
  /* Y-0016 durumunu kaydet / geri yükle ve kontrollü adım koştur */
  function snapshotY16() {
    return { show: Y16.show, on: Y16.on, sw: Y16.sw.slice(), freq: Y16.freq, pulse: Y16.pulse };
  }
  function restoreY16(s) {
    Y16.show = s.show; Y16.on = s.on;
    for (let i = 0; i < 8; i++) Y16.sw[i] = s.sw[i];
    Y16.freq = s.freq; Y16.pulse = s.pulse;
    needBuild = true; build(); settle(30);
  }

  function settle(steps = 36) {
    if (needBuild) build();
    for (let k = 0; k < steps; k++) sim.step();
  }

  function setSw(map) {
    Object.entries(map).forEach(([ch, val]) => {
      const idx = 'ABCDEFGH'.indexOf(ch);
      if (idx >= 0) Y16.sw[idx] = val ? 1 : 0;
    });
    settle(36);
  }

  /* Öğrenci saati OSC'ye (Y:CLK) bağladıysa test sırasında geçici olarak PLS+'a (Y:PLSP) yönlendir ki tek-adım darbe çalışsın */
  function redirectOscToPulse() {
    const changed = [];
    ELS.forEach(e => {
      if (e.type === 'wire' && e.pins) {
        e.pins.forEach(p => {
          if (p.h && p.h[0] === 'Y' && p.h[1] === 'CLK') {
            p.h = ['Y', 'PLSP'];
            changed.push(p);
          }
        });
      }
    });
    if (changed.length) { needBuild = true; build(); }
    return () => {
      changed.forEach(p => { p.h = ['Y', 'CLK']; });
      needBuild = true; build();
    };
  }

  /* Tam bir saat darbesi: 0 -> 1 (yükselen) -> 0 (düşen) */
  function clockPulse() {
    Y16.pulse = 0; settle(24);
    Y16.pulse = 1; settle(32);
    Y16.pulse = 0; settle(36);
  }

  function readLed(k) {
    const n = MODEL.y16L && MODEL.y16L[k];
    return (n !== undefined && n < sim.x.length && sim.x[n] >= 2.0) ? 1 : 0;
  }

  function readNumber(nbits) {
    let v = 0;
    for (let b = 0; b < nbits; b++) v |= (readLed(b) << b);
    return v;
  }

  /* Breadboard üzerindeki entegre ve bağlantı denetimi */
  function inspectBoard(opts) {
    needBuild = true; build(); settle(30);
    const ics = ELS.filter(e => e.type.startsWith('ic') && e.type !== 'dip4' && e.type !== 'seg7');
    const wires = ELS.filter(e => e.type === 'wire');
    const counts = {};
    ics.forEach(e => { counts[e.type] = (counts[e.type] || 0) + 1; });

    const allowed = opts.allowedICs || [];
    const forbidden = ics.filter(e => !allowed.includes(e.type));
    const hasRequired = (opts.requiredICs || []).every(([t, minC]) => (counts[t] || 0) >= minC);
    const maxOk = (opts.maxICs || []).every(([t, maxC]) => (counts[t] || 0) <= maxC);

    const poweredICs = MODEL.ics.filter(m => allowed.includes(m.el.type) && m.st && m.st.powered);
    const allAllowedPowered = ics.length > 0 && ics.every(e => {
      const m = MODEL.ics.find(x => x.el === e);
      return m && m.st && m.st.powered && !e.burnt;
    });

    const hasShort = !!(Y16.st && Y16.st.mode === 'cc');

    /* İstenen Y-0016 soketlerine kablo takılı mı? */
    const yConnected = new Set();
    wires.forEach(w => {
      (w.pins || []).forEach(p => {
        if (p.h && p.h[0] === 'Y') yConnected.add(p.h[1]);
      });
    });

    const reqSockets = opts.sockets || [];
    let sockHits = 0;
    reqSockets.forEach(s => {
      if (Array.isArray(s)) { if (s.some(x => yConnected.has(x))) sockHits++; }
      else if (yConnected.has(s)) sockHits++;
    });

    return {
      ics, wires, counts, forbidden, hasRequired, maxOk,
      poweredCount: poweredICs.length, allAllowedPowered,
      hasShort, yConnected, sockHits, sockTotal: reqSockets.length
    };
  }

  /* Senkron sayıcıda en az N adet JK flip-flop aynı saat düğümüne (ortak CLK) bağlı mı? */
  function checkCommonClock(minFFs) {
    needBuild = true; build();
    const clkNodes = [];
    MODEL.ics.filter(m => m.el.type === 'ic7476').forEach(m => {
      // 74LS76: Pin 1 = 1CLK, Pin 6 = 2CLK; Pin 15 = 1Q, Pin 11 = 2Q
      [1, 6].forEach(clkPin => {
        const nd = m.pinNets && m.pinNets[clkPin];
        // Düğüm 0 veya tek başına boş düğüm değilse kaydet
        if (nd !== undefined && nd !== null) clkNodes.push(nd);
      });
    });
    const freq = {};
    let best = 0;
    clkNodes.forEach(n => { freq[n] = (freq[n] || 0) + 1; if (freq[n] > best) best = freq[n]; });
    return best >= minFFs;
  }

  /* Doğruluk tablosu cevaplarını puanla */
  function gradeTruthTable(q, answers, maxPts) {
    const rows = q.table.rows;
    let totalCells = 0, correctCells = 0;
    const details = [];
    rows.forEach((r, ri) => {
      let rowOk = true;
      r.ans.forEach((exp, ci) => {
        totalCells++;
        const key = `${ri}_${ci}`;
        const given = (answers && answers[key]) ? String(answers[key]).trim() : '';
        const ok = normalizeTT(given) === normalizeTT(exp);
        if (ok) correctCells++; else rowOk = false;
      });
      details.push({ label: r.desc || `Satır ${ri + 1}`, ok: rowOk });
    });
    const pts = totalCells ? Math.round((correctCells / totalCells) * maxPts * 10) / 10 : 0;
    return {
      pts, maxPts, correctCells, totalCells,
      summary: `Doğruluk tablosu: ${correctCells}/${totalCells} hücre doğru (${pts}/${maxPts} p)`,
      details
    };
  }

  function normalizeTT(s) {
    if (!s || s === 'Seç…') return '';
    const t = s.toLocaleLowerCase('tr');
    if (t === '0') return '0';
    if (t === '1') return '1';
    if (t.includes('değişiklik yok') || t.includes('degisiklik yok') || t.includes('sakla') || (t.includes('q₀') && !t.includes('′') && !t.includes("'"))) return 'hold';
    if (t.includes('toggle') || t.includes('ters') || t.includes('q₀′') || t.includes("q0'")) return 'toggle';
    if (t.includes('yasak') || t.includes('belirsiz') || t.includes('tanımsız')) return 'invalid';
    return t;
  }

  /* Tek bir soruyu tam rubrikle değerlendir */
  function evaluateQuestion(qId, snapStr, ttAnswers) {
    const q = SORU_BANKASI[qId];
    if (!q) return null;
    const prevSnap = snapState();
    const prevY16 = snapshotY16();
    let result;
    try {
      if (snapStr) applySnap(snapStr); else clearBoard();
      Y16.show = true; Y16.on = true; Y16.pulse = 0; Y16.sw.fill(0);
      ELS.forEach(e => { e.st = {}; e.burnt = false; });
      Y16.st = {};
      needBuild = true; build(); settle(40);

      // 1. Doğruluk tablosu puanı (15p)
      const ttRes = gradeTruthTable(q, ttAnswers || {}, q.rubric.tablePts);

      // 2. Kurulum + Çalıştırma testleri
      const simRes = q.evaluate({
        setSw, clockPulse, readLed, readNumber, settle,
        inspectBoard, checkCommonClock, redirectOscToPulse
      });

      const totalPts = Math.round((ttRes.pts + simRes.setupPts + simRes.runPts) * 10) / 10;
      result = {
        qId,
        title: q.title,
        maxPts: q.maxPts,
        totalPts,
        table: ttRes,
        setup: {
          pts: simRes.setupPts,
          maxPts: q.rubric.setupPts,
          items: simRes.setupItems
        },
        run: {
          pts: simRes.runPts,
          maxPts: q.rubric.runPts,
          items: simRes.runItems
        }
      };
    } catch (err) {
      result = {
        qId, title: q.title, maxPts: q.maxPts, totalPts: 0,
        error: String(err && err.message || err),
        table: { pts: 0, maxPts: q.rubric.tablePts, summary: 'Hata', details: [] },
        setup: { pts: 0, maxPts: q.rubric.setupPts, items: [{ name: 'Değerlendirme hatası: ' + err, pts: 0, max: q.rubric.setupPts, ok: false }] },
        run: { pts: 0, maxPts: q.rubric.runPts, items: [] }
      };
    } finally {
      try { applySnap(prevSnap); } catch (e) {}
      try { restoreY16(prevY16); } catch (e) {}
    }
    return result;
  }

  return { evaluateQuestion, gradeTruthTable };
})();

/* ================= 10 Konuluk Tam Soru Bankası (Her soru 50 Puan) ================= */
const SORU_BANKASI = {

  /* 1. TEMEL LOJİK KAPILAR */
  kapilar: {
    id: 'kapilar',
    topic: 'Lojik Kapılar',
    title: 'Lojik Kapılarla Fonksiyon Kurulumu: F = (A · B) + C′',
    maxPts: 50,
    rubric: { tablePts: 16, setupPts: 14, runPts: 20 },
    desc: `Temel TTL kapı entegrelerini (<code>74LS08</code> AND, <code>74LS32</code> OR, <code>74LS04</code> NOT veya <code>74LS00</code> NAND) kullanarak <b>F = (A · B) + C′</b> lojik fonksiyonunu breadboard üzerinde kurunuz ve yanındaki doğruluk tablosunu doldurunuz.`,
    pins: [
      ['+5V ve GND', 'Entegrelerin VCC (Pin 14) ve GND (Pin 7) besleme uçlarına'],
      ['Anahtar A', 'A girişi'],
      ['Anahtar B', 'B girişi'],
      ['Anahtar C', 'C girişi'],
      ['LED L0', 'F çıkışı']
    ],
    rules: [
      'Entegrelerin VCC (+5V) ve GND bağlantılarını Y-0016 Mini panelinden yapınız.',
      'Doğruluk tablosundaki 8 satırın tamamını doldurunuz.'
    ],
    table: {
      title: 'Doğruluk Tablosu (16 Puan)',
      type: 'bit',
      headers: ['A', 'B', 'C', 'F = (A·B) + C′'],
      rows: [
        { ins: ['0', '0', '0'], ans: ['1'], desc: 'A=0, B=0, C=0' },
        { ins: ['0', '0', '1'], ans: ['0'], desc: 'A=0, B=0, C=1' },
        { ins: ['0', '1', '0'], ans: ['1'], desc: 'A=0, B=1, C=0' },
        { ins: ['0', '1', '1'], ans: ['0'], desc: 'A=0, B=1, C=1' },
        { ins: ['1', '0', '0'], ans: ['1'], desc: 'A=1, B=0, C=0' },
        { ins: ['1', '0', '1'], ans: ['0'], desc: 'A=1, B=0, C=1' },
        { ins: ['1', '1', '0'], ans: ['1'], desc: 'A=1, B=1, C=0' },
        { ins: ['1', '1', '1'], ans: ['1'], desc: 'A=1, B=1, C=1' }
      ]
    },
    evaluate(H) {
      const B = H.inspectBoard({
        allowedICs: ['ic7408', 'ic7432', 'ic7404', 'ic7400', 'ic7402', 'ic7486'],
        sockets: ['A', 'B', 'C', 'L0']
      });
      const setupItems = [];
      let setupPts = 0;
      const icOk = B.ics.length >= 1 && B.forbidden.length === 0;
      setupItems.push({ name: 'Uygun kapı entegresi seçimi', ok: icOk, pts: icOk ? 4 : 0, max: 4 });
      setupPts += icOk ? 4 : 0;

      const pwrOk = B.allAllowedPowered && !B.hasShort;
      setupItems.push({ name: 'Entegre VCC (+5V) / GND beslemesi ve kısa devre olmaması', ok: pwrOk, pts: pwrOk ? 6 : 0, max: 6 });
      setupPts += pwrOk ? 6 : 0;

      const ioPts = Math.round((B.sockHits / 4) * 4 * 10) / 10;
      setupItems.push({ name: 'A, B, C girişleri ve L0 çıkış bağlantısı', ok: B.sockHits === 4, pts: ioPts, max: 4 });
      setupPts += ioPts;

      const runItems = [];
      let runPts = 0;
      const okBase = icOk && pwrOk && B.sockHits === 4;
      const vecs = [
        [0,0,0,1],[0,0,1,0],[0,1,0,1],[0,1,1,0],
        [1,0,0,1],[1,0,1,0],[1,1,0,1],[1,1,1,1]
      ];
      vecs.forEach(([a,b,c,exp]) => {
        H.setSw({ A: a, B: b, C: c });
        const got = H.readLed(0);
        const ok = okBase && got === exp;
        const p = ok ? 2.5 : 0;
        runPts += p;
        runItems.push({ name: `Durum (${a}${b}${c}) → Beklenen F=${exp}, Ölçülen L0=${got}`, ok, pts: p, max: 2.5 });
      });
      return { setupPts, setupItems, runPts, runItems };
    }
  },

  /* 2. TEMEL SR MANDAL (NOR veya NAND ile) */
  sr_mandal: {
    id: 'sr_mandal',
    topic: 'SR Mandal',
    title: 'Kapılarla Aktif-Yüksek S-R Mandal (74LS02 NOR)',
    maxPts: 50,
    rubric: { tablePts: 15, setupPts: 15, runPts: 20 },
    desc: `<code>74LS02</code> (dörtlü NOR kapısı) entegresindeki iki NOR kapısını çapraz geri beslemeli bağlayarak aktif-yüksek girişli bir <b>S-R Mandal (Latch)</b> devresi kurunuz ve durum tablosunu doldurunuz.`,
    pins: [
      ['+5V ve GND', '74LS02 Pin 14 (+5V) ve Pin 7 (GND)'],
      ['Anahtar A', 'S (Set / Kur) girişi'],
      ['Anahtar B', 'R (Reset / Sıfırla) girişi'],
      ['LED L0', 'Q çıkışı'],
      ['LED L1', 'Q̄ (tümleyen) çıkışı']
    ],
    rules: [
      'Hazır mandal entegresi (74LS279) kullanmayınız; devreyi 74LS02 NOR kapılarıyla kurunuz.',
      '74LS02 bacak yapısına dikkat ediniz (Datasheet kartından pin numaralarını kontrol edebilirsiniz).'
    ],
    table: {
      title: 'S-R Mandal Durum Tablosu (15 Puan)',
      type: 'latch',
      headers: ['S (A)', 'R (B)', 'Q₊ (L0)', 'Q̄₊ (L1)'],
      rows: [
        { ins: ['0', '0'], ans: ['Değişiklik yok', 'Değişiklik yok'], desc: 'S=0, R=0 (Değişiklik yok)' },
        { ins: ['0', '1'], ans: ['0', '1'], desc: 'S=0, R=1 (Reset / Sıfırlama)' },
        { ins: ['1', '0'], ans: ['1', '0'], desc: 'S=1, R=0 (Set / Kurma)' },
        { ins: ['1', '1'], ans: ['Yasak / Belirsiz', 'Yasak / Belirsiz'], desc: 'S=1, R=1 (Yasak durum)' }
      ]
    },
    evaluate(H) {
      // İlk satırda Q̄ için öğrenci 'Q₀ (Sakla)' da seçse doğru kabul edelim:
      const B = H.inspectBoard({
        allowedICs: ['ic7402', 'ic7400', 'ic7404'],
        requiredICs: [['ic7402', 1]],
        sockets: ['A', 'B', 'L0', 'L1']
      });
      const setupItems = [];
      let setupPts = 0;
      const icOk = B.hasRequired && B.forbidden.length === 0;
      setupItems.push({ name: '74LS02 entegresi kullanımı (hazır mandal yok)', ok: icOk, pts: icOk ? 5 : 0, max: 5 });
      setupPts += icOk ? 5 : 0;

      const pwrOk = B.allAllowedPowered && !B.hasShort;
      setupItems.push({ name: 'Pin 14 (+5V) ve Pin 7 (GND) besleme bağlantısı', ok: pwrOk, pts: pwrOk ? 5 : 0, max: 5 });
      setupPts += pwrOk ? 5 : 0;

      const ioPts = Math.round((B.sockHits / 4) * 5 * 10) / 10;
      setupItems.push({ name: 'A (S), B (R) girişleri ve L0 (Q), L1 (Q̄) çıkış bağlantıları', ok: B.sockHits === 4, pts: ioPts, max: 5 });
      setupPts += ioPts;

      const runItems = [];
      let runPts = 0;
      const okBase = icOk && pwrOk && B.sockHits === 4;

      H.setSw({ A: 1, B: 0 });
      const s1 = okBase && H.readLed(0) === 1 && H.readLed(1) === 0;
      H.setSw({ A: 0, B: 0 });
      const h1Raw = okBase && H.readLed(0) === 1 && H.readLed(1) === 0;
      H.setSw({ A: 0, B: 1 });
      const r1 = okBase && H.readLed(0) === 0 && H.readLed(1) === 1;
      H.setSw({ A: 0, B: 0 });
      const h2Raw = okBase && H.readLed(0) === 0 && H.readLed(1) === 1;

      // Gerçek bellek davranışı: devre hem Q=1 hem Q=0 durumuna geçebilmeli
      const bothStates = s1 && r1;
      const h1 = h1Raw && bothStates;
      const h2 = h2Raw && bothStates;

      runItems.push({ name: 'Set durumu (S=1, R=0 → Q=1, Q̄=0)', ok: s1, pts: s1 ? 5 : 0, max: 5 });
      runPts += s1 ? 5 : 0;
      runItems.push({ name: 'Set sonrası Saklama (S=0, R=0 → Q=1 korunur)', ok: h1, pts: h1 ? 5 : 0, max: 5 });
      runPts += h1 ? 5 : 0;
      runItems.push({ name: 'Reset durumu (S=0, R=1 → Q=0, Q̄=1)', ok: r1, pts: r1 ? 5 : 0, max: 5 });
      runPts += r1 ? 5 : 0;
      runItems.push({ name: 'Reset sonrası Saklama (S=0, R=0 → Q=0 korunur)', ok: h2, pts: h2 ? 5 : 0, max: 5 });
      runPts += h2 ? 5 : 0;

      return { setupPts, setupItems, runPts, runItems };
    }
  },

  /* 3. ENABLE GİRİŞLİ SR MANDAL (74LS00 NAND ile) */
  sr_enable: {
    id: 'sr_enable',
    topic: 'Enable Girişli SR Mandal',
    title: '74LS00 (NAND) ile Enable (Yetki) Girişli S-R Mandal',
    maxPts: 50,
    rubric: { tablePts: 15, setupPts: 15, runPts: 20 },
    desc: `<code>74LS00</code> (4× 2-girişli NAND kapısı) entegresini kullanarak <b>Enable (EN) yetki girişli S-R Mandal</b> devresini breadboard üzerinde kurunuz.<br>
    • <code>EN = 1</code> iken mandal S ve R girişlerine göre Set / Reset / Saklama yapmalı,<br>
    • <code>EN = 0</code> iken S ve R değişse bile önceki çıkış durumunu korumalıdır (kilitli).`,
    pins: [
      ['+5V ve GND', '74LS00 Pin 14 (+5V) ve Pin 7 (GND)'],
      ['Anahtar A', 'S (Set / Kur) girişi'],
      ['Anahtar B', 'R (Reset / Sıfırla) girişi'],
      ['Anahtar C', 'EN (Enable / Yetki) girişi'],
      ['LED L0', 'Q çıkışı'],
      ['LED L1', 'Q̄ (tümleyen) çıkışı']
    ],
    rules: [
      'Yalnızca 74LS00 (NAND) kapı entegresi kullanınız; hazır mandal entegresi (74LS279, 74LS75) kullanmayınız.',
      'Yan paneldeki 5 satırlık doğruluk/durum tablosunu eksiksiz doldurunuz.'
    ],
    table: {
      title: 'Enable Girişli S-R Mandal Durum Tablosu (15 Puan)',
      type: 'latch',
      headers: ['EN (C)', 'S (A)', 'R (B)', 'Q₊ (L0)'],
      rows: [
        { ins: ['0', 'X', 'X'], ans: ['Değişiklik yok'], desc: 'EN=0 (Yetki yok / Değişiklik yok)' },
        { ins: ['1', '0', '0'], ans: ['Değişiklik yok'], desc: 'EN=1, S=0, R=0 (Değişiklik yok)' },
        { ins: ['1', '0', '1'], ans: ['0'], desc: 'EN=1, S=0, R=1 (Reset)' },
        { ins: ['1', '1', '0'], ans: ['1'], desc: 'EN=1, S=1, R=0 (Set)' },
        { ins: ['1', '1', '1'], ans: ['Yasak / Belirsiz'], desc: 'EN=1, S=1, R=1 (Yasak durum)' }
      ]
    },
    evaluate(H) {
      const B = H.inspectBoard({
        allowedICs: ['ic7400', 'ic7402', 'ic7404', 'ic7408'],
        requiredICs: [['ic7400', 1]],
        sockets: ['A', 'B', 'C', 'L0', 'L1']
      });
      const setupItems = [];
      let setupPts = 0;

      const icOk = B.hasRequired && B.forbidden.length === 0;
      setupItems.push({ name: '74LS00 kapı entegresi kullanımı (hazır mandal yok)', ok: icOk, pts: icOk ? 5 : 0, max: 5 });
      setupPts += icOk ? 5 : 0;

      const pwrOk = B.allAllowedPowered && !B.hasShort;
      setupItems.push({ name: '74LS00 Pin 14 (+5V) ve Pin 7 (GND) doğru besleme', ok: pwrOk, pts: pwrOk ? 5 : 0, max: 5 });
      setupPts += pwrOk ? 5 : 0;

      const ioPts = Math.round((B.sockHits / 5) * 5 * 10) / 10;
      setupItems.push({ name: 'A (S), B (R), C (EN) girişleri ve L0 (Q), L1 (Q̄) bağlantıları', ok: B.sockHits === 5, pts: ioPts, max: 5 });
      setupPts += ioPts;

      const runItems = [];
      let runPts = 0;
      const okBase = icOk && pwrOk && B.sockHits === 5;

      // 1. Set (EN=1, S=1, R=0)
      H.setSw({ C: 1, A: 1, B: 0 });
      const t1 = okBase && H.readLed(0) === 1 && H.readLed(1) === 0;

      // 2. EN=1 Saklama (EN=1, S=0, R=0)
      H.setSw({ C: 1, A: 0, B: 0 });
      const t2Raw = okBase && H.readLed(0) === 1 && H.readLed(1) === 0;

      // 3. EN=0 Kilitleme (EN=0 iken R=1 yapılsa bile sıfırlanmamalı)
      H.setSw({ C: 0, A: 0, B: 1 });
      const t3Raw = okBase && H.readLed(0) === 1 && H.readLed(1) === 0;

      // 4. Reset (EN=1, S=0, R=1)
      H.setSw({ C: 1, A: 0, B: 1 });
      const t4 = okBase && H.readLed(0) === 0 && H.readLed(1) === 1;

      // 5. Reset sonrası EN=0 kilitleme (EN=0 iken S=1 yapılsa bile kurulmamalı)
      H.setSw({ C: 0, A: 1, B: 0 });
      const t5Raw = okBase && H.readLed(0) === 0 && H.readLed(1) === 1;

      // Tek kapı/sabit çıkış tuzağını önle: hem Set hem Reset çalışmadan Saklama/Kilitleme puanı verilmez
      const bothStates = t1 && t4;
      const t2 = t2Raw && bothStates;
      const t3 = t3Raw && bothStates;
      const t5 = t5Raw && bothStates;

      runItems.push({ name: 'Set durumu (EN=1, S=1, R=0 → Q=1, Q̄=0)', ok: t1, pts: t1 ? 4 : 0, max: 4 });
      runPts += t1 ? 4 : 0;
      runItems.push({ name: 'Saklama durumu (EN=1, S=0, R=0 → Q=1 korunur)', ok: t2, pts: t2 ? 4 : 0, max: 4 });
      runPts += t2 ? 4 : 0;
      runItems.push({ name: 'Enable=0 kilitleme (EN=0, S=0, R=1 → Q=1 değişmez)', ok: t3, pts: t3 ? 4 : 0, max: 4 });
      runPts += t3 ? 4 : 0;
      runItems.push({ name: 'Reset durumu (EN=1, S=0, R=1 → Q=0, Q̄=1)', ok: t4, pts: t4 ? 4 : 0, max: 4 });
      runPts += t4 ? 4 : 0;
      runItems.push({ name: 'Reset sonrası Enable=0 kilitleme (EN=0, S=1, R=0 → Q=0 korunur)', ok: t5, pts: t5 ? 4 : 0, max: 4 });
      runPts += t5 ? 4 : 0;

      return { setupPts, setupItems, runPts, runItems };
    }
  },

  /* 4. D MANDAL (74LS75 veya Kapılarla) */
  d_mandal: {
    id: 'd_mandal',
    topic: 'D Mandal',
    title: 'Seviye Tetiklemeli D Mandal (74LS75 veya NAND+NOT)',
    maxPts: 50,
    rubric: { tablePts: 15, setupPts: 15, runPts: 20 },
    desc: `<code>74LS75</code> D Mandal entegresini (veya <code>74LS00</code> + <code>74LS04</code> kapılarını) kullanarak seviye tetiklemeli <b>D Mandal</b> kurunuz.<br>
    • Yetki girişi <code>C (EN) = 1</code> iken çıkış <code>D</code> girişini anında izlemeli (geçirgen),<br>
    • <code>C (EN) = 0</code> iken son değeri saklamalıdır.`,
    pins: [
      ['+5V ve GND', '74LS75 için Pin 5 (+5V) ve Pin 12 (GND) — bacak şemasına dikkat!'],
      ['Anahtar A', 'D (Veri) girişi'],
      ['Anahtar B', 'C / EN (Yetki) girişi'],
      ['LED L0', 'Q çıkışı'],
      ['LED L1', 'Q̄ (tümleyen) çıkışı']
    ],
    rules: [
      'Kenar tetiklemeli D Flip-Flop (74LS74) KULLANMAYINIZ; devre seviye tetiklemeli mandal olmalıdır.',
      '74LS75 kullanıyorsanız VCC=Pin 5 ve GND=Pin 12 olduğunu unutmayınız.'
    ],
    table: {
      title: 'D Mandal Durum Tablosu (15 Puan)',
      type: 'latch',
      headers: ['C / EN (B)', 'D (A)', 'Q₊ (L0)'],
      rows: [
        { ins: ['1', '0'], ans: ['0'], desc: 'EN=1, D=0 (Geçirgen → 0)' },
        { ins: ['1', '1'], ans: ['1'], desc: 'EN=1, D=1 (Geçirgen → 1)' },
        { ins: ['0', 'X'], ans: ['Değişiklik yok'], desc: 'EN=0, D=X (Değişiklik yok)' }
      ]
    },
    evaluate(H) {
      const B = H.inspectBoard({
        allowedICs: ['ic7475', 'ic7400', 'ic7404', 'ic7402'],
        sockets: ['A', 'B', 'L0', 'L1']
      });
      const setupItems = [];
      let setupPts = 0;

      const icOk = B.ics.length >= 1 && B.forbidden.length === 0;
      setupItems.push({ name: 'Uygun D Mandal entegresi (74LS75 veya kapılar; 74LS74 değil)', ok: icOk, pts: icOk ? 5 : 0, max: 5 });
      setupPts += icOk ? 5 : 0;

      const pwrOk = B.allAllowedPowered && !B.hasShort;
      setupItems.push({ name: 'Doğru VCC / GND beslemesi (74LS75: Pin 5 / Pin 12)', ok: pwrOk, pts: pwrOk ? 5 : 0, max: 5 });
      setupPts += pwrOk ? 5 : 0;

      const ioPts = Math.round((B.sockHits / 4) * 5 * 10) / 10;
      setupItems.push({ name: 'A (D), B (EN) girişleri ve L0 (Q), L1 (Q̄) çıkış bağlantıları', ok: B.sockHits === 4, pts: ioPts, max: 5 });
      setupPts += ioPts;

      const runItems = [];
      let runPts = 0;
      const okBase = icOk && pwrOk && B.sockHits === 4;

      H.setSw({ B: 1, A: 1 });
      const t1 = okBase && H.readLed(0) === 1 && H.readLed(1) === 0;
      H.setSw({ B: 1, A: 0 });
      const t2 = okBase && H.readLed(0) === 0 && H.readLed(1) === 1;
      const bothStates = t1 && t2;

      H.setSw({ B: 0, A: 1 });
      const t3 = bothStates && H.readLed(0) === 0 && H.readLed(1) === 1;

      H.setSw({ B: 1, A: 1 });
      H.setSw({ B: 0, A: 0 });
      const t4 = bothStates && H.readLed(0) === 1 && H.readLed(1) === 0;

      runItems.push({ name: 'Geçirgen mod D=1 (EN=1, D=1 → saat gerekmeden Q=1, Q̄=0)', ok: t1, pts: t1 ? 5 : 0, max: 5 });
      runPts += t1 ? 5 : 0;
      runItems.push({ name: 'Geçirgen mod D=0 (EN=1, D=0 → anında Q=0, Q̄=1)', ok: t2, pts: t2 ? 5 : 0, max: 5 });
      runPts += t2 ? 5 : 0;
      runItems.push({ name: 'Saklama 0 (EN=0 iken D=1 yapılsa da Q=0 kalır)', ok: t3, pts: t3 ? 5 : 0, max: 5 });
      runPts += t3 ? 5 : 0;
      runItems.push({ name: 'Saklama 1 (Q=1 iken EN=0, D=0 yapılsa da Q=1 korunur)', ok: t4, pts: t4 ? 5 : 0, max: 5 });
      runPts += t4 ? 5 : 0;

      return { setupPts, setupItems, runPts, runItems };
    }
  },

  /* 5. TEMEL JK FLIP-FLOP */
  jk_ff: {
    id: 'jk_ff',
    topic: 'JK Flip-Flop',
    title: '74LS76 ile Kenar Tetiklemeli J-K Flip-Flop',
    maxPts: 50,
    rubric: { tablePts: 15, setupPts: 15, runPts: 20 },
    desc: `<code>74LS76</code> entegresinin bir J-K Flip-Flop birimini kullanarak kenar tetiklemeli J-K Flip-Flop devresini kurunuz (~PRE ve ~CLR uçlarını normal çalışma için +5V'a bağlayınız) ve doğruluk tablosunu doldurunuz.`,
    pins: [
      ['+5V ve GND', '74LS76 Pin 5 (+5V) ve Pin 13 (GND); ~PRE ve ~CLR → +5V'],
      ['Anahtar A', 'J girişi'],
      ['Anahtar B', 'K girişi'],
      ['PLS+ Soketi', 'CLK (Saat girişi — düşen kenar ↓)'],
      ['LED L0', 'Q çıkışı'],
      ['LED L1', 'Q̄ (tümleyen) çıkışı']
    ],
    rules: [
      '74LS76 düşen kenar (↓) tetiklemelidir: PULSE butonuna basıp bıraktığınızda tetiklenir.',
      '74LS76 besleme uçları Pin 5 = VCC (+5V) ve Pin 13 = GND\'dir.'
    ],
    table: {
      title: 'J-K Flip-Flop Karakteristik Tablosu (15 Puan)',
      type: 'ff',
      headers: ['CLK', 'J (A)', 'K (B)', 'Q₊ (L0)'],
      rows: [
        { ins: ['0 / 1 (Kenar yok)', 'X', 'X'], ans: ['Değişiklik yok'], desc: 'Saat kenarı yok' },
        { ins: ['↓', '0', '0'], ans: ['Değişiklik yok'], desc: 'J=0, K=0 (Değişiklik yok)' },
        { ins: ['↓', '0', '1'], ans: ['0'], desc: 'J=0, K=1 (Reset)' },
        { ins: ['↓', '1', '0'], ans: ['1'], desc: 'J=1, K=0 (Set)' },
        { ins: ['↓', '1', '1'], ans: ['Toggle'], desc: 'J=1, K=1 (Toggle)' }
      ]
    },
    evaluate(H) {
      const undoOsc = H.redirectOscToPulse();
      try {
        const B = H.inspectBoard({
          allowedICs: ['ic7476'],
          requiredICs: [['ic7476', 1]],
          sockets: ['A', 'B', ['PLSP', 'CLK'], 'L0', 'L1']
        });
        const setupItems = [];
        let setupPts = 0;

        const icOk = B.hasRequired && B.forbidden.length === 0;
        setupItems.push({ name: '74LS76 J-K Flip-Flop entegresi kullanımı', ok: icOk, pts: icOk ? 5 : 0, max: 5 });
        setupPts += icOk ? 5 : 0;

        const pwrOk = B.allAllowedPowered && !B.hasShort;
        setupItems.push({ name: '74LS76 Pin 5 (+5V) ve Pin 13 (GND) doğru besleme', ok: pwrOk, pts: pwrOk ? 5 : 0, max: 5 });
        setupPts += pwrOk ? 5 : 0;

        const ioPts = Math.round((B.sockHits / 5) * 5 * 10) / 10;
        setupItems.push({ name: 'A (J), B (K), PLS+ (CLK) ve L0 (Q), L1 (Q̄) bağlantıları', ok: B.sockHits === 5, pts: ioPts, max: 5 });
        setupPts += ioPts;

        const runItems = [];
        let runPts = 0;
        const okBase = icOk && pwrOk && B.sockHits === 5;

        // 1. Set
        H.setSw({ A: 1, B: 0 }); H.clockPulse();
        const t1 = okBase && H.readLed(0) === 1 && H.readLed(1) === 0;

        // 2. Kenar olmadan değişmeme
        H.setSw({ A: 0, B: 1 });
        const t2Raw = okBase && H.readLed(0) === 1 && H.readLed(1) === 0;

        // 3. Reset
        H.clockPulse();
        const t3 = okBase && H.readLed(0) === 0 && H.readLed(1) === 1;

        // 4. Saklama
        H.setSw({ A: 0, B: 0 }); H.clockPulse();
        const t4Raw = okBase && H.readLed(0) === 0 && H.readLed(1) === 1;

        const bothStates = t1 && t3;
        const t2 = t2Raw && bothStates;
        const t4 = t4Raw && bothStates;

        runItems.push({ name: 'Set durumu (J=1, K=0 + ↓ saat → Q=1, Q̄=0)', ok: t1, pts: t1 ? 4 : 0, max: 4 });
        runPts += t1 ? 4 : 0;
        runItems.push({ name: 'Kenar tetikleme (Saat gelmeden J=0, K=1 yapıldığında Q=1 korunur)', ok: t2, pts: t2 ? 4 : 0, max: 4 });
        runPts += t2 ? 4 : 0;
        runItems.push({ name: 'Reset durumu (J=0, K=1 + ↓ saat → Q=0, Q̄=1)', ok: t3, pts: t3 ? 4 : 0, max: 4 });
        runPts += t3 ? 4 : 0;
        runItems.push({ name: 'Saklama durumu (J=0, K=0 + ↓ saat → Q=0 kalır)', ok: t4, pts: t4 ? 4 : 0, max: 4 });
        runPts += t4 ? 4 : 0;

        // 5. Toggle (0 -> 1 -> 0)
        H.setSw({ A: 1, B: 1 }); H.clockPulse();
        const tog1 = H.readLed(0) === 1 && H.readLed(1) === 0;
        H.clockPulse();
        const tog2 = H.readLed(0) === 0 && H.readLed(1) === 1;
        const t5 = okBase && tog1 && tog2;
        runItems.push({ name: 'Toggle durumu (J=1, K=1 ile art arda 2 saat darbesinde 0 → 1 → 0)', ok: t5, pts: t5 ? 4 : 0, max: 4 });
        runPts += t5 ? 4 : 0;

        return { setupPts, setupItems, runPts, runItems };
      } finally {
        undoOsc();
      }
    }
  },

  /* 6. PRESET VE CLEAR GİRİŞLİ JK FLIP-FLOP */
  jk_pre_clr: {
    id: 'jk_pre_clr',
    topic: 'Preset & Clear Girişli JK Flip-Flop',
    title: '74LS76 ile Preset (~PRE) ve Clear (~CLR) Girişli J-K Flip-Flop',
    maxPts: 50,
    rubric: { tablePts: 15, setupPts: 15, runPts: 20 },
    desc: `<code>74LS76</code> entegresini kullanarak hem asenkron <b>~PRE (Preset)</b> ve <b>~CLR (Clear)</b> girişleri hem de senkron <b>J, K, CLK</b> girişleri kontrol edilebilen J-K Flip-Flop devresini kurunuz ve doğruluk tablosunu doldurunuz.`,
    pins: [
      ['+5V ve GND', '74LS76 Pin 5 (+5V) ve Pin 13 (GND)'],
      ['Anahtar A', 'J girişi'],
      ['Anahtar B', 'K girişi'],
      ['Anahtar C', '~PRE (Asenkron Kurma — aktif düşük 0)'],
      ['Anahtar D', '~CLR (Asenkron Sıfırlama — aktif düşük 0)'],
      ['PLS+ Soketi', 'CLK (Saat girişi — düşen kenar ↓)'],
      ['LED L0', 'Q çıkışı'],
      ['LED L1', 'Q̄ (tümleyen) çıkışı']
    ],
    rules: [
      '~PRE ve ~CLR aktif-düşük (0 iken etkin) asenkron uçlardır; saat darbesi beklemeksizin çıkışı etkiler.',
      'Normal senkron çalışma sırasında ~PRE = 1 ve ~CLR = 1 tutulur.'
    ],
    table: {
      title: 'Preset / Clear Girişli J-K FF Tablosu (15 Puan)',
      type: 'ff',
      headers: ['~PRE (C)', '~CLR (D)', 'CLK', 'J (A)', 'K (B)', 'Q₊ (L0)'],
      rows: [
        { ins: ['0', '1', 'X', 'X', 'X'], ans: ['1'], desc: 'Asenkron Preset (~PRE=0, ~CLR=1)' },
        { ins: ['1', '0', 'X', 'X', 'X'], ans: ['0'], desc: 'Asenkron Clear (~PRE=1, ~CLR=0)' },
        { ins: ['0', '0', 'X', 'X', 'X'], ans: ['Yasak / Belirsiz'], desc: '~PRE=0 ve ~CLR=0 (Yasak durum)' },
        { ins: ['1', '1', '↓', '0', '0'], ans: ['Değişiklik yok'], desc: 'Senkron Değişiklik Yok (J=0, K=0)' },
        { ins: ['1', '1', '↓', '1', '0'], ans: ['1'], desc: 'Senkron Set (J=1, K=0)' },
        { ins: ['1', '1', '↓', '1', '1'], ans: ['Toggle'], desc: 'Senkron Toggle (J=1, K=1)' }
      ]
    },
    evaluate(H) {
      const undoOsc = H.redirectOscToPulse();
      try {
        const B = H.inspectBoard({
          allowedICs: ['ic7476'],
          requiredICs: [['ic7476', 1]],
          sockets: ['A', 'B', 'C', 'D', ['PLSP', 'CLK'], 'L0', 'L1']
        });
        const setupItems = [];
        let setupPts = 0;

        const icOk = B.hasRequired && B.forbidden.length === 0;
        setupItems.push({ name: '74LS76 entegresi kullanımı', ok: icOk, pts: icOk ? 5 : 0, max: 5 });
        setupPts += icOk ? 5 : 0;

        const pwrOk = B.allAllowedPowered && !B.hasShort;
        setupItems.push({ name: 'Pin 5 (+5V) ve Pin 13 (GND) besleme bağlantısı', ok: pwrOk, pts: pwrOk ? 5 : 0, max: 5 });
        setupPts += pwrOk ? 5 : 0;

        const ioPts = Math.round((B.sockHits / 7) * 5 * 10) / 10;
        setupItems.push({ name: 'A(J), B(K), C(~PRE), D(~CLR), PLS+(CLK), L0(Q), L1(Q̄) bağlantıları', ok: B.sockHits === 7, pts: ioPts, max: 5 });
        setupPts += ioPts;

        const runItems = [];
        let runPts = 0;
        const okBase = icOk && pwrOk && B.sockHits === 7;

        // 1. Asenkron Clear (saat vermeden!)
        H.setSw({ A: 1, B: 0, C: 1, D: 0 });
        const t1 = okBase && H.readLed(0) === 0 && H.readLed(1) === 1;
        runItems.push({ name: 'Asenkron Clear (~PRE=1, ~CLR=0 → saat beklemeksizin Q=0, Q̄=1)', ok: t1, pts: t1 ? 4 : 0, max: 4 });
        runPts += t1 ? 4 : 0;

        // 2. Asenkron Preset (saat vermeden!)
        H.setSw({ A: 0, B: 1, C: 0, D: 1 });
        const t2 = okBase && H.readLed(0) === 1 && H.readLed(1) === 0;
        runItems.push({ name: 'Asenkron Preset (~PRE=0, ~CLR=1 → saat beklemeksizin Q=1, Q̄=0)', ok: t2, pts: t2 ? 4 : 0, max: 4 });
        runPts += t2 ? 4 : 0;

        // 3. Senkron Reset (~PRE=1, ~CLR=1, J=0, K=1 + ↓)
        H.setSw({ A: 0, B: 1, C: 1, D: 1 });
        const holdBeforeClk = H.readLed(0) === 1;
        H.clockPulse();
        const t3 = okBase && holdBeforeClk && H.readLed(0) === 0 && H.readLed(1) === 1;
        runItems.push({ name: 'Senkron Reset (~PRE=1, ~CLR=1, J=0, K=1 + ↓ saat → Q=0)', ok: t3, pts: t3 ? 4 : 0, max: 4 });
        runPts += t3 ? 4 : 0;

        // 4. Senkron Set ve Saklama
        H.setSw({ A: 1, B: 0, C: 1, D: 1 }); H.clockPulse();
        const setOk = H.readLed(0) === 1 && H.readLed(1) === 0;
        H.setSw({ A: 0, B: 0, C: 1, D: 1 }); H.clockPulse();
        const holdOk = H.readLed(0) === 1 && H.readLed(1) === 0;
        const t4 = okBase && setOk && holdOk;
        runItems.push({ name: 'Senkron Set (J=1,K=0) ve Saklama (J=0,K=0 → Q=1 korunur)', ok: t4, pts: t4 ? 4 : 0, max: 4 });
        runPts += t4 ? 4 : 0;

        // 5. Senkron Toggle
        H.setSw({ A: 1, B: 1, C: 1, D: 1 }); H.clockPulse();
        const tg1 = H.readLed(0) === 0 && H.readLed(1) === 1;
        H.clockPulse();
        const tg2 = H.readLed(0) === 1 && H.readLed(1) === 0;
        const t5 = okBase && tg1 && tg2;
        runItems.push({ name: 'Senkron Toggle (J=1, K=1 ile 2 saat darbesinde 1 → 0 → 1)', ok: t5, pts: t5 ? 4 : 0, max: 4 });
        runPts += t5 ? 4 : 0;

        return { setupPts, setupItems, runPts, runItems };
      } finally {
        undoOsc();
      }
    }
  },

  /* 7. 3-BİT ASENKRON SAYICI (SADECE 74LS76, EK KAPI YOK!) */
  sayici_3bit_asenkron: {
    id: 'sayici_3bit_asenkron',
    topic: '3-Bit Asenkron Sayıcı',
    title: '74LS76 ile 3-Bit Asenkron (Dalgalı) Yukarı Sayıcı (0–7)',
    maxPts: 50,
    rubric: { tablePts: 15, setupPts: 15, runPts: 20 },
    desc: `<b>Yalnızca <code>74LS76</code> J-K Flip-Flop entegrelerini kullanarak (hiçbir ek lojik kapı kullanmadan!)</b> 0'dan 7'ye (<code>000</code> → <code>111</code>) sayan <b>3-Bit Asenkron (Dalgalı) Yukarı Sayıcı</b> kurunuz ve sayma tablosunu doldurunuz.`,
    pins: [
      ['+5V ve GND', 'Her iki 74LS76 için Pin 5 (+5V) ve Pin 13 (GND); J, K ve ~PRE → +5V'],
      ['Anahtar A', 'Ortak ~CLR (Sıfırlama: A=0 iken tüm bitler 000, A=1 iken sayma aktif)'],
      ['OSC (Clock)', 'İlk flip-flop (FF0) CLK saat girişi (clock sinyali)'],
      ['LED L0', 'Q0 çıkışı (En düşük değerlikli bit — LSB, 2⁰)'],
      ['LED L1', 'Q1 çıkışı (Orta bit — 2¹)'],
      ['LED L2', 'Q2 çıkışı (En yüksek değerlikli bit — MSB, 2²)']
    ],
    rules: [
      'KESİN KURAL: Devrede yalnızca 74LS76 kullanılacaktır. Ek lojik kapı (74LS08, 74LS00 vb.) kullanmayınız!',
      'Saat girişini Y-0016 Mini üzerindeki OSC (clock sinyali) soketine bağlayınız (PULSE kullanmayınız).'
    ],
    table: {
      title: '3-Bit Yukarı Sayıcı Durum Tablosu (15 Puan)',
      type: 'bit',
      headers: ['Clock Sinyali (CLK)', 'Q2 (L2)', 'Q1 (L1)', 'Q0 (L0)'],
      rows: [
        { ins: ['Başlangıç (~CLR=0)'], ans: ['0', '0', '0'], desc: 'Sıfırlama (0)' },
        { ins: ['1. CLK ↓'], ans: ['0', '0', '1'], desc: '1. CLK (1)' },
        { ins: ['2. CLK ↓'], ans: ['0', '1', '0'], desc: '2. CLK (2)' },
        { ins: ['3. CLK ↓'], ans: ['0', '1', '1'], desc: '3. CLK (3)' },
        { ins: ['4. CLK ↓'], ans: ['1', '0', '0'], desc: '4. CLK (4)' },
        { ins: ['5. CLK ↓'], ans: ['1', '0', '1'], desc: '5. CLK (5)' },
        { ins: ['6. CLK ↓'], ans: ['1', '1', '0'], desc: '6. CLK (6)' },
        { ins: ['7. CLK ↓'], ans: ['1', '1', '1'], desc: '7. CLK (7)' },
        { ins: ['8. CLK ↓ (Taşma)'], ans: ['0', '0', '0'], desc: '8. CLK (7 → 0 taşma)' }
      ]
    },
    evaluate(H) {
      return evaluateCounter(H, { bits: 3, sync: false });
    }
  },

  /* 8. 4-BİT ASENKRON SAYICI (SADECE 74LS76, EK KAPI YOK!) */
  sayici_4bit_asenkron: {
    id: 'sayici_4bit_asenkron',
    topic: '4-Bit Asenkron Sayıcı',
    title: '74LS76 ile 4-Bit Asenkron (Dalgalı) Yukarı Sayıcı (0–15)',
    maxPts: 50,
    rubric: { tablePts: 15, setupPts: 15, runPts: 20 },
    desc: `<b>Yalnızca iki adet <code>74LS76</code> J-K Flip-Flop entegresi kullanarak (hiçbir ek lojik kapı kullanmadan!)</b> 0'dan 15'e (<code>0000</code> → <code>1111</code>) sayan <b>4-Bit Asenkron Yukarı Sayıcı</b> kurunuz.`,
    pins: [
      ['+5V ve GND', 'Her iki 74LS76 için Pin 5 (+5V) ve Pin 13 (GND); J, K ve ~PRE → +5V'],
      ['Anahtar A', 'Ortak ~CLR (A=0 iken 0000 sıfırlama, A=1 iken sayma)'],
      ['OSC (Clock)', 'FF0 CLK saat girişi (clock sinyali)'],
      ['LED L0 .. L3', 'L0 = Q0 (LSB), L1 = Q1, L2 = Q2, L3 = Q3 (MSB)']
    ],
    rules: [
      'KESİN KURAL: Devrede yalnızca 74LS76 kullanılacaktır; hiçbir ek lojik kapı kullanılmayacaktır!',
      'Saat girişini Y-0016 Mini üzerindeki OSC (clock sinyali) soketine bağlayınız (PULSE kullanmayınız).'
    ],
    table: {
      title: '4-Bit Sayıcı Kritik Geçiş Tablosu (15 Puan)',
      type: 'bit',
      headers: ['Clock Sinyali (CLK)', 'Q3 (L3)', 'Q2 (L2)', 'Q1 (L1)', 'Q0 (L0)'],
      rows: [
        { ins: ['Sıfırlama (~CLR=0)'], ans: ['0', '0', '0', '0'], desc: '0 (0000)' },
        { ins: ['1. CLK ↓'], ans: ['0', '0', '0', '1'], desc: '1 (0001)' },
        { ins: ['3. CLK ↓'], ans: ['0', '0', '1', '1'], desc: '3 (0011)' },
        { ins: ['4. CLK ↓'], ans: ['0', '1', '0', '0'], desc: '4 (0100)' },
        { ins: ['7. CLK ↓'], ans: ['0', '1', '1', '1'], desc: '7 (0111)' },
        { ins: ['8. CLK ↓'], ans: ['1', '0', '0', '0'], desc: '8 (1000)' },
        { ins: ['15. CLK ↓'], ans: ['1', '1', '1', '1'], desc: '15 (1111)' },
        { ins: ['16. CLK ↓ (Taşma)'], ans: ['0', '0', '0', '0'], desc: '16. CLK (15 → 0)' }
      ]
    },
    evaluate(H) {
      return evaluateCounter(H, { bits: 4, sync: false });
    }
  },

  /* 9. 3-BİT SENKRON SAYICI (74LS76 + 1 adet 74LS08 AND) */
  sayici_3bit_senkron: {
    id: 'sayici_3bit_senkron',
    topic: '3-Bit Senkron Sayıcı',
    title: '74LS76 ile 3-Bit Senkron Yukarı Sayıcı (0–7)',
    maxPts: 50,
    rubric: { tablePts: 15, setupPts: 15, runPts: 20 },
    desc: `<code>74LS76</code> J-K Flip-Flopları ve 3. bitin uyarım çarpımı (<code>J2 = K2 = Q0 · Q1</code>) için bir adet <code>74LS08</code> (AND) entegresi kullanarak tüm flip-flopların <b>ortak saat (CLK)</b> ile aynı anda tetiklendiği <b>3-Bit Senkron Yukarı Sayıcı</b> kurunuz.`,
    pins: [
      ['+5V ve GND', '74LS76 (Pin 5=+5V, Pin 13=GND) ve 74LS08 (Pin 14=+5V, Pin 7=GND)'],
      ['Anahtar A', 'Ortak ~CLR (A=0 iken 000 sıfırlama, A=1 iken sayma)'],
      ['OSC (Clock)', 'Tüm flip-flopların ortak CLK saat hattı (clock sinyali)'],
      ['LED L0', 'Q0 çıkışı (LSB — 2⁰)'],
      ['LED L1', 'Q1 çıkışı (2¹)'],
      ['LED L2', 'Q2 çıkışı (MSB — 2²)']
    ],
    rules: [
      'Tüm kullanılan J-K flip-flopların CLK bacakları aynı ortak saat hattına (OSC soketine) bağlanmalıdır (asenkron/dalgalı bağlantı senkron puanı almaz).',
      'Yalnızca 74LS76 ve en fazla 1 adet 74LS08 entegresi kullanılabilir.'
    ],
    table: {
      title: '3-Bit Senkron Sayıcı Durum Tablosu (15 Puan)',
      type: 'bit',
      headers: ['Clock Sinyali (CLK)', 'Q2 (L2)', 'Q1 (L1)', 'Q0 (L0)'],
      rows: [
        { ins: ['Başlangıç (~CLR=0)'], ans: ['0', '0', '0'], desc: 'Sıfırlama (0)' },
        { ins: ['1. CLK ↓'], ans: ['0', '0', '1'], desc: '1. CLK (1)' },
        { ins: ['2. CLK ↓'], ans: ['0', '1', '0'], desc: '2. CLK (2)' },
        { ins: ['3. CLK ↓'], ans: ['0', '1', '1'], desc: '3. CLK (3)' },
        { ins: ['4. CLK ↓'], ans: ['1', '0', '0'], desc: '4. CLK (4)' },
        { ins: ['5. CLK ↓'], ans: ['1', '0', '1'], desc: '5. CLK (5)' },
        { ins: ['6. CLK ↓'], ans: ['1', '1', '0'], desc: '6. CLK (6)' },
        { ins: ['7. CLK ↓'], ans: ['1', '1', '1'], desc: '7. CLK (7)' },
        { ins: ['8. CLK ↓ (Taşma)'], ans: ['0', '0', '0'], desc: '8. CLK (7 → 0 taşma)' }
      ]
    },
    evaluate(H) {
      return evaluateCounter(H, { bits: 3, sync: true });
    }
  },

  /* 10. 4-BİT SENKRON SAYICI (74LS76 + 1 adet 74LS08 AND) */
  sayici_4bit_senkron: {
    id: 'sayici_4bit_senkron',
    topic: '4-Bit Senkron Sayıcı',
    title: '74LS76 ile 4-Bit Senkron Yukarı Sayıcı (0–15)',
    maxPts: 50,
    rubric: { tablePts: 15, setupPts: 15, runPts: 20 },
    desc: `İki adet <code>74LS76</code> ve bir adet <code>74LS08</code> (AND) kullanarak dört flip-flopun tamamının <b>ortak saat (CLK)</b> ile tetiklendiği <b>4-Bit Senkron Yukarı Sayıcı (0–15)</b> kurunuz.`,
    pins: [
      ['+5V ve GND', '74LS76 (Pin 5/13) ve 74LS08 (Pin 14/7) beslemeleri'],
      ['Anahtar A', 'Ortak ~CLR (A=0: sıfırla, A=1: say)'],
      ['OSC (Clock)', 'Dört flip-flopun ortak CLK saat hattı (clock sinyali)'],
      ['LED L0 .. L3', 'L0 = Q0 (LSB), L1 = Q1, L2 = Q2, L3 = Q3 (MSB)']
    ],
    rules: [
      'Dört J-K flip-flopun tamamı aynı ortak saat hattından (OSC soketinden) tetiklenmelidir.',
      'Yalnızca 74LS76 ve en fazla 1 adet 74LS08 entegresi kullanılabilir.'
    ],
    table: {
      title: '4-Bit Senkron Sayıcı Kritik Geçiş Tablosu (15 Puan)',
      type: 'bit',
      headers: ['Clock Sinyali (CLK)', 'Q3 (L3)', 'Q2 (L2)', 'Q1 (L1)', 'Q0 (L0)'],
      rows: [
        { ins: ['Sıfırlama (~CLR=0)'], ans: ['0', '0', '0', '0'], desc: '0 (0000)' },
        { ins: ['1. CLK ↓'], ans: ['0', '0', '0', '1'], desc: '1 (0001)' },
        { ins: ['3. CLK ↓'], ans: ['0', '0', '1', '1'], desc: '3 (0011)' },
        { ins: ['4. CLK ↓'], ans: ['0', '1', '0', '0'], desc: '4 (0100)' },
        { ins: ['7. CLK ↓'], ans: ['0', '1', '1', '1'], desc: '7 (0111)' },
        { ins: ['8. CLK ↓'], ans: ['1', '0', '0', '0'], desc: '8 (1000)' },
        { ins: ['15. CLK ↓'], ans: ['1', '1', '1', '1'], desc: '15 (1111)' },
        { ins: ['16. CLK ↓ (Taşma)'], ans: ['0', '0', '0', '0'], desc: '16. CLK (15 → 0)' }
      ]
    },
    evaluate(H) {
      return evaluateCounter(H, { bits: 4, sync: true });
    }
  }
};

/* Sayıcılar için ortak ayrıntılı rubrik değerlendiricisi */
function evaluateCounter(H, { bits, sync }) {
  const undoOsc = H.redirectOscToPulse();
  try {
    const maxVal = (1 << bits) - 1;
    const ledSockets = Array.from({ length: bits }, (_, i) => 'L' + i);
    const allowedICs = sync ? ['ic7476', 'ic7408'] : ['ic7476'];
    const B = H.inspectBoard({
      allowedICs,
      requiredICs: [['ic7476', 2]],
      maxICs: sync ? [['ic7408', 1]] : [],
      sockets: ['A', ['PLSP', 'CLK'], ...ledSockets]
    });

    const setupItems = [];
    let setupPts = 0;

    // 1. Entegre kısıtı (5p)
    const icOk = B.hasRequired && B.forbidden.length === 0 && B.maxOk;
    const icLabel = sync
      ? 'Yalnızca 2× 74LS76 ve en fazla 1× 74LS08 kullanımı'
      : 'Yalnızca 2× 74LS76 kullanımı (ek lojik kapı yok!)';
    const extraWarn = B.forbidden.length ? ` [İzinsiz entegre: ${B.forbidden.map(e => e.type).join(', ')}]` : '';
    setupItems.push({ name: icLabel + extraWarn, ok: icOk, pts: icOk ? 5 : 0, max: 5 });
    setupPts += icOk ? 5 : 0;

    // 2. Besleme (5p)
    const pwrOk = B.allAllowedPowered && !B.hasShort;
    setupItems.push({ name: 'Tüm entegrelerin VCC (+5V) / GND beslemesi ve kısa devre olmaması', ok: pwrOk, pts: pwrOk ? 5 : 0, max: 5 });
    setupPts += pwrOk ? 5 : 0;

    // 3. Topoloji ve G/Ç bağlantıları (5p)
    if (sync) {
      const commonClk = H.checkCommonClock(bits);
      const ioOk = B.sockHits === ledSockets.length + 2;
      const topPts = (commonClk ? 3 : 0) + (ioOk ? 2 : Math.round((B.sockHits / (ledSockets.length + 2)) * 2 * 10) / 10);
      setupItems.push({
        name: `Ortak senkron saat (CLK) hattı (${commonClk ? 'Doğru' : 'Eksik/Asenkron!'}) ve L0–L${bits - 1} bağlantıları`,
        ok: commonClk && ioOk, pts: topPts, max: 5
      });
      setupPts += topPts;
    } else {
      const notAllCommon = !H.checkCommonClock(bits); // Dalgalı sayıcıda tüm CLK'lar ortak olmaz
      const ioPts = Math.round((B.sockHits / (ledSockets.length + 2)) * 5 * 10) / 10;
      setupItems.push({
        name: `Asenkron saat zinciri, ~CLR (A) ve L0–L${bits - 1} çıkış bağlantıları`,
        ok: B.sockHits === ledSockets.length + 2 && notAllCommon, pts: ioPts, max: 5
      });
      setupPts += ioPts;
    }

    const runItems = [];
    let runPts = 0;
    const allSocks = B.sockHits === ledSockets.length + 2;
    const topOk = sync ? H.checkCommonClock(bits) : !H.checkCommonClock(bits);
    const okBase = icOk && pwrOk && allSocks && topOk;

    // 1. Asenkron Sıfırlama (~CLR = A = 0) ön testi
    H.setSw({ A: 0 });
    const clrZero = H.readNumber(bits) === 0;
    H.clockPulse(); // ~CLR=0 iken saat gelse bile 0 kalmalı
    const clrHold = H.readNumber(bits) === 0;

    // 2. Yukarı sayma testi (A = 1)
    H.setSw({ A: 1 });
    let startVal = H.readNumber(bits);
    let stepHits = 0;
    const seqObserved = [startVal];
    for (let step = 1; step <= maxVal; step++) {
      H.clockPulse();
      const v = H.readNumber(bits);
      seqObserved.push(v);
      const expected = clrZero ? step : ((startVal + step) & maxVal);
      if (okBase && v === expected) stepHits++;
    }

    // Hep 0 duran bozuk devreye sıfırlama puanı verilmez: en az 1 adım sayabiliyor olmalı
    const clrOk = okBase && clrZero && clrHold && stepHits >= 1;
    runItems.push({ name: `Sıfırlama durumu (A=~CLR=0 iken çıkış 0 ve saat gelse de saymaz)`, ok: clrOk, pts: clrOk ? 5 : 0, max: 5 });
    runPts += clrOk ? 5 : 0;

    const countPts = Math.round((stepHits / maxVal) * 10 * 10) / 10;
    runItems.push({
      name: `Yukarı sayma dizisi (0 → ${maxVal}): ${stepHits}/${maxVal} adım doğru [Gözlenen: ${seqObserved.join('→')}]`,
      ok: stepHits === maxVal, pts: countPts, max: 10
    });
    runPts += countPts;

    // Taşma / Döngü testi (maxVal -> 0) -> 5p
    const beforeWrap = H.readNumber(bits);
    H.clockPulse();
    const afterWrap = H.readNumber(bits);
    const wrapOk = okBase && beforeWrap === maxVal && afterWrap === 0;
    runItems.push({
      name: `Taşma / Mod-${maxVal + 1} döngüsü (${maxVal} → 0 geçişi; gözlenen: ${beforeWrap} → ${afterWrap})`,
      ok: wrapOk, pts: wrapOk ? 5 : 0, max: 5
    });
    runPts += wrapOk ? 5 : 0;

    return { setupPts, setupItems, runPts, runItems };
  } finally {
    undoOsc();
  }
}

if (typeof module !== 'undefined') {
  module.exports = { SINAV_AYARLARI, TT_OPTS, SORU_BANKASI, SinavGrader };
}

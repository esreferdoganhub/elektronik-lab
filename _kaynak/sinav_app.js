/* ================= Öğrenci Sınav Arayüzü (sinav/sayisal-tasarim.html) ================= */
/*
  Kurallar:
  - Hazır deney, devre şeması, entegre doğruluk tablosu veya dış bağlantı içermez.
  - Öğrenciye hiçbir otomatik puan / doğru-yanlış bilgisi göstermez.
  - Her hamleyi localStorage'da yedekler; teslimde hem Google Sheets'e gönderir hem yerel arşive yazar.
*/

const EXAM_STORAGE_KEY = 'sayisalSinavAktif_v1';
const EXAM_ARCHIVE_KEY = 'sayisalSinavArsiv_v1';
const EXAM_CLOSE_KEY = 'sayisalSinavKapanma_v1';

/* Sınavda yalnızca sayısal tasarım bileşenleri gösterilir (hazır sayıcı 74LS93 vb. çıkarıldı) */
const EXAM_PCATS = [
  ['Sayısal Kapılar (14 pin)', ['ic7408', 'ic7432', 'ic7400', 'ic7402', 'ic7404', 'ic7486']],
  ['Mandal ve Flip-Flop', ['ic74279', 'ic7475', 'ic7474', 'ic7476']],
  ['Anahtar & Pasif Elemanlar', ['dip4', 'res', 'led', 'btn', 'sw']]
];
PCATS.length = 0;
EXAM_PCATS.forEach(c => PCATS.push(c));

/* Sınavda öğrenciye hiçbir doğru/yanlış bağlantı, besleme veya kısa devre uyarısı (yeşil/kırmızı #fb, #dsSup) GÖSTERME! */
say = () => {
  const f = $('#fb');
  if (f) { f.hidden = true; f.textContent = ''; f.className = ''; }
};
dsSupplyText = () => ({ cls: '', txt: '' });
updateICLive = () => {};
(function hideExamFeedbackBox() {
  const f = $('#fb');
  if (f) { f.hidden = true; f.textContent = ''; f.className = ''; }
})();

/* Datasheet kartında doğruluk tablosunu, besleme uyarısını ve canlı voltaj ipuçlarını GİZLE — yalnızca statik bacak şeması (pinout) göster */
renderICCard = function renderExamICCard() {
  const c = $('#icCard');
  if (!c) return;
  const dips = ELS.filter(e => TYPES[e.type].dip);
  const tgt = activeICTarget();
  c.hidden = false;
  if (!tgt) {
    c.innerHTML = `<div class="stepno">Bacak Şeması (Pinout)</div><h2>Entegre seçilmedi</h2>
     <p style="margin:4px 0;color:var(--sub);font-size:.84rem">Soldaki <b>Bileşenler</b> panelinden bir entegre seçtiğinizde veya breadboard'a yerleştirdiğinizde bacak numaraları (pinout) burada görünür.</p>`;
    return;
  }
  const sp = IC_LIB.SPECS[tgt.type];
  const tabs = dips.length > 1
    ? `<div class="ds-tabs">${dips.map(d => `<button class="ds-tab${tgt.el === d ? ' on' : ''}" data-icsel="${d.id}">${IC_LIB.SPECS[d.type].code} <small>(#${d.at[0] + 1})</small></button>`).join('')}</div>`
    : '';
  const pinStaticText = (pn) => {
    const p = sp.pins && sp.pins[pn - 1];
    return p ? `<b>Pin ${pn}</b>: ${p[0]}${p[1] ? ' — ' + p[1] : ''}` : `Pin ${pn}`;
  };
  c.innerHTML = `<div class="ds-head"><span class="stepno">Bacak Şeması · ${sp.pkg}</span></div>
   <h2>${sp.code} (${sp.pkg})</h2>${tabs}
   <div class="ds-wrap" id="dsWrap">${IC_LIB.datasheetSVG(sp, null, null, null, null, DS_HOVER_PIN)}</div>
   <div class="ds-pininfo" id="dsPinInfo">${DS_HOVER_PIN ? pinStaticText(DS_HOVER_PIN) : 'İmleci bacakların üzerine getirerek bacak numarasını ve görevini görebilirsiniz.'}</div>`;
  c.querySelectorAll('[data-icsel]').forEach(b => {
    b.onclick = () => {
      ICSEL = +b.dataset.icsel;
      const el = elById(ICSEL);
      if (el) SEL = el;
      DS_HOVER_PIN = null;
      VER++; renderProps(); renderICCard();
    };
  });
  const wrap = $('#dsWrap');
  if (wrap) {
    wrap.addEventListener('pointermove', e => {
      const g = e.target.closest('[data-dpin]');
      const pn = g ? +g.dataset.dpin : null;
      if (pn !== DS_HOVER_PIN) {
        DS_HOVER_PIN = pn;
        const t2 = activeICTarget(), h2 = t2 && t2.el ? pinHoles(t2.el) : null;
        const pi = $('#dsPinInfo');
        if (pi && t2) pi.innerHTML = pn ? pinStaticText(pn) : 'İmleci bacakların üzerine getirerek bacak numarasını ve görevini görebilirsiniz.';
        if (pn && h2) { const hole = h2[pn - 1]; hlNet(hole, [hole]); } else hlNet(null);
      }
    });
    wrap.addEventListener('pointerleave', () => {
      if (DS_HOVER_PIN !== null) {
        DS_HOVER_PIN = null; hlNet(null);
        const pi = $('#dsPinInfo');
        if (pi) pi.textContent = 'İmleci bacakların üzerine getirerek bacak numarasını ve görevini görebilirsiniz.';
      }
    });
  }
};

/* Ana döngüdeki deney adımı kontrolü sınavda boş fonksiyon olur */
function checkStep() {}
function renderMonitor() {}

/* ---------- Sınav Durumu ---------- */
const EXAM = {
  started: false,
  submitted: false,
  sending: false,
  student: { name: '', no: '', group: 'A' },
  qIds: [],
  curIdx: 0,
  startTime: 0,
  durationMs: SINAV_AYARLARI.sureDakika * 60 * 1000,
  blurCount: 0,
  boards: {},       // qId -> snapState JSON string
  tables: {},       // qId -> { "row_col": "değer" }
  y16States: {},    // qId -> sw dizisi
  timerId: null,
  lastPayload: null,
  /* Süre telafisi ve olay günlüğü */
  compMs: 0,        // kesinti nedeniyle otomatik geri verilen süre
  lostMs: 0,        // telafi edilmeyen kesinti süresi (üst sınır aşıldığında)
  extraMs: 0,       // gözetmenin masa başından verdiği ek süre
  remoteExtraMs: 0, // gözetmenin uzaktan (canlı) verdiği genel + öğrenciye özel ek süre
  events: [],       // olay günlüğü
  warned5: false,
  warned1: false,
  sentOk: false,
  blurAt: 0,
  kapanmaSayisi: 0,
  sonKapanmaSaati: '',
  cloudBackupTimer: null,
  _lastCloseRecAt: 0,
  colorMap: null    // öğrenciye özel otomatik kablo renk haritası (+5V kırmızı, GND siyah sabit)
};

/* Sunucuya (Google Sheets Oturumlar sekmesi) kapanma veya 3 dk otomatik bulut yedeği gönder */
function sendSessionEvent(tip, detay, extra) {
  const url = (SINAV_AYARLARI.scriptUrl || '').trim();
  if (!url || url.includes('BURAYA_SCRIPT_ID_YAPISTIRIN') || !EXAM.started) return;
  const payload = Object.assign({
    action: 'sessionEvent',
    tarih: new Date().toISOString(),
    ogrenciNo: EXAM.student.no,
    adSoyad: EXAM.student.name,
    grup: EXAM.student.group,
    tip,
    kapanmaSaati: extra && extra.kapanmaSaati ? extra.kapanmaSaati : '',
    detay: detay || ''
  }, extra || {});
  const body = JSON.stringify(payload);
  try {
    if (navigator.sendBeacon) {
      const ok = navigator.sendBeacon(url, new Blob([body], { type: 'text/plain;charset=utf-8' }));
      if (ok) return;
    }
  } catch (e) {}
  try {
    fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body, keepalive: true }).catch(() => {});
  } catch (e) {}
}

function recordIntentionalClose(kaynak) {
  if (!EXAM.started || EXAM.submitted) return;
  const now = Date.now();
  if (now - (EXAM._lastCloseRecAt || 0) < 2000) return;
  EXAM._lastCloseRecAt = now;
  const saatStr = new Date(now).toLocaleTimeString('tr-TR');
  saveCurrentQuestionState();
  EXAM.kapanmaSayisi = (EXAM.kapanmaSayisi || 0) + 1;
  EXAM.sonKapanmaSaati = saatStr;
  logEvent('kapatma', `Bilgisayar/pencere kapatıldı (${kaynak}) · Saat: ${saatStr}`);
  persistDraft();
  try {
    localStorage.setItem(EXAM_CLOSE_KEY, JSON.stringify({ ts: now, saat: saatStr, kaynak }));
  } catch (e) {}
  sendSessionEvent('bilerek_kapatma', `Bilgisayar/pencere kapatıldı (${kaynak})`, { kapanmaSaati: saatStr });
}

function startCloudBackup() {
  if (EXAM.cloudBackupTimer) clearInterval(EXAM.cloudBackupTimer);
  if (EXAM.liveBeatTimer) clearInterval(EXAM.liveBeatTimer);
  if (EXAM.configPollTimer) clearInterval(EXAM.configPollTimer);
  /* Başlangıç sinyali + her 35 sn'de bir hafif canlı takip sinyali (Mac Yönetici Canlı Takip için) */
  const sendBeat = (tip) => {
    if (!EXAM.started || EXAM.submitted) return;
    const rem = formatRemaining(Math.max(0, remainingMs()));
    const q = EXAM.qIds[EXAM.curIdx] ? `Soru ${EXAM.curIdx + 1}` : '';
    sendSessionEvent(tip, `${q} · Kalan ${rem} · Odak kaybı: ${EXAM.blurCount}`);
  };
  sendBeat('basladi');
  syncLiveConfig();
  EXAM.configPollTimer = setInterval(() => {
    if (!EXAM.started || EXAM.submitted) {
      clearInterval(EXAM.configPollTimer); EXAM.configPollTimer = null;
      return;
    }
    syncLiveConfig();
  }, 10000);
  EXAM.liveBeatTimer = setInterval(() => {
    if (!EXAM.started || EXAM.submitted) {
      clearInterval(EXAM.liveBeatTimer); EXAM.liveBeatTimer = null;
      return;
    }
    sendBeat('kalp_atisi');
  }, 35000);
  EXAM.cloudBackupTimer = setInterval(() => {
    if (!EXAM.started || EXAM.submitted) {
      clearInterval(EXAM.cloudBackupTimer); EXAM.cloudBackupTimer = null;
      return;
    }
    saveCurrentQuestionState();
    const backup = {
      curIdx: EXAM.curIdx,
      boards: EXAM.boards,
      tables: EXAM.tables,
      y16States: EXAM.y16States,
      kapanmaSayisi: EXAM.kapanmaSayisi || 0,
      sonKapanmaSaati: EXAM.sonKapanmaSaati || ''
    };
    sendSessionEvent('otomatik_yedek', '3 dk otomatik bulut yedeği', { yedekJson: JSON.stringify(backup) });
  }, 180000);
}

/* ---------- Öğrenciye Özel Otomatik Kablo Renklendirme (Kopya Önleme) ---------- */
/* +5 V her zaman kırmızı, GND her zaman siyah; giriş/çıkış rolleri her öğrencide farklı renklenir */
const EXAM_SIG_PALETTE = [
  '#1d4ed8', // Mavi
  '#15803d', // Yeşil
  '#d97706', // Turuncu
  '#7c3aed', // Mor
  '#0891b2', // Camgöbeği
  '#db2777', // Pembe
  '#65a30d', // Zeytin
  '#4338ca'  // İndigo
];

function buildStudentColorMap(seedStr) {
  let h = 2166136261 >>> 0;
  const s = String(seedStr || '0');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  const arr = EXAM_SIG_PALETTE.slice();
  let x = (h || 135792468) >>> 0;
  for (let i = arr.length - 1; i > 0; i--) {
    x ^= (x << 13) >>> 0;
    x ^= (x >>> 17) >>> 0;
    x ^= (x << 5) >>> 0;
    const j = (x >>> 0) % (i + 1);
    const tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
  }
  return {
    vcc: '#e63946',
    gnd: '#111',
    set: arr[0],
    reset: arr[1],
    pre: arr[2],
    clr: arr[3],
    clk: arr[4],
    q: arr[5],
    qn: arr[6],
    mid: arr[7]
  };
}

const EXAM_ROLE_PRIO = { vcc: 100, gnd: 95, clk: 80, pre: 75, clr: 70, set: 65, reset: 60, q: 50, qn: 45, mid: 10 };

function autoColorExamWires() {
  if (!EXAM.started) return;
  if (!EXAM.colorMap) {
    EXAM.colorMap = buildStudentColorMap((EXAM.student.no || '') + '|' + (EXAM.student.name || ''));
  }
  const cm = EXAM.colorMap;
  const curQId = EXAM.qIds[EXAM.curIdx] || '';
  const isCounter = curQId.startsWith('sayici_');

  /* Kablolar üzerinden bağlı elektrik ağlarını (Union-Find) kur */
  const parent = new Map();
  const find = k => {
    if (!parent.has(k)) parent.set(k, k);
    let r = k;
    while (parent.get(r) !== r) r = parent.get(r);
    while (parent.get(k) !== r) { const nx = parent.get(k); parent.set(k, r); k = nx; }
    return r;
  };
  const unite = (a, b) => { if (a && b) parent.set(find(a), find(b)); };

  const wires = ELS.filter(e => e.type === 'wire' && !e.burnt && e.pins && e.pins.length >= 2);
  if (!wires.length) return;
  wires.forEach(w => {
    const n0 = netOf(w.pins[0].h), n1 = netOf(w.pins[1].h);
    if (n0 && n1) unite(n0, n1);
  });

  const bestRole = new Map();
  const mark = (net, role) => {
    if (!net || !role) return;
    const root = find(net);
    const prev = bestRole.get(root);
    if (!prev || EXAM_ROLE_PRIO[role] > EXAM_ROLE_PRIO[prev]) bestRole.set(root, role);
  };

  /* 1) Sabit güç rayları ve Y-0016 soketleri */
  const netRole = net => {
    if (!net) return null;
    if (net === 'RT+' || net === 'RB+' || net === 'Y_P5') return 'vcc';
    if (net === 'RT-' || net === 'RB-' || net === 'Y_GND') return 'gnd';
    if (net === 'Y_CLK' || net === 'Y_PLSP' || net === 'Y_PLSN') return 'clk';
    if (net === 'Y_SW_0') return isCounter ? 'clr' : 'set';
    if (net === 'Y_SW_1') return 'reset';
    if (net === 'Y_SW_2') return 'pre';
    if (net === 'Y_SW_3') return 'clr';
    if (/^Y_L[0246]$/.test(net) || /^Y_H[12][AC]$/.test(net)) return 'q';
    if (/^Y_L[1357]$/.test(net) || /^Y_H[12][BD]$/.test(net)) return 'qn';
    return null;
  };
  wires.forEach(w => {
    w.pins.forEach(p => {
      const n = netOf(p.h);
      const r = netRole(n);
      if (r) mark(n, r);
    });
  });

  /* 2) Breadboard üzerindeki entegre pin rollerini de ağa işle */
  ELS.forEach(el => {
    if (!TYPES[el.type] || !TYPES[el.type].dip) return;
    const sp = IC_LIB.SPECS[el.type];
    if (!sp || !sp.pins) return;
    const hs = pinHoles(el);
    sp.pins.forEach((pin, idx) => {
      const n = netOf(hs[idx]);
      if (!n) return;
      if (pin.dir === 'vcc') { mark(n, 'vcc'); return; }
      if (pin.dir === 'gnd') { mark(n, 'gnd'); return; }
      const nm = pin.name || '';
      if (/CLK|CKA|CKB/i.test(nm)) mark(n, 'clk');
      else if (/PRE|1-2C|3-4C/i.test(nm)) mark(n, 'pre');
      else if (/CLR|R0/i.test(nm)) mark(n, 'clr');
      else if (/^[1-4](J|D)|S̄/i.test(nm)) mark(n, 'set');
      else if (/^[1-4]K|R̄/i.test(nm)) mark(n, 'reset');
      else if (/~[1-4]Q|[1-4]Q̄/i.test(nm)) mark(n, 'qn');
      else if (/^[1-4]Q$|^Q[A-D]$/i.test(nm)) mark(n, 'q');
    });
  });

  /* 3) Her kabloya bileşeninin rol rengini uygula */
  let changed = false;
  wires.forEach(w => {
    const n0 = netOf(w.pins[0].h), n1 = netOf(w.pins[1].h);
    const role = (n0 && bestRole.get(find(n0))) || (n1 && bestRole.get(find(n1))) || 'mid';
    const col = cm[role] || cm.mid;
    if (w.props.color !== col) {
      w.props.color = col;
      changed = true;
    }
  });
  if (changed) VER++;
}

const _origExamBuild = build;
build = function examAutoColorBuild() {
  autoColorExamWires();
  return _origExamBuild();
};
const EXAM_BEAT_KEY = 'sayisalSinavNabiz_v1';
const KESINTI_ESIK_MS = 15000;
const OTO_TELAFI_MAX_MS = (SINAV_AYARLARI.otomatikTelafiDk || 10) * 60 * 1000;
let hiddenDuringGap = false;
let lastBeat = 0;
let retryTimer = null;

/* ---------- Zaman hesapları ---------- */
function elapsedMs() {
  return Math.max(0, Date.now() - EXAM.startTime - EXAM.compMs);
}
function remainingMs() {
  return EXAM.durationMs + EXAM.extraMs + (EXAM.remoteExtraMs || 0) - elapsedMs();
}
function fmtDk(ms) {
  const sn = Math.round(ms / 1000);
  const m = Math.floor(sn / 60), s = sn % 60;
  return m ? `${m} dk ${s} sn` : `${s} sn`;
}

/* ---------- Olay günlüğü ---------- */
function logEvent(tip, detay) {
  EXAM.events.push({ t: new Date().toISOString(), tip, detay: detay || '' });
  if (EXAM.events.length > 300) EXAM.events.splice(0, EXAM.events.length - 300);
}

/* Kesinti algılama: sayfa açıkken 15 sn'den uzun nabız boşluğu = elektrik, uyku, donma ya da kapanma */
function handleGap(gapMs, kaynak) {
  const maxPossibleGap = Math.max(0, Date.now() - (EXAM.startTime || Date.now()));
  gapMs = Math.min(gapMs, maxPossibleGap);
  if (gapMs < KESINTI_ESIK_MS) return;
  if (kaynak === 'gizli') {
    logEvent('gizli_sekme', `Sayfa ${fmtDk(gapMs)} görünmez durumdaydı (telafi verilmedi)`);
    return;
  }
  const kalan = Math.max(0, OTO_TELAFI_MAX_MS - EXAM.compMs);
  /* Telafi, çıkış anından önceki geçen süreyi asla geri saramaz (süre 40:00'a sıfırlanmaz!) */
  const maxSafeComp = Math.max(0, Date.now() - EXAM.startTime - (EXAM.savedElapsedMs || 0) - EXAM.compMs);
  const telafi = Math.min(gapMs, kalan, maxSafeComp);
  EXAM.compMs += telafi;
  EXAM.lostMs += Math.max(0, gapMs - telafi);
  logEvent('kesinti', `${kaynak === 'acilis' ? 'Sayfa kapalıydı' : 'Sayfa yanıt vermedi'}: ${fmtDk(gapMs)} · otomatik telafi ${fmtDk(telafi)}${gapMs > telafi ? ' · telafi edilmeyen ' + fmtDk(gapMs - telafi) : ''}`);
  persistDraft();
  if (telafi > 0) showBanner(`Kesinti algılandı (${fmtDk(gapMs)}). ${fmtDk(telafi)} süre otomatik geri verildi.${gapMs > telafi ? ' Kalan kayıp için gözetmene başvurun.' : ''}`, 'info', 9000);
  else showBanner(`Kesinti algılandı (${fmtDk(gapMs)}). Otomatik telafi sınırı doldu; ek süre için gözetmene başvurun.`, 'warn', 12000);
}

function beat() {
  lastBeat = Date.now();
  try { localStorage.setItem(EXAM_BEAT_KEY, String(lastBeat)); } catch (e) {}
  if (EXAM.started && !EXAM.submitted) {
    saveCurrentQuestionState();
  }
}

/* ---------- Uyarı bandı ve ses ---------- */
function showBanner(msg, kind, ms) {
  let b = document.getElementById('examBanner');
  if (!b) {
    b = document.createElement('div');
    b.id = 'examBanner';
    document.body.appendChild(b);
  }
  b.className = 'ex-banner ' + (kind || 'info');
  b.textContent = msg;
  b.hidden = false;
  clearTimeout(showBanner.t);
  if (ms) showBanner.t = setTimeout(() => { b.hidden = true; }, ms);
}
function examBeep(n) {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    examBeep.ctx = examBeep.ctx || new AC();
    const ctx = examBeep.ctx;
    if (ctx.state !== 'running') ctx.resume();
    for (let i = 0; i < (n || 1); i++) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = 880;
      const t0 = ctx.currentTime + i * 0.35;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.25, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.25);
      o.connect(g); g.connect(ctx.destination);
      o.start(t0); o.stop(t0 + 0.27);
    }
  } catch (e) {}
}

/* ---------- Gözetmen ek süre paneli (PIN yalnızca SHA-256 özeti olarak gömülüdür) ---------- */
async function sha256Hex(text) {
  if (!(window.crypto && crypto.subtle)) throw new Error('Bu tarayıcı güvenli şifre doğrulamayı desteklemiyor.');
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
}
let pinFails = 0, pinLockUntil = 0;
function showProctorModal() {
  if (!EXAM.started || EXAM.submitted) return;
  const m = $('#examModal');
  m.hidden = false;
  const hasPin = !!SINAV_AYARLARI.gozetmenPinHash;
  m.innerHTML = `<div class="ex-modal-card" style="max-width:460px;text-align:left">
    <div class="ex-badge">GÖZETMEN İŞLEMİ</div>
    <h2 style="text-align:left">🛡 Ek Süre Ver</h2>
    <p style="font-size:.84rem;color:var(--sub);margin:2px 0 10px">Öğrenci: <b>${escapeHtml(EXAM.student.name)}</b> (${escapeHtml(EXAM.student.no)}) · Kalan: <b>${formatRemaining(remainingMs())}</b><br>
    Otomatik telafi: <b>${fmtDk(EXAM.compMs)}</b> · Telafi edilmeyen kesinti: <b>${fmtDk(EXAM.lostMs)}</b> · Verilen ek süre: <b>${fmtDk(EXAM.extraMs)}</b></p>
    ${hasPin ? '' : '<div class="ex-err">Gözetmen PIN tanımlı değil. Sınav sayfası <code>build_sinav.py --gozetmen-pin</code> ile derlenmelidir.</div>'}
    <div class="ex-form">
      <label>Ek süre
        <div class="ex-grp-pick" style="grid-template-columns:repeat(4,1fr)">
          ${[5, 10, 15, 20].map((d, i) => `<button type="button" class="grp-btn${i === 0 ? ' on' : ''}" data-dk="${d}">+${d} dk</button>`).join('')}
        </div>
      </label>
      <label>Neden
        <select id="pxReason" style="padding:8px;border:1.5px solid var(--line);border-radius:9px;font-size:.9rem">
          <option>Elektrik kesintisi / PC kapandı</option>
          <option>Bilgisayar değiştirildi / donanım arızası</option>
          <option>Simülatör veya tarayıcı donması</option>
          <option>İnternet / ağ sorunu</option>
          <option>Engel durumu / sağlık</option>
          <option>Diğer</option>
        </select>
      </label>
      <label>Açıklama (isteğe bağlı)
        <input id="pxNote" type="text" placeholder="Örn: 12 numaralı PC'den 7'ye taşındı" autocomplete="off">
      </label>
      <label>Gözetmen PIN
        <input id="pxPin" type="password" autocomplete="off" ${hasPin ? '' : 'disabled'}>
      </label>
      <div id="pxErr" class="ex-err" hidden></div>
      <div style="display:flex;gap:8px;margin-top:4px">
        <button type="button" class="b" id="pxCancel" style="flex:1">Vazgeç</button>
        <button type="button" class="ex-btn-pri" id="pxOk" style="flex:2" ${hasPin ? '' : 'disabled'}>Ek Süreyi Onayla</button>
      </div>
    </div>
  </div>`;
  let dk = 5;
  m.querySelectorAll('[data-dk]').forEach(b => {
    b.onclick = () => { dk = +b.dataset.dk; m.querySelectorAll('[data-dk]').forEach(x => x.classList.toggle('on', x === b)); };
  });
  $('#pxCancel').onclick = () => { m.hidden = true; m.innerHTML = ''; };
  const err = $('#pxErr');
  const ok = async () => {
    if (Date.now() < pinLockUntil) { err.hidden = false; err.textContent = `Çok fazla hatalı deneme. ${Math.ceil((pinLockUntil - Date.now()) / 1000)} sn bekleyin.`; return; }
    const pin = ($('#pxPin').value || '').trim();
    let h = '';
    try {
      await syncLiveConfig();
      h = await sha256Hex((SINAV_AYARLARI.gozetmenPinTuz || '') + pin);
    }
    catch (e) { err.hidden = false; err.textContent = e.message; return; }
    if (h !== SINAV_AYARLARI.gozetmenPinHash) {
      pinFails++;
      logEvent('pin_hatali', `Hatalı gözetmen PIN denemesi (${pinFails})`);
      if (pinFails >= 3) { pinLockUntil = Date.now() + 60000; pinFails = 0; }
      persistDraft();
      err.hidden = false; err.textContent = 'PIN hatalı.';
      return;
    }
    pinFails = 0;
    const reason = $('#pxReason').value, note = ($('#pxNote').value || '').trim();
    EXAM.extraMs += dk * 60000;
    if (remainingMs() > 5 * 60000) EXAM.warned5 = false;
    if (remainingMs() > 60000) EXAM.warned1 = false;
    logEvent('ek_sure', `+${dk} dk · ${reason}${note ? ' · ' + note : ''}`);
    persistDraft();
    m.hidden = true; m.innerHTML = '';
    renderExamHeader();
    showBanner(`Gözetmen tarafından +${dk} dakika ek süre verildi.`, 'ok', 8000);
  };
  $('#pxOk').onclick = ok;
  $('#pxPin').addEventListener('keydown', e => { if (e.key === 'Enter') ok(); });
  if (hasPin) $('#pxPin').focus();
}

function isSEBBrowser() {
  return /SEB\//i.test(navigator.userAgent || '') || typeof window.SafeExamBrowser !== 'undefined';
}

function emptyBoardSnap() {
  clearBoard();
  Y16.show = true; Y16.on = true; Y16.sw.fill(0); Y16.pulse = 0; Y16.freq = 1;
  return snapState();
}

function saveCurrentQuestionState() {
  if (!EXAM.started || EXAM.submitted) return;
  const qId = EXAM.qIds[EXAM.curIdx];
  if (!qId) return;
  EXAM.boards[qId] = snapState();
  EXAM.y16States[qId] = Y16.sw.slice();
  persistDraft();
}

function persistDraft() {
  if (!EXAM.started) return;
  try {
    localStorage.setItem(EXAM_STORAGE_KEY, JSON.stringify({
      started: EXAM.started,
      submitted: EXAM.submitted,
      student: EXAM.student,
      qIds: EXAM.qIds,
      curIdx: EXAM.curIdx,
      startTime: EXAM.startTime,
      durationMs: EXAM.durationMs,
      blurCount: EXAM.blurCount,
      boards: EXAM.boards,
      tables: EXAM.tables,
      y16States: EXAM.y16States,
      lastPayload: EXAM.lastPayload,
      compMs: EXAM.compMs,
      lostMs: EXAM.lostMs,
      extraMs: EXAM.extraMs,
      remoteExtraMs: EXAM.remoteExtraMs || 0,
      events: EXAM.events,
      warned5: EXAM.warned5,
      warned1: EXAM.warned1,
      sentOk: EXAM.sentOk,
      kapanmaSayisi: EXAM.kapanmaSayisi || 0,
      sonKapanmaSaati: EXAM.sonKapanmaSaati || '',
      savedElapsedMs: elapsedMs(),
      colorMap: EXAM.colorMap
    }));
  } catch (e) {}
}

function loadQuestionToBoard(idx, skipSave) {
  if (!skipSave && EXAM.started && !EXAM.submitted && EXAM.qIds[EXAM.curIdx]) {
    EXAM.boards[EXAM.qIds[EXAM.curIdx]] = snapState();
    EXAM.y16States[EXAM.qIds[EXAM.curIdx]] = Y16.sw.slice();
  }
  EXAM.curIdx = idx;
  const qId = EXAM.qIds[idx];
  Y16.show = true; Y16.on = true; Y16.pulse = 0;
  const swSaved = EXAM.y16States[qId];
  for (let i = 0; i < 8; i++) Y16.sw[i] = swSaved ? (swSaved[i] || 0) : 0;
  if (EXAM.boards[qId]) {
    applySnap(EXAM.boards[qId]);
  } else {
    clearBoard();
    EXAM.boards[qId] = snapState();
  }
  SEL = null; ICSEL = null; PLACE = null; TOOL = null; WIRE0 = null;
  histReset();
  needBuild = true; VER++;
  renderTools();
  renderICCard();
  renderExamHeader();
  renderQuestionPanel();
  persistDraft();
}

function countQuestionProgress(qId) {
  const q = SORU_BANKASI[qId];
  if (!q) return { parts: 0, ttDone: 0, ttTotal: 0 };
  let parts = 0;
  try {
    const snap = qId === EXAM.qIds[EXAM.curIdx] ? JSON.parse(snapState()) : (EXAM.boards[qId] ? JSON.parse(EXAM.boards[qId]) : null);
    if (snap && snap.els) parts = snap.els.length;
  } catch (e) {}
  let ttTotal = 0, ttDone = 0;
  const ans = EXAM.tables[qId] || {};
  q.table.rows.forEach((r, ri) => {
    r.ans.forEach((_, ci) => {
      ttTotal++;
      const v = ans[`${ri}_${ci}`];
      if (v && v !== 'Seç…') ttDone++;
    });
  });
  return { parts, ttDone, ttTotal };
}

function formatRemaining(ms) {
  const sec = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(sec / 60), s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function renderExamHeader() {
  const bar = $('#examTopBar');
  if (!bar) return;
  if (!EXAM.started) { bar.innerHTML = ''; return; }
  const rem = Math.max(0, remainingMs());
  const timerCls = rem <= 60000 ? 'ex-timer danger' : rem <= 300000 ? 'ex-timer warn' : 'ex-timer';
  const bonus = EXAM.extraMs + (EXAM.remoteExtraMs || 0) + EXAM.compMs;
  const bonusTxt = bonus >= 1000 ? `<span class="ex-bonus" title="Kesinti telafisi: ${fmtDk(EXAM.compMs)} · Gözetmen ek süresi: ${fmtDk(EXAM.extraMs + (EXAM.remoteExtraMs || 0))}">+${Math.round(bonus / 60000)} dk</span>` : '';

  const tabsHtml = EXAM.qIds.map((qId, i) => {
    const q = SORU_BANKASI[qId];
    const pr = countQuestionProgress(qId);
    const doneBadge = (pr.parts > 0 && pr.ttDone === pr.ttTotal) ? '✓' : `${pr.ttDone}/${pr.ttTotal} tablo · ${pr.parts} parça`;
    return `<button class="ex-qtab${EXAM.curIdx === i ? ' on' : ''}" data-qi="${i}">
      <span class="qn">Soru ${i + 1} (${q.maxPts}p)</span>
      <span class="qt">${q.topic}</span>
      <span class="qs">${doneBadge}</span>
    </button>`;
  }).join('');

  bar.innerHTML = `
    <div class="ex-stu">
      <span class="ex-grp">GRUP ${EXAM.student.group}</span>
      <div><b>${escapeHtml(EXAM.student.name)}</b><small>${escapeHtml(EXAM.student.no)}</small></div>
    </div>
    <div class="ex-qtabs">${tabsHtml}</div>
    <div class="ex-actions">
      <div class="${timerCls}" id="examTimer" title="Kalan sınav süresi">⏱ ${formatRemaining(rem)}</div>${bonusTxt}
      <button class="ex-proctor" id="btnProctor" title="Yalnızca gözetmen: ek süre ver">🛡 Gözetmen</button>
      <button class="ex-submit" id="btnFinishExam" ${EXAM.submitted ? 'disabled' : ''}>✓ Sınavı Bitir ve Teslim Et</button>
    </div>`;

  bar.querySelectorAll('[data-qi]').forEach(b => {
    b.onclick = () => {
      const idx = +b.dataset.qi;
      if (idx !== EXAM.curIdx) loadQuestionToBoard(idx);
    };
  });
  const fin = $('#btnFinishExam');
  if (fin) fin.onclick = () => confirmAndSubmitExam(false);
  const px = $('#btnProctor');
  if (px) px.onclick = showProctorModal;
}

function renderQuestionPanel() {
  const qBox = $('#examQuestionBox');
  const ttBox = $('#lessonCard');
  if (!qBox || !ttBox || !EXAM.started) return;
  const qId = EXAM.qIds[EXAM.curIdx];
  const q = SORU_BANKASI[qId];
  if (!q) return;

  qBox.innerHTML = `
    <div class="ex-qhead">
      <div>
        <span class="ex-badge">SORU ${EXAM.curIdx + 1} / ${EXAM.qIds.length} · ${q.maxPts} PUAN</span>
        <span class="ex-rubric-hint">Puanlama: Tablo ${q.rubric.tablePts}p + Devre Kurulumu ${q.rubric.setupPts}p + Çalıştırma &amp; Durumlar ${q.rubric.runPts}p</span>
        <h2>${q.title}</h2>
      </div>
    </div>
    <p class="ex-qdesc">${q.desc}</p>
    <div class="ex-qgrid">
      <div class="ex-pinbox">
        <h4>Y-0016 Mini Zorunlu Bağlantı Uçları</h4>
        <table>
          ${q.pins.map(([pin, desc]) => `<tr><td><code>${pin}</code></td><td>${desc}</td></tr>`).join('')}
        </table>
      </div>
      ${(typeof EX_SCHEM !== 'undefined' && EX_SCHEM[qId]) ? `<div class="ex-schembox">
        <h4>Devre Şeması</h4>
        <div class="schbox">${EX_SCHEM[qId]}</div>
      </div>` : ''}
      <div class="ex-rulebox">
        <h4>Kurulum Kuralları</h4>
        <ul>${q.rules.map(r => `<li>${r}</li>`).join('')}</ul>
      </div>
    </div>`;

  /* Yan panelde öğrencinin dolduracağı Doğruluk / Durum Tablosu */
  const opts = TT_OPTS[q.table.type] || TT_OPTS.bit;
  const saved = EXAM.tables[qId] || {};
  const inCount = q.table.rows[0].ins.length;

  let ths = q.table.headers.map((h, idx) => `<th class="${idx >= inCount ? 'ans-col' : ''}">${h}</th>`).join('');
  let trs = q.table.rows.map((r, ri) => {
    const insTd = r.ins.map(v => `<td class="in-cell">${v}</td>`).join('');
    const ansTd = r.ans.map((_, ci) => {
      const key = `${ri}_${ci}`;
      const curVal = saved[key] || 'Seç…';
      return `<td class="ans-cell"><select data-tt="${key}" class="tt-sel${curVal !== 'Seç…' ? ' filled' : ''}">
        ${opts.map(o => `<option value="${o}" ${o === curVal ? 'selected' : ''}>${o}</option>`).join('')}
      </select></td>`;
    }).join('');
    return `<tr>${insTd}${ansTd}</tr>`;
  }).join('');

  ttBox.innerHTML = `
    <div class="stepno">1. Bölüm · Tablo Yanıtı</div>
    <h2>${q.table.title}</h2>
    <p style="font-size:.82rem;color:var(--sub);margin:2px 0 8px">Her satır için çıkış durumunu seçiniz. Seçimleriniz otomatik kaydedilir.</p>
    <div class="tt-wrap"><table class="ex-tt"><thead><tr>${ths}</tr></thead><tbody>${trs}</tbody></table></div>`;

  ttBox.querySelectorAll('[data-tt]').forEach(sel => {
    sel.onchange = () => {
      if (!EXAM.tables[qId]) EXAM.tables[qId] = {};
      EXAM.tables[qId][sel.dataset.tt] = sel.value;
      sel.classList.toggle('filled', sel.value !== 'Seç…');
      persistDraft();
      renderExamHeader();
    };
  });
}

function escapeHtml(s) {
  return String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/* ---------- Geri Sayım ve Otomatik Kayıt ---------- */
function startExamTimer() {
  if (EXAM.timerId) clearInterval(EXAM.timerId);
  if (!lastBeat) beat();
  const tick = () => {
    if (!EXAM.started || EXAM.submitted) return;
    const now = Date.now();
    const gap = now - lastBeat;
    if (gap >= KESINTI_ESIK_MS) handleGap(gap, (document.hidden || hiddenDuringGap) ? 'gizli' : 'donma');
    if (!document.hidden) hiddenDuringGap = false;
    beat();
    const rem = remainingMs();
    const el = $('#examTimer');
    if (el) {
      el.textContent = '⏱ ' + formatRemaining(rem);
      el.className = rem <= 60000 ? 'ex-timer danger' : rem <= 300000 ? 'ex-timer warn' : 'ex-timer';
    }
    if (!EXAM.warned5 && rem <= 5 * 60000 && rem > 60000) {
      EXAM.warned5 = true; logEvent('uyari', 'Son 5 dakika uyarısı'); persistDraft();
      showBanner('⚠ Son 5 dakika! Tablolarınızı ve devrelerinizi kontrol ediniz.', 'warn', 10000); examBeep(2);
    }
    if (!EXAM.warned1 && rem <= 60000 && rem > 0) {
      EXAM.warned1 = true; logEvent('uyari', 'Son 1 dakika uyarısı'); persistDraft();
      showBanner('⚠ Son 1 dakika! Süre bitince sınav otomatik teslim edilecek.', 'bad', 15000); examBeep(3);
    }
    if (rem <= 0) {
      clearInterval(EXAM.timerId);
      logEvent('sure_doldu', 'Süre doldu, otomatik teslim');
      submitExamNow(true);
    }
  };
  EXAM.timerId = setInterval(tick, 1000);
  tick();
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) hiddenDuringGap = true;
});

/* Breadboard değişikliklerini otomatik taslağa yaz */
let lastSavedVer = -1;
setInterval(() => {
  if (EXAM.started && !EXAM.submitted && VER !== lastSavedVer) {
    lastSavedVer = VER;
    saveCurrentQuestionState();
    renderExamHeader();
  }
}, 2000);

/* ---------- Sınav Teslimi (Gizli Otomatik Puanlama + Google Sheets Gönderimi) ---------- */
function confirmAndSubmitExam() {
  if (EXAM.submitted || EXAM.sending) return;
  saveCurrentQuestionState();
  const warnings = [];
  EXAM.qIds.forEach((qId, i) => {
    const pr = countQuestionProgress(qId);
    if (pr.parts === 0) warnings.push(`• Soru ${i + 1}: Breadboard üzerinde hiç eleman/kablo yok.`);
    if (pr.ttDone < pr.ttTotal) warnings.push(`• Soru ${i + 1}: Doğruluk tablosunda ${pr.ttTotal - pr.ttDone} boş hücre var.`);
  });
  const warnTxt = warnings.length ? `\n\nDikkat (Eksikleriniz var):\n${warnings.join('\n')}\n` : '';
  if (!confirm(`Sınavı bitirip teslim etmek istediğinize emin misiniz?${warnTxt}\nTeslim ettikten sonra devrelerde değişiklik yapılamaz.`)) return;
  submitExamNow(false);
}

function buildSubmissionPayload(autoTimeUp) {
  saveCurrentQuestionState();
  const questionsData = EXAM.qIds.map(qId => {
    const snap = EXAM.boards[qId] || emptyBoardSnap();
    const tableAnswers = EXAM.tables[qId] || {};
    const report = SinavGrader.evaluateQuestion(qId, snap, tableAnswers);
    return {
      qId,
      title: SORU_BANKASI[qId].title,
      snap,
      tableAnswers,
      y16Sw: EXAM.y16States[qId] || [0,0,0,0,0,0,0,0],
      report
    };
  });
  const s1 = questionsData[0] ? questionsData[0].report.totalPts : 0;
  const s2 = questionsData[1] ? questionsData[1].report.totalPts : 0;
  const totalAuto = Math.round((s1 + s2) * 10) / 10;
  const teslimId = 'TSL-' + Date.now().toString(36).toUpperCase() + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();

  return {
    action: 'submit',
    teslimId,
    tarih: new Date().toISOString(),
    adSoyad: EXAM.student.name,
    ogrenciNo: EXAM.student.no,
    grup: EXAM.student.group,
    gecenSureSn: Math.round(elapsedMs() / 1000),
    sureDolduMu: !!autoTimeUp,
    odakKaybi: EXAM.blurCount,
    ekSureDk: Math.round((EXAM.extraMs + (EXAM.remoteExtraMs || 0)) / 60000),
    telafiSn: Math.round(EXAM.compMs / 1000),
    kesintiSn: Math.round((EXAM.compMs + EXAM.lostMs) / 1000),
    kapanmaSayisi: EXAM.kapanmaSayisi || 0,
    sonKapanmaSaati: EXAM.sonKapanmaSaati || '',
    olaylar: EXAM.events.slice(),
    userAgent: navigator.userAgent,
    s1Puan: s1,
    s2Puan: s2,
    otomatikToplamPuan: totalAuto,
    questions: questionsData
  };
}

async function submitExamNow(autoTimeUp) {
  if (EXAM.sending) return;
  EXAM.sending = true;
  paused = true;

  if (!EXAM.lastPayload) {
    logEvent('teslim', autoTimeUp ? 'Süre dolduğu için otomatik teslim' : 'Öğrenci teslim etti');
    EXAM.lastPayload = buildSubmissionPayload(autoTimeUp);
    /* Yerel arşive de mutlaka kaydet (internet kopsa bile bilgisayarda durur) */
    try {
      const arr = JSON.parse(localStorage.getItem(EXAM_ARCHIVE_KEY) || '[]');
      arr.push(EXAM.lastPayload);
      localStorage.setItem(EXAM_ARCHIVE_KEY, JSON.stringify(arr));
    } catch (e) {}
  }
  EXAM.submitted = true;
  persistDraft();
  showFinishModal('sending', autoTimeUp);

  const url = (SINAV_AYARLARI.scriptUrl || '').trim();
  if (!url || url.includes('BURAYA_SCRIPT_ID_YAPISTIRIN')) {
    EXAM.sending = false;
    showFinishModal('no_url', autoTimeUp);
    return;
  }

  try {
    const resp = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(EXAM.lastPayload)
    });
    const data = await resp.json();
    EXAM.sending = false;
    if (data && data.ok) {
      EXAM.sentOk = true;
      if (retryTimer) { clearInterval(retryTimer); retryTimer = null; }
      try {
        localStorage.removeItem(EXAM_STORAGE_KEY);
        localStorage.removeItem(EXAM_CLOSE_KEY);
        localStorage.removeItem(EXAM_BEAT_KEY);
      } catch (e) {}
      showFinishModal('ok', autoTimeUp);
    } else {
      scheduleRetry(autoTimeUp);
      showFinishModal('error', autoTimeUp, (data && data.error) || 'Sunucu yanıtı geçersiz.');
    }
  } catch (err) {
    /* Chromium/SEB'de Google Apps Script 302 redirect bazen CORS 'Failed to fetch' verebilir;
       no-cors yedek POST at: internet/erişim varsa opaque yanıt döner ve Apps Script kaydı yazar,
       gerçekten ağ kopuksa yine catch'e düşer. */
    try {
      await fetch(url, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(EXAM.lastPayload)
      });
      EXAM.sending = false;
      EXAM.sentOk = true;
      if (retryTimer) { clearInterval(retryTimer); retryTimer = null; }
      try {
        localStorage.removeItem(EXAM_STORAGE_KEY);
        localStorage.removeItem(EXAM_CLOSE_KEY);
        localStorage.removeItem(EXAM_BEAT_KEY);
      } catch (e) {}
      showFinishModal('ok', autoTimeUp);
      return;
    } catch (err2) {
      EXAM.sending = false;
      scheduleRetry(autoTimeUp);
      showFinishModal('error', autoTimeUp, String(err2 && err2.message || err && err.message || err));
    }
  }
}

/* İnternet kopuksa 30 sn'de bir ve bağlantı geri gelince hemen yeniden gönder */
function scheduleRetry(autoTimeUp) {
  if (retryTimer) return;
  retryTimer = setInterval(() => {
    if (EXAM.sentOk) { clearInterval(retryTimer); retryTimer = null; return; }
    if (!EXAM.sending) submitExamNow(autoTimeUp);
  }, 30000);
}
window.addEventListener('online', () => {
  if (EXAM.submitted && !EXAM.sentOk && !EXAM.sending && EXAM.lastPayload) submitExamNow(EXAM.lastPayload.sureDolduMu);
});

function showFinishModal(state, autoTimeUp, errMsg) {
  const m = $('#examModal');
  m.hidden = false;
  const p = EXAM.lastPayload;
  if (state === 'sending') {
    m.innerHTML = `<div class="ex-modal-card">
      <h2>⏳ Sınavınız Teslim Ediliyor…</h2>
      <p>Lütfen pencereyi kapatmayınız, devreleriniz ve yanıtlarınız sunucuya kaydediliyor.</p>
    </div>`;
    return;
  }
  if (state === 'ok') {
    m.innerHTML = `<div class="ex-modal-card">
      <div class="ex-ok-icon">✓</div>
      <h2>${autoTimeUp ? 'Süre Doldu — Sınavınız Otomatik Teslim Edildi' : 'Sınavınız Başarıyla Teslim Edildi'}</h2>
      <p><b>${escapeHtml(p.adSoyad)}</b> (${escapeHtml(p.ogrenciNo)}) · Grup ${p.grup}</p>
      <div class="ex-receipt">Teslim Onay Kodu: <b>${p.teslimId}</b></div>
      <p style="font-size:.86rem;color:var(--sub)">Yanıtlarınız ve kurduğunuz devreler öğretim elemanının sistemine kaydedilmiştir. Masadan ayrılabilirsiniz.</p>
      <div style="margin-top:16px;padding-top:12px;border-top:1px solid var(--line)">
        <button class="ex-btn-pri" id="btnNextStudent" style="padding:9px 18px;font-size:.9rem">▶ Sonraki Öğrenci Girişi</button>
        <div style="font-size:.76rem;color:var(--sub);margin-top:6px">Yeni oturum için öğretim elemanının verdiği güncel giriş şifresi gerekir.</div>
      </div>
    </div>`;
    const btnN = $('#btnNextStudent');
    if (btnN) {
      btnN.onclick = () => {
        try {
          localStorage.removeItem(EXAM_STORAGE_KEY);
          localStorage.removeItem(EXAM_CLOSE_KEY);
          localStorage.removeItem(EXAM_BEAT_KEY);
        } catch (e) {}
        location.reload();
      };
    }
    return;
  }
  /* Ağ hatası veya URL henüz ayarlanmamışsa tekrar deneme + gözetmen kurtarma kutusu (öğrenciye puan göstermez!) */
  const encodedBackup = btoa(unescape(encodeURIComponent(JSON.stringify(p))));
  m.innerHTML = `<div class="ex-modal-card">
    <h2>⚠ Sunucuya Gönderim Bekleniyor</h2>
    <p>${state === 'no_url'
      ? 'Google Sheets bağlantı adresi henüz tanımlanmamış (Test modu). Kaydınız bu bilgisayara güvenli şekilde yedeklendi.'
      : 'İnternet bağlantısı nedeniyle sunucuya ulaşılamadı (' + escapeHtml(errMsg) + '). Kaydınız bu bilgisayarda güvende; bağlantı gelince 30 saniyede bir otomatik yeniden gönderilecek. Pencereyi kapatmayınız.'}</p>
    <div class="ex-receipt">Teslim Kodu: <b>${p.teslimId}</b></div>
    <div style="display:flex;gap:10px;justify-content:center;margin:14px 0;flex-wrap:wrap">
      <button class="ex-btn-pri" id="btnRetrySend">↻ Tekrar Gönder</button>
      <button class="b" id="btnToggleRescue">Gözetmen Yedek Kodu</button>
      <button class="b" id="btnErrProctorReset" style="font-size:.8rem;color:var(--sub)">🛡 Gözetmen: Oturumu Sıfırla</button>
      ${(state === 'no_url' && !SINAV_AYARLARI.sebKontrol) ? '<button class="b" id="btnNewTrial">Yeni Deneme Başlat</button>' : ''}
    </div>
    <div id="errProctorBox" hidden style="margin:8px 0;display:flex;gap:6px;justify-content:center;align-items:center;flex-wrap:wrap">
      <input id="eprPin" type="password" placeholder="Gözetmen PIN" autocomplete="off" style="padding:6px 9px;border:1px solid var(--line);border-radius:7px;font-size:.84rem;width:150px">
      <button class="ex-btn-pri" id="btnEprOk" style="padding:6px 12px;font-size:.82rem">Sıfırla</button>
      <div id="eprErr" style="width:100%;font-size:.78rem;color:var(--bad);font-weight:700" hidden></div>
    </div>
    <div id="rescueBox" hidden style="text-align:left;margin-top:10px">
      <p style="font-size:.78rem;color:var(--sub);margin:0 0 4px">Gözetmen bu kodu kopyalayıp İnceleme Ekranına yapıştırarak teslimi açabilir:</p>
      <textarea readonly style="width:100%;height:80px;font-family:monospace;font-size:.72rem;padding:6px;border:1px solid var(--line);border-radius:6px" onclick="this.select()">${encodedBackup}</textarea>
    </div>
  </div>`;
  $('#btnRetrySend').onclick = () => submitExamNow(autoTimeUp);
  $('#btnToggleRescue').onclick = () => { const rb = $('#rescueBox'); rb.hidden = !rb.hidden; };
  if ($('#btnErrProctorReset')) {
    $('#btnErrProctorReset').onclick = () => { const b = $('#errProctorBox'); b.hidden = !b.hidden; if (!b.hidden && $('#eprPin')) $('#eprPin').focus(); };
    const doErrReset = async () => {
      const eEl = $('#eprErr'); eEl.hidden = true;
      if (SINAV_AYARLARI.gozetmenPinHash) {
        const pin = ($('#eprPin').value || '').trim();
        let h = '';
        try {
          await syncLiveConfig();
          h = await sha256Hex((SINAV_AYARLARI.gozetmenPinTuz || '') + pin);
        }
        catch (e) { eEl.hidden = false; eEl.textContent = e.message; return; }
        if (h !== SINAV_AYARLARI.gozetmenPinHash) { eEl.hidden = false; eEl.textContent = 'Gözetmen PIN hatalı!'; return; }
      }
      try {
        localStorage.removeItem(EXAM_STORAGE_KEY);
        localStorage.removeItem(EXAM_CLOSE_KEY);
        localStorage.removeItem(EXAM_BEAT_KEY);
      } catch (e) {}
      location.reload();
    };
    if ($('#btnEprOk')) $('#btnEprOk').onclick = doErrReset;
    if ($('#eprPin')) $('#eprPin').addEventListener('keydown', e => { if (e.key === 'Enter') doErrReset(); });
  }
  if ($('#btnNewTrial')) {
    $('#btnNewTrial').onclick = () => {
      try { localStorage.removeItem(EXAM_STORAGE_KEY); } catch (e) {}
      location.reload();
    };
  }
}

/* ---------- Başlangıç (Giriş) Ekranı ---------- */
function showStartModal() {
  const m = $('#examModal');
  m.hidden = false;

  const isLocalTest = (location.hostname === '127.0.0.1' || location.hostname === 'localhost') && location.search.includes('test=1');
  if (SINAV_AYARLARI.sebKontrol && !isSEBBrowser() && !isLocalTest) {
    m.innerHTML = `<div class="ex-modal-card">
      <h2>🔒 Safe Exam Browser Gerekli</h2>
      <p>Bu uygulama sınavına yalnızca <b>Safe Exam Browser (SEB)</b> üzerinden girilebilir.</p>
      <p style="font-size:.85rem;color:var(--sub)">Lütfen masaüstündeki sınav yapılandırma dosyası (<code>.seb</code>) ile giriş yapınız.</p>
    </div>`;
    return;
  }

  m.innerHTML = `<div class="ex-modal-card">
    <div class="ex-badge" style="margin-bottom:6px">UYGULAMA SINAVI · ${SINAV_AYARLARI.sureDakika} DAKİKA · 2 SORU</div>
    <h2>${SINAV_AYARLARI.baslik}</h2>
    <p style="font-size:.88rem;color:var(--sub);margin:4px 0 14px">Bilgilerinizi eksiksiz giriniz. Sınav başladığında her iki sorunun doğruluk tablosunu doldurup breadboard üzerinde devrelerini kurmanız beklenmektedir.</p>
    <div class="ex-form">
      <label>Ad Soyad
        <input id="inName" type="text" placeholder="Örn: Ahmet Yılmaz" autocomplete="off">
      </label>
      <label>Öğrenci Numarası
        <input id="inNo" type="text" placeholder="Örn: 220104055" autocomplete="off">
      </label>
      <label>Sınav Grubu
        <div class="ex-grp-pick">
          <button type="button" class="grp-btn on" data-g="A">A Grubu</button>
          <button type="button" class="grp-btn" data-g="B">B Grubu</button>
        </div>
      </label>
      ${SINAV_AYARLARI.girisSifreHash ? `<label>Sınav Giriş Şifresi
        <input id="inPass" type="password" placeholder="Gözetmenin verdiği şifre" autocomplete="off">
      </label>` : ''}
      <div id="loginErr" class="ex-err" hidden></div>
      <button type="button" class="ex-btn-pri" id="btnStartNow" style="width:100%;margin-top:8px">Sınavı Başlat (${SINAV_AYARLARI.sureDakika} Dakika) ▶</button>
    </div>
  </div>`;

  let pickedGroup = 'A';
  let loginFails = 0, loginLockUntil = 0;
  m.querySelectorAll('[data-g]').forEach(b => {
    b.onclick = () => {
      pickedGroup = b.dataset.g;
      m.querySelectorAll('[data-g]').forEach(x => x.classList.toggle('on', x === b));
    };
  });

  const startFn = async () => {
    const name = ($('#inName').value || '').trim();
    const no = ($('#inNo').value || '').trim();
    const err = $('#loginErr');
    if (name.length < 3 || no.length < 3) {
      err.hidden = false;
      err.textContent = 'Lütfen Ad Soyad ve Öğrenci Numarası alanlarını eksiksiz doldurunuz.';
      return;
    }
    if (SINAV_AYARLARI.girisSifreHash) {
      if (Date.now() < loginLockUntil) {
        err.hidden = false;
        err.textContent = `Çok fazla hatalı şifre denemesi. ${Math.ceil((loginLockUntil - Date.now()) / 1000)} sn bekleyiniz.`;
        return;
      }
      const pass = ($('#inPass').value || '').trim();
      if (!pass) {
        err.hidden = false;
        err.textContent = 'Lütfen sınav giriş şifresini giriniz.';
        return;
      }
      let h = '';
      try {
        await syncLiveConfig();
        h = await sha256Hex((SINAV_AYARLARI.girisSifreTuz || '') + pass);
      }
      catch (e) { err.hidden = false; err.textContent = e.message; return; }
      if (h !== SINAV_AYARLARI.girisSifreHash) {
        loginFails++;
        if (loginFails >= 5) { loginLockUntil = Date.now() + 30000; loginFails = 0; }
        err.hidden = false;
        err.textContent = 'Sınav giriş şifresi hatalı.';
        return;
      }
    }
    EXAM.student = { name, no, group: pickedGroup };
    EXAM.colorMap = buildStudentColorMap(no + '|' + name);
    EXAM.qIds = (SINAV_AYARLARI.gruplar[pickedGroup] || SINAV_AYARLARI.gruplar.A).slice();
    EXAM.started = true;
    EXAM.submitted = false;
    EXAM.startTime = Date.now();
    EXAM.savedElapsedMs = 0;
    EXAM.compMs = 0;
    EXAM.lostMs = 0;
    EXAM.extraMs = 0;
    lastBeat = EXAM.startTime;
    try {
      localStorage.setItem(EXAM_BEAT_KEY, String(lastBeat));
      localStorage.removeItem(EXAM_CLOSE_KEY);
    } catch (e) {}
    EXAM.compMs = 0; EXAM.lostMs = 0; EXAM.extraMs = 0;
    EXAM.events = []; EXAM.warned5 = false; EXAM.warned1 = false; EXAM.sentOk = false;
    logEvent('basla', `Sınav başladı · Grup ${pickedGroup} · ${isSEBBrowser() ? 'SEB' : 'normal tarayıcı'}`);
    beat();
    EXAM.boards = {};
    EXAM.tables = {};
    EXAM.y16States = {};
    EXAM.qIds.forEach(qId => {
      EXAM.boards[qId] = emptyBoardSnap();
      EXAM.tables[qId] = {};
      EXAM.y16States[qId] = [0,0,0,0,0,0,0,0];
    });
    m.hidden = true;
    paused = false;
    loadQuestionToBoard(0, true);
    startExamTimer();
    startCloudBackup();
  };
  $('#btnStartNow').onclick = startFn;
  if ($('#inPass')) $('#inPass').addEventListener('keydown', e => { if (e.key === 'Enter') startFn(); });
}

/* ---------- Sayfa Kilitleri ve Kısayol Engelleri ---------- */
document.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('keydown', e => {
  const k = (e.key || '').toLowerCase();
  const mod = e.ctrlKey || e.metaKey;
  if (e.key === 'F12' || e.key === 'PrintScreen' || (mod && (k === 'p' || k === 's' || k === 'u')) || (mod && e.shiftKey && (k === 'i' || k === 'j' || k === 'c'))) {
    e.preventDefault();
    e.stopPropagation();
  }
}, true);
window.addEventListener('blur', () => {
  if (EXAM.started && !EXAM.submitted) {
    EXAM.blurCount++;
    EXAM.blurAt = Date.now();
    logEvent('odak_kaybi', `Pencereden çıkıldı (${EXAM.blurCount}. kez)`);
    persistDraft();
  }
});
window.addEventListener('focus', () => {
  if (EXAM.started && !EXAM.submitted && EXAM.blurAt) {
    logEvent('odak_geri', `Pencereye dönüldü · dışarıda ${fmtDk(Date.now() - EXAM.blurAt)}`);
    EXAM.blurAt = 0;
    persistDraft();
  }
});
window.addEventListener('pagehide', () => {
  recordIntentionalClose('pagehide');
});
window.addEventListener('beforeunload', e => {
  if (EXAM.started && !EXAM.submitted) {
    recordIntentionalClose('beforeunload');
    e.preventDefault();
    e.returnValue = '';
  }
});

/* ---------- Başlatma ve Yarım Kalan Sınavı Kurtarma ---------- */
/* JSONP yedeği (SEB/Chromium'da fetch CORS/redirect takılırsa bile <script> ile %100 çalışır) */
function fetchConfigJsonp(url) {
  return new Promise((resolve, reject) => {
    const cbName = '__sinavCfg_' + Math.random().toString(36).slice(2);
    const sc = document.createElement('script');
    const timer = setTimeout(() => { cleanup(); reject(new Error('timeout')); }, 8000);
    function cleanup() {
      clearTimeout(timer);
      try { delete window[cbName]; } catch (e) { window[cbName] = undefined; }
      if (sc.parentNode) sc.parentNode.removeChild(sc);
    }
    window[cbName] = (data) => { cleanup(); resolve(data); };
    sc.onerror = () => { cleanup(); reject(new Error('jsonp_err')); };
    const sep = url.includes('?') ? '&' : '?';
    sc.src = `${url}${sep}action=config&callback=${cbName}&t=${Date.now()}`;
    document.head.appendChild(sc);
  });
}

/* Canlı şifre özetleri ve canlı ek süreleri (Google Sheets Ayarlar sekmesi) GET + JSONP yedeğiyle senkronize et */
async function syncLiveConfig() {
  const url = (SINAV_AYARLARI.scriptUrl || '').trim();
  if (!url || url.includes('BURAYA_SCRIPT_ID_YAPISTIRIN')) return;
  let data = null;
  try {
    const sep = url.includes('?') ? '&' : '?';
    const resp = await fetch(`${url}${sep}action=config&t=${Date.now()}`, {
      method: 'GET',
      cache: 'no-store',
      credentials: 'omit'
    });
    data = await resp.json();
  } catch (e) {
    try { data = await fetchConfigJsonp(url); } catch (e2) {}
  }
  if (data && data.ok) {
    if (data.girisSifreHash) SINAV_AYARLARI.girisSifreHash = data.girisSifreHash;
    if (data.gozetmenPinHash) SINAV_AYARLARI.gozetmenPinHash = data.gozetmenPinHash;
    if (EXAM.started && !EXAM.submitted) {
      const gDk = Number(data.genelEkSureDk || 0);
      const sMap = (data.ogrenciEkSure && typeof data.ogrenciEkSure === 'object') ? data.ogrenciEkSure : {};
      const stuNo = String((EXAM.student && EXAM.student.no) || '').trim();
      const sDk = stuNo ? Number(sMap[stuNo] || 0) : 0;
      const nextRemoteMs = Math.max(0, Math.round((gDk + sDk) * 60000));
      const prevRemoteMs = EXAM.remoteExtraMs || 0;
      if (nextRemoteMs !== prevRemoteMs) {
        EXAM.remoteExtraMs = nextRemoteMs;
        const diffDk = Math.round((nextRemoteMs - prevRemoteMs) / 60000);
        if (remainingMs() > 300000) EXAM.warned5 = false;
        if (remainingMs() > 60000) EXAM.warned1 = false;
        if (diffDk > 0) {
          logEvent('canli_ek_sure', `Gözetmen uzaktan +${diffDk} dk ek süre verdi (Toplam canlı ek: +${gDk + sDk} dk)`);
          showBanner(`⏱ Gözetmen tarafından +${diffDk} dakika ek süre verildi!`, 'info', 10000);
        }
        persistDraft();
        renderExamHeader();
        const remTxt = formatRemaining(Math.max(0, remainingMs()));
        const qTxt = EXAM.qIds[EXAM.curIdx] ? `Soru ${EXAM.curIdx + 1}` : '';
        sendSessionEvent('kalp_atisi', `${qTxt} · Kalan ${remTxt} · Ek +${gDk + sDk} dk · Odak kaybı: ${EXAM.blurCount}`);
      }
    }
  }
}
syncLiveConfig();

Y16.show = true;
Y16.on = true;
WIDEB = false;
buildStatic();
board.innerHTML = `<g id="bstatic">${BOARD_STATIC}</g><g id="hl"></g><g id="bdyn"></g><g id="ghost"></g>`;
Scope.init(Object.assign({ root: $('#scopeRoot'), say: (m, t) => say(m, t), info: (t, b) => info(t, b) }, scopeHost));
MM.init({ svg: $('#mmSvg'), info: (t, b) => info(t, b), say: (m, t) => say(m, t), change: () => { needBuild = true; } });
renderTools();
renderProps();
renderICCard();

(function initExamSession() {
  try {
    if (location.search.includes('yeni=1')) {
      localStorage.removeItem(EXAM_STORAGE_KEY);
    }
    const raw = localStorage.getItem(EXAM_STORAGE_KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      if (saved && saved.started && !saved.submitted && Array.isArray(saved.qIds) && saved.qIds.length) {
        Object.assign(EXAM, saved);
        EXAM.events = EXAM.events || [];
        const prevBeat = +(localStorage.getItem(EXAM_BEAT_KEY) || 0);
        const closeRaw = localStorage.getItem(EXAM_CLOSE_KEY);
        const nowStr = new Date().toLocaleTimeString('tr-TR');
        if (closeRaw) {
          try {
            const ci = JSON.parse(closeRaw);
            logEvent('kapatma_donus', `Kapatma sonrası dönüş · Kapanış: ${ci.saat} → Dönüş: ${nowStr}`);
          } catch (e) {}
          try { localStorage.removeItem(EXAM_CLOSE_KEY); } catch (e) {}
        } else if (prevBeat && Date.now() - prevBeat > 15000) {
          const prevStr = new Date(prevBeat).toLocaleTimeString('tr-TR');
          EXAM.kapanmaSayisi = (EXAM.kapanmaSayisi || 0) + 1;
          EXAM.sonKapanmaSaati = prevStr;
          logEvent('ani_kesinti', `Ani güç/fiş kesintisi · Son görülme: ${prevStr} → Dönüş: ${nowStr}`);
          sendSessionEvent('ani_kesinti', `Ani güç/fiş kesintisi (${prevStr} → ${nowStr})`, { kapanmaSaati: prevStr });
        } else {
          logEvent('devam', 'Sayfa yeniden açıldı, oturum kaldığı yerden yüklendi');
        }
        if (prevBeat) handleGap(Date.now() - prevBeat, 'acilis');
        $('#examModal').hidden = true;
        paused = false;
        loadQuestionToBoard(EXAM.curIdx || 0, true);
        beat();
        startExamTimer();
        startCloudBackup();
        say('Önceki oturumunuz kaldığı yerden yüklendi.', 'info');
        return;
      }
      if (saved && saved.submitted && saved.lastPayload) {
        Object.assign(EXAM, saved);
        if (EXAM.sentOk) {
          showFinishModal('ok', saved.lastPayload.sureDolduMu);
        } else {
          EXAM.sending = false;
          submitExamNow(saved.lastPayload.sureDolduMu);
        }
        return;
      }
    }
  } catch (e) {}
  showStartModal();
})();

document.addEventListener('pointerdown', e => {
  const t = e.target;
  if (t && t.closest && t.closest('button,[data-btn],[data-sc],[data-si],.scb,.clickable') && !t.closest('#tSfx,[data-dipbit],#tRot,#pRot,#tDel,#pDel')) SFX.click();
});
requestAnimationFrame(loop);

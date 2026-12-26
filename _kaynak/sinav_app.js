/* ================= Öğrenci Sınav Arayüzü (sinav/sayisal-tasarim.html) ================= */
/*
  Kurallar:
  - Hazır deney, devre şeması, entegre doğruluk tablosu veya dış bağlantı içermez.
  - Öğrenciye hiçbir otomatik puan / doğru-yanlış bilgisi göstermez.
  - Her hamleyi localStorage'da yedekler; teslimde hem Google Sheets'e gönderir hem yerel arşive yazar.
*/

const EXAM_STORAGE_KEY = 'sayisalSinavAktif_v1';
const EXAM_ARCHIVE_KEY = 'sayisalSinavArsiv_v1';

/* Sınavda yalnızca sayısal tasarım bileşenleri gösterilir (hazır sayıcı 74LS93 vb. çıkarıldı) */
const EXAM_PCATS = [
  ['Sayısal Kapılar (14 pin)', ['ic7408', 'ic7432', 'ic7400', 'ic7402', 'ic7404', 'ic7486']],
  ['Mandal ve Flip-Flop', ['ic74279', 'ic7475', 'ic7474', 'ic7476']],
  ['Anahtar & Pasif Elemanlar', ['dip4', 'res', 'led', 'btn', 'sw']]
];
PCATS.length = 0;
EXAM_PCATS.forEach(c => PCATS.push(c));

/* Datasheet kartında doğruluk tablosunu ve kopya ipuçlarını GİZLE — yalnızca bacak şeması (pinout) göster */
renderICCard = function renderExamICCard() {
  const c = $('#icCard');
  if (!c) return;
  const dips = ELS.filter(e => TYPES[e.type].dip);
  const tgt = activeICTarget();
  c.hidden = false;
  if (!tgt) {
    c.innerHTML = `<div class="stepno">Bacak Şeması (Pinout)</div><h2>Entegre seçilmedi</h2>
     <p style="margin:4px 0;color:var(--sub);font-size:.84rem">Soldaki <b>Bileşenler</b> panelinden bir entegre seçtiğinizde veya breadboard'a yerleştirdiğinizde bacak numaraları (pinout) ve besleme durumu burada görünür.</p>`;
    return;
  }
  const sp = IC_LIB.SPECS[tgt.type];
  const icEntry = tgt.el ? MODEL.ics.find(m => m.el === tgt.el) : null;
  const holes = tgt.el ? pinHoles(tgt.el) : null;
  const sup = dsSupplyText(sp, icEntry);
  const tabs = dips.length > 1
    ? `<div class="ds-tabs">${dips.map(d => `<button class="ds-tab${tgt.el === d ? ' on' : ''}" data-icsel="${d.id}">${IC_LIB.SPECS[d.type].code} <small>(#${d.at[0] + 1})</small></button>`).join('')}</div>`
    : '';
  c.innerHTML = `<div class="ds-head"><span class="stepno">Bacak Şeması · ${sp.pkg}</span><span class="ds-badge ${sup.cls}" id="dsSup">${sup.txt}</span></div>
   <h2>${sp.code} (${sp.pkg})</h2>${tabs}
   <div class="ds-wrap" id="dsWrap">${IC_LIB.datasheetSVG(sp, tgt.el, icEntry ? icEntry.pinNets : null, sim.x, holes, DS_HOVER_PIN)}</div>
   <div class="ds-pininfo" id="dsPinInfo">${DS_HOVER_PIN ? dsPinHoverText(sp, DS_HOVER_PIN, icEntry, holes) : 'İmleci bacakların üzerine getirerek bacak numarasını ve görevini görebilirsiniz.'}</div>`;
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
        const t2 = activeICTarget(), ic2 = t2 && t2.el ? MODEL.ics.find(m => m.el === t2.el) : null, h2 = t2 && t2.el ? pinHoles(t2.el) : null;
        const pi = $('#dsPinInfo');
        if (pi && t2) pi.innerHTML = pn ? dsPinHoverText(IC_LIB.SPECS[t2.type], pn, ic2, h2) : 'İmleci bacakların üzerine getirerek bacak numarasını ve görevini görebilirsiniz.';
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
  lastPayload: null
};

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
      lastPayload: EXAM.lastPayload
    }));
  } catch (e) {}
}

function loadQuestionToBoard(idx) {
  if (EXAM.started && !EXAM.submitted && EXAM.qIds[EXAM.curIdx]) {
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
  const rem = Math.max(0, EXAM.durationMs - (Date.now() - EXAM.startTime));
  const timerCls = rem <= 60000 ? 'ex-timer danger' : rem <= 300000 ? 'ex-timer warn' : 'ex-timer';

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
      <div class="${timerCls}" id="examTimer" title="Kalan sınav süresi">⏱ ${formatRemaining(rem)}</div>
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
  EXAM.timerId = setInterval(() => {
    if (!EXAM.started || EXAM.submitted) return;
    const rem = EXAM.durationMs - (Date.now() - EXAM.startTime);
    const el = $('#examTimer');
    if (el) {
      el.textContent = '⏱ ' + formatRemaining(rem);
      el.className = rem <= 60000 ? 'ex-timer danger' : rem <= 300000 ? 'ex-timer warn' : 'ex-timer';
    }
    if (rem <= 0) {
      clearInterval(EXAM.timerId);
      submitExamNow(true);
    }
  }, 1000);
}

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
    gecenSureSn: Math.round((Date.now() - EXAM.startTime) / 1000),
    sureDolduMu: !!autoTimeUp,
    odakKaybi: EXAM.blurCount,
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
      try { localStorage.removeItem(EXAM_STORAGE_KEY); } catch (e) {}
      showFinishModal('ok', autoTimeUp);
    } else {
      showFinishModal('error', autoTimeUp, (data && data.error) || 'Sunucu yanıtı geçersiz.');
    }
  } catch (err) {
    EXAM.sending = false;
    showFinishModal('error', autoTimeUp, String(err && err.message || err));
  }
}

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
      <p style="font-size:.86rem;color:var(--sub)">Yanıtlarınız ve kurduğunuz devreler öğretim elemanının sistemine kaydedilmiştir. Gözetmenin talimatıyla Safe Exam Browser'dan çıkış yapabilirsiniz.</p>
    </div>`;
    return;
  }
  /* Ağ hatası veya URL henüz ayarlanmamışsa tekrar deneme + gözetmen kurtarma kutusu (öğrenciye puan göstermez!) */
  const encodedBackup = btoa(unescape(encodeURIComponent(JSON.stringify(p))));
  m.innerHTML = `<div class="ex-modal-card">
    <h2>⚠ Sunucuya Gönderim Bekleniyor</h2>
    <p>${state === 'no_url'
      ? 'Google Sheets bağlantı adresi henüz tanımlanmamış (Test modu). Kaydınız bu bilgisayara güvenli şekilde yedeklendi.'
      : 'İnternet bağlantısı nedeniyle sunucuya ulaşılamadı (' + escapeHtml(errMsg) + '). Kaydınız bu bilgisayarda güvende.'}</p>
    <div class="ex-receipt">Teslim Kodu: <b>${p.teslimId}</b></div>
    <div style="display:flex;gap:10px;justify-content:center;margin:14px 0">
      <button class="ex-btn-pri" id="btnRetrySend">↻ Tekrar Gönder</button>
      <button class="b" id="btnToggleRescue">Gözetmen Yedek Kodu</button>
    </div>
    <div id="rescueBox" hidden style="text-align:left;margin-top:10px">
      <p style="font-size:.78rem;color:var(--sub);margin:0 0 4px">Gözetmen bu kodu kopyalayıp İnceleme Ekranına yapıştırarak teslimi açabilir:</p>
      <textarea readonly style="width:100%;height:80px;font-family:monospace;font-size:.72rem;padding:6px;border:1px solid var(--line);border-radius:6px" onclick="this.select()">${encodedBackup}</textarea>
    </div>
  </div>`;
  $('#btnRetrySend').onclick = () => submitExamNow(autoTimeUp);
  $('#btnToggleRescue').onclick = () => { const rb = $('#rescueBox'); rb.hidden = !rb.hidden; };
}

/* ---------- Başlangıç (Giriş) Ekranı ---------- */
function showStartModal() {
  const m = $('#examModal');
  m.hidden = false;

  if (SINAV_AYARLARI.sebKontrol && !isSEBBrowser() && !location.search.includes('test=1')) {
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
      <div id="loginErr" class="ex-err" hidden></div>
      <button type="button" class="ex-btn-pri" id="btnStartNow" style="width:100%;margin-top:8px">Sınavı Başlat (${SINAV_AYARLARI.sureDakika} Dakika) ▶</button>
    </div>
  </div>`;

  let pickedGroup = 'A';
  m.querySelectorAll('[data-g]').forEach(b => {
    b.onclick = () => {
      pickedGroup = b.dataset.g;
      m.querySelectorAll('[data-g]').forEach(x => x.classList.toggle('on', x === b));
    };
  });

  $('#btnStartNow').onclick = () => {
    const name = ($('#inName').value || '').trim();
    const no = ($('#inNo').value || '').trim();
    const err = $('#loginErr');
    if (name.length < 3 || no.length < 3) {
      err.hidden = false;
      err.textContent = 'Lütfen Ad Soyad ve Öğrenci Numarası alanlarını eksiksiz doldurunuz.';
      return;
    }
    EXAM.student = { name, no, group: pickedGroup };
    EXAM.qIds = (SINAV_AYARLARI.gruplar[pickedGroup] || SINAV_AYARLARI.gruplar.A).slice();
    EXAM.started = true;
    EXAM.submitted = false;
    EXAM.startTime = Date.now();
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
    loadQuestionToBoard(0);
    startExamTimer();
  };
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
  if (EXAM.started && !EXAM.submitted) { EXAM.blurCount++; persistDraft(); }
});
window.addEventListener('beforeunload', e => {
  if (EXAM.started && !EXAM.submitted) {
    saveCurrentQuestionState();
    e.preventDefault();
    e.returnValue = '';
  }
});

/* ---------- Başlatma ve Yarım Kalan Sınavı Kurtarma ---------- */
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
    const raw = localStorage.getItem(EXAM_STORAGE_KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      if (saved && saved.started && !saved.submitted && Array.isArray(saved.qIds) && saved.qIds.length) {
        Object.assign(EXAM, saved);
        $('#examModal').hidden = true;
        loadQuestionToBoard(EXAM.curIdx || 0);
        startExamTimer();
        say('Önceki oturumunuz kaldığı yerden yüklendi.', 'info');
        return;
      }
      if (saved && saved.submitted && saved.lastPayload) {
        Object.assign(EXAM, saved);
        showFinishModal('ok', false);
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

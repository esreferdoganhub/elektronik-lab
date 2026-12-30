/* ================= Öğretim Elemanı Canlı İnceleme Arayüzü (sinav/incele.html) ================= */
/*
  Özellikler:
  - Yalnızca öğretim elemanı şifresiyle (Google Apps Script üzerinde doğrulanır) giriş yapılır.
  - Öğrenci adı veya öğrenci numarası girildiğinde öğrencinin kurduğu Soru 1 / Soru 2 devreleri
    doğrudan canlı deney breadboard'unda açılır ve çalıştırılabilir.
  - Doğruluk tablosu karşılaştırması ve alt kırılımlı rubrik puanları gösterilir; hoca nihai puanı Google Sheets'e kaydedebilir.
*/

const EXAM_ARCHIVE_KEY = 'sayisalSinavArsiv_v1';
const TEACHER_SESSION_KEY = 'sayisalSinavHocaOturum_v1';

function checkStep() {}
function renderMonitor() {}

const REV = {
  authed: false,
  scriptUrl: SINAV_AYARLARI.scriptUrl || '',
  password: '',
  submissions: [],
  filtered: [],
  selected: null,     // seçili öğrenci kaydı
  curQIdx: 0,         // 0 = Soru 1, 1 = Soru 2
  liveReport: null    // yeniden test edildiğinde güncellenen rapor
};

function escapeHtml(s) {
  return String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/* ---------- Giriş (Sadece Öğretim Elemanı) ---------- */
function showTeacherLogin(errMsg = '') {
  const m = $('#examModal');
  m.hidden = false;
  const savedUrl = localStorage.getItem('sinavScriptUrl_v1') || REV.scriptUrl;
  const urlNeedsEdit = !savedUrl || savedUrl.includes('BURAYA_SCRIPT_ID_YAPISTIRIN');

  m.innerHTML = `<div class="ex-modal-card" style="max-width:480px">
    <div class="ex-badge" style="margin-bottom:6px">YALNIZCA ÖĞRETİM ELEMANI GİRİŞİ</div>
    <h2>🔒 Sınav Değerlendirme ve Canlı Board Paneli</h2>
    <p style="font-size:.86rem;color:var(--sub);margin:4px 0 14px">Öğrenci adı veya numarası ile arama yapmak ve kurulan devreleri deney breadboard'unda canlı incelemek için giriş yapınız.</p>
    <div class="ex-form">
      <label>Öğretim Elemanı Şifresi
        <input id="tPass" type="password" placeholder="Google Apps Script'te belirlediğiniz şifre" autocomplete="current-password">
      </label>
      <details ${urlNeedsEdit ? 'open' : ''} style="margin-top:4px">
        <summary style="font-size:.8rem;color:var(--sub);cursor:pointer">Google Sheets Web App Bağlantısı ${urlNeedsEdit ? '(Gerekli)' : '(Ayarlı)'}</summary>
        <input id="tUrl" type="url" value="${escapeHtml(urlNeedsEdit ? '' : savedUrl)}" placeholder="https://script.google.com/macros/s/.../exec" style="margin-top:6px;width:100%;padding:8px 10px;border:1px solid var(--line);border-radius:8px;font-size:.82rem">
      </details>
      <div id="tErr" class="ex-err" ${errMsg ? '' : 'hidden'}>${escapeHtml(errMsg)}</div>
      <button type="button" class="ex-btn-pri" id="btnTeacherLogin" style="width:100%;margin-top:8px">Giriş Yap ve Kayıtları Getir ▶</button>
      <details style="margin-top:10px;border-top:1px solid var(--line);padding-top:8px">
        <summary style="font-size:.8rem;color:var(--sub);cursor:pointer">Çevrimdışı Yedek Kodu / Yerel Test Kaydı Aç</summary>
        <p style="font-size:.78rem;color:var(--sub);margin:6px 0">Gözetmen yedek kodunu yapıştırarak veya bu bilgisayardaki deneme sınavı kayıtlarını yükleyerek çevrimdışı inceleme yapabilirsiniz:</p>
        <textarea id="tRescueIn" placeholder="Gözetmen yedek kodunu (Base64 veya JSON) buraya yapıştırın…" style="width:100%;height:62px;font-family:monospace;font-size:.74rem;padding:6px;border:1px solid var(--line);border-radius:6px"></textarea>
        <div style="display:flex;gap:8px;margin-top:6px">
          <button type="button" class="b sm pri" id="btnLoadRescue">Yedek Kodunu Aç</button>
          <button type="button" class="b sm" id="btnLoadLocal">Bu PC'deki Test Kayıtlarını Aç</button>
        </div>
      </details>
    </div>
  </div>`;

  const doLogin = async () => {
    const pass = ($('#tPass').value || '').trim();
    const url = (($('#tUrl').value || '').trim()) || savedUrl;
    const err = $('#tErr');
    if (!pass) { err.hidden = false; err.textContent = 'Lütfen öğretim elemanı şifresini giriniz.'; return; }
    if (!url || url.includes('BURAYA_SCRIPT_ID_YAPISTIRIN')) {
      err.hidden = false; err.textContent = 'Lütfen Google Apps Script Web App adresini giriniz (KURULUM_KILAVUZU.md).'; return;
    }
    const btn = $('#btnTeacherLogin');
    btn.disabled = true; btn.textContent = 'Doğrulanıyor ve kayıtlar çekiliyor…';
    try {
      const resp = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'list', password: pass })
      });
      const data = await resp.json();
      if (!data || !data.ok) {
        btn.disabled = false; btn.textContent = 'Giriş Yap ve Kayıtları Getir ▶';
        err.hidden = false; err.textContent = (data && data.error) || 'Şifre hatalı veya yetkisiz giriş.';
        return;
      }
      REV.authed = true;
      REV.password = pass;
      REV.scriptUrl = url;
      localStorage.setItem('sinavScriptUrl_v1', url);
      sessionStorage.setItem(TEACHER_SESSION_KEY, JSON.stringify({ url, pass }));
      REV.submissions = normalizeSubmissions(data.submissions || []);
      m.hidden = true;
      applyFilterAndRender();
      selectFromUrlParams();
    } catch (e) {
      btn.disabled = false; btn.textContent = 'Giriş Yap ve Kayıtları Getir ▶';
      err.hidden = false; err.textContent = 'Sunucuya bağlanılamadı: ' + (e && e.message || e);
    }
  };

  $('#btnTeacherLogin').onclick = doLogin;
  $('#tPass').addEventListener('keydown', e => { if (e.key === 'Enter') doLogin(); });

  $('#btnLoadRescue').onclick = () => {
    const raw = ($('#tRescueIn').value || '').trim();
    if (!raw) return;
    try {
      const jsonStr = raw.startsWith('{') ? raw : decodeURIComponent(escape(atob(raw)));
      const obj = JSON.parse(jsonStr);
      REV.authed = true;
      REV.submissions = normalizeSubmissions([obj]);
      m.hidden = true;
      applyFilterAndRender();
    } catch (e) {
      const err = $('#tErr'); err.hidden = false; err.textContent = 'Geçersiz yedek kodu: ' + e.message;
    }
  };

  $('#btnLoadLocal').onclick = () => {
    try {
      const arr = JSON.parse(localStorage.getItem(EXAM_ARCHIVE_KEY) || '[]');
      if (!arr.length) {
        const err = $('#tErr'); err.hidden = false; err.textContent = 'Bu tarayıcıda kayıtlı yerel test teslimi bulunamadı.';
        return;
      }
      REV.authed = true;
      REV.submissions = normalizeSubmissions(arr);
      m.hidden = true;
      applyFilterAndRender();
    } catch (e) {}
  };
}

function normalizeSubmissions(list) {
  const rawArr = list.map((item, idx) => {
    let p = item;
    if (typeof item.payloadJson === 'string') {
      try { p = Object.assign({}, JSON.parse(item.payloadJson), item); } catch (e) {}
    }
    p._rowIndex = item.rowIndex || (idx + 2);
    p.hocaPuani = item.hocaPuani !== undefined && item.hocaPuani !== '' ? item.hocaPuani : p.otomatikToplamPuan;
    p.hocaNotu = item.hocaNotu || '';
    p.kapanmaSayisi = Number(p.kapanmaSayisi || 0);
    p.sonKapanmaSaati = p.sonKapanmaSaati || '';
    return p;
  });

  /* Aynı teslimId ile ağ yeniden denemesi nedeniyle çift yazılmış satırları tekilleştir (girilmiş hoca puanı/notu varsa koru!) */
  const byTid = new Map();
  const arr = [];
  rawArr.forEach(p => {
    const tid = String(p.teslimId || '').trim();
    if (!tid) { arr.push(p); return; }
    if (!byTid.has(tid)) {
      byTid.set(tid, p);
      arr.push(p);
    } else {
      const prev = byTid.get(tid);
      const hasCustomScore = String(p.hocaPuani) !== String(p.otomatikToplamPuan);
      const hasNote = String(p.hocaNotu || '').trim().length > 0;
      if (hasCustomScore) prev.hocaPuani = p.hocaPuani;
      if (hasNote) prev.hocaNotu = p.hocaNotu;
    }
  });

  /* Mükerrer teslim tespiti (yalnızca FARKLI teslimId ile birden fazla gerçek giriş yapan öğrenciler) */
  const noCounts = {};
  arr.forEach(p => {
    const k = String(p.ogrenciNo || '').trim().toLowerCase();
    if (!k) return;
    noCounts[k] = (noCounts[k] || 0) + 1;
    p._mukerrerSira = noCounts[k];
  });
  arr.forEach(p => {
    const k = String(p.ogrenciNo || '').trim().toLowerCase();
    p._mukerrerSayisi = k ? (noCounts[k] || 1) : 1;
  });
  return arr.reverse(); // en son teslim en üstte
}

/* URL'de ?teslimId=... veya ?no=... varsa doğrudan o öğrenciyi seç (?pdf=1 ise PDF kağıdını da aç) */
let _urlParamHandled = false;
function selectFromUrlParams() {
  if (_urlParamHandled || !REV.submissions.length) return;
  try {
    const sp = new URLSearchParams(location.search);
    const tid = (sp.get('teslimId') || '').trim();
    const no = (sp.get('no') || '').trim().toLowerCase();
    const wantPdf = sp.get('pdf') === '1';
    if (!tid && !no) return;
    let found = tid ? REV.submissions.find(s => String(s.teslimId || '').trim() === tid) : null;
    if (!found && no) found = REV.submissions.find(s => String(s.ogrenciNo || '').trim().toLowerCase() === no);
    if (found) {
      _urlParamHandled = true;
      selectStudentSubmission(found, 0);
      if (wantPdf) {
        setTimeout(() => openPrintableExamPaper(found, true), 120);
      }
    }
  } catch (e) {}
}

/* ---------- Üst Arama Çubuğu (Öğrenci Adı / Numarası ile Bulma) ---------- */
function renderReviewTopBar() {
  const bar = $('#examTopBar');
  if (!bar) return;
  const qVal = REV.searchQuery || '';
  const gVal = REV.groupFilter || 'ALL';

  bar.innerHTML = `
    <div class="rev-brand">
      <span class="ex-grp">ÖĞRETİM ELEMANI PANELİ</span>
      <b>Canlı Devre &amp; Puanlama İncelemesi</b>
    </div>
    <div class="rev-search-wrap">
      <input id="revSearch" type="search" value="${escapeHtml(qVal)}" placeholder="🔍 Öğrenci Adı veya Öğrenci Numarası girin (ör. 220104 veya Ahmet)…" autocomplete="off">
      <select id="revGrp">
        <option value="ALL" ${gVal === 'ALL' ? 'selected' : ''}>Tüm Gruplar (${REV.submissions.length})</option>
        <option value="A" ${gVal === 'A' ? 'selected' : ''}>A Grubu</option>
        <option value="B" ${gVal === 'B' ? 'selected' : ''}>B Grubu</option>
      </select>
      <select id="revStudentSelect">
        ${REV.filtered.length
          ? REV.filtered.map((s, i) => `<option value="${i}" ${REV.selected === s ? 'selected' : ''}>${escapeHtml(s.ogrenciNo)} — ${escapeHtml(s.adSoyad)} (Grup ${s.grup} · Oto: ${s.otomatikToplamPuan}p${s.hocaNotu || s.hocaPuani !== s.otomatikToplamPuan ? ' · Hoca: ' + s.hocaPuani + 'p' : ''})</option>`).join('')
          : '<option value="">Eşleşen öğrenci yok</option>'}
      </select>
    </div>
    <div class="ex-actions">
      ${REV.scriptUrl && REV.password ? '<button class="b sm" id="btnRefreshList">↻ Listeyi Yenile</button>' : ''}
      <button class="b sm" id="btnAdminPass" title="Sınav giriş, gözetmen ve SEB şifrelerini yönet">⚙ Şifreler</button>
      <button class="b sm" id="btnExportCsv">⬇ CSV İndir</button>
      <button class="b sm" id="btnLogout">Çıkış</button>
    </div>`;

  const inp = $('#revSearch');
  inp.oninput = () => {
    REV.searchQuery = inp.value;
    updateFilteredList(true);
  };
  $('#revGrp').onchange = e => {
    REV.groupFilter = e.target.value;
    updateFilteredList(false);
  };
  $('#revStudentSelect').onchange = e => {
    const idx = +e.target.value;
    if (REV.filtered[idx]) selectStudentSubmission(REV.filtered[idx], 0);
  };
  const btnRef = $('#btnRefreshList');
  if (btnRef) btnRef.onclick = refreshSubmissionsFromServer;
  const btnPass = $('#btnAdminPass');
  if (btnPass) btnPass.onclick = showAdminPasswordModal;
  $('#btnExportCsv').onclick = exportCsv;
  $('#btnLogout').onclick = () => {
    sessionStorage.removeItem(TEACHER_SESSION_KEY);
    REV.authed = false; REV.password = ''; REV.submissions = []; REV.selected = null;
    clearBoard(); renderBoard();
    showTeacherLogin();
  };
}

function applyFilterAndRender() {
  REV.searchQuery = REV.searchQuery || '';
  REV.groupFilter = REV.groupFilter || 'ALL';
  updateFilteredList(false);
}

function updateFilteredList(keepFocusOnSearch) {
  const q = norm(REV.searchQuery || '').trim();
  REV.filtered = REV.submissions.filter(s => {
    if (REV.groupFilter !== 'ALL' && s.grup !== REV.groupFilter) return false;
    if (!q) return true;
    return norm(s.adSoyad || '').includes(q) || norm(String(s.ogrenciNo || '')).includes(q) || norm(s.teslimId || '').includes(q);
  });

  if (!REV.filtered.includes(REV.selected)) {
    REV.selected = REV.filtered[0] || null;
    REV.curQIdx = 0;
  }

  const selPos = keepFocusOnSearch && $('#revSearch') ? $('#revSearch').selectionStart : null;
  renderReviewTopBar();
  if (keepFocusOnSearch && $('#revSearch')) {
    const el = $('#revSearch');
    el.focus();
    if (selPos !== null) el.setSelectionRange(selPos, selPos);
  }

  if (REV.selected) {
    loadSelectedQuestionToBoard();
  } else {
    clearBoard(); needBuild = true; VER++;
    $('#examQuestionBox').innerHTML = `<p style="margin:0;color:var(--sub)">Arama kriterine uyan öğrenci kaydı bulunamadı.</p>`;
    $('#lessonCard').innerHTML = `<div class="stepno">Öğrenci Seçilmedi</div><h2>Kayıt bekleniyor</h2><p style="font-size:.85rem;color:var(--sub)">Üstteki kutuya öğrenci adı veya numarası yazarak arama yapabilirsiniz.</p>`;
  }
}

function selectStudentSubmission(sub, qIdx = 0) {
  REV.selected = sub;
  REV.curQIdx = qIdx;
  REV.liveReport = null;
  renderReviewTopBar();
  loadSelectedQuestionToBoard();
}

/* ---------- Seçili Öğrencinin Devresini Canlı Breadboard'da Açma ---------- */
function loadSelectedQuestionToBoard() {
  const sub = REV.selected;
  if (!sub || !Array.isArray(sub.questions) || !sub.questions.length) return;
  const qData = sub.questions[REV.curQIdx] || sub.questions[0];
  REV.liveReport = null;

  Y16.show = true; Y16.on = true; Y16.pulse = 0;
  const sw = qData.y16Sw || [0,0,0,0,0,0,0,0];
  for (let i = 0; i < 8; i++) Y16.sw[i] = sw[i] || 0;

  if (qData.snap) {
    applySnap(qData.snap);
  } else {
    clearBoard();
  }
  paused = false;
  needBuild = true; VER++;
  renderTools();
  renderICCard();
  renderStudentReviewPanels();
}

function renderStudentReviewPanels() {
  const sub = REV.selected;
  const qBox = $('#examQuestionBox');
  const sideCard = $('#lessonCard');
  if (!sub || !qBox || !sideCard) return;

  const qData = sub.questions[REV.curQIdx] || sub.questions[0];
  const qSpec = SORU_BANKASI[qData.qId];
  const rep = REV.liveReport || qData.report || (qSpec ? SinavGrader.evaluateQuestion(qData.qId, qData.snap, qData.tableAnswers) : null);

  const dateStr = sub.tarih ? new Date(sub.tarih).toLocaleString('tr-TR') : '—';
  const minUsed = sub.gecenSureSn ? `${Math.floor(sub.gecenSureSn / 60)} dk ${sub.gecenSureSn % 60} sn` : '—';

  const qTabs = sub.questions.map((qd, i) => {
    const r = qd.report || { totalPts: 0, maxPts: 50 };
    return `<button class="ex-qtab${REV.curQIdx === i ? ' on' : ''}" data-rqi="${i}">
      <span class="qn">Soru ${i + 1}: ${r.totalPts} / ${r.maxPts}p</span>
      <span class="qt">${escapeHtml(qd.title)}</span>
    </button>`;
  }).join('');

  qBox.innerHTML = `
    <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;margin-bottom:10px">
      <div>
        <span class="ex-badge">ÖĞRENCİ KAYDI · GRUP ${escapeHtml(sub.grup)}</span>
        <h2 style="margin:4px 0 2px">${escapeHtml(sub.adSoyad)} · <span style="color:var(--accent)">${escapeHtml(sub.ogrenciNo)}</span></h2>
        <div style="font-size:.8rem;color:var(--sub)">Teslim: <b>${dateStr}</b> · Süre: <b>${minUsed}</b> · Odak kaybı: <b style="color:${sub.odakKaybi > 0 ? 'var(--bad)' : 'var(--ok)'}">${sub.odakKaybi || 0}</b> · Kod: <code>${escapeHtml(sub.teslimId || '')}</code></div>
        <div style="font-size:.8rem;color:var(--sub);margin-top:2px">Ek süre: <b style="color:${sub.ekSureDk > 0 ? 'var(--warn)' : 'inherit'}">${sub.ekSureDk || 0} dk</b> · Kesinti: <b>${sub.kesintiSn || 0} sn</b> (otomatik telafi ${sub.telafiSn || 0} sn) · ${sub.sureDolduMu ? '<b style="color:var(--bad)">Süre dolunca otomatik teslim</b>' : 'Öğrenci kendisi teslim etti'}</div>
        ${(sub.kapanmaSayisi > 0 || (sub._mukerrerSayisi || 1) > 1) ? `<div style="margin-top:4px;display:flex;gap:8px;flex-wrap:wrap">
          ${sub.kapanmaSayisi > 0 ? `<span style="background:#fee2e2;color:#991b1b;border:1px solid #fca5a5;padding:2px 8px;border-radius:6px;font-size:.76rem;font-weight:700">⚠ Kapatma/Kesinti: ${sub.kapanmaSayisi} kez${sub.sonKapanmaSaati ? ' (Son kapanış: ' + escapeHtml(sub.sonKapanmaSaati) + ')' : ''}</span>` : ''}
          ${(sub._mukerrerSayisi || 1) > 1 ? `<span style="background:#fef3c7;color:#92400e;border:1px solid #fcd34d;padding:2px 8px;border-radius:6px;font-size:.76rem;font-weight:700">⚠ Mükerrer Teslim (${sub._mukerrerSira}/${sub._mukerrerSayisi}. giriş)</span>` : ''}
        </div>` : ''}
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">${qTabs}</div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        <button class="b sm" id="btnRestoreOrig" title="Öğrencinin teslim ettiği orijinal devreye dön">↺ Orijinal Devreyi Yükle</button>
        <button class="b sm pri" id="btnRetestLive" title="Şu an breadboard'da duran devreyi otomatik testten geçir">▶ Tahtayı Şimdi Test Et</button>
        <button class="b sm" id="btnPrintPaper" style="background:#0f766e;color:#fff;border-color:#0f766e" title="Renkli A4 sınav kağıdı / PDF çıktısı aç">🖨 Sınav Kağıdı / PDF</button>
      </div>
    </div>
    ${qSpec ? `<div style="font-size:.82rem;color:var(--sub);background:#f8fafc;border:1px solid var(--line);border-radius:8px;padding:7px 10px">
      <b>Beklenen Bağlantılar:</b> ${qSpec.pins.map(([p, d]) => `<code>${p}</code>: ${d}`).join(' · ')}
    </div>` : ''}`;

  qBox.querySelectorAll('[data-rqi]').forEach(b => {
    b.onclick = () => {
      REV.curQIdx = +b.dataset.rqi;
      loadSelectedQuestionToBoard();
    };
  });
  $('#btnRestoreOrig').onclick = () => loadSelectedQuestionToBoard();
  $('#btnRetestLive').onclick = () => {
    if (!qSpec) return;
    const prevAuto = sub.otomatikToplamPuan;
    REV.liveReport = SinavGrader.evaluateQuestion(qData.qId, snapState(), qData.tableAnswers);
    qData.report = REV.liveReport;
    sub.s1Puan = (sub.questions[0] && sub.questions[0].report) ? sub.questions[0].report.totalPts : 0;
    sub.s2Puan = (sub.questions[1] && sub.questions[1].report) ? sub.questions[1].report.totalPts : 0;
    sub.otomatikToplamPuan = Math.round((sub.s1Puan + sub.s2Puan) * 10) / 10;
    if (sub.hocaPuani === prevAuto || sub.hocaPuani === '' || sub.hocaPuani === null || sub.hocaPuani === undefined) {
      sub.hocaPuani = sub.otomatikToplamPuan;
    }
    renderStudentReviewPanels();
    say(`Yeniden test tamamlandı: ${REV.liveReport.totalPts} / ${REV.liveReport.maxPts} puan (PDF ve toplam güncellendi).`, 'ok');
  };
  $('#btnPrintPaper').onclick = () => openPrintableExamPaper(sub);

  /* Sağ Panel: 1) Rubrik Puan Kırılımı, 2) Doğruluk Tablosu Karşılaştırması, 3) Hoca Nihai Not Kaydı */
  let ttCompareHtml = '';
  if (qSpec) {
    const ans = qData.tableAnswers || {};
    const inCount = qSpec.table.rows[0].ins.length;
    const ths = qSpec.table.headers.map((h, i) => `<th class="${i >= inCount ? 'ans-col' : ''}">${h}</th>`).join('');
    const trs = qSpec.table.rows.map((r, ri) => {
      const insTd = r.ins.map(v => `<td class="in-cell">${v}</td>`).join('');
      const ansTd = r.ans.map((exp, ci) => {
        const given = (ans[`${ri}_${ci}`] && ans[`${ri}_${ci}`] !== 'Seç…') ? ans[`${ri}_${ci}`] : '—';
        const rowDetail = rep && rep.table && rep.table.details && rep.table.details[ri];
        // Hücre bazlı kontrol:
        const cellCheck = SinavGrader.gradeTruthTable(
          { table: { rows: [{ ins: [], ans: [exp] }] } },
          { '0_0': given === '—' ? '' : given },
          1
        );
        const ok = cellCheck.correctCells === 1;
        return `<td style="background:${ok ? 'var(--okbg)' : 'var(--badbg)'};color:${ok ? 'var(--ok)' : 'var(--bad)'};font-weight:700">
          ${escapeHtml(given)}${ok ? ' ✓' : `<br><small style="color:var(--sub);font-weight:600">(Doğru: ${escapeHtml(exp)})</small>`}
        </td>`;
      }).join('');
      return `<tr>${insTd}${ansTd}</tr>`;
    }).join('');
    ttCompareHtml = `<details open style="margin-top:8px">
      <summary style="font-weight:700;font-size:.84rem;cursor:pointer">1) Doğruluk Tablosu Yanıtları (${rep ? rep.table.pts : 0} / ${qSpec.rubric.tablePts}p)</summary>
      <div class="tt-wrap" style="margin-top:6px"><table class="ex-tt"><thead><tr>${ths}</tr></thead><tbody>${trs}</tbody></table></div>
    </details>`;
  }

  const renderItems = (items) => (items || []).map(it => `
    <div class="rub-item ${it.ok ? 'ok' : 'bad'}">
      <span>${it.ok ? '✓' : '✗'} ${escapeHtml(it.name)}</span>
      <b>${it.pts}/${it.max}p</b>
    </div>`).join('');

  sideCard.innerHTML = `
    <div class="stepno">Ayrıntılı Puanlama Raporu ${REV.liveReport ? '(Canlı Test)' : ''}</div>
    <h2 style="display:flex;justify-content:space-between;align-items:center">
      <span>Soru ${REV.curQIdx + 1} Puanı</span>
      <span class="ds-badge ${rep && rep.totalPts >= 35 ? 'ok' : rep && rep.totalPts >= 15 ? 'warn' : 'bad'}" style="font-size:.95rem">${rep ? rep.totalPts : 0} / ${rep ? rep.maxPts : 50}</span>
    </h2>
    ${ttCompareHtml}
    ${rep ? `
      <details open style="margin-top:10px">
        <summary style="font-weight:700;font-size:.84rem;cursor:pointer">2) Devre Kurulumu (${rep.setup.pts} / ${rep.setup.maxPts}p)</summary>
        <div class="rub-list">${renderItems(rep.setup.items)}</div>
      </details>
      <details open style="margin-top:10px">
        <summary style="font-weight:700;font-size:.84rem;cursor:pointer">3) Çalıştırma ve Olası Durumlar (${rep.run.pts} / ${rep.run.maxPts}p)</summary>
        <div class="rub-list">${renderItems(rep.run.items)}</div>
      </details>
    ` : ''}
    <div style="margin-top:14px;padding-top:10px;border-top:2px solid var(--line)">
      <details>
        <summary style="font-weight:700;font-size:.84rem;cursor:pointer">Olay Günlüğü (${(sub.olaylar || []).length} kayıt)</summary>
        <div class="ev-list">${(sub.olaylar || []).map(ev => `<div class="ev-${escapeHtml(ev.tip)}"><span class="ev-t">${ev.t ? new Date(ev.t).toLocaleTimeString('tr-TR') : ''}</span><span>${escapeHtml(ev.detay || ev.tip)}</span></div>`).join('') || '<div><span></span><span>Kayıt yok</span></div>'}</div>
      </details>
    </div>
    <div style="margin-top:14px;padding-top:10px;border-top:2px solid var(--line)">
      <div class="stepno">Öğretim Elemanı Değerlendirmesi (Toplam 100 Üzerinden)</div>
      <div style="font-size:.8rem;color:var(--sub);margin:3px 0 8px">Simülatör Otomatik Toplam: <b>${sub.otomatikToplamPuan} / 100</b> (S1: ${sub.s1Puan}p + S2: ${sub.s2Puan}p)</div>
      <div style="display:grid;grid-template-columns:110px 1fr;gap:8px;align-items:center">
        <label style="font-size:.8rem;font-weight:700">Nihai Puan:
          <input id="inFinalScore" type="number" min="0" max="100" step="0.5" value="${sub.hocaPuani}" style="width:100%;padding:6px 8px;border:1px solid var(--line);border-radius:7px;font-weight:700;font-size:.95rem">
        </label>
        <label style="font-size:.8rem;font-weight:700">Kısa Not / Açıklama:
          <input id="inTeacherNote" type="text" value="${escapeHtml(sub.hocaNotu || '')}" placeholder="Örn: S2'de L0-L2 ters bağlanmış, kısmi puan verildi" style="width:100%;padding:6px 8px;border:1px solid var(--line);border-radius:7px;font-size:.84rem">
        </label>
      </div>
      ${REV.scriptUrl && REV.password ? `<button class="ex-btn-pri" id="btnSaveGrade" style="width:100%;margin-top:8px;padding:8px">💾 Nihai Puanı Google Sheets'e Kaydet</button>` : ''}
    </div>`;

  const btnSave = $('#btnSaveGrade');
  if (btnSave) {
    btnSave.onclick = async () => {
      const score = parseFloat($('#inFinalScore').value);
      const note = ($('#inTeacherNote').value || '').trim();
      btnSave.disabled = true; btnSave.textContent = 'Kaydediliyor…';
      try {
        const finalPts = isNaN(score) ? sub.otomatikToplamPuan : score;
        let data = null;
        if (location.hostname === '127.0.0.1' || location.hostname === 'localhost') {
          try {
            const rLocal = await fetch('/api/grade', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ scriptUrl: REV.scriptUrl, hocaPass: REV.password, teslimId: sub.teslimId, hocaPuani: finalPts, hocaNotu: note })
            });
            if (rLocal.ok) data = await rLocal.json();
          } catch (e) {}
        }
        if (!data) {
          const resp = await fetch(REV.scriptUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify({
              action: 'grade',
              password: REV.password,
              teslimId: sub.teslimId,
              hocaPuani: finalPts,
              hocaNotu: note
            })
          });
          data = await resp.json();
        }
        btnSave.disabled = false;
        if (data && data.ok) {
          sub.hocaPuani = isNaN(score) ? sub.otomatikToplamPuan : score;
          sub.hocaNotu = note;
          btnSave.textContent = '✓ Kaydedildi!';
          renderReviewTopBar();
          setTimeout(() => { if ($('#btnSaveGrade')) $('#btnSaveGrade').textContent = '💾 Nihai Puanı Google Sheets\'e Kaydet'; }, 2000);
        } else {
          btnSave.textContent = '💾 Nihai Puanı Google Sheets\'e Kaydet';
          alert('Kayıt hatası: ' + ((data && data.error) || 'Bilinmeyen hata'));
        }
      } catch (e) {
        btnSave.disabled = false;
        btnSave.textContent = '💾 Nihai Puanı Google Sheets\'e Kaydet';
        alert('Bağlantı hatası: ' + e.message);
      }
    };
  }
}

async function refreshSubmissionsFromServer() {
  if (!REV.scriptUrl || !REV.password) return;
  say('Kayıt listesi sunucudan yenileniyor…', 'info');
  try {
    const resp = await fetch(REV.scriptUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'list', password: REV.password })
    });
    const data = await resp.json();
    if (data && data.ok) {
      const prevId = REV.selected && REV.selected.teslimId;
      REV.submissions = normalizeSubmissions(data.submissions || []);
      REV.selected = REV.submissions.find(s => s.teslimId === prevId) || null;
      applyFilterAndRender();
      say(`${REV.submissions.length} öğrenci teslimi yüklendi.`, 'ok');
    }
  } catch (e) {
    say('Yenileme başarısız: ' + e.message, 'bad');
  }
}

function exportCsv() {
  if (!REV.submissions.length) { alert('İndirilecek kayıt yok.'); return; }
  const headers = ['TeslimID', 'Tarih', 'OgrenciNo', 'AdSoyad', 'Grup', 'Soru1_Oto', 'Soru2_Oto', 'Otomatik_Toplam', 'Hoca_Puani', 'Hoca_Notu', 'Sure_Sn', 'Odak_Kaybi', 'Ek_Sure_Dk', 'Kesinti_Sn', 'Telafi_Sn', 'Kapanma_Sayisi', 'Son_Kapanma_Saati', 'Mukerrer'];
  const esc = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [headers.join(';')];
  REV.submissions.forEach(s => {
    lines.push([
      s.teslimId, s.tarih, s.ogrenciNo, s.adSoyad, s.grup,
      s.s1Puan, s.s2Puan, s.otomatikToplamPuan, s.hocaPuani, s.hocaNotu,
      s.gecenSureSn, s.odakKaybi, s.ekSureDk || 0, s.kesintiSn || 0, s.telafiSn || 0,
      s.kapanmaSayisi || 0, s.sonKapanmaSaati || '', (s._mukerrerSayisi || 1) > 1 ? `${s._mukerrerSira}/${s._mukerrerSayisi}` : ''
    ].map(esc).join(';'));
  });
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `Sayisal_Tasarim_Sinav_Sonuclari_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
}

/* ---------- Renkli A4 Yazdırılabilir PDF Sınav Kağıdı Dökümanı ---------- */
function captureQuestionBoardSVG(qData) {
  const prevSnap = snapState();
  const prevSw = Y16.sw.slice();
  const prevPaused = paused;
  try {
    Y16.show = true; Y16.on = true;
    if (qData && qData.snap) applySnap(qData.snap);
    else clearBoard();
    if (qData && Array.isArray(qData.y16Sw)) {
      for (let i = 0; i < 8; i++) Y16.sw[i] = qData.y16Sw[i] ? 1 : 0;
    } else {
      Y16.sw.fill(0);
    }
    build();
    for (let k = 0; k < 24; k++) sim.step();
    renderBoard();
    const clone = board.cloneNode(true);
    clone.removeAttribute('id');
    const wb = clone.querySelector('#examWireBox');
    if (wb) wb.remove();
    clone.setAttribute('viewBox', '12 96 1212 508');
    clone.setAttribute('class', 'pdf-board');
    return clone.outerHTML;
  } catch (e) {
    return `<div style="padding:12px;color:#9b1c1c">Breadboard görüntüsü oluşturulamadı: ${escapeHtml(String(e))}</div>`;
  } finally {
    applySnap(prevSnap);
    for (let i = 0; i < 8; i++) Y16.sw[i] = prevSw[i];
    paused = prevPaused;
    build();
    renderBoard();
  }
}

function buildPrintableExamHTML(sub) {
  const dateStr = sub.tarih ? new Date(sub.tarih).toLocaleString('tr-TR') : '—';
  const minUsed = sub.gecenSureSn ? `${Math.floor(sub.gecenSureSn / 60)} dk ${sub.gecenSureSn % 60} sn` : '—';
  const finalScoreInput = $('#inFinalScore');
  const noteInput = $('#inTeacherNote');
  const hocaPuani = finalScoreInput && finalScoreInput.value !== '' ? finalScoreInput.value : sub.hocaPuani;
  const hocaNotu = noteInput ? noteInput.value : (sub.hocaNotu || '');

  const qSections = (sub.questions || []).map((qData, idx) => {
    const qSpec = SORU_BANKASI[qData.qId];
    const rep = qData.report || (qSpec ? SinavGrader.evaluateQuestion(qData.qId, qData.snap, qData.tableAnswers) : null);
    const boardSvg = captureQuestionBoardSVG(qData);
    const schemSvg = (typeof EX_SCHEM !== 'undefined' && EX_SCHEM[qData.qId]) ? EX_SCHEM[qData.qId] : '';
    const qPts = rep ? rep.totalPts : 0;
    const qMax = rep ? rep.maxPts : 50;
    const badgeCls = qPts >= 35 ? 'ok' : qPts >= 15 ? 'warn' : 'bad';

    /* Doğruluk Tablosu */
    let ttHtml = '';
    if (qSpec) {
      const ans = qData.tableAnswers || {};
      const inCount = qSpec.table.rows[0].ins.length;
      const ths = qSpec.table.headers.map((h, i) => `<th class="${i >= inCount ? 'ans' : ''}">${escapeHtml(h)}</th>`).join('');
      const trs = qSpec.table.rows.map((r, ri) => {
        const insTd = r.ins.map(v => `<td class="in">${escapeHtml(v)}</td>`).join('');
        const ansTd = r.ans.map((exp, ci) => {
          const given = (ans[`${ri}_${ci}`] && ans[`${ri}_${ci}`] !== 'Seç…') ? ans[`${ri}_${ci}`] : '—';
          const chk = SinavGrader.gradeTruthTable({ table: { rows: [{ ins: [], ans: [exp] }] } }, { '0_0': given === '—' ? '' : given }, 1);
          const ok = chk.correctCells === 1;
          return `<td class="${ok ? 'c-ok' : 'c-bad'}"><b>${escapeHtml(given)}</b> ${ok ? '✓' : `✗ <span class="exp">(${escapeHtml(exp)})</span>`}</td>`;
        }).join('');
        return `<tr>${insTd}${ansTd}</tr>`;
      }).join('');
      ttHtml = `<table class="ptable"><thead><tr>${ths}</tr></thead><tbody>${trs}</tbody></table>`;
    }

    /* Kontrol Listesi (Checklist) */
    const mkList = (items) => (items || []).map(it =>
      `<li class="${it.ok ? 'ok' : 'bad'}"><span class="chk">${it.ok ? '☑' : '☐'}</span><span class="txt">${escapeHtml(it.name)}</span><span class="pts">${it.pts} / ${it.max} p</span></li>`
    ).join('');

    const ttSummaryItem = rep ? `<li class="${rep.table.correctCells === rep.table.totalCells ? 'ok' : 'bad'}">
      <span class="chk">${rep.table.correctCells === rep.table.totalCells ? '☑' : '☐'}</span>
      <span class="txt">Doğruluk / Durum Tablosu (${rep.table.correctCells} / ${rep.table.totalCells} hücre doğru)</span>
      <span class="pts">${rep.table.pts} / ${rep.table.maxPts} p</span>
    </li>` : '';

    return `<section class="qsec${idx > 0 ? ' page-break' : ''}">
      <div class="qbar">
        <div>
          <span class="qtag">SORU ${idx + 1}</span>
          <h2>${escapeHtml(qData.title || (qSpec ? qSpec.title : qData.qId))}</h2>
        </div>
        <div class="qscore ${badgeCls}">${qPts} / ${qMax} Puan</div>
      </div>

      <div class="board-card">
        <div class="clabel">ÖĞRENCİNİN SON BREADBOARD DEVRESİ (TESLİM ANINDAKİ CANLI GÖRÜNTÜ)</div>
        ${boardSvg}
      </div>

      <div class="two-col">
        <div class="box">
          <div class="clabel">DOĞRULUK / DURUM TABLOSU YANITLARI ${rep ? `(${rep.table.pts}/${rep.table.maxPts} p)` : ''}</div>
          ${ttHtml || '<p class="muted">Tablo yok.</p>'}
        </div>
        <div class="box">
          <div class="clabel">BEKLENEN DEVRE ŞEMASI</div>
          <div class="sch-wrap">${schemSvg || '<p class="muted">Şema yok.</p>'}</div>
          ${qSpec ? `<div class="pin-mini">${qSpec.pins.map(([p, d]) => `<span><b>${escapeHtml(p)}:</b> ${escapeHtml(d)}</span>`).join(' · ')}</div>` : ''}
        </div>
      </div>

      <div class="box" style="margin-top:8px">
        <div class="clabel">İSTENİLENLERİN KONTROL LİSTESİ (RUBRİK CHECKLIST)</div>
        <ul class="checklist">
          ${ttSummaryItem}
          ${rep ? mkList(rep.setup.items) : ''}
          ${rep ? mkList(rep.run.items) : ''}
        </ul>
      </div>
    </section>`;
  }).join('');

  const eventsHtml = (sub.olaylar || []).map(ev =>
    `<tr class="ev-${escapeHtml(ev.tip)}"><td>${ev.t ? new Date(ev.t).toLocaleTimeString('tr-TR') : ''}</td><td>${escapeHtml(ev.tip || '')}</td><td>${escapeHtml(ev.detay || '')}</td></tr>`
  ).join('') || '<tr><td colspan="3" style="text-align:center;color:#64748b">Olay kaydı yok.</td></tr>';

  return `<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="UTF-8">
<title>Sınav Kağıdı · ${escapeHtml(sub.adSoyad)} (${escapeHtml(sub.ogrenciNo)})</title>
<style>
  @page { size: A4 portrait; margin: 10mm; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
  body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #102a43; background: #eef2f6; font-size: 11px; line-height: 1.38; }
  .toolbar { position: sticky; top: 0; z-index: 20; background: #0f2942; color: #fff; padding: 10px 18px; display: flex; align-items: center; justify-content: space-between; gap: 12px; box-shadow: 0 2px 10px rgba(0,0,0,.2); }
  .toolbar button { background: #10b981; color: #fff; border: none; padding: 8px 16px; border-radius: 8px; font-weight: 800; font-size: 13px; cursor: pointer; }
  .toolbar button:hover { background: #059669; }
  .sheet { max-width: 210mm; margin: 14px auto; background: #fff; padding: 12mm; box-shadow: 0 6px 26px rgba(16,42,67,.14); border-radius: 6px; }
  .hdr { background: linear-gradient(135deg, #0d3b57 0%, #1d6fa5 100%); color: #fff; border-radius: 10px; padding: 12px 16px; display: flex; justify-content: space-between; align-items: center; gap: 14px; }
  .hdr h1 { margin: 0 0 3px; font-size: 16px; letter-spacing: -.01em; }
  .hdr .sub { font-size: 10.5px; opacity: .9; }
  .hdr-r { text-align: right; }
  .grp-pill { display: inline-block; background: rgba(255,255,255,.2); border: 1px solid rgba(255,255,255,.45); border-radius: 999px; padding: 2px 10px; font-weight: 800; font-size: 11px; }
  .meta-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 7px; margin: 10px 0; }
  .mcell { background: #f8fafc; border: 1px solid #d9e2ec; border-radius: 7px; padding: 6px 8px; }
  .mcell span { display: block; font-size: 9px; text-transform: uppercase; color: #52606d; font-weight: 700; }
  .mcell b { font-size: 11.5px; color: #102a43; }
  .score-strip { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 12px; }
  .scard { border-radius: 8px; padding: 7px 10px; text-align: center; border: 1.5px solid #cbd5e1; background: #f8fafc; }
  .scard.hi { background: #e6f4ec; border-color: #1f7a45; }
  .scard small { display: block; font-size: 9px; font-weight: 700; text-transform: uppercase; color: #475569; }
  .scard strong { font-size: 16px; color: #0d3b57; }
  .scard.hi strong { color: #14532d; }
  .qsec { margin-top: 10px; }
  .page-break { page-break-before: always; break-before: page; }
  .qbar { display: flex; justify-content: space-between; align-items: center; gap: 10px; border-bottom: 2px solid #1d6fa5; padding-bottom: 5px; margin-bottom: 8px; }
  .qtag { display: inline-block; background: #e3f0f9; color: #0d3b57; font-size: 9.5px; font-weight: 800; padding: 1px 7px; border-radius: 5px; }
  .qbar h2 { margin: 2px 0 0; font-size: 13px; color: #102a43; }
  .qscore { font-size: 13px; font-weight: 800; padding: 4px 11px; border-radius: 8px; white-space: nowrap; }
  .qscore.ok { background: #dcfce7; color: #15803d; border: 1px solid #86efac; }
  .qscore.warn { background: #fef3c7; color: #92400e; border: 1px solid #fcd34d; }
  .qscore.bad { background: #fee2e2; color: #991b1b; border: 1px solid #fca5a5; }
  .board-card { background: #f8fafc; border: 1.2px solid #cbd5e1; border-radius: 8px; padding: 6px; margin-bottom: 8px; }
  .pdf-board { width: 100%; height: auto; display: block; border-radius: 5px; background: #fff; }
  .clabel { font-size: 9px; font-weight: 800; color: #1d6fa5; text-transform: uppercase; letter-spacing: .04em; margin-bottom: 5px; }
  .two-col { display: grid; grid-template-columns: 1.15fr 1fr; gap: 8px; align-items: start; }
  .box { background: #fff; border: 1px solid #d9e2ec; border-radius: 8px; padding: 7px 9px; }
  .ptable { width: 100%; border-collapse: collapse; font-size: 9.8px; }
  .ptable th, .ptable td { border: 1px solid #cbd5e1; padding: 3px 4px; text-align: center; }
  .ptable th { background: #f1f5f9; font-weight: 700; }
  .ptable th.ans { background: #e3f0f9; color: #0d3b57; }
  .ptable td.in { font-family: Menlo, Consolas, monospace; font-weight: 600; background: #f8fafc; }
  .ptable td.c-ok { background: #dcfce7; color: #14532d; }
  .ptable td.c-bad { background: #fee2e2; color: #991b1b; }
  .ptable .exp { font-size: 8.5px; color: #475569; font-weight: 600; }
  .sch-wrap { background: #fff; border: 1px solid #e2e8f0; border-radius: 6px; padding: 4px; text-align: center; }
  .sch-wrap svg { max-height: 135px; width: 100%; height: auto; }
  .schem .sw{fill:none;stroke:#2c3e50;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round;}
  .schem .sc{fill:#fff;stroke:#2c3e50;stroke-width:1.7;stroke-linejoin:round;}
  .schem .sd{fill:#2c3e50;}
  .schem .sa{stroke:#1d6fa5;}
  .schem .st{font-size:11px;font-weight:600;fill:#102a43;}
  .schem .sp{font-size:11px;font-weight:800;fill:#0d3b57;}
  .schem .sv{font-size:9.5px;font-weight:600;fill:#52606d;}
  .pin-mini { margin-top: 5px; font-size: 8.6px; color: #475569; line-height: 1.35; }
  .checklist { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 3px; }
  .checklist li { display: grid; grid-template-columns: 18px 1fr auto; gap: 6px; align-items: center; padding: 4px 7px; border-radius: 5px; font-size: 9.8px; }
  .checklist li.ok { background: #ecfdf5; color: #14532d; border-left: 3px solid #16a34a; }
  .checklist li.bad { background: #fef2f2; color: #991b1b; border-left: 3px solid #dc2626; }
  .checklist .chk { font-size: 12px; font-weight: 800; }
  .checklist .pts { font-family: Menlo, Consolas, monospace; font-weight: 800; white-space: nowrap; }
  .foot-grid { display: grid; grid-template-columns: 1.3fr 1fr; gap: 10px; margin-top: 12px; page-break-inside: avoid; }
  .ev-tbl { width: 100%; border-collapse: collapse; font-size: 8.8px; }
  .ev-tbl td, .ev-tbl th { border: 1px solid #e2e8f0; padding: 2.5px 5px; text-align: left; }
  .ev-tbl th { background: #f1f5f9; }
  .ev-tbl tr.ev-ek_sure td, .ev-tbl tr.ev-kesinti td { background: #fffbeb; }
  .ev-tbl tr.ev-odak_kaybi td, .ev-tbl tr.ev-pin_hatali td { background: #fef2f2; }
  .sign-box { display: flex; flex-direction: column; justify-content: space-between; gap: 10px; }
  .sign-line { border-top: 1px dashed #64748b; padding-top: 4px; text-align: center; font-size: 9.5px; color: #475569; margin-top: 26px; }
  @media print {
    body { background: #fff; }
    .no-print { display: none !important; }
    .sheet { margin: 0; padding: 0; box-shadow: none; border-radius: 0; max-width: none; }
  }
</style>
</head>
<body>
<div class="toolbar no-print">
  <div><b>🖨 Renkli Sınav Kağıdı Önizleme</b> · Yazdır penceresinde <i>"PDF olarak kaydet"</i> ve <i>"Arka plan grafikleri"</i> seçeneğini açık tutunuz.</div>
  <button onclick="window.print()">🖨 Yazdır / PDF Kaydet</button>
</div>
<div class="sheet">
  <header class="hdr">
    <div>
      <h1>Sayısal Tasarım · Breadboard Uygulama Sınavı Kağıdı</h1>
      <div class="sub">Teslim Kodu: <b>${escapeHtml(sub.teslimId || '—')}</b> · Teslim Tarihi: <b>${dateStr}</b></div>
    </div>
    <div class="hdr-r">
      <div class="grp-pill">GRUP ${escapeHtml(sub.grup || 'A')}</div>
    </div>
  </header>

  <div class="meta-grid">
    <div class="mcell"><span>Öğrenci Adı Soyadı</span><b>${escapeHtml(sub.adSoyad || '—')}</b></div>
    <div class="mcell"><span>Öğrenci Numarası</span><b>${escapeHtml(sub.ogrenciNo || '—')}${(sub._mukerrerSayisi || 1) > 1 ? ` <span style="color:#b45309">(Mükerrer ${sub._mukerrerSira}/${sub._mukerrerSayisi})</span>` : ''}</b></div>
    <div class="mcell"><span>Kullanılan Süre / Telafi</span><b>${minUsed} (+${sub.telafiSn || 0} sn / +${sub.ekSureDk || 0} dk)</b></div>
    <div class="mcell"><span>Odak Kaybı / Kapatma</span><b style="color:${(sub.odakKaybi > 0 || sub.kapanmaSayisi > 0) ? '#b91c1c' : '#15803d'}">${sub.odakKaybi || 0} odak · ${sub.kapanmaSayisi || 0} kapatma${sub.sonKapanmaSaati ? ' (' + escapeHtml(sub.sonKapanmaSaati) + ')' : ''}</b></div>
  </div>

  <div class="score-strip">
    <div class="scard"><small>Soru 1 Puanı</small><strong>${sub.s1Puan} / 50</strong></div>
    <div class="scard"><small>Soru 2 Puanı</small><strong>${sub.s2Puan} / 50</strong></div>
    <div class="scard"><small>Simülatör Toplam</small><strong>${sub.otomatikToplamPuan} / 100</strong></div>
    <div class="scard hi"><small>Öğretim Elemanı Final</small><strong>${escapeHtml(String(hocaPuani))} / 100</strong></div>
  </div>

  ${qSections}

  <div class="foot-grid">
    <div class="box">
      <div class="clabel">SINAV OLAY GÜNLÜĞÜ (${(sub.olaylar || []).length} KAYIT)</div>
      <table class="ev-tbl"><thead><tr><th>Saat</th><th>Olay</th><th>Açıklama</th></tr></thead><tbody>${eventsHtml}</tbody></table>
    </div>
    <div class="box sign-box">
      <div>
        <div class="clabel">ÖĞRETİM ELEMANI DEĞERLENDİRME NOTU</div>
        <div style="min-height:46px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px;padding:6px 8px;font-size:10px">${escapeHtml(hocaNotu || '—')}</div>
      </div>
      <div class="sign-line">Öğretim Elemanı Adı Soyadı · İmza · Tarih</div>
    </div>
  </div>
</div>
</body>
</html>`;
}

function openPrintableExamPaper(sub, inPlace) {
  if (!sub) return;
  const html = buildPrintableExamHTML(sub);
  if (inPlace) {
    document.open();
    document.write(html);
    document.close();
    return;
  }
  const w = window.open('', '_blank', 'width=980,height=900');
  if (!w) {
    say('Açılır pencere engellendi. Lütfen tarayıcıda bu site için pop-up izni verin.', 'warn');
    return;
  }
  w.document.open();
  w.document.write(html);
  w.document.close();
}

/* ---------- Canlı Admin Şifre Yönetimi (Sınav Giriş, Gözetmen PIN, SEB Çıkış) ---------- */
async function adminSha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
}

function showAdminPasswordModal() {
  const m = $('#examModal');
  m.hidden = false;
  const hasServer = !!(REV.scriptUrl && REV.password);
  m.innerHTML = `<div class="ex-modal-card" style="max-width:480px;text-align:left">
    <div class="ex-badge">ADMİN AYARLARI</div>
    <h2 style="text-align:left">⚙ Sınav Şifrelerini Canlı Değiştir</h2>
    <p style="font-size:.82rem;color:var(--sub);margin:2px 0 10px">Boş bıraktığınız şifreler değişmez. Şifreler sunucuda yalnızca <b>SHA-256 özet (hash)</b> olarak saklanır.</p>
    ${hasServer ? '' : '<div class="ex-err" style="margin-bottom:8px">Canlı kaydetmek için Google Apps Script bağlantısı ile giriş yapılmış olmalıdır (veya Mac üzerindeki <b>Sınav Yönetici</b> uygulamasını kullanabilirsiniz).</div>'}
    <div class="ex-form">
      <label>Yeni Sınav Giriş Şifresi (öğrencilerin girişte yazdığı, en az 4 karakter)
        <input id="admGiris" type="password" placeholder="Örn: 2056" autocomplete="off">
      </label>
      <label>Yeni Gözetmen Ek Süre PIN'i (en az 6 karakter)
        <input id="admGozetmen" type="password" placeholder="Örn: 2026707" autocomplete="off">
      </label>
      <label>Yeni SEB Çıkış Şifresi
        <input id="admSeb" type="password" placeholder="Örn: 2026707" autocomplete="off">
      </label>
      <div id="admMsg" class="ex-err" hidden></div>
      <div style="display:flex;gap:8px;margin-top:6px">
        <button type="button" class="b" id="admClose" style="flex:1">Kapat</button>
        <button type="button" class="ex-btn-pri" id="admSave" style="flex:2" ${hasServer ? '' : 'disabled'}>💾 Canlıda Güncelle</button>
      </div>
    </div>
  </div>`;

  $('#admClose').onclick = () => { m.hidden = true; m.innerHTML = ''; };
  const btn = $('#admSave');
  if (btn) {
    btn.onclick = async () => {
      const g = ($('#admGiris').value || '').trim();
      const p = ($('#admGozetmen').value || '').trim();
      const s = ($('#admSeb').value || '').trim();
      const msg = $('#admMsg');
      if (!g && !p && !s) { msg.hidden = false; msg.textContent = 'Değiştirmek istediğiniz en az bir şifreyi yazınız.'; return; }
      if (g && g.length < 4) { msg.hidden = false; msg.textContent = 'Sınav giriş şifresi en az 4 karakter olmalı.'; return; }
      if (p && p.length < 6) { msg.hidden = false; msg.textContent = 'Gözetmen PIN en az 6 karakter olmalı.'; return; }
      btn.disabled = true; btn.textContent = 'Güncelleniyor…';
      try {
        const payload = { action: 'setConfig', password: REV.password };
        if (g) payload.girisSifreHash = await adminSha256((SINAV_AYARLARI.girisSifreTuz || 'sayisal-giris-2026|') + g);
        if (p) payload.gozetmenPinHash = await adminSha256((SINAV_AYARLARI.gozetmenPinTuz || 'sayisal-sinav-2026|') + p);
        if (s) payload.sebCikisHash = (await adminSha256(s)).toUpperCase();
        const resp = await fetch(REV.scriptUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(payload)
        });
        const data = await resp.json();
        btn.disabled = false; btn.textContent = '💾 Canlıda Güncelle';
        if (data && data.ok) {
          msg.hidden = false;
          msg.style.background = 'var(--okbg)'; msg.style.color = 'var(--ok)';
          msg.textContent = '✓ Şifreler canlı sunucuda güncellendi! Yeni girişlerde anında geçerlidir.';
        } else {
          msg.hidden = false; msg.textContent = (data && data.error) || 'Güncelleme başarısız.';
        }
      } catch (e) {
        btn.disabled = false; btn.textContent = '💾 Canlıda Güncelle';
        msg.hidden = false; msg.textContent = 'Bağlantı hatası: ' + String(e && e.message || e);
      }
    };
  }
}

/* ---------- Başlat ---------- */
Y16.show = true;
Y16.on = true;
buildStatic();
board.innerHTML = `<g id="bstatic">${BOARD_STATIC}</g><g id="hl"></g><g id="bdyn"></g><g id="ghost"></g>`;
Scope.init(Object.assign({ root: $('#scopeRoot'), say: (m, t) => say(m, t), info: (t, b) => info(t, b) }, scopeHost));
MM.init({ svg: $('#mmSvg'), info: (t, b) => info(t, b), say: (m, t) => say(m, t), change: () => { needBuild = true; } });
renderTools();
renderProps();
renderICCard();

(async function initTeacherSession() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(TEACHER_SESSION_KEY) || 'null');
    if (saved && saved.url && saved.pass) {
      const m = $('#examModal');
      if (m) {
        m.hidden = false;
        m.innerHTML = `<div class="ex-modal-card" style="text-align:center"><h2>⏳ Öğrenci Kaydı Yükleniyor…</h2><p style="color:var(--sub)">Devre ve puanlama verileri getiriliyor, lütfen bekleyiniz.</p></div>`;
      }
      REV.scriptUrl = saved.url;
      REV.password = saved.pass;
      let data = null;
      if (location.hostname === '127.0.0.1' || location.hostname === 'localhost') {
        try {
          const rLocal = await fetch('/api/results', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ scriptUrl: saved.url, hocaPass: saved.pass })
          });
          if (rLocal.ok) data = await rLocal.json();
        } catch (e) {}
      }
      if (!data) {
        const resp = await fetch(saved.url, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({ action: 'list', password: saved.pass })
        });
        data = await resp.json();
      }
      if (data && data.ok) {
        REV.authed = true;
        REV.submissions = normalizeSubmissions(data.submissions || []);
        $('#examModal').hidden = true;
        applyFilterAndRender();
        selectFromUrlParams();
        return;
      }
    }
  } catch (e) {}
  showTeacherLogin();
})();

document.addEventListener('pointerdown', e => {
  const t = e.target;
  if (t && t.closest && t.closest('button,[data-btn],[data-sc],[data-si],.scb,.clickable') && !t.closest('#tSfx,[data-dipbit],#tRot,#pRot,#tDel,#pDel')) SFX.click();
});
requestAnimationFrame(loop);

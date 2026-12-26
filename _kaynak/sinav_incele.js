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
  return list.map((item, idx) => {
    let p = item;
    if (typeof item.payloadJson === 'string') {
      try { p = Object.assign({}, JSON.parse(item.payloadJson), item); } catch (e) {}
    }
    p._rowIndex = item.rowIndex || (idx + 2);
    p.hocaPuani = item.hocaPuani !== undefined && item.hocaPuani !== '' ? item.hocaPuani : p.otomatikToplamPuan;
    p.hocaNotu = item.hocaNotu || '';
    return p;
  }).reverse(); // en son teslim en üstte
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
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">${qTabs}</div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        <button class="b sm" id="btnRestoreOrig" title="Öğrencinin teslim ettiği orijinal devreye dön">↺ Orijinal Devreyi Yükle</button>
        <button class="b sm pri" id="btnRetestLive" title="Şu an breadboard'da duran devreyi otomatik testten geçir">▶ Tahtayı Şimdi Test Et</button>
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
    REV.liveReport = SinavGrader.evaluateQuestion(qData.qId, snapState(), qData.tableAnswers);
    renderStudentReviewPanels();
    say(`Yeniden test tamamlandı: ${REV.liveReport.totalPts} / ${REV.liveReport.maxPts} puan.`, 'ok');
  };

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
        const resp = await fetch(REV.scriptUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({
            action: 'grade',
            password: REV.password,
            teslimId: sub.teslimId,
            hocaPuani: isNaN(score) ? sub.otomatikToplamPuan : score,
            hocaNotu: note
          })
        });
        const data = await resp.json();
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
  const headers = ['TeslimID', 'Tarih', 'OgrenciNo', 'AdSoyad', 'Grup', 'Soru1_Oto', 'Soru2_Oto', 'Otomatik_Toplam', 'Hoca_Puani', 'Hoca_Notu', 'Sure_Sn', 'Odak_Kaybi', 'Ek_Sure_Dk', 'Kesinti_Sn', 'Telafi_Sn'];
  const esc = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [headers.join(';')];
  REV.submissions.forEach(s => {
    lines.push([
      s.teslimId, s.tarih, s.ogrenciNo, s.adSoyad, s.grup,
      s.s1Puan, s.s2Puan, s.otomatikToplamPuan, s.hocaPuani, s.hocaNotu,
      s.gecenSureSn, s.odakKaybi, s.ekSureDk || 0, s.kesintiSn || 0, s.telafiSn || 0
    ].map(esc).join(';'));
  });
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `Sayisal_Tasarim_Sinav_Sonuclari_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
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
      REV.scriptUrl = saved.url;
      REV.password = saved.pass;
      const resp = await fetch(saved.url, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'list', password: saved.pass })
      });
      const data = await resp.json();
      if (data && data.ok) {
        REV.authed = true;
        REV.submissions = normalizeSubmissions(data.submissions || []);
        $('#examModal').hidden = true;
        applyFilterAndRender();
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

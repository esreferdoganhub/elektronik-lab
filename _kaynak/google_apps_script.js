/**
 * ================= Google Sheets Sınav Sunucusu (Google Apps Script) =================
 *
 * Kurulum (2 dakika):
 * 1. Yeni bir Google E-Tablolar (Google Sheets) açın.
 * 2. Üst menüden "Uzantılar > Apps Script" seçin.
 * 3. İçindeki kodu silip bu dosyanın tamamını yapıştırın.
 * 4. Aşağıdaki HOCA_SIFRESI değerini yalnızca sizin bileceğiniz güçlü bir şifreyle değiştirin!
 * 5. Sağ üstten "Dağıt (Deploy) > Yeni dağıtım (New deployment)" seçin:
 *    - Tür: "Web uygulaması (Web app)"
 *    - Şunun olarak çalıştır (Execute as): "Ben (Me)"
 *    - Erişimi olanlar (Who has access): "Herkes (Anyone)"  <-- Öğrenci PC'lerinin Google hesabı açmadan teslim gönderebilmesi için şarttır; okuma işlemi HOCA_SIFRESI ile korunur!
 * 6. Verilen "https://script.google.com/macros/s/.../exec" adresini kopyalayıp
 *    `_kaynak/sinav_sorulari.js` içindeki `scriptUrl` alanına yapıştırın ve `python3 _kaynak/build_sinav.py` çalıştırın.
 */

const HOCA_SIFRESI = 'BURAYA_GUCLU_HOCA_SIFRENIZI_YAZIN';
const SAYFA_ADI = 'Teslimler';
const AYAR_SAYFA_ADI = 'Ayarlar';
const OTURUM_SAYFA_ADI = 'Oturumlar';

function getOrCreateSessionSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(OTURUM_SAYFA_ADI);
  if (!sh) {
    sh = ss.insertSheet(OTURUM_SAYFA_ADI);
    sh.appendRow(['Tarih', 'OgrenciNo', 'AdSoyad', 'Grup', 'Tip', 'KapanmaSaati', 'Detay', 'Yedek_JSON']);
    sh.getRange(1, 1, 1, 8).setFontWeight('bold').setBackground('#fef3c7');
    sh.setFrozenRows(1);
  }
  return sh;
}

function getOrCreateConfigSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(AYAR_SAYFA_ADI);
  if (!sh) {
    sh = ss.insertSheet(AYAR_SAYFA_ADI);
    sh.appendRow(['Anahtar', 'Deger', 'Guncelleme']);
    sh.getRange(1, 1, 1, 3).setFontWeight('bold').setBackground('#e3f0f9');
  }
  return sh;
}

function readConfig_() {
  const sh = getOrCreateConfigSheet_();
  const last = sh.getLastRow();
  const out = {};
  if (last >= 2) {
    const rows = sh.getRange(2, 1, last - 1, 3).getValues();
    rows.forEach(function (r) { if (r[0]) out[String(r[0])] = String(r[1] || ''); });
  }
  return out;
}

function writeConfig_(pairs) {
  const sh = getOrCreateConfigSheet_();
  const now = new Date().toISOString();
  const last = sh.getLastRow();
  const existing = {};
  if (last >= 2) {
    const rows = sh.getRange(2, 1, last - 1, 1).getValues();
    rows.forEach(function (r, idx) { if (r[0]) existing[String(r[0])] = idx + 2; });
  }
  Object.keys(pairs).forEach(function (k) {
    if (!pairs[k]) return;
    if (existing[k]) {
      sh.getRange(existing[k], 2, 1, 2).setValues([[String(pairs[k]), now]]);
    } else {
      sh.appendRow([k, String(pairs[k]), now]);
    }
  });
}

function parseStudentExtra_(raw) {
  try {
    const o = JSON.parse(raw || '{}');
    return (o && typeof o === 'object') ? o : {};
  } catch (e) { return {}; }
}

function buildConfigResponse_() {
  const cfg = readConfig_();
  return {
    ok: true,
    girisSifreHash: cfg.girisSifreHash || '',
    gozetmenPinHash: cfg.gozetmenPinHash || '',
    sebCikisHash: cfg.sebCikisHash || '',
    genelEkSureDk: Number(cfg.genelEkSureDk || 0),
    ogrenciEkSure: parseStudentExtra_(cfg.ogrenciEkSureJson)
  };
}

function doGet(e) {
  const act = (e && e.parameter && e.parameter.action) || '';
  if (act === 'config') {
    const obj = buildConfigResponse_();
    const cb = e && e.parameter && e.parameter.callback ? String(e.parameter.callback).replace(/[^a-zA-Z0-9_$.]/g, '') : '';
    if (cb) {
      return ContentService.createTextOutput(cb + '(' + JSON.stringify(obj) + ');')
        .setMimeType(ContentService.MimeType.JAVASCRIPT);
    }
    return jsonOut_(obj);
  }
  return jsonOut_({ ok: true, service: 'Sayisal Tasarim Sinav Sunucusu' });
}

const BASLIKLAR = [
  'TeslimID', 'Tarih', 'OgrenciNo', 'AdSoyad', 'Grup',
  'Soru1_Oto', 'Soru2_Oto', 'Otomatik_Toplam',
  'Hoca_Puani', 'Hoca_Notu',
  'Sure_Sn', 'Odak_Kaybi',
  'Soru1_Detay', 'Soru2_Detay',
  'Devre_Paketi_JSON',
  'Ek_Sure_Dk', 'Kesinti_Sn', 'Telafi_Sn', 'Olay_Gunlugu',
  'Kapanma_Sayisi', 'Son_Kapanma_Saati'
];

function getOrCreateSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SAYFA_ADI);
  if (!sh) {
    sh = ss.insertSheet(SAYFA_ADI);
    sh.appendRow(BASLIKLAR);
    sh.getRange(1, 1, 1, BASLIKLAR.length).setFontWeight('bold').setBackground('#e3f0f9');
    sh.setFrozenRows(1);
  }
  return sh;
}

function jsonOut_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function summarizeReport_(qObj) {
  if (!qObj || !qObj.report) return '';
  const r = qObj.report;
  const lines = [
    qObj.title + ' => ' + r.totalPts + '/' + r.maxPts + 'p',
    'Tablo: ' + (r.table ? r.table.pts + '/' + r.table.maxPts : '0'),
    'Kurulum: ' + (r.setup ? r.setup.pts + '/' + r.setup.maxPts : '0'),
    'Çalıştırma: ' + (r.run ? r.run.pts + '/' + r.run.maxPts : '0')
  ];
  return lines.join(' | ');
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const action = body.action || 'submit';
    const sh = getOrCreateSheet_();

    /* 1) ÖĞRENCİ SINAV TESLİMİ (Şifre istemez, sadece yeni satır ekler, aynı teslimId varsa çift yazmaz) */
    if (action === 'submit') {
      const incomingId = String(body.teslimId || ('TSL-' + new Date().getTime())).trim();
      const existLast = sh.getLastRow();
      if (existLast >= 2 && incomingId) {
        const existIds = sh.getRange(2, 1, existLast - 1, 1).getValues();
        for (let k = 0; k < existIds.length; k++) {
          if (String(existIds[k][0]).trim() === incomingId) {
            return jsonOut_({ ok: true, teslimId: incomingId, duplicate: true });
          }
        }
      }
      const qs = body.questions || [];
      const s1Detay = summarizeReport_(qs[0]);
      const s2Detay = summarizeReport_(qs[1]);

      sh.appendRow([
        incomingId,
        body.tarih || new Date().toISOString(),
        body.ogrenciNo || '',
        body.adSoyad || '',
        body.grup || '',
        body.s1Puan || 0,
        body.s2Puan || 0,
        body.otomatikToplamPuan || 0,
        body.otomatikToplamPuan || 0,
        '',
        body.gecenSureSn || 0,
        body.odakKaybi || 0,
        s1Detay,
        s2Detay,
        JSON.stringify(body),
        body.ekSureDk || 0,
        body.kesintiSn || 0,
        body.telafiSn || 0,
        (body.olaylar || []).map(function (ev) {
          return String(ev.t || '').slice(11, 19) + ' ' + (ev.detay || ev.tip);
        }).join('\n'),
        body.kapanmaSayisi || 0,
        body.sonKapanmaSaati || ''
      ]);
      return jsonOut_({ ok: true, teslimId: body.teslimId });
    }

    /* 1a) OTURUM OLAYI: Bilerek kapatma zamanı veya 3 dk otomatik bulut yedeği */
    if (action === 'sessionEvent') {
      const osh = getOrCreateSessionSheet_();
      osh.appendRow([
        body.tarih || new Date().toISOString(),
        body.ogrenciNo || '',
        body.adSoyad || '',
        body.grup || '',
        body.tip || 'olay',
        body.kapanmaSaati || '',
        body.detay || '',
        body.yedekJson ? String(body.yedekJson) : ''
      ]);
      return jsonOut_({ ok: true });
    }

    /* 1b) CANLI ŞİFRE ÖZETLERİ VE CANLI EK SÜRELERİ OKU */
    if (action === 'getConfig') {
      return jsonOut_(buildConfigResponse_());
    }

    /* 2) ÖĞRETİM ELEMANI YETKİ KONTROLÜ (Bundan sonraki işlemler sadece hoca şifresiyle çalışır!) */
    if (!body.password || body.password !== HOCA_SIFRESI || HOCA_SIFRESI === 'BURAYA_GUCLU_HOCA_SIFRENIZI_YAZIN') {
      return jsonOut_({
        ok: false,
        error: HOCA_SIFRESI === 'BURAYA_GUCLU_HOCA_SIFRENIZI_YAZIN'
          ? 'Güvenlik uyarısı: Lütfen Apps Script kodundaki HOCA_SIFRESI değerini değiştirip yeniden dağıtın.'
          : 'Öğretim elemanı şifresi hatalı!'
      });
    }

    /* 3) ÖĞRENCİ KAYITLARINI VE CANLI DEVRE VERİLERİNİ LİSTELE */
    if (action === 'list') {
      const lastRow = sh.getLastRow();
      if (lastRow < 2) return jsonOut_({ ok: true, submissions: [] });
      const vals = sh.getRange(2, 1, lastRow - 1, BASLIKLAR.length).getValues();
      const submissions = vals.map(function (r, i) {
        return {
          rowIndex: i + 2,
          teslimId: r[0],
          tarih: r[1],
          ogrenciNo: r[2],
          adSoyad: r[3],
          grup: r[4],
          s1Puan: r[5],
          s2Puan: r[6],
          otomatikToplamPuan: r[7],
          hocaPuani: r[8],
          hocaNotu: r[9],
          gecenSureSn: r[10],
          odakKaybi: r[11],
          payloadJson: r[14],
          kapanmaSayisi: r[19] || 0,
          sonKapanmaSaati: r[20] || ''
        };
      });
      return jsonOut_({ ok: true, submissions: submissions });
    }

    /* 4) ÖĞRETİM ELEMANI PUAN VE AÇIKLAMA GÜNCELLEMESİ (Aynı teslimId'li kopya satırlar varsa tümünü günceller) */
    if (action === 'grade') {
      const targetId = String(body.teslimId || '').trim();
      const lastRow = sh.getLastRow();
      let matched = 0;
      if (lastRow >= 2 && targetId) {
        const ids = sh.getRange(2, 1, lastRow - 1, 1).getValues();
        for (let i = 0; i < ids.length; i++) {
          if (String(ids[i][0]).trim() === targetId) {
            sh.getRange(i + 2, 9).setValue(body.hocaPuani);
            sh.getRange(i + 2, 10).setValue(body.hocaNotu || '');
            matched++;
          }
        }
      }
      if (matched > 0) return jsonOut_({ ok: true, updatedRows: matched });
      return jsonOut_({ ok: false, error: 'Teslim kaydı bulunamadı: ' + targetId });
    }

    /* 5) CANLI ŞİFRE / AYAR GÜNCELLEMESİ (Yalnızca SHA-256 özetleri kaydedilir) */
    if (action === 'setConfig') {
      writeConfig_({
        girisSifreHash: body.girisSifreHash || '',
        gozetmenPinHash: body.gozetmenPinHash || '',
        sebCikisHash: body.sebCikisHash || ''
      });
      return jsonOut_({ ok: true, config: readConfig_() });
    }

    /* 5b) CANLI EK SÜRE YÖNETİMİ (Tüm sınıf veya tek öğrenci, sayfa yenilemeden yansır) */
    if (action === 'addTime') {
      const cfg = readConfig_();
      const scope = String(body.scope || 'all');
      const dk = Number(body.dakika || 0);
      if (scope === 'reset_all') {
        writeConfig_({ genelEkSureDk: '0', ogrenciEkSureJson: '{}' });
        return jsonOut_(buildConfigResponse_());
      }
      if (scope === 'all') {
        const nextVal = Math.max(0, Number(cfg.genelEkSureDk || 0) + dk);
        writeConfig_({ genelEkSureDk: String(nextVal) });
        return jsonOut_(buildConfigResponse_());
      }
      if (scope === 'student') {
        const no = String(body.ogrenciNo || '').trim();
        if (!no) return jsonOut_({ ok: false, error: 'Öğrenci numarası boş olamaz.' });
        const map = parseStudentExtra_(cfg.ogrenciEkSureJson);
        map[no] = Math.max(0, Number(map[no] || 0) + dk);
        writeConfig_({ ogrenciEkSureJson: JSON.stringify(map) });
        return jsonOut_(buildConfigResponse_());
      }
      return jsonOut_({ ok: false, error: 'Geçersiz kapsam: ' + scope });
    }

    /* 6) CANLI TAKİP: Aktif sınavda olanlar + kapananlar + teslim edenler (son 6 saat) */
    if (action === 'live') {
      const osh = getOrCreateSessionSheet_();
      const oLast = osh.getLastRow();
      const nowMs = new Date().getTime();
      const cutoff = nowMs - 6 * 3600 * 1000;
      const byStu = {};

      if (oLast >= 2) {
        const rows = osh.getRange(2, 1, oLast - 1, 7).getValues();
        for (let i = 0; i < rows.length; i++) {
          const r = rows[i];
          const ts = new Date(r[0]).getTime() || 0;
          if (ts < cutoff) continue;
          const no = String(r[1] || '').trim();
          if (!no) continue;
          const cur = byStu[no] || {
            ogrenciNo: no, adSoyad: String(r[2] || ''), grup: String(r[3] || ''),
            sonGorulme: r[0], sonTs: 0, tip: '', detay: '', kapanmaSayisi: 0, sonKapanmaSaati: '', teslim: false
          };
          if (r[2]) cur.adSoyad = String(r[2]);
          if (r[3]) cur.grup = String(r[3]);
          if (String(r[4]) === 'bilerek_kapatma' || String(r[4]) === 'ani_kesinti') {
            cur.kapanmaSayisi++;
            if (r[5]) cur.sonKapanmaSaati = String(r[5]);
          }
          if (ts >= cur.sonTs) {
            cur.sonTs = ts;
            cur.sonGorulme = r[0];
            cur.tip = String(r[4] || '');
            cur.detay = String(r[6] || '');
          }
          byStu[no] = cur;
        }
      }

      /* Teslim edenleri işaretle */
      const tLast = sh.getLastRow();
      if (tLast >= 2) {
        const tRows = sh.getRange(2, 1, tLast - 1, Math.min(sh.getLastColumn(), BASLIKLAR.length)).getValues();
        for (let i = 0; i < tRows.length; i++) {
          const r = tRows[i];
          const ts = new Date(r[1]).getTime() || 0;
          if (ts < cutoff) continue;
          const no = String(r[2] || '').trim();
          if (!no) continue;
          const cur = byStu[no] || {
            ogrenciNo: no, adSoyad: String(r[3] || ''), grup: String(r[4] || ''),
            sonGorulme: r[1], sonTs: ts, tip: 'teslim', detay: '', kapanmaSayisi: Number(r[19] || 0), sonKapanmaSaati: String(r[20] || ''), teslim: true
          };
          if (ts >= cur.sonTs - 5000) {
            cur.teslim = true;
            cur.tip = 'teslim';
            cur.sonTs = Math.max(cur.sonTs, ts);
            cur.sonGorulme = r[1];
            cur.puan = r[7];
            cur.teslimId = r[0];
          }
          byStu[no] = cur;
        }
      }

      const list = Object.keys(byStu).map(function (k) {
        const s = byStu[k];
        const ageSn = Math.max(0, Math.round((nowMs - s.sonTs) / 1000));
        s.gecenSn = ageSn;
        if (s.teslim) s.durum = 'teslim';
        else if (s.tip === 'bilerek_kapatma' || s.tip === 'ani_kesinti') s.durum = 'kapatti';
        else if (ageSn <= 95) s.durum = 'aktif';
        else s.durum = 'sessiz';
        return s;
      }).sort(function (a, b) { return b.sonTs - a.sonTs; });

      const cfgNow = readConfig_();
      const stuExtraMap = parseStudentExtra_(cfgNow.ogrenciEkSureJson);
      const genelEkDk = Number(cfgNow.genelEkSureDk || 0);
      list.forEach(function (s) {
        s.ekSureDk = Number(stuExtraMap[s.ogrenciNo] || 0);
      });

      return jsonOut_({
        ok: true,
        serverTime: new Date().toISOString(),
        genelEkSureDk: genelEkDk,
        ogrenciEkSure: stuExtraMap,
        sessions: list
      });
    }

    return jsonOut_({ ok: false, error: 'Bilinmeyen işlem: ' + action });
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err && err.message || err) });
  } finally {
    lock.releaseLock();
  }
}

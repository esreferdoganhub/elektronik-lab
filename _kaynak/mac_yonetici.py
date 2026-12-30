#!/usr/bin/env python3
"""
Sayısal Tasarım Sınav Kontrol Merkezi (macOS Uygulaması — Sinav_Yonetici.app)
Tek pencereden her şey:
1) Canlı Takip: Aktif sınavda olanlar, kapanma/kesinti uyarıları, teslim edenler (10 sn otomatik yenileme)
2) Sonuçlar & Puanlar: Tüm teslimleri arama, doğrudan puan/not kaydetme, CSV indirme, Canlı Board/PDF açma
3) Şifreler, Wi-Fi & Online SEB: Sınav giriş şifresi, gözetmen PIN, SEB çıkış şifresi, Wi-Fi ayarları + 0 sn canlı yansıtma
"""

import hashlib
import json
import os
import re
import socket
import subprocess
import sys
import threading
import urllib.request
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KAYNAK = os.path.join(ROOT, "_kaynak")
SEB_DIR = os.path.join(ROOT, "sinav", "seb")
FLASH_DIR = os.path.join(ROOT, "flash")
FLASH_WIN_DIR = os.path.join(FLASH_DIR, "win")
DEFAULT_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbztOCkfX3VhW1AogKGqZw8WLMbKQt9n-9-ty7aVJ_F9_yq6xWYpjggTfFurwHFCyCGq/exec"

HTML = r"""<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="UTF-8">
<title>Sınav Kontrol Merkezi · Mac</title>
<style>
  :root{--bg:#f4f7fb;--card:#fff;--ink:#102a43;--sub:#52606d;--line:#d9e2ec;--acc:#1d6fa5;--ok:#15803d;--okbg:#dcfce7;--warn:#b45309;--warnbg:#fef3c7;--bad:#b91c1c;--badbg:#fee2e2;}
  *{box-sizing:border-box;}
  body{margin:0;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;background:var(--bg);color:var(--ink);padding:16px;}
  .wrap{max-width:1120px;margin:0 auto;}
  .hdr{background:linear-gradient(135deg,#0d3b57,#1d6fa5);color:#fff;border-radius:14px;padding:14px 18px;margin-bottom:12px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;}
  .hdr h1{margin:0;font-size:1.18rem;}
  .hdr small{opacity:.88;font-size:.8rem;}
  .hdr-btns{display:flex;gap:6px;flex-wrap:wrap;}
  .hdr-btns button{background:rgba(255,255,255,.16);color:#fff;border:1px solid rgba(255,255,255,.32);padding:7px 11px;border-radius:8px;font-weight:700;font-size:.8rem;cursor:pointer;}
  .hdr-btns button:hover{background:rgba(255,255,255,.28);}
  .tabs{display:flex;gap:8px;margin-bottom:12px;flex-wrap:wrap;align-items:center;justify-content:space-between;}
  .tab-grp{display:flex;gap:6px;flex-wrap:wrap;}
  .tab{border:1px solid var(--line);background:#fff;color:var(--ink);padding:9px 15px;border-radius:10px;font-weight:700;font-size:.86rem;cursor:pointer;}
  .tab.on{background:var(--acc);color:#fff;border-color:var(--acc);}
  .auth-bar{display:flex;gap:6px;align-items:center;background:#fff;border:1px solid var(--line);padding:5px 10px;border-radius:10px;font-size:.8rem;}
  .auth-bar input{border:1px solid var(--line);border-radius:6px;padding:5px 8px;font-size:.82rem;width:150px;}
  .card{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:14px 16px;margin-bottom:12px;box-shadow:0 2px 8px rgba(16,42,67,.05);}
  .card h2{margin:0 0 10px;font-size:1rem;color:var(--acc);display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;}
  .stats{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:12px;}
  .stat{background:#fff;border:1px solid var(--line);border-radius:11px;padding:11px 14px;}
  .stat small{display:block;font-size:.74rem;color:var(--sub);font-weight:700;text-transform:uppercase;}
  .stat strong{font-size:1.45rem;display:block;margin-top:2px;}
  .stat.ok strong{color:var(--ok);} .stat.bad strong{color:var(--bad);} .stat.acc strong{color:var(--acc);}
  .grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;}
  label{display:flex;flex-direction:column;gap:4px;font-size:.82rem;font-weight:700;color:var(--ink);}
  input[type=text],input[type=password],input[type=search],input[type=number],select{padding:8px 10px;border:1.5px solid var(--line);border-radius:8px;font-size:.88rem;font-family:inherit;background:#fff;}
  input:focus,select:focus{outline:none;border-color:var(--acc);box-shadow:0 0 0 3px #e3f0f9;}
  .chk{flex-direction:row;align-items:center;gap:8px;font-weight:600;margin-top:8px;}
  .row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;}
  button{border:1px solid var(--line);background:#fff;color:var(--ink);padding:8px 13px;border-radius:8px;font-weight:700;font-size:.84rem;cursor:pointer;}
  button:hover{border-color:var(--acc);color:var(--acc);}
  .pri{background:var(--acc);color:#fff;border-color:var(--acc);}
  .pri:hover{background:#165985;color:#fff;}
  .okb{background:#15803d;color:#fff;border-color:#15803d;}
  .okb:hover{background:#166534;color:#fff;}
  .sm{padding:5px 9px;font-size:.78rem;}
  .msg{margin-top:10px;padding:10px 12px;border-radius:9px;font-size:.84rem;font-weight:600;white-space:pre-wrap;}
  .msg.ok{background:var(--okbg);color:var(--ok);border:1px solid #86efac;}
  .msg.bad{background:var(--badbg);color:var(--bad);border:1px solid #fca5a5;}
  .tbl-wrap{overflow-x:auto;}
  table{width:100%;border-collapse:collapse;font-size:.82rem;}
  th,td{border-bottom:1px solid var(--line);padding:7px 8px;text-align:left;vertical-align:middle;}
  th{background:#f8fafc;color:var(--sub);font-size:.75rem;text-transform:uppercase;letter-spacing:.03em;white-space:nowrap;}
  tr:hover td{background:#f8fafc;}
  .pill{display:inline-block;padding:2px 8px;border-radius:999px;font-size:.74rem;font-weight:800;white-space:nowrap;}
  .pill.aktif{background:var(--okbg);color:var(--ok);}
  .pill.kapatti{background:var(--badbg);color:var(--bad);}
  .pill.sessiz{background:var(--warnbg);color:var(--warn);}
  .pill.teslim{background:#e3f0f9;color:#0d3b57;}
  .pill.warn{background:var(--warnbg);color:var(--warn);}
  .pill.bad{background:var(--badbg);color:var(--bad);}
  .hint{font-size:.78rem;color:var(--sub);margin:2px 0 10px;}
  @media (max-width:760px){.stats{grid-template-columns:1fr 1fr;}.grid{grid-template-columns:1fr;}}
</style>
</head>
<body>
<div class="wrap">
  <div class="hdr">
    <div>
      <h1>🛡 Sayısal Tasarım · Sınav Kontrol Merkezi</h1>
      <small>Canlı Sınav Takibi · Sonuçlar &amp; Puanlama · Şifreler, Wi-Fi &amp; Online SEB</small>
    </div>
    <div class="hdr-btns">
      <button onclick="openAction('incele')">🌐 Canlı Board &amp; PDF</button>
      <button onclick="openAction('usb')">📁 USB Flash</button>
      <button onclick="openAction('sim')">🧪 Simülatör</button>
      <button onclick="copyScript()" title="Güncel google_apps_script.js kodunu panoya kopyala">📋 Apps Script Kopyala</button>
      <button onclick="openAction('quit')">Kapat</button>
    </div>
  </div>

  <div class="tabs">
    <div class="tab-grp">
      <button class="tab on" data-tab="live" onclick="switchTab('live')">📡 Canlı Takip</button>
      <button class="tab" data-tab="results" onclick="switchTab('results')">📊 Sonuçlar &amp; Puanlar</button>
      <button class="tab" data-tab="settings" onclick="switchTab('settings')">⚙ Şifreler &amp; Wi-Fi</button>
    </div>
    <div class="auth-bar">
      <span>🔑 Hoca Şifresi:</span>
      <input id="hocaPassTop" type="password" value="__SAVED_HOCA_PASS__" placeholder="Apps Script HOCA_SIFRESI" onkeydown="if(event.key==='Enter')saveHocaAndLoad()">
      <button class="sm" type="button" onclick="const i=$('#hocaPassTop');i.type=i.type==='password'?'text':'password'" title="Şifreyi göster/gizle">👁</button>
      <button class="sm pri" onclick="saveHocaAndLoad()">Bağlan</button>
    </div>
  </div>

  <!-- SEKME 1: CANLI TAKİP -->
  <section id="sec-live">
    <div class="stats">
      <div class="stat ok"><small>🟢 Aktif Sınavda</small><strong id="stAktif">0</strong></div>
      <div class="stat bad"><small>🔴 Kapatma / Sessiz</small><strong id="stUyari">0</strong></div>
      <div class="stat acc"><small>✅ Teslim Eden</small><strong id="stTeslim">0</strong></div>
      <div class="stat"><small>👥 Toplam (Son 6 Saat)</small><strong id="stToplam">0</strong></div>
    </div>
    <div class="card" style="background:linear-gradient(135deg,#f0f9ff,#ffffff);border-color:#bae6fd">
      <h2 style="margin-bottom:8px">
        <span>⏱ Canlı Süre Yönetimi <small style="font-weight:500;color:var(--sub);font-size:.76rem">(Öğrenciler sayfa yenilemeden 20 sn içinde otomatik alır)</small></span>
        <span class="pill teslim" id="genelEkBadge">Genel Ek Süre: +0 dk</span>
      </h2>
      <div class="row" style="justify-content:space-between;gap:10px">
        <div class="row">
          <span style="font-size:.8rem;font-weight:700;color:var(--ink)">Tüm Öğrencilere:</span>
          <button class="sm pri" onclick="addTimeAll(5)">+5 dk (Herkes)</button>
          <button class="sm okb" onclick="addTimeAll(10)">+10 dk (Herkes)</button>
          <button class="sm pri" onclick="addTimeAll(15)">+15 dk (Herkes)</button>
          <button class="sm" onclick="resetAllTime()" title="Yeni grup/oturum başlarken tüm canlı ek süreleri sıfırla">↺ Süreleri Sıfırla</button>
        </div>
        <div class="row">
          <span style="font-size:.8rem;font-weight:700;color:var(--ink)">Tek Öğrenciye:</span>
          <input id="timeStuNo" type="text" placeholder="Öğrenci No" style="width:120px;padding:5px 8px;font-size:.82rem">
          <input id="timeStuDk" type="number" value="10" min="1" max="60" style="width:62px;padding:5px 7px;font-size:.82rem">
          <button class="sm pri" onclick="addTimeStudentInput()">+dk Ekle</button>
        </div>
      </div>
      <div id="timeMsg" class="msg" hidden></div>
    </div>
    <div class="card">
      <h2>
        <span>📡 Aktif Sınav Oturumları <small id="liveStamp" style="font-weight:500;color:var(--sub);font-size:.76rem"></small></span>
        <span class="row">
          <label style="flex-direction:row;align-items:center;gap:5px;font-size:.78rem;font-weight:600"><input id="autoLive" type="checkbox" checked> 10 sn otomatik yenile</label>
          <button class="sm pri" onclick="loadLive()">↻ Şimdi Yenile</button>
        </span>
      </h2>
      <div id="liveMsg" class="msg bad" hidden></div>
      <div class="tbl-wrap">
        <table>
          <thead><tr><th>Durum</th><th>Öğrenci No</th><th>Ad Soyad</th><th>Grup</th><th>Son Konum / Detay</th><th>Kapatma</th><th>Son Sinyal</th><th>Özel Ek Süre</th></tr></thead>
          <tbody id="liveBody"><tr><td colspan="8" style="text-align:center;color:var(--sub);padding:18px">Canlı veriler yükleniyor…</td></tr></tbody>
        </table>
      </div>
    </div>
  </section>

  <!-- SEKME 2: SONUÇLAR & PUANLAR -->
  <section id="sec-results" hidden>
    <div class="card">
      <h2>
        <span>📊 Öğrenci Teslimleri ve Puanlama <small id="resCount" style="font-weight:600;color:var(--sub);font-size:.8rem"></small></span>
        <span class="row">
          <input id="resSearch" type="search" placeholder="🔍 Ad veya numara ara…" oninput="renderResults()" style="width:200px">
          <select id="resGrp" onchange="renderResults()"><option value="ALL">Tüm Gruplar</option><option value="A">A Grubu</option><option value="B">B Grubu</option></select>
          <button class="sm pri" onclick="loadResults()">↻ Yenile</button>
          <button class="sm okb" onclick="exportCsv()">⬇ CSV (Excel)</button>
        </span>
      </h2>
      <div id="resMsg" class="msg" hidden></div>
      <div class="tbl-wrap">
        <table>
          <thead><tr><th>Tarih</th><th>No</th><th>Ad Soyad</th><th>Grup</th><th>S1 / S2</th><th>Oto</th><th>Hoca Puanı &amp; Not</th><th>Süre / Uyarı</th><th>İşlem</th></tr></thead>
          <tbody id="resBody"><tr><td colspan="9" style="text-align:center;color:var(--sub);padding:18px">Sonuçları görmek için Yenile'ye basın.</td></tr></tbody>
        </table>
      </div>
    </div>
  </section>

  <!-- SEKME 3: ŞİFRELER & Wİ-Fİ -->
  <section id="sec-settings" hidden>
    <div class="card">
      <h2>⚙ Şifreler, Wi-Fi ve Online SEB (Boş bırakılan şifreler değişmez)</h2>
      <p class="hint">Şifreler düz metin saklanmaz; SHA-256 özetleri Google Sheets'e anında (0 sn) yansıtılır ve isteğe bağlı olarak GitHub Pages'a gönderilir.</p>
      <div class="grid">
        <label>Sınav Giriş Şifresi (en az 4 karakter)
          <input id="giris" type="password" placeholder="Örn: 2056" autocomplete="off">
        </label>
        <label>Gözetmen Ek Süre PIN'i (en az 6 karakter)
          <input id="gozetmen" type="password" placeholder="Örn: 2026707" autocomplete="off">
        </label>
        <label>SEB Çıkış Şifresi (Online sinav_ayar.seb)
          <input id="seb" type="password" placeholder="Örn: 2026707" autocomplete="off">
        </label>
        <label>Wi-Fi Modu (Windows 10/11 başlatıcı)
          <select id="wifiLock">
            <option value="0" __WLOCK_0__>Serbest Wi-Fi (Herhangi bir ağa bağlanabilir)</option>
            <option value="1" __WLOCK_1__>Sadece Belirli SSID Kilidi</option>
          </select>
        </label>
        <label>Wi-Fi SSID (TP-Link / Okul ağ adı)
          <input id="ssid" type="text" value="__CURRENT_SSID__" autocomplete="off">
        </label>
        <label>TP-Link Wi-Fi Şifresi (WPA2, isteğe bağlı)
          <input id="wifiPass" type="text" value="__CURRENT_WIFIPASS__" placeholder="Otomatik bağlanma için" autocomplete="off">
        </label>
      </div>
      <div style="margin-top:10px;padding:10px 12px;background:#f0f9ff;border:1px solid #bae6fd;border-radius:10px">
        <div style="font-size:.8rem;font-weight:700;color:#0369a1;margin-bottom:6px">⚡ Google Apps Script Bağlantısı</div>
        <label>Web App URL
          <input id="scriptUrl" type="text" value="__DEFAULT_SCRIPT_URL__">
        </label>
      </div>
      <label class="chk"><input id="doPush" type="checkbox" checked> Derledikten sonra GitHub Pages'a da otomatik gönder (git push)</label>
      <div class="row" style="margin-top:12px">
        <button class="pri" id="btnApply" onclick="applyChanges()">💾 Kaydet, Anında Yansıt ve Canlıya Al</button>
      </div>
      <div id="out" class="msg" hidden></div>
    </div>
  </section>
</div>
<script>
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
let ALL_SUBS = [], CUR_TAB = 'live';

function hocaPass(){ return ($('#hocaPassTop').value || '').trim(); }
function scriptUrl(){ return ($('#scriptUrl').value || '').trim(); }

function switchTab(t){
  CUR_TAB = t;
  document.querySelectorAll('.tab').forEach(b => b.classList.toggle('on', b.dataset.tab === t));
  ['live','results','settings'].forEach(k => { $('#sec-' + k).hidden = (k !== t); });
  if (t === 'live') loadLive();
  if (t === 'results' && !ALL_SUBS.length) loadResults();
}

async function saveHocaAndLoad(){
  await fetch('/api/save_hoca', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ hocaPass: hocaPass() }) });
  if (CUR_TAB === 'live') loadLive();
  else if (CUR_TAB === 'results') loadResults();
}

async function loadLive(){
  const msg = $('#liveMsg');
  if (!hocaPass()) {
    msg.hidden = false; msg.textContent = 'Canlı takip için sağ üstteki kutuya Hoca Şifrenizi girip "Bağlan"a basın.';
    return;
  }
  try {
    const r = await fetch('/api/live', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ scriptUrl: scriptUrl(), hocaPass: hocaPass() }) });
    const d = await r.json();
    if (!d.ok) {
      msg.hidden = false;
      const err = String(d.error || 'Canlı takip alınamadı.');
      const txt = err.includes('Bilinmeyen işlem')
        ? 'Apps Script henüz Canlı Takip için güncellenmemiş. Sağ üstten "📋 Apps Script Kopyala" butonuna basıp Google Apps Script editörüne yapıştırın, HOCA_SIFRESI satırını yazın ve Dağıtımları Yönet → Yeni Sürüm deyin.'
        : err.includes('şifresi hatalı')
          ? 'Hoca Şifresi hatalı! Sağ üstteki kutuya Google Apps Script kodunuzdaki HOCA_SIFRESI değerini yazıp "Bağlan"a basın (👁 ile kontrol edebilirsiniz).'
          : err;
      msg.textContent = txt;
      $('#liveBody').innerHTML = `<tr><td colspan="7" style="text-align:center;color:var(--bad);padding:18px;font-weight:700">${esc(txt)}</td></tr>`;
      return;
    }
    msg.hidden = true;
    const list = d.sessions || [];
    $('#genelEkBadge').textContent = `Genel Ek Süre: +${Number(d.genelEkSureDk || 0)} dk`;
    let a=0, u=0, t=0;
    list.forEach(s => { if (s.durum==='aktif') a++; else if (s.durum==='teslim') t++; else u++; });
    $('#stAktif').textContent = a; $('#stUyari').textContent = u; $('#stTeslim').textContent = t; $('#stToplam').textContent = list.length;
    $('#liveStamp').textContent = '· Son güncelleme: ' + new Date().toLocaleTimeString('tr-TR');
    if (!list.length) {
      $('#liveBody').innerHTML = '<tr><td colspan="8" style="text-align:center;color:var(--sub);padding:18px">Son 6 saatte aktif veya teslim edilmiş sınav oturumu yok.</td></tr>';
      return;
    }
    const pillMap = {
      aktif: '<span class="pill aktif">🟢 Aktif Sınavda</span>',
      kapatti: '<span class="pill kapatti">🔴 Kapattı / Kesildi</span>',
      sessiz: '<span class="pill sessiz">🟡 Sinyal Yok</span>',
      teslim: '<span class="pill teslim">✅ Teslim Etti</span>'
    };
    $('#liveBody').innerHTML = list.map(s => {
      const sn = s.gecenSn < 60 ? `${s.gecenSn} sn önce` : `${Math.floor(s.gecenSn/60)} dk önce`;
      const det = s.durum === 'teslim' ? `Otomatik puan: <b>${esc(s.puan ?? '—')} / 100</b>` : esc(s.detay || s.tip);
      const kap = s.kapanmaSayisi > 0 ? `<span class="pill bad">${s.kapanmaSayisi}× ${esc(s.sonKapanmaSaati || '')}</span>` : '0';
      const ek = Number(s.ekSureDk || 0);
      const ekBadge = ek > 0 ? `<span class="pill aktif">+${ek} dk</span> ` : '';
      const ekBtns = s.durum === 'teslim' ? '—' : `${ekBadge}<button class="sm" onclick="addTimeStudent('${esc(s.ogrenciNo)}',5)">+5</button> <button class="sm pri" onclick="addTimeStudent('${esc(s.ogrenciNo)}',10)">+10</button>`;
      return `<tr>
        <td>${pillMap[s.durum] || esc(s.durum)}</td>
        <td><b>${esc(s.ogrenciNo)}</b></td>
        <td>${esc(s.adSoyad)}</td>
        <td>${esc(s.grup)}</td>
        <td>${det}</td>
        <td>${kap}</td>
        <td style="color:var(--sub);white-space:nowrap">${sn}</td>
        <td style="white-space:nowrap">${ekBtns}</td>
      </tr>`;
    }).join('');
  } catch (e) {
    msg.hidden = false; msg.textContent = 'Bağlantı hatası: ' + e;
  }
}

async function loadResults(){
  const msg = $('#resMsg');
  if (!hocaPass()) {
    msg.hidden = false; msg.className = 'msg bad'; msg.textContent = 'Sonuçları görmek için sağ üstteki kutuya Hoca Şifrenizi girip "Bağlan"a basın.';
    return;
  }
  $('#resBody').innerHTML = '<tr><td colspan="9" style="text-align:center;color:var(--sub);padding:18px">Google Sheets\'ten yükleniyor…</td></tr>';
  try {
    const r = await fetch('/api/results', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ scriptUrl: scriptUrl(), hocaPass: hocaPass() }) });
    const d = await r.json();
    if (!d.ok) {
      msg.hidden = false; msg.className = 'msg bad';
      const err = String(d.error || 'Sonuçlar alınamadı.');
      const txt = err.includes('şifresi hatalı')
        ? 'Hoca Şifresi hatalı! Sağ üstteki kutuya Google Apps Script kodunuzdaki HOCA_SIFRESI değerini yazıp "Bağlan"a basın (👁 ile kontrol edebilirsiniz).'
        : err;
      msg.textContent = txt;
      $('#resBody').innerHTML = `<tr><td colspan="9" style="text-align:center;color:var(--bad);padding:18px;font-weight:700">${esc(txt)}</td></tr>`;
      return;
    }
    msg.hidden = true;
    const raw = d.submissions || [];
    /* Aynı teslimId ile ağ yeniden denemesi nedeniyle çift yazılmış satırları tekilleştir (girilmiş hoca puanı/notu varsa koru!) */
    const byTid = new Map();
    const dedup = [];
    raw.forEach(s => {
      let p = Object.assign({}, s);
      if (typeof s.payloadJson === 'string') { try { p = Object.assign({}, JSON.parse(s.payloadJson), s); } catch(e){} }
      const tid = String(p.teslimId || '').trim();
      if (!tid) { dedup.push(p); return; }
      if (!byTid.has(tid)) {
        byTid.set(tid, p);
        dedup.push(p);
      } else {
        const prev = byTid.get(tid);
        if (String(p.hocaPuani) !== String(p.otomatikToplamPuan) && p.hocaPuani !== '' && p.hocaPuani !== undefined) prev.hocaPuani = p.hocaPuani;
        if (String(p.hocaNotu || '').trim()) prev.hocaNotu = p.hocaNotu;
      }
    });
    const cnt = {};
    dedup.forEach(p => { const k = String(p.ogrenciNo||'').trim().toLowerCase(); if (k) cnt[k] = (cnt[k]||0) + 1; });
    ALL_SUBS = dedup.map(p => {
      const k = String(p.ogrenciNo||'').trim().toLowerCase();
      p._muk = k ? (cnt[k] || 1) : 1;
      return p;
    }).reverse();
    renderResults();
  } catch (e) {
    msg.hidden = false; msg.className = 'msg bad'; msg.textContent = 'Bağlantı hatası: ' + e;
    $('#resBody').innerHTML = `<tr><td colspan="9" style="text-align:center;color:var(--bad);padding:18px;font-weight:700">Bağlantı hatası: ${esc(e)}</td></tr>`;
  }
}

function renderResults(){
  const q = ($('#resSearch').value || '').trim().toLowerCase();
  const g = $('#resGrp').value;
  const list = ALL_SUBS.filter(s => {
    if (g !== 'ALL' && s.grup !== g) return false;
    if (!q) return true;
    return String(s.adSoyad||'').toLowerCase().includes(q) || String(s.ogrenciNo||'').toLowerCase().includes(q);
  });
  $('#resCount').textContent = `(${list.length} / ${ALL_SUBS.length} kayıt)`;
  if (!list.length) {
    $('#resBody').innerHTML = '<tr><td colspan="9" style="text-align:center;color:var(--sub);padding:18px">Kayıt bulunamadı.</td></tr>';
    return;
  }
  $('#resBody').innerHTML = list.map((s, idx) => {
    const dt = s.tarih ? new Date(s.tarih).toLocaleString('tr-TR', {day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}) : '—';
    const sure = s.gecenSureSn ? `${Math.floor(s.gecenSureSn/60)} dk` : '—';
    const warns = [];
    if (s.odakKaybi > 0) warns.push(`<span class="pill bad">Odak:${s.odakKaybi}</span>`);
    if (s.kapanmaSayisi > 0) warns.push(`<span class="pill bad">Kapat:${s.kapanmaSayisi}${s.sonKapanmaSaati?' '+esc(s.sonKapanmaSaati):''}</span>`);
    if (s._muk > 1) warns.push(`<span class="pill warn">Mükerrer(${s._muk})</span>`);
    const hp = s.hocaPuani !== undefined && s.hocaPuani !== '' ? s.hocaPuani : s.otomatikToplamPuan;
    return `<tr>
      <td style="white-space:nowrap;color:var(--sub)">${dt}</td>
      <td><b>${esc(s.ogrenciNo)}</b></td>
      <td>${esc(s.adSoyad)}</td>
      <td>${esc(s.grup)}</td>
      <td style="white-space:nowrap">${esc(s.s1Puan)} / ${esc(s.s2Puan)}</td>
      <td><b>${esc(s.otomatikToplamPuan)}</b></td>
      <td>
        <div class="row" style="gap:4px;flex-wrap:nowrap">
          <input type="number" step="0.5" min="0" max="100" id="hp_${idx}" value="${esc(hp)}" style="width:64px;padding:4px 6px">
          <input type="text" id="hn_${idx}" value="${esc(s.hocaNotu||'')}" placeholder="Not…" style="width:120px;padding:4px 6px">
          <button class="sm pri" onclick="saveGrade('${esc(s.teslimId)}',${idx})">💾</button>
        </div>
      </td>
      <td>${sure} ${warns.join(' ')}</td>
      <td style="white-space:nowrap">
        <button class="sm okb" onclick="openStudentBoard('${esc(s.teslimId)}','${esc(s.ogrenciNo)}',false)" title="Bu öğrencinin canlı breadboard devresini aç">🔎 Board</button>
        <button class="sm pri" onclick="openStudentBoard('${esc(s.teslimId)}','${esc(s.ogrenciNo)}',true)" title="Bu öğrencinin renkli A4 sınav kağıdını (PDF) aç">🖨 PDF</button>
      </td>
    </tr>`;
  }).join('');
}

async function saveGrade(teslimId, idx){
  const msg = $('#resMsg');
  const hp = parseFloat($('#hp_' + idx).value);
  const hn = ($('#hn_' + idx).value || '').trim();
  try {
    const r = await fetch('/api/grade', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ scriptUrl: scriptUrl(), hocaPass: hocaPass(), teslimId, hocaPuani: hp, hocaNotu: hn }) });
    const d = await r.json();
    if (d.ok) {
      const sub = ALL_SUBS.find(x => String(x.teslimId||'') === String(teslimId));
      if (sub) { sub.hocaPuani = hp; sub.hocaNotu = hn; }
    }
    msg.hidden = false;
    msg.className = 'msg ' + (d.ok ? 'ok' : 'bad');
    msg.textContent = d.ok ? `✓ ${teslimId} puanı Google Sheets'e kaydedildi (${hp}).` : ('Hata: ' + (d.error || 'Kaydedilemedi'));
  } catch (e) { msg.hidden = false; msg.className = 'msg bad'; msg.textContent = 'Hata: ' + e; }
}

function exportCsv(){
  if (!ALL_SUBS.length) return;
  const hdr = ['TeslimID','Tarih','OgrenciNo','AdSoyad','Grup','Soru1','Soru2','Otomatik','HocaPuani','HocaNotu','SureSn','OdakKaybi','Kapanma','SonKapanma','Mukerrer'];
  const q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
  const rows = [hdr.join(';')].concat(ALL_SUBS.map(s => [s.teslimId,s.tarih,s.ogrenciNo,s.adSoyad,s.grup,s.s1Puan,s.s2Puan,s.otomatikToplamPuan,s.hocaPuani,s.hocaNotu,s.gecenSureSn,s.odakKaybi,s.kapanmaSayisi||0,s.sonKapanmaSaati||'',s._muk>1?s._muk:''].map(q).join(';')));
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\uFEFF' + rows.join('\r\n')], {type:'text/csv;charset=utf-8;'}));
  a.download = 'Sayisal_Tasarim_Sonuclar_' + new Date().toISOString().slice(0,10) + '.csv';
  a.click();
}

async function applyChanges(){
  const btn = $('#btnApply'), out = $('#out');
  btn.disabled = true; btn.textContent = 'İşleniyor…'; out.hidden = true;
  try {
    const resp = await fetch('/api/update', {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({
        giris: $('#giris').value.trim(),
        gozetmen: $('#gozetmen').value.trim(),
        seb: $('#seb').value.trim(),
        wifiLock: $('#wifiLock').value,
        ssid: $('#ssid').value.trim(),
        wifiPass: $('#wifiPass').value.trim(),
        scriptUrl: scriptUrl(),
        hocaPass: hocaPass(),
        push: $('#doPush').checked
      })
    });
    const d = await resp.json();
    out.hidden = false; out.className = 'msg ' + (d.ok ? 'ok' : 'bad');
    out.textContent = d.message || (d.ok ? 'Tamamlandı.' : 'Hata oluştu.');
    if (d.ok) { $('#giris').value=''; $('#gozetmen').value=''; $('#seb').value=''; }
  } catch (e) {
    out.hidden = false; out.className = 'msg bad'; out.textContent = 'Bağlantı hatası: ' + e;
  } finally {
    btn.disabled = false; btn.textContent = '💾 Kaydet, Anında Yansıt ve Canlıya Al';
  }
}

async function sendAddTime(payload, okText){
  const msg = $('#timeMsg');
  if (!hocaPass()) { msg.hidden = false; msg.className = 'msg bad'; msg.textContent = 'Önce sağ üstten Hoca Şifrenizi girin.'; return; }
  msg.hidden = false; msg.className = 'msg ok'; msg.textContent = 'Gönderiliyor…';
  try {
    const r = await fetch('/api/add_time', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(Object.assign({ scriptUrl: scriptUrl(), hocaPass: hocaPass() }, payload)) });
    const d = await r.json();
    if (!d.ok) { msg.className = 'msg bad'; msg.textContent = 'Hata: ' + (d.error || 'Süre güncellenemedi (Apps Script güncel mi?)'); return; }
    $('#genelEkBadge').textContent = `Genel Ek Süre: +${Number(d.genelEkSureDk || 0)} dk`;
    msg.className = 'msg ok'; msg.textContent = okText;
    loadLive();
  } catch (e) { msg.className = 'msg bad'; msg.textContent = 'Bağlantı hatası: ' + e; }
}
function addTimeAll(dk){ sendAddTime({ scope:'all', dakika: dk }, `✓ Tüm öğrencilere +${dk} dk eklendi! Sayfa yenilemeden 20 sn içinde otomatik yansır.`); }
function addTimeStudent(no, dk){ sendAddTime({ scope:'student', ogrenciNo: no, dakika: dk }, `✓ ${no} numaralı öğrenciye +${dk} dk eklendi!`); }
function addTimeStudentInput(){
  const no = ($('#timeStuNo').value || '').trim(), dk = parseInt($('#timeStuDk').value, 10) || 10;
  if (!no) { const m=$('#timeMsg'); m.hidden=false; m.className='msg bad'; m.textContent='Öğrenci numarası girin.'; return; }
  addTimeStudent(no, dk);
  $('#timeStuNo').value = '';
}
function resetAllTime(){
  if (!confirm('Tüm genel ve öğrenciye özel canlı ek süreler 0 dk olarak sıfırlansın mı?')) return;
  sendAddTime({ scope:'reset_all', dakika: 0 }, '✓ Tüm canlı ek süreler 0 dk olarak sıfırlandı.');
}

async function copyScript(){
  const r = await fetch('/api/copy_script', { method:'POST' });
  const d = await r.json();
  alert(d.ok ? 'Güncel google_apps_script.js kodu panoya kopyalandı! Google Apps Script editörüne yapıştırıp Dağıtımları Yönet → Yeni Sürüm diyebilirsiniz.' : ('Hata: ' + d.error));
}

function openStudentBoard(teslimId, ogrenciNo, autoPdf){
  try {
    if (hocaPass()) sessionStorage.setItem('sayisalSinavHocaOturum_v1', JSON.stringify({ url: scriptUrl(), pass: hocaPass() }));
  } catch(e){}
  const qs = new URLSearchParams();
  if (teslimId) qs.set('teslimId', teslimId);
  if (ogrenciNo) qs.set('no', ogrenciNo);
  if (autoPdf) qs.set('pdf', '1');
  window.open('/incele.html?' + qs.toString(), '_blank');
}

async function openAction(act){
  if (act === 'incele') { window.open('/incele.html', '_blank'); return; }
  await fetch('/api/action?name=' + encodeURIComponent(act), { method: 'POST' });
  if (act === 'quit') window.close();
}

loadLive();
setInterval(() => { if (CUR_TAB === 'live' && $('#autoLive').checked && hocaPass()) loadLive(); }, 10000);
</script>
</body>
</html>
"""


def run_cmd(args):
    p = subprocess.run(args, cwd=ROOT, capture_output=True, text=True)
    if p.returncode != 0:
        raise RuntimeError((p.stderr or p.stdout or "Komut hatası").strip())
    return (p.stdout or "").strip()


def post_apps_script(url, payload):
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "text/plain;charset=utf-8"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=35) as r:
        return json.loads(r.read().decode("utf-8"))


def save_hoca_pass(pw):
    if pw:
        try:
            with open(os.path.join(KAYNAK, ".hoca_sifre"), "w", encoding="utf-8") as hf:
                hf.write(pw)
        except Exception:
            pass


def read_current_wifi():
    ssid = "elektronik"
    wpass = ""
    wlock = "0"
    candidates = [
        os.path.join(FLASH_WIN_DIR, "SINAVI_BASLAT.bat"),
        os.path.join(SEB_DIR, "wifi_kilitle.bat"),
    ]
    for fp in candidates:
        if os.path.exists(fp):
            txt = open(fp, encoding="utf-8", errors="ignore").read()
            m = re.search(r'set "SINAV_SSID=([^"\r\n]*)"', txt)
            if m and m.group(1):
                ssid = m.group(1)
            mp = re.search(r'set "WIFI_SIFRE=([^"\r\n]*)"', txt)
            if mp:
                wpass = mp.group(1)
            ml = re.search(r'set "WIFI_KILIT=([01])"', txt)
            if ml:
                wlock = ml.group(1)
            break
    return ssid, wpass, wlock


def update_wifi(ssid, wifi_pass=None, wifi_lock=None):
    targets = [
        os.path.join(FLASH_WIN_DIR, "SINAVI_BASLAT.bat"),
        os.path.join(FLASH_WIN_DIR, "WIFI_AC.bat"),
        os.path.join(SEB_DIR, "wifi_kilitle.bat"),
        os.path.join(SEB_DIR, "wifi_ac.bat"),
    ]
    updated = []
    for fp in targets:
        if os.path.exists(fp):
            txt = open(fp, encoding="utf-8").read()
            if ssid:
                txt = re.sub(r'set "SINAV_SSID=[^"\r\n]*"', f'set "SINAV_SSID={ssid}"', txt)
            if wifi_pass is not None and 'set "WIFI_SIFRE=' in txt:
                txt = re.sub(r'set "WIFI_SIFRE=[^"\r\n]*"', f'set "WIFI_SIFRE={wifi_pass}"', txt)
            if wifi_lock in ("0", "1") and 'set "WIFI_KILIT=' in txt:
                txt = re.sub(r'set "WIFI_KILIT=[01]"', f'set "WIFI_KILIT={wifi_lock}"', txt)
            txt = txt.replace("\r\n", "\n").replace("\n", "\r\n")
            with open(fp, "w", encoding="utf-8", newline="") as f:
                f.write(txt)
            updated.append(os.path.relpath(fp, ROOT))
    return updated


class Handler(BaseHTTPRequestHandler):
    def log_message(self, fmt, *args):
        pass

    def _read_json(self):
        ln = int(self.headers.get("Content-Length", "0"))
        return json.loads(self.rfile.read(ln).decode("utf-8") or "{}")

    def _send_json(self, obj, code=200):
        data = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        if self.path.startswith("/incele.html") or self.path.startswith("/sinav/incele.html"):
            incele_fp = os.path.join(ROOT, "sinav", "incele.html")
            if os.path.exists(incele_fp):
                raw_html = open(incele_fp, encoding="utf-8").read()
                hoca_file = os.path.join(KAYNAK, ".hoca_sifre")
                saved_hoca = open(hoca_file, encoding="utf-8").read().strip() if os.path.exists(hoca_file) else ""
                if saved_hoca:
                    sess_json = json.dumps({"url": DEFAULT_SCRIPT_URL, "pass": saved_hoca}, ensure_ascii=False)
                    inject = f"<script>try{{sessionStorage.setItem('sayisalSinavHocaOturum_v1',{json.dumps(sess_json)});}}catch(e){{}}</script>"
                    raw_html = raw_html.replace("<head>", "<head>" + inject, 1)
                data = raw_html.encode("utf-8")
                self.send_response(200)
                self.send_header("Content-Type", "text/html; charset=utf-8")
                self.send_header("Content-Length", str(len(data)))
                self.end_headers()
                self.wfile.write(data)
                return
        if self.path == "/site-nav.js":
            nav_fp = os.path.join(ROOT, "site-nav.js")
            if os.path.exists(nav_fp):
                data = open(nav_fp, "rb").read()
                self.send_response(200)
                self.send_header("Content-Type", "application/javascript; charset=utf-8")
                self.send_header("Content-Length", str(len(data)))
                self.end_headers()
                self.wfile.write(data)
                return
        if self.path == "/" or self.path.startswith("/?"):
            cur_ssid, cur_wpass, cur_wlock = read_current_wifi()
            hoca_file = os.path.join(KAYNAK, ".hoca_sifre")
            saved_hoca = open(hoca_file, encoding="utf-8").read().strip() if os.path.exists(hoca_file) else ""
            esc = lambda s: s.replace("&", "&amp;").replace('"', "&quot;").replace("<", "&lt;")
            html = (
                HTML.replace("__CURRENT_SSID__", esc(cur_ssid))
                .replace("__CURRENT_WIFIPASS__", esc(cur_wpass))
                .replace("__SAVED_HOCA_PASS__", esc(saved_hoca))
                .replace("__DEFAULT_SCRIPT_URL__", esc(DEFAULT_SCRIPT_URL))
                .replace("__WLOCK_0__", "selected" if cur_wlock != "1" else "")
                .replace("__WLOCK_1__", "selected" if cur_wlock == "1" else "")
            )
            data = html.encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)
            return
        self.send_error(404)

    def do_POST(self):
        if self.path.startswith("/api/action"):
            act = self.path.split("name=")[-1]
            if act == "incele":
                webbrowser.open("https://lab.academictranslate.com/sinav/incele.html")
            elif act == "sim":
                webbrowser.open("https://lab.academictranslate.com/Deney_Simulatoru.html?mod=sayisal")
            elif act == "usb":
                subprocess.Popen(["open", FLASH_DIR if os.path.isdir(FLASH_DIR) else SEB_DIR])
            elif act == "quit":
                self._send_json({"ok": True})
                threading.Timer(0.2, lambda: os._exit(0)).start()
                return
            self._send_json({"ok": True})
            return

        if self.path == "/api/save_hoca":
            body = self._read_json()
            save_hoca_pass(body.get("hocaPass", "").strip())
            self._send_json({"ok": True})
            return

        if self.path == "/api/copy_script":
            try:
                txt = open(os.path.join(KAYNAK, "google_apps_script.js"), encoding="utf-8").read()
                p = subprocess.Popen(["pbcopy"], stdin=subprocess.PIPE)
                p.communicate(txt.encode("utf-8"))
                self._send_json({"ok": True})
            except Exception as e:
                self._send_json({"ok": False, "error": str(e)}, 500)
            return

        if self.path == "/api/add_time":
            body = self._read_json()
            url = body.get("scriptUrl", "").strip() or DEFAULT_SCRIPT_URL
            pw = body.get("hocaPass", "").strip()
            save_hoca_pass(pw)
            try:
                res = post_apps_script(url, {
                    "action": "addTime",
                    "password": pw,
                    "scope": body.get("scope", "all"),
                    "dakika": body.get("dakika", 0),
                    "ogrenciNo": body.get("ogrenciNo", ""),
                })
                self._send_json(res)
            except Exception as e:
                self._send_json({"ok": False, "error": str(e)}, 500)
            return

        if self.path == "/api/live":
            body = self._read_json()
            url = body.get("scriptUrl", "").strip() or DEFAULT_SCRIPT_URL
            pw = body.get("hocaPass", "").strip()
            save_hoca_pass(pw)
            try:
                res = post_apps_script(url, {"action": "live", "password": pw})
                self._send_json(res)
            except Exception as e:
                self._send_json({"ok": False, "error": str(e)}, 500)
            return

        if self.path == "/api/results":
            body = self._read_json()
            url = body.get("scriptUrl", "").strip() or DEFAULT_SCRIPT_URL
            pw = body.get("hocaPass", "").strip()
            save_hoca_pass(pw)
            try:
                res = post_apps_script(url, {"action": "list", "password": pw})
                self._send_json(res)
            except Exception as e:
                self._send_json({"ok": False, "error": str(e)}, 500)
            return

        if self.path == "/api/grade":
            body = self._read_json()
            url = body.get("scriptUrl", "").strip() or DEFAULT_SCRIPT_URL
            pw = body.get("hocaPass", "").strip()
            try:
                res = post_apps_script(url, {
                    "action": "grade",
                    "password": pw,
                    "teslimId": body.get("teslimId"),
                    "hocaPuani": body.get("hocaPuani"),
                    "hocaNotu": body.get("hocaNotu", ""),
                })
                self._send_json(res)
            except Exception as e:
                self._send_json({"ok": False, "error": str(e)}, 500)
            return

        if self.path == "/api/update":
            body = self._read_json()
            giris = body.get("giris", "").strip()
            gozetmen = body.get("gozetmen", "").strip()
            seb = body.get("seb", "").strip()
            wifi_lock = str(body.get("wifiLock", "0")).strip()
            ssid = body.get("ssid", "").strip()
            wifi_pass = body.get("wifiPass", "").strip()
            script_url = body.get("scriptUrl", "").strip() or DEFAULT_SCRIPT_URL
            hoca_pass = body.get("hocaPass", "").strip()
            save_hoca_pass(hoca_pass)
            do_push = bool(body.get("push", False))

            logs = []
            try:
                if giris and len(giris) < 4:
                    raise ValueError("Sınav giriş şifresi en az 4 karakter olmalı.")
                if gozetmen and len(gozetmen) < 6:
                    raise ValueError("Gözetmen PIN en az 6 karakter olmalı.")

                # 1) Sınav sayfalarını derle
                cmd = [sys.executable, os.path.join(KAYNAK, "build_sinav.py")]
                if giris:
                    cmd += ["--giris-sifre", giris]
                if gozetmen:
                    cmd += ["--gozetmen-pin", gozetmen]
                run_cmd(cmd)
                logs.append("✓ Sınav sayfaları derlendi.")

                # 2) SEB çıkış şifresi değiştirildiyse sinav_ayar.seb güncelle
                if seb:
                    run_cmd([sys.executable, os.path.join(KAYNAK, "build_seb.py"), "--sifre", seb])
                    logs.append("✓ Online SEB ayarı (sinav/sinav_ayar.seb) güncellendi.")

                # 3) Wi-Fi modu, SSID ve şifre güncelle
                upd = update_wifi(ssid, wifi_pass, wifi_lock)
                if upd:
                    mode_txt = f"Sadece '{ssid}' kilidi" if wifi_lock == "1" else "Serbest Wi-Fi (tüm ağlar açık)"
                    logs.append(f"✓ Wi-Fi betikleri güncellendi: {mode_txt} ({len(upd)} dosya).")

                # 4) Anında Google Apps Script canlı güncelleme (0 sn)
                if script_url and hoca_pass and (giris or gozetmen or seb):
                    payload = {"action": "setConfig", "password": hoca_pass}
                    if giris:
                        payload["girisSifreHash"] = hashlib.sha256(("sayisal-giris-2026|" + giris).encode("utf-8")).hexdigest()
                    if gozetmen:
                        payload["gozetmenPinHash"] = hashlib.sha256(("sayisal-sinav-2026|" + gozetmen).encode("utf-8")).hexdigest()
                    if seb:
                        payload["sebCikisHash"] = hashlib.sha256(seb.encode("utf-8")).hexdigest().upper()
                    res = post_apps_script(script_url, payload)
                    if not res.get("ok"):
                        raise RuntimeError("Apps Script hatası: " + str(res.get("error")))
                    logs.append("✓ Google Sheets canlı şifre ayarları ANINDA güncellendi (0 sn).")

                # 5) İsteğe bağlı GitHub Pages push
                if do_push:
                    run_cmd(["git", "add", "sinav/sayisal-tasarim.html", "sinav/incele.html", "sinav/sinav_ayar.seb"])
                    st = run_cmd(["git", "status", "--porcelain", "sinav/sayisal-tasarim.html", "sinav/incele.html", "sinav/sinav_ayar.seb"])
                    if st:
                        run_cmd(["git", "commit", "-m", "Sinav sifreleri ve online SEB ayarlari guncellendi"])
                        run_cmd(["git", "push", "origin", "main"])
                        logs.append("✓ GitHub Pages'a (canlıya) gönderildi.")
                    else:
                        logs.append("• Canlı dosyalarda yeni değişiklik yok (zaten güncel).")

                self._send_json({"ok": True, "message": "\n".join(logs)})
            except Exception as e:
                self._send_json({"ok": False, "message": "Hata: " + str(e)}, code=400)
            return

        self.send_error(404)


FIXED_PORT = 8765


class ReusableServer(ThreadingHTTPServer):
    allow_reuse_address = True


def pick_port():
    s = socket.socket()
    s.bind(("127.0.0.1", 0))
    p = s.getsockname()[1]
    s.close()
    return p


def main():
    # Sabit portta (8765) zaten çalışıyorsa yeni kopya açmak yerine mevcut paneli aç
    try:
        with urllib.request.urlopen(f"http://127.0.0.1:{FIXED_PORT}/", timeout=1) as r:
            if r.status == 200:
                webbrowser.open(f"http://127.0.0.1:{FIXED_PORT}/")
                return
    except Exception:
        pass

    try:
        srv = ReusableServer(("127.0.0.1", FIXED_PORT), Handler)
        port = FIXED_PORT
    except OSError:
        port = pick_port()
        srv = ReusableServer(("127.0.0.1", port), Handler)

    url = f"http://127.0.0.1:{port}/"
    threading.Timer(0.35, lambda: webbrowser.open(url)).start()
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()

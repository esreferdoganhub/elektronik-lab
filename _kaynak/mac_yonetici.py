#!/usr/bin/env python3
"""
Sayısal Tasarım Sınav Yönetici (macOS Uygulaması)
Çift tıklandığında yerel kontrol panelini açar:
- Sınav Giriş Şifresi, Gözetmen Ek Süre PIN'i, SEB Çıkış Şifresi değiştirme
- Tek tıkla derleme + GitHub Pages canlıya gönderme
- İsteğe bağlı Google Apps Script canlı şifre senkronizasyonu
- USB klasörünü Finder'da açma ve canlı inceleme panelini açma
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
from http.server import BaseHTTPRequestHandler, HTTPServer

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KAYNAK = os.path.join(ROOT, "_kaynak")
SEB_DIR = os.path.join(ROOT, "sinav", "seb")
FLASH_DIR = os.path.join(ROOT, "flash")
FLASH_WIN_DIR = os.path.join(FLASH_DIR, "win")

HTML = r"""<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="UTF-8">
<title>Sınav Yönetici · Mac</title>
<style>
  :root{--bg:#f4f7fb;--card:#fff;--ink:#102a43;--sub:#52606d;--line:#d9e2ec;--acc:#1d6fa5;--ok:#15803d;--okbg:#dcfce7;--bad:#b91c1c;--badbg:#fee2e2;}
  *{box-sizing:border-box;}
  body{margin:0;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;background:var(--bg);color:var(--ink);padding:20px;}
  .wrap{max-width:680px;margin:0 auto;}
  .hdr{background:linear-gradient(135deg,#0d3b57,#1d6fa5);color:#fff;border-radius:14px;padding:16px 20px;margin-bottom:14px;display:flex;justify-content:space-between;align-items:center;}
  .hdr h1{margin:0;font-size:1.22rem;}
  .hdr small{opacity:.88;font-size:.82rem;}
  .card{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:16px 18px;margin-bottom:12px;box-shadow:0 2px 8px rgba(16,42,67,.05);}
  .card h2{margin:0 0 10px;font-size:1rem;color:var(--acc);}
  .grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;}
  label{display:flex;flex-direction:column;gap:4px;font-size:.83rem;font-weight:700;color:var(--ink);}
  input[type=text],input[type=password]{padding:9px 11px;border:1.5px solid var(--line);border-radius:9px;font-size:.92rem;font-family:inherit;}
  input:focus{outline:none;border-color:var(--acc);box-shadow:0 0 0 3px #e3f0f9;}
  .chk{flex-direction:row;align-items:center;gap:8px;font-weight:600;margin-top:8px;}
  .row{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;}
  button{border:1px solid var(--line);background:#fff;color:var(--ink);padding:9px 14px;border-radius:9px;font-weight:700;font-size:.88rem;cursor:pointer;}
  button:hover{border-color:var(--acc);color:var(--acc);}
  .pri{background:var(--acc);color:#fff;border-color:var(--acc);}
  .pri:hover{background:#165985;color:#fff;}
  .ok{background:#15803d;color:#fff;border-color:#15803d;}
  .ok:hover{background:#166534;color:#fff;}
  .msg{margin-top:10px;padding:10px 12px;border-radius:9px;font-size:.85rem;font-weight:600;white-space:pre-wrap;}
  .msg.ok{background:var(--okbg);color:var(--ok);border:1px solid #86efac;}
  .msg.bad{background:var(--badbg);color:var(--bad);border:1px solid #fca5a5;}
  .hint{font-size:.78rem;color:var(--sub);margin:2px 0 10px;}
</style>
</head>
<body>
<div class="wrap">
  <div class="hdr">
    <div>
      <h1>🛡 Sayısal Tasarım · Sınav Yönetici</h1>
      <small>Mac Kontrol Paneli · Şifreler, Online SEB ve Hızlı İşlemler</small>
    </div>
    <button onclick="openAction('quit')" style="background:rgba(255,255,255,.15);color:#fff;border-color:rgba(255,255,255,.35)">Kapat</button>
  </div>

  <div class="card">
    <h2>1. Şifreleri Değiştir (Boş bırakılanlar değişmez)</h2>
    <p class="hint">Şifreler hiçbir dosyada düz metin olarak saklanmaz; yalnızca SHA-256 özetleri (hash) derlenir ve canlıya gönderilir. USB flash belleklere dokunmanız gerekmez.</p>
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
        <select id="wifiLock" style="padding:9px 11px;border:1.5px solid var(--line);border-radius:9px;font-size:.9rem;font-family:inherit;background:#fff">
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
      <div style="font-size:.82rem;font-weight:700;color:#0369a1;margin-bottom:6px">⚡ Anında Canlı Yansıtma (Google Apps Script — 0 sn bekleme)</div>
      <div class="grid">
        <label>Google Apps Script URL
          <input id="scriptUrl" type="text" value="https://script.google.com/macros/s/AKfycbztOCkfX3VhW1AogKGqZw8WLMbKQt9n-9-ty7aVJ_F9_yq6xWYpjggTfFurwHFCyCGq/exec" placeholder="https://script.google.com/macros/s/.../exec">
        </label>
        <label>Hoca Şifresi (bir kez girince hatırlanır)
          <input id="hocaPass" type="password" value="__SAVED_HOCA_PASS__" placeholder="Apps Script HOCA_SIFRESI">
        </label>
      </div>
    </div>

    <label class="chk"><input id="doPush" type="checkbox" checked> Derledikten sonra GitHub Pages'a (canlıya) otomatik gönder (git push)</label>
    <div class="row">
      <button class="pri" id="btnApply" onclick="applyChanges()">💾 Kaydet, Derle ve Canlıya Al</button>
    </div>
    <div id="out" class="msg" hidden></div>
  </div>

  <div class="card">
    <h2>2. Hızlı Kısayollar</h2>
    <div class="row" style="margin-top:0">
      <button class="ok" onclick="openAction('incele')">🌐 Hoca İnceleme Panelini Aç</button>
      <button onclick="openAction('usb')">📁 USB Dosyalarını Finder'da Göster</button>
      <button onclick="openAction('sim')">🧪 Ana Simülatörü Aç</button>
    </div>
  </div>
</div>
<script>
const $ = s => document.querySelector(s);
async function applyChanges(){
  const btn = $('#btnApply'), out = $('#out');
  btn.disabled = true; btn.textContent = 'İşleniyor…';
  out.hidden = true;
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
        scriptUrl: $('#scriptUrl').value.trim(),
        hocaPass: $('#hocaPass').value.trim(),
        push: $('#doPush').checked
      })
    });
    const d = await resp.json();
    out.hidden = false;
    out.className = 'msg ' + (d.ok ? 'ok' : 'bad');
    out.textContent = d.message || (d.ok ? 'Tamamlandı.' : 'Hata oluştu.');
    if (d.ok) { $('#giris').value=''; $('#gozetmen').value=''; $('#seb').value=''; }
  } catch (e) {
    out.hidden = false; out.className = 'msg bad'; out.textContent = 'Bağlantı hatası: ' + e;
  } finally {
    btn.disabled = false; btn.textContent = '💾 Kaydet, Derle ve Canlıya Al';
  }
}
async function openAction(act){
  await fetch('/api/action?name=' + encodeURIComponent(act), { method: 'POST' });
  if (act === 'quit') window.close();
}
</script>
</body>
</html>
"""


def run_cmd(args):
    p = subprocess.run(args, cwd=ROOT, capture_output=True, text=True)
    if p.returncode != 0:
        raise RuntimeError((p.stderr or p.stdout or "Komut hatası").strip())
    return (p.stdout or "").strip()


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

    def _send_json(self, obj, code=200):
        data = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        if self.path == "/" or self.path.startswith("/?"):
            cur_ssid, cur_wpass, cur_wlock = read_current_wifi()
            hoca_file = os.path.join(KAYNAK, ".hoca_sifre")
            saved_hoca = open(hoca_file, encoding="utf-8").read().strip() if os.path.exists(hoca_file) else ""
            esc = lambda s: s.replace("&", "&amp;").replace('"', "&quot;").replace("<", "&lt;")
            html = (
                HTML.replace("__CURRENT_SSID__", esc(cur_ssid))
                .replace("__CURRENT_WIFIPASS__", esc(cur_wpass))
                .replace("__SAVED_HOCA_PASS__", esc(saved_hoca))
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

        if self.path == "/api/update":
            ln = int(self.headers.get("Content-Length", "0"))
            body = json.loads(self.rfile.read(ln).decode("utf-8") or "{}")
            giris = body.get("giris", "").strip()
            gozetmen = body.get("gozetmen", "").strip()
            seb = body.get("seb", "").strip()
            wifi_lock = str(body.get("wifiLock", "0")).strip()
            ssid = body.get("ssid", "").strip()
            wifi_pass = body.get("wifiPass", "").strip()
            script_url = body.get("scriptUrl", "").strip()
            hoca_pass = body.get("hocaPass", "").strip()
            if hoca_pass:
                try:
                    with open(os.path.join(KAYNAK, ".hoca_sifre"), "w", encoding="utf-8") as hf:
                        hf.write(hoca_pass)
                except Exception:
                    pass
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

                # 4) İsteğe bağlı Google Apps Script canlı güncelleme
                if script_url and hoca_pass and (giris or gozetmen or seb):
                    payload = {"action": "setConfig", "password": hoca_pass}
                    if giris:
                        payload["girisSifreHash"] = hashlib.sha256(("sayisal-giris-2026|" + giris).encode("utf-8")).hexdigest()
                    if gozetmen:
                        payload["gozetmenPinHash"] = hashlib.sha256(("sayisal-sinav-2026|" + gozetmen).encode("utf-8")).hexdigest()
                    if seb:
                        payload["sebCikisHash"] = hashlib.sha256(seb.encode("utf-8")).hexdigest().upper()
                    req = urllib.request.Request(
                        script_url,
                        data=json.dumps(payload).encode("utf-8"),
                        headers={"Content-Type": "text/plain;charset=utf-8"},
                        method="POST",
                    )
                    with urllib.request.urlopen(req, timeout=15) as r:
                        res = json.loads(r.read().decode("utf-8"))
                        if not res.get("ok"):
                            raise RuntimeError("Apps Script hatası: " + str(res.get("error")))
                    logs.append("✓ Google Sheets canlı şifre ayarları güncellendi.")

                # 5) İsteğe bağlı GitHub Pages push
                if do_push:
                    run_cmd(["git", "add", "sinav/sayisal-tasarim.html", "sinav/incele.html", "sinav/sinav_ayar.seb"])
                    st = run_cmd(["git", "status", "--porcelain", "sinav/sayisal-tasarim.html", "sinav/incele.html", "sinav/sinav_ayar.seb"])
                    if st:
                        run_cmd(["git", "commit", "-m", "Sinav sifreleri ve online SEB ayarlari guncellendi"])
                        run_cmd(["git", "push", "origin", "main"])
                        logs.append("✓ GitHub Pages'a (canlıya) gönderildi! 1–2 dk içinde aktif olur.")
                    else:
                        logs.append("• Canlı dosyalarda değişiklik yoktu.")

                self._send_json({"ok": True, "message": "\n".join(logs)})
            except Exception as e:
                self._send_json({"ok": False, "message": "Hata: " + str(e)}, 200)
            return
        self.send_error(404)


def pick_port():
    s = socket.socket()
    s.bind(("127.0.0.1", 0))
    p = s.getsockname()[1]
    s.close()
    return p


def main():
    port = pick_port()
    srv = HTTPServer(("127.0.0.1", port), Handler)
    url = f"http://127.0.0.1:{port}/"
    threading.Timer(0.35, lambda: webbrowser.open(url)).start()
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()

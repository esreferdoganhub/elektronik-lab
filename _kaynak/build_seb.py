#!/usr/bin/env python3
"""
Safe Exam Browser (.seb) Yapılandırma Üreticisi (Windows 10 + macOS Uyumlu)

Kullanım:
  python3 _kaynak/build_seb.py --sifre "CikisSifrem2026"
  (veya aşağıdaki VARSAYILAN_CIKIS_SIFRESI değerini değiştirip doğrudan çalıştırın)

Üretilen dosya:
  sinav/seb/Sayisal_Tasarim_Sinav.seb

Not: SEB şifresiz XML plist formatındaki .seb dosyalarını hem Windows 10 (SEB 3.x) hem macOS'ta doğrudan açar.
Çıkış şifresi dosya içinde düz metin olarak DEĞİL, SHA-256 özeti (hashedQuitPassword) olarak saklanır.
"""

import argparse
import hashlib
import os
import plistlib

VARSAYILAN_BASLANGIC_URL = "https://lab.academictranslate.com/sinav/sayisal-tasarim.html"
VARSAYILAN_CIKIS_SIFRESI = "SinavCikis2026!"  # Sınav öncesi kendi çıkış şifrenizle değiştirin!


def sha256_hex(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest().upper()


def build_seb_dict(start_url: str, quit_password: str, allow_quit: bool = True) -> dict:
    quit_hash = sha256_hex(quit_password)

    # URL Beyaz Listesi: URLFilterEnable=True iken yalnızca action=1 (Allow) kurallarına izin verilir,
    # geri kalan tüm internet siteleri SEB tarafından otomatik engellenir.
    # (Not: action=0 "*" kuralı SEB'de Allow kurallarını ezdiği için KOYULMAMALIDIR!)
    url_filter_rules = [
        {
            "action": 1,
            "active": True,
            "expression": "lab.academictranslate.com/sinav/*",
            "regex": False,
        },
        {
            "action": 1,
            "active": True,
            "expression": "https://lab.academictranslate.com/sinav/*",
            "regex": False,
        },
        {
            "action": 1,  # Google Apps Script teslimat isteği (Win + Mac SEB 3.x uyumlu)
            "active": True,
            "expression": "https://script.google.com/*",
            "regex": False,
        },
        {
            "action": 1,
            "active": True,
            "expression": "script.google.com/*",
            "regex": False,
        },
        {
            "action": 1,  # Google Apps Script 302 yönlendirme yanıtı
            "active": True,
            "expression": "https://script.googleusercontent.com/*",
            "regex": False,
        },
        {
            "action": 1,
            "active": True,
            "expression": "script.googleusercontent.com/*",
            "regex": False,
        },
        {
            "action": 1,
            "active": True,
            "expression": "*.googleusercontent.com/*",
            "regex": False,
        },
        {
            "action": 1,
            "active": True,
            "expression": "https://script.googleusercontent.com/*?*",
            "regex": False,
        },
        {
            "action": 1,
            "active": True,
            "expression": "*.script.google.com/*",
            "regex": False,
        },
        {
            "action": 1,
            "active": True,
            "expression": "https://script.google.com/*?*",
            "regex": False,
        },
    ]

    return {
        "originatorVersion": "SEB_Win_3.7.0",
        "startURL": start_url,
        "startURLAllowDeepLink": False,
        "sebConfigPurpose": 0,  # 0 = Sınav başlatma (Starting an exam)
        "allowQuit": allow_quit,
        "ignoreExitKeys": False,  # Ctrl+Q / Cmd+Q çalışır ama hashedQuitPassword (2026707) sorar
        "hashedQuitPassword": quit_hash,

        # --- Kiosk, Alt+Tab, Görev Yöneticisi ve Ekran Görüntüsü Kilitleri (Win10 + macOS) ---
        "createNewDesktop": True,      # Windows'ta yalıtılmış güvenli masaüstü (Kiosk)
        "sebServiceIgnore": False,     # SEB 3.x'te varsayılan True'dur; False olmadan Ctrl+Alt+Del menüsü kilitlenmez!
        "sebServicePolicy": 2,         # 2 = Zorunlu: SEB Windows Service olmadan açılmasın (Ctrl+Alt+Del kilidi kesin çalışsın)
        "browserViewMode": 1,          # 1 = Tam ekran (Fullscreen Kiosk)
        "mainBrowserWindowWidth": "100%",
        "mainBrowserWindowHeight": "100%",
        "enableBrowserWindowToolbar": False,
        "hideBrowserWindowToolbar": True,
        "showMenuBar": False,
        "showTaskBar": True,           # Sağ altta şifreli SEB Çıkış simgesi ve saat görünür
        "showReloadButton": True,      # Ağ takılırsa sayfayı yenileyebilsin (localStorage taslağı korur)
        "showTime": True,
        "showInputLanguage": False,
        "allowWlan": False,            # SEB içinden Wi-Fi ağı değiştirilemesin (--serbest-wifi ile açılabilir)
        "examSessionClearCookiesOnStart": False,  # PC kapanıp açıldığında localStorage taslağı ve kapanma zamanı korunsun
        "examSessionClearCookiesOnEnd": False,
        "deleteCacheOnShutdown": False,
        "deleteCookiesOnShutdown": False,
        "browserWindowAllowReload": True,

        # Ekran Alıntısı / Ekran Kaydı / Kopyala-Yapıştır / Sağ Tık / F12 Engelleri
        "enableScreenCapture": False,          # macOS + Windows ekran görüntüsü / kaydı engeli
        "enablePrintScreen": False,            # PrintScreen tuşu kapalı
        "allowScreenSharing": False,           # Ekran paylaşımı kapalı
        "enableRightMouse": True,              # Tarayıcı sağ tık menüsü JS (preventDefault) ile kapalı; breadboard'da sağ tıkla Kablo aç/kapa çalışsın!
        "allowDeveloperTools": False,          # F12 / DevTools kapalı
        "enablePrivateClipboard": True,        # Dışarıdan pano (kopyala-yapıştır) izole!
        "allowSpellCheck": False,
        "allowDictionaryLookup": False,
        "allowPDFPlugIn": False,
        "allowDownUploads": False,             # Dosya indirme / yükleme kapalı

        # Windows 10 Tuş Kancaları (Alt+Tab, Win tuşu, Ctrl+Alt+Del içinden Task Manager vb.)
        "hookKeys": True,
        "enableAltTab": False,
        "enableAltEsc": False,
        "enableCtrlEsc": False,
        "enableStartMenu": False,
        "enableEsc": False,
        "enableF1": False,
        "enableF2": False,
        "enableF3": False,
        "enableF4": False,
        "enableF5": True,   # Yalnızca sayfa yenileme (localStorage korur)
        "enableF6": False,
        "enableF7": False,
        "enableF8": False,
        "enableF9": False,
        "enableF10": False,
        "enableF11": False,
        "enableF12": False,
        "enableAltF4": False,
        "insideSebEnableSwitchUser": False,
        "insideSebEnableLockThisComputer": False,
        "insideSebEnableChangeAPassword": False,
        "insideSebEnableStartTaskManager": False,
        "insideSebEnableLogOff": False,
        "insideSebEnableShutDown": False,
        "insideSebEnableVmwareClientShade": False,
        "insideSebEnableEaseOfAccess": False,
        "insideSebEnableNetworkConnectionSelector": False,

        # macOS Ek Kilitleri
        "allowSwitchToApplications": False,
        "allowFlashFullscreen": False,
        "allowSiri": False,
        "allowDictation": False,
        "detectStoppedProcess": True,
        "allowVirtualMachine": False,          # Sanal makine içinde açılmasın

        # Yeni Pencere / Sekme Kilitleri
        "newBrowserWindowByLinkPolicy": 0,     # 0 = Engelle (yeni pencere açma, varsa aynı pencerede veya filtrele)
        "newBrowserWindowByScriptPolicy": 0,
        "newBrowserWindowByLinkBlockForeign": True,

        # URL Beyaz Listesi (Sadece Sınav Sayfası + Google Sheets Teslimi)
        "URLFilterEnable": True,
        "URLFilterEnableContentFilter": False,
        "URLFilterRules": url_filter_rules,
    }


def build_launcher_dict(remote_config_url: str) -> dict:
    """USB flash belleklere 1 kez konulacak sabit başlatıcı .seb dosyası.
    Açıldığında her seferinde sitedeki güncel sinav_ayar.seb dosyasını (yeni çıkış şifresiyle) indirip uygular."""
    sebs_url = remote_config_url.replace("https://", "sebs://", 1)
    return {
        "originatorVersion": "SEB_Win_3.7.0",
        "startURL": sebs_url,
        "sebConfigPurpose": 0,
        "allowReconfiguration": True,
        "downloadAndOpenSebConfig": True,
        "browserViewMode": 1,
        "allowQuit": True,
    }


def main():
    parser = argparse.ArgumentParser(description="Safe Exam Browser (.seb) dosyalarını üretir.")
    parser.add_argument("--url", default=VARSAYILAN_BASLANGIC_URL, help="Sınav başlangıç URL'si")
    parser.add_argument("--sifre", default=VARSAYILAN_CIKIS_SIFRESI, help="SEB sınavdan çıkış (gözetmen) şifresi")
    parser.add_argument("--sanal-makine-izin", action="store_true", help="Test için sanal makinede açmaya izin ver")
    parser.add_argument("--serbest-wifi", action="store_true", help="SEB içinde Wi-Fi ağı değiştirmeye izin ver")
    args = parser.parse_args()

    base = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    out_dir = os.path.join(base, "sinav", "seb")
    os.makedirs(out_dir, exist_ok=True)

    cfg = build_seb_dict(args.url, args.sifre)
    if args.sanal_makine_izin:
        cfg["allowVirtualMachine"] = True
    if args.serbest_wifi:
        cfg["allowWlan"] = True

    # 1) Online güncellenebilir ayar dosyası (GitHub Pages'ta yayınlanır, şifre yalnızca SHA-256 hash olarak durur)
    online_file = os.path.join(base, "sinav", "sinav_ayar.seb")
    with open(online_file, "wb") as f:
        plistlib.dump(cfg, f, fmt=plistlib.FMT_XML, sort_keys=True)

    # 2) USB flash belleklere 1 kez konulacak sabit başlatıcı .seb (online dosyayı otomatik çeker)
    remote_url = "https://lab.academictranslate.com/sinav/sinav_ayar.seb"
    launcher_file = os.path.join(out_dir, "Sayisal_Tasarim_Baslatici.seb")
    with open(launcher_file, "wb") as f:
        plistlib.dump(build_launcher_dict(remote_url), f, fmt=plistlib.FMT_XML, sort_keys=True)

    # 3) Çevrimdışı / doğrudan açılabilir yerel yedek .seb
    out_file = os.path.join(out_dir, "Sayisal_Tasarim_Sinav.seb")
    with open(out_file, "wb") as f:
        plistlib.dump(cfg, f, fmt=plistlib.FMT_XML, sort_keys=True)

    print("ok (online ayar)   :", online_file)
    print("ok (USB baslatici) :", launcher_file)
    print("ok (yerel yedek)   :", out_file)
    print("Baslangic URL      :", args.url)
    print("Online Config URL  :", remote_url)
    print("Cikis Sifresi      : [SHA-256 hash olarak kaydedildi]")


if __name__ == "__main__":
    main()

# Sayısal Tasarım Breadboard Uygulama Sınavı — Kurulum ve Uygulama Kılavuzu

Bu sistem üç parçadan oluşur:
1. **Öğrenci Sınav Sayfası:** `https://lab.academictranslate.com/sinav/sayisal-tasarim.html`
2. **Öğretim Elemanı Canlı Board & Değerlendirme Paneli:** `https://lab.academictranslate.com/sinav/incele.html`
3. **Safe Exam Browser (`.seb`) + Windows 10 Wi-Fi SSID Kilidi:** `sinav/seb/`

---

## Adım 1: Google Sheets ve Hoca Şifresini Ayarlama (1 Kez Yapılır · ~2 Dakika)

1. Google hesabınızla yeni bir **Google E-Tablolar (Google Sheets)** sayfası açın.
2. Üst menüden **Uzantılar → Apps Script**'e tıklayın.
3. Açılan editördeki kodu silin ve [`_kaynak/google_apps_script.js`](../_kaynak/google_apps_script.js) dosyasının tüm içeriğini yapıştırın.
4. Kodun en üstündeki `HOCA_SIFRESI` satırına **yalnızca sizin bileceğiniz şifreyi** yazın:
   ```js
   const HOCA_SIFRESI = 'SizinGucluSifreniz2026!';
   ```
   *(Bu şifre HTML/JS içinde yer almaz, Google sunucusunda kalır. Böylece `sinav/incele.html` sayfasında öğrenci kayıtlarını **yalnızca siz** açabilirsiniz.)*
5. Sağ üstten **Dağıt (Deploy) → Yeni dağıtım (New deployment)** tıklayın:
   - **Tür:** `Web uygulaması (Web app)`
   - **Şunun olarak çalıştır (Execute as):** `Ben (Me)`
   - **Erişimi olanlar (Who has access):** `Herkes (Anyone)` *(Öğrencilerin sınav PC'sinde Google hesabına giriş yapmadan teslim gönderebilmesi için bu seçenek şarttır; okuma ve puanlama işlemleri `HOCA_SIFRESI` ile kilitlidir).*
6. Size verilen `https://script.google.com/macros/s/.../exec` adresini kopyalayın.
7. [`_kaynak/sinav_sorulari.js`](../_kaynak/sinav_sorulari.js) dosyasındaki `scriptUrl` satırına bu adresi yapıştırın ve sınav sayfalarını yeniden derleyin:
   ```bash
   python3 _kaynak/build_sinav.py
   ```

---

## Adım 2: Soruları ve A / B Gruplarını Seçme

[`_kaynak/sinav_sorulari.js`](../_kaynak/sinav_sorulari.js) içinde 10 konunun tamamı ayrıntılı puanlama rubriğiyle hazırdır:
- `kapilar` — Lojik Kapılarla Fonksiyon Kurulumu (`F = A·B + C'`)
- `sr_mandal` — `74LS02` (NOR) ile S-R Mandal
- `sr_enable` — `74LS00` (NAND) ile Enable Girişli S-R Mandal
- `d_mandal` — `74LS75` (veya kapılarla) Seviye Tetiklemeli D Mandal
- `jk_ff` — `74LS76` Kenar Tetiklemeli J-K Flip-Flop
- `jk_pre_clr` — `74LS76` Preset ve Clear Girişli J-K Flip-Flop
- `sayici_3bit_asenkron` — **Yalnızca `74LS76`** (ek kapısız!) 3-Bit Asenkron Yukarı Sayıcı
- `sayici_4bit_asenkron` — **Yalnızca `74LS76`** (ek kapısız!) 4-Bit Asenkron Yukarı Sayıcı
- `sayici_3bit_senkron` — `74LS76` + 1 adet `74LS08` ile 3-Bit Senkron Yukarı Sayıcı
- `sayici_4bit_senkron` — `74LS76` + 1 adet `74LS08` ile 4-Bit Senkron Yukarı Sayıcı

Gruplardaki 2 soruyu değiştirmek için `SINAV_AYARLARI.gruplar` satırını düzenleyip `python3 _kaynak/build_sinav.py` çalıştırmanız yeterlidir:
```js
gruplar: {
  A: ['sr_enable', 'sayici_3bit_asenkron'],
  B: ['jk_pre_clr', 'sayici_3bit_senkron']
}
```
> **Not:** Sınav günü normal tarayıcıdan girişi tamamen kapatmak isterseniz `SINAV_AYARLARI.sebKontrol = true;` yapabilirsiniz.

---

## Adım 2.5: Gözetmen Ek Süre PIN'ini Belirleme

Elektrik kesintisi, PC kapanması veya tarayıcı donması durumlarında sistem en fazla **10 dakikaya kadar** kayıp süreyi otomatik geri verir. Daha uzun kesintilerde, PC değişiminde veya özel durumlarda üst çubuktaki **🛡 Gözetmen** düğmesinden (+5 / +10 / +15 / +20 dk) ek süre verebilmek için kendi PIN'inizle derleyin:

```bash
python3 _kaynak/build_sinav.py --gozetmen-pin "SizinGozetmenPIN2026"
```

*(PIN açık metin olarak kaydedilmez; yalnızca SHA-256 özeti sayfaya gömülür ve `_kaynak/.gozetmen_pin_hash` dosyası `.gitignore` ile gizli tutulur.)*

---

## Adım 3: Safe Exam Browser (`.seb`) Dosyasını Üretme (Windows 10 & macOS)

Kendi çıkış (gözetmen) şifrenizle `.seb` dosyasını üretmek için:

```bash
python3 _kaynak/build_seb.py --sifre "GozetmenCikisSifresi2026"
```

Üretilen `sinav/seb/Sayisal_Tasarim_Sinav.seb` dosyasının özellikleri:
- Sınav bilgisayarlarında [Safe Exam Browser](https://safeexambrowser.org/download_en.html) kurulu olmalıdır (Windows 10 için SEB 3.7+, macOS için SEB 3.4+).
- Öğrenci `.seb` dosyasına çift tıkladığında doğrudan sınav ekranı tam ekran açılır.
- **Kilitlenenler:** Başka web siteleri (URL beyaz listesi yalnızca `lab.academictranslate.com/sinav/*` ve Google Sheets teslim adresine izin verir), Alt+Tab, Win tuşu, Görev Yöneticisi, Ekran Alıntısı / PrintScreen / Ekran Kaydı, Sağ Tık, F12, dışarıdan Kopyala-Yapıştır ve SEB içi Wi-Fi değiştirme menüsü.
- Sınavdan çıkmak için `Ctrl + Q` (macOS'ta `Cmd + Q`) basıldığında belirlediğiniz **çıkış şifresini** sorar.

---

## Adım 4: Windows 10 Sınav PC'lerinde Wi-Fi'yi Sadece Sizin SSID'nize Kilitleme

1. `sinav/seb/wifi_kilitle.bat` ve `sinav/seb/wifi_ac.bat` dosyalarını Not Defteri ile açıp `SINAV_SSID=` karşısına kendi Wi-Fi ağ adınızı yazın (ör. `set "SINAV_SSID=LAB_SINAV_WIFI"`).
2. Sınavdan önce öğrenci bilgisayarlarında `wifi_kilitle.bat` dosyasına **Sağ Tık → Yönetici olarak çalıştır** deyin.
   - Windows 10 bundan sonra telefon hotspot'ları dahil diğer tüm Wi-Fi ağlarını işletim sistemi düzeyinde gizler ve **yalnızca sizin SSID'nize** bağlanır.
3. Sınav bittikten sonra normal duruma dönmek için `wifi_ac.bat` dosyasını **Yönetici olarak çalıştır**manız yeterlidir.

---

## Adım 5: Öğrenci Devrelerini Sitedeki Deney Board'unda Canlı İnceleme

1. Sınav sırasında veya sonrasında kendi bilgisayarınızdan `https://lab.academictranslate.com/sinav/incele.html` adresini açın.
2. Belirlediğiniz **`HOCA_SIFRESI`** ile giriş yapın.
3. Üstteki arama kutusuna **öğrencinin adını veya numarasını** yazın:
   - Öğrencinin Soru 1 ve Soru 2'de kurduğu devre **doğrudan canlı breadboard ve Y-0016 Mini üzerinde açılır**; anahtarlara ve `PULSE` butonuna basarak devreyi bizzat çalıştırabilirsiniz.
   - Sağ panelde öğrencinin yazdığı **Doğruluk Tablosu**, **Devre Kurulumu** ve **Olası Durumların Çalıştırılması** puan kırılımları görünür.
   - İsterseniz kısmi puan ve açıklama girip **"Nihai Puanı Google Sheets'e Kaydet"** butonuyla notu doğrudan tabloya işleyebilir veya **CSV İndir** ile tüm sınıf listesini Excel'e aktarabilirsiniz.

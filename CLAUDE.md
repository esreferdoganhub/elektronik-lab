# Proje: Güç Elektroniği Deney Simülatörü

## Kullanıcı
- Her zaman Türkçe ve sade anlatım kullan.
- Kod değişikliğinden önce kısa plan ve onay al.
- GitHub'a gönderme için ayrıca onay iste.

## Amaç
- Tarayıcıda çalışan breadboard tabanlı güç elektroniği deney simülatörü.
- Kaynak dosyaları `_kaynak/` altında; `python3 _kaynak/build_sim.py` ile `Deney_Simulatoru.html` üretilir.

## Doğrulama
- `node _kaynak/test_solver.js`
- `node _kaynak/test3.js`
- `node _kaynak/test_accuracy.js`
- `node _kaynak/test_regulators.js`
- `node _kaynak/test_mosfet.js`

## Şu anki durum
- 13 güç deneyi var: doğrultmaçlar, kıyıcılar, zener devreleri, 7805, LM317 ve MOSFET (kapı, eşik, bobin yükü).
- Dijital deney sekmeleri 14–19 olarak numaralandı. `MOSFET_Deney_Foyu.html` simülatörün 13. deneyiyle eşleşen dijital deney föyüdür.
- MOSFET modeli (`MosPkg`): kapı kapasiteleri, kapı sızıntısı ve ≈60 V çığ kırılması içerir; ısıl modeli yoktur.
- 7805/LM317 eğitim modeli dropout ve akım sınırı içerir; ısıl koruma içermez.

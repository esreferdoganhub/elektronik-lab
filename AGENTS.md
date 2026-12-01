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

## Şu anki durum
- 12 deney var: doğrultmaçlar, kıyıcılar, zener devreleri, 7805 ve LM317.
- 7805/LM317 eğitim modeli dropout ve akım sınırı içerir; ısıl koruma içermez.

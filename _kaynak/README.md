# Kaynak dosyalar

Yayındaki HTML sayfalarının bir kısmı buradaki parçalardan derlenir:

- `python3 build_sim.py` → `Deney_Simulatoru.html` (osiloskop çekirdeği + devre çözücü + jeneratör/multimetre parçaları + `sim_app*.js`)
- `python3 build_lab.py` → `Lab_Jenerator_Osiloskop.html`
- `python3 build_osc.py` → `Osiloskop_Egitimi.html`

Jeneratör ve multimetre çizimleri derleme sırasında `Fonksiyon_Jeneratoru_Egitimi.html` ve `Multimetre_Egitimi.html` dosyalarından alınır.
`node test_solver.js` devre çözücüyü tarayıcı olmadan test eder.
`node test_accuracy.js` entegrasyon doğruluğunu (kayıpsız LC, RC kazançları, sert devrede çınlama) ve büyük devrelerde seyrek çözücü hızını ölçer.
`node test_regulators.js` 7805 ve LM317'nin 5 V/7.5 V regülasyon, dropout ve akım sınırı çalışma noktalarını ölçer.
`node test_mosfet.js` IRFZ44N modelini (eşik, boşta kapı, bobin yükünde çığ kırılması ve kenetleme) ölçer.

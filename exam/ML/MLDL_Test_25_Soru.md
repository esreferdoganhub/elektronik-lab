# Makine Öğrenmesi – Kodlama ve Kavram Testi (25 Soru)

Ağırlık: pandas/DataFrame, `df.drop`, özellik mühendisliği, `train_test_split`, `random_state`, `fit/transform`, standardizasyon–normalizasyon, öğrenme oranı, MSE'nin minimumu, over/underfitting, veri tipleri, kütüphaneler, eğitim–tahmin kodları, hata metrikleri, R²/düzeltilmiş R², sigmoid ve lojistik regresyon.
Hesap gerektiren soru yoktur. Her soruda tek doğru cevap vardır.

---

**1.** `df.drop` komutunun derste kullanılan biçimleri hakkında hangisi **yanlıştır**?

A) `axis=1` verildiğinde sütun silinir.
B) `inplace=True` verildiğinde silme işlemi doğrudan `df` üzerinde yapılır.
C) `df.drop(122, inplace=True)` kodu, 122 numaralı (tamamen boş) satırı siler.
D) `df.drop(['day', 'month', 'year'], axis=1, inplace=True)` kodu, bu üç **satırı** siler.
E) `X = df.drop("FWI", axis=1)` ve `y = df["FWI"]` ile hedef sütun X'ten çıkarılır, y ayrıca alınır.

**2.** Korelasyon elemesiyle bulunan sütunlar (BUI, DC) yalnızca `X_train`'den atılıyor, `X_test`'e dokunulmuyor. Hangileri doğrudur?

I. Hangi sütunların atılacağı kararı yalnızca `X_train` üzerinden (eğitim verisinin korelasyonundan) verilir.
II. Aynı sütunlar `X_test`'ten de atılmalıdır; aksi halde boyut uyumsuzluğu hatası alınır.
III. `X_test`'e dokunulmaması sorun değildir; model fazla sütunları kendiliğinden kullanmaz.

A) I ve II
B) II ve III
C) Yalnızca III
D) I ve III
E) I, II ve III

**3.** X ve y'nin belirlenmesiyle ilgili hangisi **yanlıştır**?

A) y tahmin edilecek hedef sütundur; X geri kalan özellik sütunlarıdır (ör. `X = df.drop("FWI", axis=1)`, `y = df["FWI"]`).
B) scikit-learn, X'in (satır sayısı, özellik sayısı) biçiminde 2 boyutlu olmasını bekler.
C) Tek özellik varsa `X = df["Study Hours"]` yeterlidir; sklearn tek sütunlu Series'i otomatik olarak 2 boyuta çevirir.
D) `X = df[["Study Hours"]]` yazımı, tek özellik olsa bile bir DataFrame üretir.
E) y tek bir çıktı olduğu için Series (1 boyutlu) olarak verilir.

**4.** X 3 özellikli bir DataFrame'dir. `a, b, c, d = train_test_split(X, y, test_size=0.2, random_state=15)` çağrısından sonra hangisi kesinlikle doğrudur?

A) `a` ile `b` aynı sayıda satıra sahiptir.
B) `b` ile `c` aynı sayıda satıra sahiptir.
C) `c` ile `d` aynı sayıda satıra sahiptir.
D) `a` ile `d` aynı sayıda sütuna sahiptir.
E) `a` ile `c` aynı sayıda satıra, `a` ile `b` aynı sayıda sütuna sahiptir.

**5.** `random_state` ile ilgili hangileri doğrudur?

I. Sabit bir sayı verilirse her çalıştırmada aynı eğitim/test bölmesi elde edilir.
II. `random_state=15`, diğer sayılardan daha doğru bir bölme üretir.
III. Küçük veri setlerinde farklı `random_state` değerleri test skorunu belirgin biçimde değiştirebilir.

A) Yalnızca I
B) I ve III
C) II ve III
D) I ve II
E) I, II ve III

**6.** `StandardScaler` için `fit`, `transform`, `fit_transform` hakkında hangisi **yanlıştır**?

A) `fit` veriyi değiştirmez; yalnızca ortalama ve standart sapmayı hesaplayıp saklar.
B) `transform`, daha önce öğrenilmiş ortalama ve standart sapma ile veriyi dönüştürür.
C) `fit_transform`, `fit` ve `transform` adımlarını art arda yapar.
D) Test verisine de `fit_transform` uygulanırsa test kendi ortalama ve std'siyle ölçeklenir; eğitimle tutarsız bir ölçek oluşur.
E) `fit_transform`'u bölmeden önce tüm veriye uygulamak, test bilgisinin eğitime sızmasını engeller.

**7.** Model, `StandardScaler` ile standardize edilmiş `X_train` üzerinde eğitilmiştir. 20 saat çalışan yeni bir öğrencinin notu tahmin edilecektir. Hangi yaklaşım doğrudur?

A) 20'yi sütun adıyla bir DataFrame'e koyup eğitimdeki aynı scaler ile `transform` etmek, sonucu `model.predict`'e vermek
B) `model.predict(20)` yazmak; tek bir sayı yeterlidir
C) 20'yi DataFrame yapıp ölçeklemeden doğrudan `model.predict`'e vermek
D) Yeni bir `StandardScaler` oluşturup yalnızca bu tek değere `fit_transform` uygulamak
E) Hem X'i hem y'yi standardize edip tahmini sonradan geri dönüştürmek

**8.** Standardizasyon ve normalizasyon (min–max) ile ilgili hangisi **yanlıştır**?

A) Standardizasyon, ortalamayı çıkarıp standart sapmaya böler: z = (x − µ) / σ.
B) Normalizasyon min ve max değerlere bakar: x′ = (x − x_min) / (x_max − x_min); sonuç 0 ile 1 arasındadır.
C) Standardizasyon sonrası değerler sınırlı bir aralığa sıkıştırılmaz; ortalama 0, standart sapma 1 olur.
D) Normalizasyon, tüm değerleri 0–1'e sıkıştırdığı için aykırı değerlere standardizasyondan daha dayanıklıdır.
E) `StandardScaler` ve `MinMaxScaler`, `sklearn.preprocessing` içinde yer alır.

**9.** Aynı gradient descent kodu, aynı öğrenme oranıyla ham veride ve standardize edilmiş veride çalıştırılıyor. Hangileri doğrudur?

I. Öğrenme oranı çok büyükse adımlar minimumu aşar; MSE azalmak yerine artıp patlayabilir.
II. Öğrenme oranı çok küçükse MSE azalır ama çok yavaş.
III. Ham veride patlayan aynı öğrenme oranı, standardize veride kararlı biçimde azalabilir.
IV. Aynı öğrenme oranıyla gradient descent, ham veride de standardize veride de aynı kararlılıkla çalışır; ölçekleme sonucu değiştirmez.

A) I ve II
B) II, III ve IV
C) I, II ve III
D) I, II ve IV
E) I, III ve IV

**10.** MSE'yi minimum yapan eğim ve kesimin (m, c) neden doğrudan bir denklemle bulunabildiği anlatılırken hangisi **yanlıştır**?

A) MSE, (m, c) uzayında çanak biçimlidir; en küçük değer çanağın dip noktasındadır.
B) `LinearRegression`, bu doğruyu bulmak için küçük adımlarla deneme-yanılma (gradient descent) yapar.
C) Dip noktada teğetin eğimi (türev) sıfırdır; bu yüzden m ve c'ye göre kısmi türevler 0'a eşitlenip çözülür.
D) Çözümden c = ȳ − m·x̄ çıkar; bu yüzden doğru (x̄, ȳ) noktasından geçer.
E) Veri çok büyükse matris hesabı zorlaştığı için gradient descent tercih edilir.

**11.** Üç modelin eğitim ve test sonuçları:
- Model X: eğitimde de testte de düşük başarı (model veriyi yakalayamıyor)
- Model Y: eğitimde çok yüksek, testte belirgin biçimde düşük başarı
- Model Z: eğitimde ve testte yüksek, birbirine yakın başarı

Doğru eşleştirme hangisidir?

A) X: aşırı öğrenme, Y: yetersiz kalma, Z: iyi genelleme
B) X: yetersiz kalma, Y: iyi genelleme, Z: aşırı öğrenme
C) X: iyi genelleme, Y: aşırı öğrenme, Z: yetersiz kalma
D) X: aşırı öğrenme, Y: iyi genelleme, Z: yetersiz kalma
E) X: yetersiz kalma, Y: aşırı öğrenme, Z: iyi genelleme

**12.** Model karmaşıklığı ve over/underfitting ile ilgili hangileri doğrudur?

I. Polinom derecesini artırmak esnekliği artırır; aşırı öğrenme riski de artar.
II. Lasso/ElasticNet'te α çok büyük (ör. varsayılan 1.0, bu veri için) olursa katsayılar gereğinden fazla bastırılır ve performans düşer.
III. Dereceyi eğitim R²'sine bakarak seçmek, derece büyüdükçe eğitim R² yükseldiği için aşırı öğrenmeye yönlendirir.
IV. Derece 0 (sabit) model aşırı öğrenir.

A) I, II ve III
B) I, II ve IV
C) II, III ve IV
D) I ve IV
E) Yalnızca IV

**13.** Cezayir orman yangını verisi okunduğunda `df.info()` tüm sütunları `object` (str) gösterdi, sayısal sütunlar bile. Bunun nedeni ve çözümü nedir?

A) Sütun adlarındaki gizli boşluklar yüzünden; `str.strip()` tek başına sütunları sayıya çevirir.
B) Sayı sütunlarının arasında ikinci bölgenin başlığı olan `day` yazılı bir satır kaldığı için sütunlar metin olarak kaldı; o satır silinip `astype(int)` / `astype(float)` ile dönüştürüldü.
C) Eksik değerler yüzünden; `dropna` tek başına tipleri sayıya çevirir.
D) pandas her sütunu her zaman `object` okur; regresyon için bir şey yapmaya gerek yoktur.
E) Regresyon `object` tipini otomatik olarak sayıya çevirdiği için sorun yoktur.

**14.** Cezayir veri setindeki özellik mühendisliği ve temizlik adımları hakkında hangisi **yanlıştır**?

A) `Region` sütunu, iki bölgenin farklı koşullarını modele aktarmak için üretilmiş bir özelliktir.
B) `day`, `month`, `year` sütunları fiziksel büyüklük olmadıkları ve problem zaman serisi olmadığı için çıkarıldı.
C) `np.where(df['Classes'].str.contains('not fire'), 0, 1)` kodlaması 'fire' etiketli satırları 1 yapar.
D) Ölçekleme ve korelasyon elemesi, daha güvenilir istatistik elde etmek için bölmeden önce tüm veri üzerinde yapılmalıdır.
E) Sütun adlarındaki gizli boşluklar `str.strip()` ile temizlenir.

**15.** Hangi eşleştirme **yanlıştır**?

A) `train_test_split` → `sklearn.model_selection`
B) `StandardScaler`, `MinMaxScaler` → `sklearn.preprocessing`
C) `PolynomialFeatures` → `sklearn.metrics`
D) `read_csv`, `drop`, `info`, `corr` → `pandas` (DataFrame işlemleri)
E) `mean_squared_error`, `r2_score` → `sklearn.metrics`

**16.** Aşağıdaki kodda hangi satır(lar) hatalıdır?

```python
X = df[["Study Hours"]]                                   # (1)
y = df["Exam Score"]                                      # (2)
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=15)                 # (3)
scaler = StandardScaler()                                 # (4)
X_train_s = scaler.fit_transform(X_train)                 # (5)
X_test_s  = scaler.fit_transform(X_test)                  # (6)
model = LinearRegression()                                # (7)
model.fit(X_train_s, y_test)                              # (8)
y_pred = model.predict(X_test_s)                          # (9)
print(r2_score(y_test, y_pred))                           # (10)
```

A) (6) ve (8)
B) (5) ve (8)
C) (1), (6) ve (8)
D) Yalnızca (8)
E) (6), (8) ve (9)

**17.** Hata metrikleri ile ilgili hangisi **yanlıştır**?

A) MSE'nin birimi, çıktının karesidir; bu yüzden yorumlaması zordur.
B) RMSE, MSE'nin karekökü olduğu için hatayı orijinal birime geri çevirir.
C) MAE, MSE'ye göre aykırı değerlere daha dayanıklıdır.
D) MAE sıfırda türevlenemediği için gradient descent'te daha zordur.
E) İki modeli kıyaslarken MAE değerleri, modeller farklı test kümeleriyle değerlendirilmiş olsa bile doğrudan kıyaslanabilir.

**18.** R² ve düzeltilmiş R² hakkında hangileri doğrudur?

I. R², hedef değişkenin varyansının model tarafından açıklanan oranıdır; "tahminlerin yüzde kaçı doğru" demek değildir.
II. Düzeltilmiş R², gözlem sayısı ve özellik sayısına bağlıdır; anlamsız özellik eklemek onu yükseltmez.
III. Düzeltilmiş R², R²'den her zaman büyüktür.

A) Yalnızca I
B) I ve II
C) II ve III
D) I ve III
E) I, II ve III

**19.** Sigmoid fonksiyonu için hangisi **yanlıştır**?

A) σ(z) = 1 / (1 + e^(−z)) biçimindedir ve her reel sayıyı (0, 1) aralığına sıkıştırır.
B) z = 0 için çıktı tam 0.5'tir.
C) Lineer çıktı z negatif olduğunda sigmoid çıktısı da negatif olur; bu yüzden model sınıf 0 tahmin eder.
D) z çok büyük olduğunda çıktı 1'e yaklaşır ama 1'i geçmez.
E) z çok büyük negatif olduğunda çıktı 0'a yaklaşır ama 0'ın altına inmez.

**20.** Çalışma saatine göre "geçti/kaldı" tahmini için düz lineer regresyon ve 0.5 eşiği kullanılıyor. Veriye uçta tek bir aykırı nokta eklenince, aslında geçmiş olan 7 saat çalışan öğrenci "kaldı" olarak tahmin ediliyor. Bunun temel nedeni nedir?

A) Çıktının [0, 1] aralığının dışına çıkması
B) Modelin overfit olması
C) Özelliklerin ölçeklenmemiş olması
D) Aykırı değerin doğruyu yatırması ve 0.5 eşiğine karşılık gelen çalışma saatini kaydırması
E) Log-loss'un yanlış hesaplanması

**21.** Lojistik regresyonun hipotez fonksiyonu ve karar kuralı ile ilgili hangisi **yanlıştır**?

A) Sigmoid çıktısı eşikle karşılaştırılmaz; doğrudan sınıf numarası olarak kullanılır.
B) Hipotez, lineer ifadenin (θ₀ + θ₁x₁ + θ₂x₂ + …) sigmoidin içine konmasıyla elde edilir.
C) Sigmoid çıktısı, örneğin sınıf 1'e ait olma olasılığı gibi yorumlanır.
D) Çıktı 0.5 ve üzerindeyse sınıf 1, altındaysa sınıf 0 tahmin edilir.
E) Eğitimde sapmalar log-loss ile ölçülür ve gradient descent ile minimize edilir.

**22.** Çok sınıflı sınıflandırmada OvR ve OvO için hangileri doğrudur?

I. OvR'de her sınıf için o sınıfı geri kalanlardan ayıran bir model eğitilir ve en yüksek olasılığı veren model kazanır.
II. OvO'da her sınıf çifti için ayrı model eğitilir ve sonuç oylamayla belirlenir.
III. Sınıf sayısı arttıkça OvO'nun model sayısı OvR'ye göre hızla artar.
IV. OvR'de modellerin verdiği olasılıkların toplamı mutlaka 1'dir.

A) I ve II
B) I ve IV
C) II ve IV
D) I, II ve IV
E) I, II ve III

**23.** Confusion matrix ve precision/recall ile ilgili hangisi **yanlıştır**?

A) Precision, "pozitif" dediklerimizin kaçının gerçekten pozitif olduğunu gösterir; FP'yi azaltmak önemliyse (ör. spam filtresi) öncelik verilir.
B) Recall, gerçek pozitiflerin kaçını yakaladığımızı gösterir; FN'yi azaltmak önemliyse (ör. diyabet teşhisi) öncelik verilir.
C) FP, gerçekte pozitif olduğu halde negatif tahmin edilen örneklerdir; FN ise gerçekte negatif olduğu halde pozitif tahmin edilenlerdir.
D) Accuracy, dengesiz veride yanıltıcı olabilir.
E) Sınıflandırmada MSE gibi regresyon metrikleri yerine confusion matrix tabanlı metrikler kullanılır.

**24.** F-skoru ve accuracy ile ilgili hangileri doğrudur?

I. Fβ skorunda β > 1 ise recall daha önemlidir.
II. β < 1 ise precision daha önemlidir.
III. F-skoru 0 ile 1 arasındadır; 1'e yakınsa model hem precision hem recall açısından güçlüdür.
IV. F1 skoru, precision ve recall'un aritmetik ortalamasıdır.

A) I ve II
B) I, II ve III
C) II, III ve IV
D) I, III ve IV
E) Yalnızca III

**25.** Lojistik regresyonla ilgili hangileri doğrudur?

I. Adında "regresyon" geçse de gözetimli öğrenmede bir sınıflandırma algoritmasıdır.
II. İkili sınıflandırmada sınıflar genelde 1 ve 0 olarak kodlanır; hangi sınıfın neyi temsil ettiğini biz belirleriz.
III. Lineer regresyonun çıktısını hiçbir dönüşüm uygulamadan 0.5 eşiğiyle kullanır; sigmoid gerekmez.

A) Yalnızca I
B) Yalnızca III
C) I ve III
D) I ve II
E) II ve III

---
---

# Cevap Anahtarı ve Gerekçeler

| Soru | Cevap | Gerekçe |
|---|---|---|
| 1 | D | Notlarda: "axis=1 sütun siler, inplace=True silmeyi doğrudan df üzerinde yapar". `['day','month','year']` **sütunlar**dır, satır değil; zaman değişkenleri `axis=1` ile sütun olarak atılır |
| 2 | A | Notlardaki "Kritik Kural": her istatistik ve karar yalnızca X_train üzerinden öğrenilir (I). Atılan sütunlar X_test'ten de atılmalıdır, aksi halde boyut uyumsuzluğu hatası alınır (II). III bu kuralla çelişir |
| 3 | C | Tek özellikte bile `df["Study Hours"]` Series üretir ve `LinearRegression.fit` "Expected a 2-dimensional container" hatası verir. Çözüm çift köşeli parantezdir |
| 4 | E | Dönüş sırası `X_train, X_test, y_train, y_test`. Satır sayısı eşleşmeleri: `a`–`c` (eğitim girdisi/çıktısı) ve `b`–`d` (test). `a` ile `b` aynı sütunlara sahiptir. `d` bir Series olduğundan 3 sütunu yoktur. Eğitim ve test satır sayıları farklıdır |
| 5 | B | Sabit sayı aynı bölmeyi verir (I). Hiçbir sayı "daha doğru" bölme üretmez (II yanlış). Küçük veride skor bölmeye duyarlıdır, notlardaki random_state denemesi bunu gösterir (III) |
| 6 | E | Bölmeden önce tüm veriye `fit_transform` uygulamak test bilgisini eğitime **sızdırır**. Yani E'deki ifade tersine çevrilmiştir |
| 7 | A | Notlardaki "Yeni Veriyle Tahmin": tek sayı vermek "Expected 2D array" hatası verir (B); ölçeklemeyi unutmak saçma sonuç (≈ 400) üretir (C). Altın kural: eğitimde kullanılan **aynı** scaler ile yalnızca `transform`. Yeni scaler kullanmak (D) bu kuralı bozar; notlarda y ölçeklenmez (E) |
| 8 | D | Min–max aykırı değere **duyarlıdır**: tek bir uç değer tüm aralığı bozar ve diğer değerler dar bir banda sıkışır. Standardizasyon genelde daha dayanıklıdır |
| 9 | C | Notlarda: adım boyutu çok büyükse hata patlar, çok küçükse çok yavaş olur (I, II). Aynı öğrenme oranında ham veride hata patlarken standardize veride hızlı ve kararlı azalır (III). IV bu gözlemle çelişir: ölçekleme gradient descent'i daha kararlı ve verimli yapar |
| 10 | B | `LinearRegression` (OLS) deneme-yanılma yapmaz, analitik formülle tek hamlede çözer. Gradient descent büyük veride kullanılır |
| 11 | E | Notlarda: model veriyi yakalayamıyorsa "yetersiz kalır" (derece 0 hiçbir şey öğrenmez). Eğitim yüksek, test düşük → aşırı öğrenme. Eğitim ve test R² yakın ve yüksek → iyi genelleme. (Bu sınıflamanın İngilizce adı yetersiz kalma = underfitting) |
| 12 | A | Derece arttıkça aşırı öğrenme riski artar (I). α = 1.0 bu veri için Lasso/ElasticNet'te katsayıları gereğinden fazla bastırıp performansı düşürdü (II). Derece arttıkça eğitim R² yükselir, bu yüzden dereceyi eğitim R²'siyle seçmek yanıltır (III). Derece 0 sabit modeldir, "hiçbir şey öğrenmez"; aşırı öğrenme yapmaz (IV yanlış) |
| 13 | B | Tüm sütunların `object` kalma nedeni arada kalan `day` başlık satırıdır. `dropna` onu silmez, `strip` yalnızca sütun adlarını temizler. Silindikten sonra tipler `int`/`float`'a çevrilir. Regresyon `object` sütunlarla çalışamaz |
| 14 | D | Notlardaki "Kritik Kural": ölçekleme ve korelasyon elemesi bölmeden önce tüm veriye yapılırsa test bilgisi eğitime sızar (data leakage); her istatistik yalnızca X_train üzerinden öğrenilir |
| 15 | C | `PolynomialFeatures` `sklearn.preprocessing` içindedir; `sklearn.metrics` başarı ölçütleri içindir |
| 16 | A | (6): teste `fit_transform` değil yalnızca `transform` uygulanmalı. (8): model `y_train` ile eğitilmeli; `y_test` ile eğitmek hem yanlış hem de satır sayısı uyumsuzluğu hatasına yol açar |
| 17 | E | İki modeli kıyaslarken aynı veri ve aynı test kümesi kullanılmalıdır; farklı test kümelerindeki MAE'ler doğrudan kıyaslanamaz |
| 18 | B | R² açıklanan varyanstır (I). Düzeltilmiş R² n ve p'ye bağlıdır ve anlamsız özellikte yükselmez (II). Düzeltilmiş R² her zaman R²'den küçük ya da ona eşittir (III yanlış) |
| 19 | C | Sigmoid çıktısı daima (0, 1) aralığındadır, negatif olmaz. z negatifse çıktı 0.5'in altındadır ve sınıf 0 tahmin edilir |
| 20 | D | Aykırı değer doğrunun yönünü değiştirir ve 0.5 eşiğine karşılık gelen çalışma saatini kaydırır; eşik civarındaki noktaların sınıfı değişir. Çıktının [0,1] dışına çıkması ayrı bir sorundur |
| 21 | A | Notlarda: sigmoidin çıktısı olasılık gibi yorumlanır ve sınıfa çevirmek için eşik (0.5) kullanılır (hθ(x) ≥ 0.5 → 1, aksi halde 0). Doğrudan sınıf numarası değildir. B, C, D ve E notlardaki ifadelerdir |
| 22 | E | OvR: K model, en yüksek olasılık (I). OvO: K(K−1)/2 model, oylama (II). Çok sınıfta OvO'nun model sayısı patlar (III). OvR olasılıklarının toplamı 1 olmak zorunda değildir (IV yanlış) |
| 23 | C | FP ve FN tanımları ters çevrilmiş. FP: gerçekte negatif ama pozitif tahmin edilen; FN: gerçekte pozitif ama negatif tahmin edilen |
| 24 | B | β > 1 recall, β < 1 precision ağırlıklıdır (I, II). F-skoru 0–1 arasındadır, 1'e yakınsa hem precision hem recall güçlüdür (III). Notlardaki formül F1 = 2·P·R / (P + R)'dir, precision ve recall'un düz (aritmetik) ortalaması değildir (IV yanlış) |
| 25 | D | Sınıflandırma algoritmasıdır (I); sınıflar 1/0 kodlanır, anlamını biz belirleriz (II). Lojistik regresyon lineer ifadeyi sigmoidden geçirir, sigmoid gereklidir (III yanlış) |

# Kadim Döngü v2 — Kapsamlı Ana Tasarım, Denge ve Tek Dev Düz Dünya Mimari Planı

> **Amaç:** Bu belge, *Kadim Döngü* oyununu mevcut prototip/sandbox aşamasından çıkarıp; dengeli, mantık hatalarından arındırılmış, **tek bir 100× büyük BM haritası düz dünyada** geçen, **yapay alem baskısı olmadan organik stat dengesine sahip**, **enerji ve kombinasyon odaklı derin dövüşlü**, **ana karakterin kendi klanına ve yaşayan topluluklara kök saldığı** hikaye odaklı bir mobil 2D piksel yetiştirme (xianxia / cultivation) RPG'sine dönüştürmek için hazırlanmış tam tasarım ve mühendislik planıdır.

---

## BÖLÜM 1: Mevcut Oyundaki Tüm Saçmalıklar, Dengesizlikler ve Kök Neden Denetimi

Yeni bir dünya ve sistem inşa etmeden önce mevcut sürümde (`v1 / Faz 1–5`) oyuncunun hemen fark ettiği tüm mantıksızlıkları, kırık dengeleri ve tasarım kusurlarını tek tek teşhis etmemiz gerekir. Aksi halde aynı hatalar daha büyük bir haritaya taşınmış olur.

### 1.1. "Seviye 1, Seviye 10'a Nasıl Tek Atıyor?" — Hasar ve Can Matematiğindeki Kök Hata
Mevcut prototipte şu kritik matematiksel bozukluklar bir araya gelmiştir:
1. **Canavarlardaki Kırık Ölçekleme:** `data/beasts.json` içinde temel can değerleri (`fox: 45`, `serpent: 75`) çok düşük tutulmuş, `src/world.js` içinde ise düşük alemlerde (`realm = 0`) can ölçeklemesi `rData.hp / 80` ile çarpılarak `Sv.1` ve `Sv.10` yaratıkların canları neredeyse aynı (`35–65 HP`) kalmıştır.
2. **Çarpımsal Hasar Patlaması:** Oyuncunun `atkFor()` fonksiyonu; temel saldırı, kılıç niyeti, silah çarpanı, 3. vuruş kombo çarpanı (`×1.45`), kritik vuruş (`×1.6`), karşı darbe (`×2.2`) ve teknik çarpanı (`×2.2`) üst üste **çarpımsal** birleştiğinde, `Sv.1` bir karakter bile tek bir vuruşta `45–90` hasar çıkarabilmektedir.
3. **Savunma (Zırh / Ruhsal Direnç) Statının Hiç Olmaması:** Ne yaratıkların ne NPC'lerin ne de oyuncunun gerçek bir **Fiziksel Zırh** veya **Ruhsal Savunma** değeri vardır. Ham hasar doğrudan canı sıfırlamaktadır.
4. **Yapay "Alem Baskısı" Neden Yanlış Çözümdür (KESİN KURAL: EKLENMEYECEK):**
   - Yapay olarak *"karşındaki senden X seviye yüksekse hasarın %0 veya %4 olsun"* demek, RPG hissini öldürür ve oyuncuya hileli/yapay bir duvar gibi gelir.
   - **Doğru Çözüm:** Yapay baskı/bağışıklık **asla eklenmeyecek**. Bunun yerine her seviyede **organik olarak artan Can (HP), Fiziksel Savunma (DEF), Ruhsal Direnç (RES), Saldırı (ATK) ve Denge/Duruş (Poise)** değerleri olacak.
   - Bu organik eğri sayesinde:
     - `Sv.1` bir oyuncu `Sv.10` bir düşmana vurduğunda hasarı **gerçek zırh formülünden** geçer; tek atmak bir yana, `Sv.10` düşmanın canının yalnızca `%5–8`'ini götürebilir.
     - Ama yetenekli bir oyuncu mükemmel kaçınma, blok/parry, zayıf nokta komboları, çevresel avantaj (ateş, uçurum, tuzak) ve doğru enerji yönetimiyle zorlu ama **adil ve mümkün** bir mücadeleyle kendinden 5–10 seviye yüksek bir düşmanı yenebilir!
     - `Sv.1` biri `Sv.80` bir üstadla karşılaşırsa yapay "BAĞIŞIK" yazısı yerine, üstadın devasa organik canı (`~14.000 HP`) ve yüksek zırhı (`~420 DEF`) yüzünden `Sv.1`'in vuruşları doğal olarak `3–6` hasar bırakır, üstadın ise bir kılıç darbesi (`~650 ATK`) oyuncuyu organik olarak yere serer. Hiçbir yapay hile yoktur; tamamen tutarlı fizik ve matematik vardır!

### 1.2. "Seviye Atlama Çok Kolay" — Yetişim Hızındaki Hata
Mevcut oyunda `MEDİTE` tuşuna basıp birkaç saniye bekleyerek `Sv.1 → Sv.5` olunabiliyor; `Qi Damarı` yanında 1 dakikada bir tam kademe geçilebiliyor. Bu durum *A Regressor's Tale of Cultivation* gibi eserlerin ruhuna tamamen aykırıdır:
1. **Zaman ve Emek Hissi Yok:** Yetiştirme romanlarında bir alt seviye atlamak aylar, bir kademe geçmek yıllar, bir ana alem atlamak ise onlarca yıl ve büyük kavrayış gerektirir.
2. **Sadece Bekleme (AFK) Sorunu:** Sadece bir tuşa basıp beklemek oyuncuyu sıkar; ama çok hızlı olunca da bütün anlam kaybolur.
3. **Çözüm — Çok Katmanlı Yavaş ve Anlamlı Yetişim:**
   - **Yavaş Taban Meditasyon:** Saf meditasyon güvenli ama yavaştır (saniyede çok az Qi verir; ayrıca **Dantian Doygunluğu / Zihin Yorgunluğu** vardır — günde belirli miktardan fazla saf meditasyon verimi düşer).
   - **Aktif Yetişim Yolları (Hızlandırıcılar):**
     - **Ruhsal Damarlar ve Biyom Uyumu:** Tahta köklü biri Kadim Orman'daki bir Qi Damarında, Ateş köklü biri Volkanik Kanyon'da medite ederse `×2.0–3.5` verim alır.
     - **Dövüş Kavrayışı (Savaş Tecrübesi):** Gerçek tehlikeli dövüşlerde mükemmel kaçınma ve kombo yapmak **Savaş İdraki** ve **Qi Sıkıştırması** kazandırır.
     - **Simya Hapları & İlaç Banyoları:** Nadir bitkilerden damıtılan haplar dantianı besler, ancak **Hap Toksisitesi (İlaç Kirliliği)** biriktirir! Peş peşe 10 hap içersen verim düşer ve bedenini arındırman gerekir.
     - **Darboğazlar (Bottleneck — Her 9. Seviye ve Her Ana Alem):** `9. seviye` dolduğunda sadece "Atılım" tuşuna basmak yetmez; gerçek bir **Kavrayış Şartı** (ör. bir teknikte ustalaşmak, bir harabeyi keşfetmek, belirli bir zihin dinginliğine ulaşmak veya bir rakiple gerçek ölüm-kalım sınavı yaşamak) gerekir!

### 1.3. "7 Dünya" Neden Oyunu Parçaladı ve Neden Tek 100× Dev Dünya Çok Daha İyidir?
Mevcut 7 dünya sistemi 7 ayrı küçük adayı menüden seçmeye dönüştürdü; aralarında yolculuk, keşif, coğrafi süreklilik ve sınır çatışması hissini yok etti:
- **Bölünmüş Dünya Hissi:** D2'ye ışınlanınca D1'deki krallıklar, klanlar ve tanıdığın NPC'ler tamamen yok oluyordu.
- **Keşif Hissi Yoktu:** Harita 10 saniyede bir uçtan diğer uca koşulabiliyordu.
- **Yeni Yaklaşım — TEK DEVASA DÜNYA (100× Alan):**
  - 7 dünya tamamen kaldırılır.
  - Bunun yerine **tüm krallıkların, tarikatların, düşük Qi'li ölümlü ovalarının, orta Qi'li kıtaların, yüksek Qi'li Kadim Sıradağların, Büyük Okyanusların, 360° Buz Duvarının ve Buz Ötesi Yasak Toprakların** tek bir kesintisiz haritada yaşadığı **100 kat büyük tek bir BM Haritası Düz Dünya** inşa edilir!
  - Düşük ruhsal enerjili yerden yüksek enerjili diyara gitmek bir menü tıklaması değil; **nehirleri aşmak, dağ geçitlerinden geçmek, kervanlara katılmak, denizde gemi/kılıçla yol almak ve Buz Duvarına doğru yürümek** anlamına gelir!

### 1.4. Enerji Harcamayan Saldırılar & Basit Dövüş Saçmalığı
- Şu an ok atmak, uçan kılıç fırlatmak ve gökten yıldırım indirmek **sıfır enerji** harcıyor. Oyuncu sadece en güçlü tekniklere rastgele basıyor.
- Düşmanlar saldırmadan önce hiçbir görsel sinyal vermiyor; sadece yanına gelip periyodik hasar yazıyor. Bu bir aksiyon dövüşü değil, sayı çarpışmasıdır.
- **Çözüm:**
  - **Yetişim Qi'si (İlerleme)** ile **Ruhsal Enerji / Savaş Qi'si (MP)** ayrılır.
  - Her menzilli silah atışı, her uçan kılıç yönlendirmesi, her teknik ve her ruhsal kalkan **Ruhsal Enerji** harcar.
  - Yakın dövüş komboları, doğru zamanlanmış **Blok / Parry** ve **Mükemmel Kaçınma** enerji yeniler ve ekranda parlayan **Kombinasyon Zincirleri** açar!

### 1.5. Menü Karmaşası ve Diğer Mantık Hataları (Saçmalık Listesi)
1. **Saçmalık #1 — Üst Çubukta 8 Sıkışık İkon:** Mobil yatay ekranda parmaklar yanlış butona basıyor; çanta altta, dünya üstte, kayıt başka yerde. → **Çözüm:** Tek temiz `☰ MENÜ` çekmecesi + sol sekmeli, sağ 2 sütunlu kart arayüzü.
2. **Saçmalık #2 — Ana Karakterin Kimsesiz ve Köksüz Olması:** Oyuncu boş bir taşın üstünde tek başına doğuyor; ne ailesi, ne klanı, ne geçmişi var. → **Çözüm:** Ana karakter **Gölge Söğüt Klanı**'nın genç bir üyesi olarak kendi köyünde/klan konağında, ağabeyi, klan yaşlısı, rakip gençler ve komşu köylülerle birlikte doğar!
3. **Saçmalık #3 — Konuşulamayan, Tepkisiz NPC'ler:** Dünyadaki insanlar sadece yürüyen can barlarından ibaret. → **Çözüm:** Her NPC'nin adı, yaşı, klanı, mesleği, ruh hali, seninle ilişki puanı (`-100` ile `+100`) ve hafızası olur. Konuşabilir, ticaret yapabilir, hediye verebilir, ders alabilir, düello teklif edebilir, yoldaş olarak yanına alabilir veya klanından yardım isteyebilirsin!
4. **Saçmalık #4 — Gece/Gündüzün Tüm Haritada Aynı Anda Değişmesi:** Düz dünyada güneş bir kıtanın üstündeyken karşı kıta karanlık olmalıdır. → **Çözüm:** Gerçek yerel ışık konisi (Spotlight Sun) ve güneşin ulaşmadığı her yerde karanlık gece + meşale/fener/aura aydınlatması!
5. **Saçmalık #5 — Kıtalar Arasında Yüzerken veya Suda Yürürken Mantık Kopukluğu:** Ölümlü bir insan okyanusta yürüyemez! → **Çözüm:** Nehir geçişleri için taş köprüler ve sığ geçitler; okyanus geçişleri için **Limanlar ve Kervan/Tarikat Gemileri** (veya yüksek alemde **Uçan Kılıçla Uçuş**)!
6. **Saçmalık #6 — Canavarların Merkez Sunağa Kadar Gelip Ölümlü Köylüleri Umursamaması:** Canavarların ekolojisi olmalı: kurtlar ormanda sürü halinde gezer, gece daha saldırgan olur; ateş yaratıkları volkanda yaşar; köy muhafızları sınır devriyesi atar.

---

## BÖLÜM 2: Tek Dev Dünya Mimarisi (100× Alan — BM Haritası & Chunk Akış Motoru)

### 2.1. Matematiksel Ölçek: 100 Kat Büyük Alan Ne Demektir?
Mevcut haritanın yarıçapı `R_eski = 1.850 px` (çap `3.700 px`, alan `π × 1850² ≈ 10.75 milyon px²`) idi.
Alanı **tam 100 kat** büyütmek için yarıçapı **10 kat** büyütürüz:

- **Yeni Dünya Yarıçapı (`WORLD_RADIUS`):** `18.500 px` (Çap: **`37.000 px × 37.000 px`**)
- **Toplam Alan:** `π × 18.500² ≈ 1.075 Milyar px²` (**Tam 100× alan!**)
- **Buz Duvarı İç Sınırı (`ICE_WALL_INNER`):** `17.200 px`
- **Buz Duvarı Dış Sınırı (`ICE_WALL_OUTER`):** `18.200 px` (`1.000 px` kalınlığında devasa buzul sur!)
- **Buz Ötesi Yasak Topraklar (`BEYOND_ICE_OUTER`):** `18.200 px → 21.500 px` (Yüksek alem kaşiflerinin buz duvarını aşıp ulaşabildiği kadim kalıntılar, donmuş tanrı kemikleri ve Gök Kubbe sınırı!)
- **Gök Kubbe / Dünya Bariyeri (`FIRMAMENT_RADIUS`):** `21.800 px`

**Yolculuk Süresi Hissi:**
- Ölümlü yürüyüş hızında (`110 px/sn`) bir kıtanın ucundan diğer ucuna yürümek gerçek zamanlı **2–3 dakika**, dünyanın bir ucundan diğer ucuna (Buz Duvarı'na) yürümek **~5 dakika** sürer.
- At/Binek, nehir teknesi, liman gemisi veya yüksek alemde **Uçan Kılıç Sürüşü (`450–900 px/sn`)** ile kıtalararası yolculuk hem keyifli hem anlamlı hale gelir.

### 2.2. Mobil 60 FPS ve Düşük RAM İçin Chunk Streaming & LOD Mimarisi
`37.000 × 37.000 px` büyüklüğünde bir dünya asla tek bir dev Canvas'a çizilemez (aksi halde telefonda RAM patlar). Bunun yerine modern 2D açık dünya oyunlarının (Terraria / RimWorld / Starsector) kullandığı **Deterministik Chunk Akış Motoru** kurulur:

```mermaid
flowchart LR
  A["Dünya Koordinatı (x, y)"] --> B["Chunk Koordinatı (cx, cy)\n512x512 px Bloklar"]
  B --> C{"Aktif Pencere\n(Kamera ± 2 Chunk)"}
  C -->|Yüklü Değilse| D["Deterministik Seed Üretici\n(Biyom, Yükseklik, Nehir, Ağaç, Kaya)"]
  D --> E["Chunk Önbelleği (LRU Max 36 Chunk)"]
  C -->|Yüklüyse| E
  E --> F["Spatial Hash Grid\n(Çarpışma & AI Sorguları O(1))"]
  E --> G["LOD Çizici\nZoom >= 0.45: Piksel Detay\nZoom < 0.45: Kıta/Biyom Haritası"]
```

1. **Chunk Boyutu (`512 × 512 px`):** Dünya yaklaşık `74 × 74` chunk'a bölünür; ancak aynı anda bellekte yalnızca oyuncunun etrafındaki **`5 × 5` (25 chunk)** canlı tutulur. Toplam bellek kullanımı `~12 MB`'ın altında kalır!
2. **Deterministik Prosedürel Coğrafya (`worldSeed`):** Her `(x, y)` noktası için saf matematiksel fonksiyonlar:
   - `getElevation(x, y)` → Okyanus (`< 0`), Kıyı (`0–0.08`), Ova (`0.08–0.45`), Tepe (`0.45–0.70`), Sıradağ (`> 0.70`).
   - `getRiverFactor(x, y)` → Dağ zirvelerinden denize akan deterministik nehir kolları (ridge-noise + spline).
   - `getTemperature(x, y, season)` → Merkeze ve o anki Güneş Dönencesi'ne uzaklık + yükseklik.
   - `getQiDensity(x, y)` → Kıtaların ruhsal damar haritası (Ölümlü ovalarda `×0.6–1.0`, Dağ tarikatlarında `×2.5–6.0`, Kutup Sütunu ve Buz Ötesi harabelerde `×12–40`!).
3. **3 Katmanlı LOD (Level of Detail) Çizimi:**
   - **Yakın Kamera (`zoom: 0.75 – 1.25`):** Tüm piksel karakterler, ağaç yaprakları, dalgalanan nehirler, köy evleri, fener ışıkları, çim detayları.
   - **Bölgesel Kamera (`zoom: 0.25 – 0.74`):** Kıtalar, nehir ağları, dağ silsileleri, şehir/tarikat simgeleri, kervan yolları, hareketli ordu/klan bayrakları.
   - **Dünya Haritası / Gezinme Kamerası (`zoom: 0.025 – 0.24`):** BM haritasının tamamı tek ekranda! 360° Buz Duvarı, tüm kıtalar, üzerinde dönen Güneş & Ay yörüngesi, canlı gündüz aydınlık konisi ve karşı taraftaki karanlık gece bölgesi!
4. **Soyutlanmış Arka Plan Simülasyonu (Off-Screen Simulation):**
   - Oyuncudan uzak chunk'lardaki NPC'ler, kervanlar ve ordular piksel piksel fizik çalıştırmaz; bunun yerine **makro simülasyon** (saniyede 1 kez pozisyon, kervan ticareti, köy savaşı ve tarikat mürit seçimi) güncellenir. Oyuncu o chunk'a yaklaştığında o anki gerçek konumlarında canlı olarak sahneye inerler!

---

## BÖLÜM 3: Gelişmiş Düz Dünya Gök Mekaniği — Güneş, Ay, Spiral Yörünge, Karanlık & Mevsimler

Kullanıcının özellikle araştırıp uygulamamızı istediği **BM Haritası (Polar Azimuthal Equidistant / Gleason Projeksiyonu)** gelişmiş düz dünya modeli, oyun mekaniği açısından muazzam bir görsel ve stratejik derinlik sunar.

### 3.1. Haritanın Geometrisi (Kutup Merkezli Dairesel Disk)
- **Merkez `(0, 0)` — Kuzey Kutbu / Kadim Dünya Ekseni:** Tüm pusulaların gösterdiği manyetik ve ruhsal merkez. Üzerinde yıldız kubbesinin dönme ekseni (**Kutup Yıldızı / Dao Ekseni**) sabit durur.
- **Eş Merkezli Enlem Çemberleri:**
  1. **Kuzey Kutup Çemberi (`r = 0 – 2.800 px`):** Sürekli soğuk, kadim buz dağları ve yüksek ruhsal enerji.
  2. **İç Dönence — Yengeç Çemberi (`r = 5.400 px`):** Güneşin Yaz gündönümünde izlediği en dar yörünge.
  3. **Ekvator Çemberi (`r = 8.600 px`):** İlkbahar ve Sonbahar ekinokslarında Güneşin izlediği orta çember.
  4. **Dış Dönence — Oğlak Çemberi (`r = 12.200 px`):** Güneşin Kış gündönümünde (Dış Kıtaların yazında) izlediği en geniş yörünge.
  5. **Güney Buz Denizi & 360° Buz Duvarı (`r = 16.000 – 18.200 px`):** Tüm okyanusu çevreleyen devasa buz kalkanı.

### 3.2. Güneş ve Ay'ın Spiral Yörünge Matematiği
Güneş ve Ay, diskin üzerinde belirli bir yükseklikte (`H_sun`) saat yönünde (doğudan batıya) döner.

- **Günlük Açı (`θ_sun`):**
  $$\theta_{\text{sun}}(t) = 2\pi \cdot \text{günİlerlemesi}$$
  Bir oyun günü boyunca Güneş diskin etrafında `360°` tam tur atar.
- **Mevsimsel Spiral Yarıçap (`R_sun`):**
  Yıl boyunca (`360` oyun günü = `4` mevsim × `90` gün, veya özelleştirilebilir `4 × 30 = 120` gün):
  $$R_{\text{sun}}(\text{yılGünü}) = R_{\text{ekvator}} - A_{\text{dönence}} \cdot \cos\left(2\pi \cdot \frac{\text{yılGünü} - \text{yazZirvesi}}{120}\right)$$
  Burada `R_ekvator = 8.800 px`, `A_dönence = 3.400 px`:
  - **İç Yaz (Yengeç Dönencesi):** `R_sun = 5.400 px` → İç kıtalar (Kuzey/Merkez) uzun gündüz, sıcak yaz, hızlı bitki büyümesi yaşar; Dış kıtalar (Güney/Buz Duvarına yakın) soğuk kış ve uzun gece yaşar!
  - **Ekinoks (İlkbahar / Sonbahar):** `R_sun = 8.800 px` → İç ve dış kıtalar dengeli gündüz-gece (12 saat / 12 saat) yaşar.
  - **Dış Yaz / İç Kış (Oğlak Dönencesi):** `R_sun = 12.200 px` → İç kıtalar karla kaplanır, nehirlerin üstü donar, geceler uzar; Dış kıtalar ise ılımanlaşır ve deniz yolları açılır!
- **Ay'ın Yörüngesi (`θ_moon`, `R_moon`):**
  - Ay, Güneşten biraz daha yavaş döner (her gün ~`12°` geri kalır) ve **30 günlük Ay Evreleri** (Yeni Ay, Hilal, Dolunay) oluşturur!
  - **Dolunay Geceleri:** Yin (Ay) Qi'si `%+40` artar; Su/Buz/Gölge köklü yetiştiriciler hızlı gelişir, ancak **Gece İblisleri ve Kurt Sürüleri** çok daha saldırgan olur!
  - **Güneş & Ay Tutulması (Nadir Dünya Olayı):** Yılda bir kez yörüngeler kesiştiğinde tüm kıtada kısa süreli **Kanlı Tutulma** yaşanır; gizli harabe kapıları sadece tutulma sırasında açılır!

### 3.3. Gerçek Yerel Işık Konisi (Spotlight) ve Tam Karanlık Gece Sistemi
Kullanıcının *"güneş ışığının ulaşmadığı yer karanlık olsun"* isteği birebir, fiziksel ışık düşümüyle uygulanır:

1. **Işık Şiddeti Formülü (`getSunlightAt(x, y)`):**
   Her noktanın o anki Güneş koordinatına `(sunX, sunY)` uzaklığı `d = hypot(x - sunX, y - sunY)` hesaplanır:
   - `d < 6.800 px` → **Tam Gündüz (`light = 1.0`)**: Sıcak güneş ışığı, net gölgeler.
   - `6.800 px ≤ d ≤ 11.200 px` → **Şafak / Alacakaranlık Kuşağı (`light: 1.0 → 0.08`)**: Gökyüzü turuncu-kızıl-mor tonlarına geçer, gölgeler uzar!
   - `d > 11.200 px` → **Gerçek Karanlık Gece (`light = 0.05 – 0.12`)**: Güneş ışığı bu bölgeye ulaşmaz!
     - Ay o bölgenin üstündeyse hafif gümüşi **Ay Işığı (`+0.12`)** düşer; Ay da uzaktaysa **Zifiri Yıldızlı Gece** olur!
2. **Karanlıkta Dinamik Işık Kaynakları (Light Mask Layer):**
   - Ekran üzerine karanlık katmanı çizilirken (`destination-out` veya `lighter` ışık maskesi ile) şu kaynaklar karanlığı deler:
     - **Oyuncunun Meşalesi / Feneri** (özel ekipman slotu veya yakın ateş)
     - **Yetiştiricilerin Ruhsal Auraları** (yüksek alemlerde veya meditasyonda kendi ışığını yayar!)
     - **Şehir Fenerleri, Köy Kamp Ateşleri, Tarikat Kandilleri, Lav Akıntıları ve Qi Damarları**
     - **Savaş Efektleri:** Yıldırım çaktığında, ateş tekniği atıldığında veya kılıç dalgası uçtuğunda o an etrafı gerçek zamanlı aydınlatır!
3. **Gece ve Mevsimin Oynanışa Etkisi:**
   - Geceleyin ölümlü köylüler evlerine çekilir, dükkanlar kapanır, meşaleli muhafızlar devriye gezer.
   - Gece görüşü olmayan düşük seviyeli düşmanlar seni daha geç fark eder (**gizlilik / pusu taktiği!**).
   - Kış mevsiminde kar yağan bölgelerde hareket hızı hafifçe düşer ama **Buz/Su Qi yoğunluğu** artar; bazı dağ geçitleri karla kapanabilir!


---

## BÖLÜM 4: Coğrafya, 6 Büyük Kıta, Sıradağlar, Nehirler, 12 Biyom ve Yerleşim Ağları

7 ayrı harita iptal edildiği için, tek bir 100× büyük diskte **düşük ruhsal enerjili ölümlü başlangıç topraklarından, en yüksek ölümsüz zirvelere kadar doğal bir coğrafi akış** kurulur.

### 4.1. Diskin 6 Büyük Kıtası ve Enerji Kuşakları

| Kıta Adı | Konum (Açı / Yarıçap) | Qi Yoğunluğu | Ortalama Tehlike | Hakim Güçler & Coğrafya |
| :--- | :--- | :---: | :---: | :--- |
| **1. Merkez Kutup Adası (Dao Ekseni)** | `r: 0 – 2.200 px` | `×8.0 – ×18.0` | `Sv.180 – 360` | Donmuş kadim kutup sütunu, 6 ay süren kutup gündüzü/gecesi, Gök Gözlem Tarikatı, kadim mühürlü harabe. |
| **2. Yeşim Vadi Kıtası (Başlangıç)** | Güneybatı (`r: 5.000 – 11.500 px`, `θ: 110°–195°`) | `×0.8 – ×2.2` | `Sv.1 – 72` | **Ana karakterin klanı (Gölge Söğüt Klanı)**, verimli nehir ovaları, bambu ormanları, 2 Ölümlü Krallık (Demir Taht & Altın Başak), küçük sınır tarikatları. |
| **3. Gök Sıradağları Kıtası** | Doğu (`r: 4.800 – 12.000 px`, `θ: -45° – +55°`) | `×2.5 – ×6.5` | `Sv.37 – 160` | Bulutlara değen dik sıradağlar, dar vadi geçitleri, büyük kılıç tarikatları (Bulut Kılıç, Yeşim Lotus), dağ şelaleleri, ruh taşı damarları. |
| **4. Kızıl Çöl ve Volkan Kıtası** | Güneydoğu (`r: 7.500 – 14.500 px`, `θ: 55°–115°`) | `×3.5 – ×9.0` | `Sv.73 – 220` | Kavurucu kum denizleri, yeraltı vaha şehirleri, aktif lav nehirleri, Simya & Dövme mezhepleri (Kızıl Ocak), ateş ruhu madenleri. |
| **5. Karanlık Bataklık ve Kadim Orman** | Kuzeybatı (`r: 5.200 – 12.800 px`, `θ: 195°–285°`) | `×2.0 – ×7.5` | `Sv.45 – 190` | Sisli dev ağaçlar, zehirli bataklıklar, şifalı nadir otlar, gizli suikastçı/gölge klanları, vahşi canavar sürüleri. |
| **6. 360° Buz Duvarı & Buz Ötesi Topraklar** | En Dış Çevre (`r: 17.200 – 21.500 px`) | `×15.0 – ×45.0` | `Sv.250 – 468` | 1.000 px kalınlığında dev buz suru, geçit kaleleri, duvarın ardındaki unutulmuş Ölümsüz Enkazı, yıldız kalıntıları ve Yüce Dao Tapınağı. |

### 4.2. 12 Özgün Biyom ve Oynanış Etkileri
Her biyom sadece farklı zemin rengi değil; kendine özgü bitki örtüsü, hava durumu, kaynak, yaratık ekolojisi ve savaş etkisi taşır:

1. **Verimli Ölümlü Ovaları:** Çiftlikler, buğday tarlaları, taş yollar, köyler, kervanlar. Düşük Qi (`×0.8`), başlangıç için güvenli.
2. **Bambu Koruları:** Rüzgarla sallanan uzun bambular, gizlenme alanları, Ruhsal Tilkiler ve Rüzgar Kılıç ustalarının antrenman yerleri.
3. **Kadim Çam Ormanları:** Sık gölgelik, geceleyin çok karanlıklaşır; kurt sürüleri, yabani şifalı otlar ve oduncu kampları.
4. **Nehir Vadileri ve Deltalar:** Dağlardan doğup okyanusa dökülen 8 büyük nehir. Kıyılarda balıkçı köyleri, su değirmenleri, taş köprüler ve **Su/Tahta ruhsal otları**.
5. **Büyük Ruh Okyanusu:** Kıtaları ayıran derin denizler. Ölümlüler yüzemez; **Liman Şehirlerinden** kalkan gemilerle veya yüksek alemde **Uçan Kılıç** ile geçilir. Denizde dev su yaratıkları ve batık hazineler bulunur.
6. **Sıradağlar ve Yüksek Geçitler:** Dar kanyonlar (stratejik klan kaleleri burada kurulur), rüzgar fırtınaları, yüksek Qi yoğunluğu (`×3–6`), kaya madenleri.
7. **Sarı Kum Çölü:** Gündüzleri güneş altındayken aşırı sıcak (dayanıklılık hızla düşer), geceleri dondurucu soğuk! Vahalar hayati mola noktalarıdır.
8. **Volkanik Lav Ovaları:** Ateş/Metal köklü yetiştiriciler için cennet (`×4 Ateş Qi`), zemin çatlaklarından lav buharı çıkar, ateş taşları ve demir cevheri boldur.
9. **Zehirli Sis Bataklığı:** Görüş mesafesi daralır; zehir direnci veya panzehir hapı olmadan uzun kalmak canı yavaşça azaltır ama en nadir **Ömür Otları** burada yetişir.
10. **Kutup Tundrası (Merkez):** Sürekli kar, donmuş göller, Kutup Işıkları (Aurora) — geceleri gökyüzü yeşil-mor parlar ve **İdrak (kavrayış) kazanımını `%+30` artırır**.
11. **360° Buz Duvarı (Antarktika Setti):** Aşılması için tırmanma geçidi, özel buz kırıcı teknik veya uçuş gereken dev buzul seti. Üzerinde devriye gezen kadim buz nöbetçileri vardır.
12. **Buz Ötesi Yasak Enkaz:** Dünyanın en eski uygarlıklarının yıkıntıları, kırık ölümsüz silahlar, gök kubbenin kenarı ve son hikaye sırları.

### 4.3. Yerleşim Yerleri Hiyerarşisi (Köyden İmparatorluk Başkentine)
Dünya boş bir arazi değil; **40+ yaşayan yerleşim yeri** birbirine taş yollar ve deniz rotalarıyla bağlıdır:
- **Köyler (18+ adet):** 15–30 ölümlü köylü, muhtar, köy demircisi, şifacı, tahıl ambarı, ahşap çit. Haydut veya canavar saldırısına uğrayabilir; oyuncu savunursa itibar ve erzak kazanır.
- **Klan Konakları (10+ adet):** Küçük ve orta ölçekli yetiştirici ailelerinin (ana karakterin **Gölge Söğüt Klanı** gibi) surlu yerleşkeleri: Atalar Salonu, Antrenman Avlusu, Kütüphane Köşkü, Simya Odası, Klan Hazinesi.
- **Ölümlü Krallık Şehirleri (6 adet):** Yüksek taş surlar, garnizon, pazar meydanı, han/lokanta (dedikodu ve görev alma yeri), tüccar loncası, vergi dairesi ve saray.
- **Büyük Tarikat Dağ Merkezleri (6 adet):** Bulutların üzerindeki merdivenli kapılar, koruma formasyonları, Yıldırım Sütunları, dış/iç mürit yurtları, Arena Meydanı ve Görev Tahtası.
- **Liman Kasabaları (5 adet):** Kıtalararası gemi seferleri, deniz ticareti ve **Sarı Hazine Cenneti** simsarları.

---

## BÖLÜM 5: Alem Baskısı Olmadan Organik Güç, Hasar, Savunma ve Ağırbaşlı Yavaş Yetişim Matematiği

> **ALTIN KURAL:** Oyunda **ASLA** yapay "Alem Baskısı" veya "BAĞIŞIK (0 hasar)" kuralı olmayacak! Her şey gerçek, şeffaf ve organik stat formüllerinden çıkacak.

### 5.1. Yeni Organik Stat Sistemi (Her Karakter, NPC ve Yaratık İçin Aynı Formül)
Her canlının (oyuncu, NPC, yaratık, boss) şu 7 temel istatistiği bulunur:
1. **Can (`HP`):** Hayatta kalma havuzu.
2. **Ruhsal Enerji (`MP` — Savaş Qi'si):** Teknik, menzilli silah ve kalkan için harcanan taktik enerji.
3. **Saldırı (`ATK`):** Temel darbe gücü.
4. **Fiziksel Savunma (`DEF`):** Kılıç, ok, mızrak ve fiziksel darbelere karşı zırh/beden sertliği.
5. **Ruhsal Direnç (`RES`):** Element, yıldırım, ateş ve ruhsal tekniklere karşı direnç.
6. **Denge / Duruş (`POISE`):** Sersemlemeye (STUN) karşı direnç.
7. **Çeviklik (`AGI`):** Hareket hızı, saldırı hızı ve kaçınma aralığı.

### 5.2. Seviye Ölçekleme Eğrisi (Sv.1 → Sv.468)
Global seviye `L = realm × 36 + tier × 9 + level` (`1` ile `468` arası) olsun.
Önceki sürümdeki tek atma hatasını tamamen yok eden **pürüzsüz üstel-polinom eğri**:

- **Temel Can (`HP`):**
  $$\text{HP}(L) = \text{round}\left(100 \cdot 1.078^{L - 1} + 22 \cdot (L - 1)\right)$$
- **Temel Saldırı (`ATK`):**
  $$\text{ATK}(L) = \text{round}\left(10 \cdot 1.062^{L - 1} + 2.2 \cdot (L - 1)\right)$$
- **Fiziksel Savunma (`DEF`) & Ruhsal Direnç (`RES`):**
  $$\text{DEF}(L) = \text{round}\left(8 \cdot 1.060^{L - 1} + 2.5 \cdot (L - 1)\right)$$
- **Savaş Ruhsal Enerjisi (`MP`):**
  $$\text{MP}(L) = \text{round}\left(40 + 6 \cdot (L - 1) + 12 \cdot \text{realm}^2\right)$$

### 5.3. Gerçek Zırhlı Hasar Formülü (Alem Baskısı Yok, Tek Atma Yok!)
Bir saldırının verdiği gerçek hasar, hem fiziksel hem ruhsal saldırılarda standart RPG azaltma eğrisinden geçer:

$$\text{HamHasar} = \text{ATK}_{\text{saldıran}} \cdot \text{SilahÇarpanı} \cdot \text{KomboVeyaTeknikÇarpanı}$$

$$\text{AzaltmaOranı} = \frac{100}{100 + \text{Savunma}_{\text{hedef}} \cdot (1 - \text{ZırhDelme})}$$

$$\text{NetHasar} = \max\left(1, \text{round}\left(\text{HamHasar} \cdot \text{AzaltmaOranı} \cdot \text{KritikÇarpanı}\right)\right)$$

**Kritik Denge Kontrolü (Tablo ile İspat — Neden Sv.1 artık Sv.10'a tek atamaz?):**

| Karşılaşma | Saldıran ATK | Hedef HP | Hedef DEF | Normal Vuruş Net Hasarı | Öldürmek İçin Gereken Vuruş | Sonuç / His |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| **Sv.1 → Sv.1** | `10` | `100` | `8` | `~9` | `10–11 vuruş` (komboyla `6–7`) | Dengeli, keyifli, taktiksel dövüş! |
| **Sv.1 → Sv.10** | `10` | `495` | `44` | `~7` | `~70 vuruş` (kombo/parry ile `~35`) | **Tek atmak İMKANSIZ!** Ama usta oyuncu kaçınarak ve zayıf nokta kombosuyla zorlanarak yenebilir! |
| **Sv.10 → Sv.1** | `47` | `100` | `8` | `~43` | `2–3 vuruş` | Sv.10 gerçekten tehlikelidir; dikkatsiz Sv.1 hemen ölür! |
| **Sv.1 → Sv.37 (Alem 2)** | `10` | `2.280` | `163` | `~4` | `~570 vuruş` | Yapay "BAĞIŞIK" yok; ama organik can/zırh yüzünden Sv.1'in şansı neredeyse yoktur. |
| **Sv.37 → Sv.37** | `165` | `2.280` | `163` | `~63` | `~36 vuruş` (teknik+komboyla `12–15`) | Uzun, destansı yetiştirici düellosu! |

> **Görüldüğü gibi:** Hiçbir yapay "Alem Baskısı" kodu yazmadan, sadece gerçekçi `HP / ATK / DEF` eğrisiyle tüm mantıksızlıklar kökünden çözülür! Ayrıca **kritik çarpanı `1.35×`**, **kombo son vuruş çarpanı `1.30×`** ile sınırlanır ki sayılar patlamasın.

### 5.4. Ağırbaşlı ve Anlamlı Yavaş Yetişim Sistemi (Seviye Atlama Artık Kolay Değil!)
Kullanıcının *"seviye atlama da çok kolay, bu kadar kolay seviye atlamasın"* kuralı için:

1. **Gereken Qi Eğrisi (Ağır ve Sabır İsteyen):**
   - `Sv.1 → Sv.2`: `180 Qi` (düşük Qi'li köyde saf meditasyonla `~60–75 saniye` — yani birkaç oyun günü!).
   - `Sv.5 → Sv.6`: `620 Qi`.
   - `Sv.9 → Sv.10 (Kademe II Geçişi)`: `1.850 Qi` + **Darboğaz Şartı**.
   - `Sv.36 → Sv.37 (Alem 2 — Qi Yoğunlaştırma)`: `28.000 Qi` + **Ana Alem Darboğazı + Gök Sınavı**.
2. **Dantian Doygunluğu (Günlük Meditasyon Limiti):**
   - Bir karakter bir oyun gününde saf meditasyonla belirli bir miktardan fazla Qi çekerse **Zihin Yorgunluğu** başlar (`Verim %100 → %35`).
   - Bu seni **dünyayı gezmeye, klan görevleri yapmaya, şifalı ot/maden aramaya, yüksek Qi'li dağ damarları bulmaya ve dövüş pratiği yapmaya** teşvik eder!
3. **Hap Toksisitesi (İlaç Kirliliği — `0% – 100%`):**
   - Her Qi Hapı anında yüksek Qi verir ama `+%22 Toksisite` ekler.
   - Toksisite `%70`'i geçerse hapların etkisi yarıya düşer ve atılım başarı şansı azalır; zamanla, nehir/şelale altında arınarak veya **Arınma Çayı / Meditasyon** ile temizlenir.
4. **Gerçek 9. Seviye Darboğazları (Bottleneck):**
   - Her kademenin 9. seviyesinde (`Sv.9, Sv.18, Sv.27, Sv.36...`) Qi `%100` dolduğunda kilitli bir **Kavrayış Görevi** açılır (örneğin: *"Kendi klanındaki bir kıdemliyle düello yap"*, *"Bir Qi Damarı üzerinde gece yarısı medite et"*, *"Kılıç tekniğini Sv.3'e çıkar"* veya *"Temel İksiri ile darboğazı zorla"*).
   - Başarısız atılım denemesi karakteri yaralar (**Qi Sapması — geçici HP düşüşü**), başarılı atılım ise gerçek bir zafer ve kalıcı güç artışı hissettirir!

---

## BÖLÜM 6: Savaş Ruhsal Enerjisi (MP), Taktiksel Aksiyon Dövüşü, Telgraflar & Ekranda Kombinasyon Zincirleri

### 6.1. İki Ayrı Havuz: Yetişim Qi'si vs. Savaş Ruhsal Enerjisi (MP)
- **Yetişim Qi'si (Yeşil/Turkuaz Bar):** Seviye atlama ilerlemendir. Teknik kullanınca **azalmaz**.
- **Savaş Ruhsal Enerjisi — MP (Mavi/Mor Bar):** Savaşta harcanan gerçek taktik enerjidir!
  - **Yakın Kılıç / Mızrak Normal Vuruşu:** `0 MP` harcar, düşmana isabet ettikçe **`+4` ile `+7 MP` kazandırır!**
  - **Ruhsal Yay (Ok Atışı):** Her ok **`-6 MP`** (şarjlı 3'lü ok **`-18 MP`**).
  - **Uçan Kılıç:** Her kılıç fırlatma **`-10 MP`** (bumerang dönüşte isabet ederse `+3 MP` geri döner).
  - **Yıldırım Asası Küresi:** Her atış **`-12 MP`**.
  - **Aktif Teknikler (`T1 / T2 / T3`):** Gücüne göre **`-15` ile `-45 MP`** harcar.
  - **Blok / Parry (Tam Zamanında Savunma):** Düşman darbesini bloklayıp **`+15 MP` kazanır** ve düşmanı sersemletir!
  - **MP Biterse Ne Olur?** Menzilli ruhsal silahın ve tekniklerin geçici olarak kilitlenir (`⚡ Enerji Yetersiz!`). Oyuncu taktik değiştirmek zorunda kalır: ya **yakın dövüşe girip komboyla enerji çeker**, ya **geri çekilip 2–3 saniye nefes toplar**, ya da **Enerji Hapı** kullanır!

### 6.2. Düşman Saldırı Telgrafları, Blok/Parry ve Duruş Kırma (Poise Break)
Artık hiçbir düşman "yanına değince anında hasar" vermez. Her düşmanın 3 aşamalı saldırı döngüsü vardır:
1. **Hazırlık / Telgraf (`0.40 – 0.65 sn`):** Düşman silahını/pençesini geriye çeker ve yerde **kırmızı (normal darbe) veya sarı (parry yapılabilir güçlü darbe)** saldırı alanı çizer!
2. **Hamle (`0.15 sn`):** Saldırı gerçekleşir.
   - Oyuncu bu anda **`💨 ATIL`** yaparsa → **Mükemmel Kaçınma (`0.3 sn Slow-Mo`, `+12 MP`, Karşı Darbe açık)**!
   - Oyuncu bu anda **`🛡️ SAVUN / PARRY`** yaparsa → Darbe tamamen engellenir, kıvılcım patlar, düşmanın **Duruşu (Poise) kırılır → `1.5 sn SERSEMLEME (STUN)`**!
3. **Toparlanma (`0.45 sn`):** Düşman açık verir — kombo zinciri için altın fırsat!

### 6.3. Ekranda Canlı Çıkan Kombinasyon (Combo) ve Element Zincirleri
Kullanıcının *"ekranda kombinasyonlar falan çıksın"* isteği için, savaş sırasında ekranın sağ üst/orta kenarında dinamik **Kombo & Zincir Paneli** yer alır:
- Vuruş yaptıkça canlı sayaç (`🔥 6x KOMBO · B-RANK → A-RANK → S-RANK → DAO-RANK`) büyür ve her rank saldırı hızı / MP kazanımı bonusu verir.
- Bir hamle yaptığında, o an devam ettirebileceğin **bir sonraki kombo tuşu ekranda parlar** (ör. `SALDIR ×2` yaptıysan ekranda `👉 [🦘 ZIPLA] → GÖK YARAN!` ipucu yanar!).

**12 Ana Kombinasyon ve Element Zinciri:**
1. **`Saldır → Saldır → Saldır`:** *Üçlü Kılıç Dansı* (3. vuruş düşmanı geri iter, `+8 MP`).
2. **`Saldır ×2 → Zıpla → Saldır`:** **`☄️ GÖK YARAN ÇAKILMA`** (havadan yere inip şok dalgası açar, zırhın `%30`'unu deler).
3. **`Savun (Parry) → Saldır`:** **`⚡ ANİ KARŞI KESİK`** (sersemlemiş düşmana garantili kritik + yüksek MP yenileme).
4. **`Mükemmel Kaçınma → T1`:** **`🌀 GÖLGE YANKISI`** (tekniğin MP maliyeti yarıya düşer ve çift dalga çıkar).
5. **`Atıl → Saldır`:** **`💨 DELİCİ HAMLE`** (düşmanın arkasına geçip sırtından kritik vurur).
6. **`Zıpla → Yay (Ok)`:** **`🦅 GÖK OKÇUSU`** (havada kısa süre asılı kalıp aşağıya 3'lü ok yağdırır).
7. **`Uçan Kılıç → Atıl → Saldır`:** **`🗡️ ÇİFT KISKAÇ`** (sen önden vururken geri dönen uçan kılıç düşmanı arkadan deler!).
8. **`Ateş Tekniği + Rüzgar/Kılıç Tekniği`:** **`🔥 ALEVLİ KASIRGA`** (alan ateşi büyür ve 4 sn yanma hasarı verir).
9. **`Su/Buz Tekniği + Yıldırım Tekniği`:** **`🌩️ İLETKEN ŞİMŞEK`** (ıslak/donmuş düşmanlara yıldırım `+45%` fazla vurur ve yakındakilere sıçrar!).
10. **`Toprak (Fay) + Ateş Tekniği`:** **`🌋 MAGMA YARIĞI`** (açılan fay hattından lav fışkırır).
11. **`Gölge/Buz + Kılıç Tekniği`:** **`❄️ KIRILMA KESİĞİ`** (yavaşlamış düşmanın zırhını geçici `%40` kırar).
12. **`S-RANK (15+ Kombo) + T3`:** **`✨ DAO ZİRVESİ BİTİRİCİ`** (ekran kısa süre kararır, imza animasyonla devasa bitirici teknik patlar!).

### 6.4. Yenilenmiş, Birbirinden Tamamen Farklı 15 Ruhsal Teknik
Düz tek tip mermiler yerine 5 okulda (Kılıç, Element, Beden, Formasyon, Gölge) her biri farklı mekaniğe sahip 15 teknik:
- **Gölge Adım Kesiği** (düşmanın arkasına ışınlanıp keser), **Dönen Kılıç Çemberi** (yerde 5 sn dönen kılıç alanı), **Gökten Kılıç Yağmuru** (seçilen alana 12 kılıç düşer), **Alev Ejderhası** (kıvrılarak ilerleyen ejderha dalgası), **Yıldırım Zinciri** (hedeften hedefe elektrik atlar), **Buz Kapanı** (düşmanı 2 sn dondurur), **Yeri & Denizi Yar** (dev fay hattı / deniz yarılması), **Demir Beden Mührü** (3 sn yüksek zırh + duruş kırılmazlığı), **Rüzgar Adımı** (çift atılma + iz bırakma), **Kan Özü Yenileme** (MP harcayıp HP yeniler), **Sekiz Trigram Kalkanı** (gelen ilk mermiyi geri yansıtır!), **Yıldız Çekimi** (etraftaki düşmanları ortaya çeker — kombo başlangıcı!).


---

## BÖLÜM 7: Ana Karakterin Kökeni, Kendi Klanı ve Derin Sosyal Etkileşim Sistemi

Kullanıcının *"hikayeli bir dünya inşa et, ana karakterin bir klanı olsun, üye olsun, diğerleriyle her şeyle etkileşime girebilsin"* isteği, oyuna ruhunu ve duygusal bağını kazandıracak en önemli katmandır.

### 7.1. Ana Karakterin Kökeni: Gölge Söğüt Klanı (Yeşim Vadi Sınır Konağı)
Oyuncu artık boş bir alanda tek başına doğmaz. Oyun, Yeşim Vadi Kıtası'nın güney nehir kıyısında yer alan, bir zamanlar parlak ama artık güçten düşmüş küçük bir sınır klanı olan **Gölge Söğüt Klanı (Söğütlü Konak)** içinde başlar:
- **Ana Karakter (Sen — Genç Klan Üyesi, 16 Yaş, Sv.1):** Kırık/zayıf ruhsal kökle doğduğun için klan içinde küçümsenen ama keskin iradeye sahip genç bir klan üyesisin.
- **Klan Konağındaki Canlı Yapılar:**
  - **Atalar Salonu:** Klan Lideri (Amcan / Büyük Yaşlı *Han Demir*) oturur; klan görevleri, rütbe terfileri ve diplomasi kararları burada alınır.
  - **Antrenman Avlusu:** Klan eğitmeni (*Usta Lin*) ve diğer genç klan üyeleri her sabah kılıç talimi yapar — onlarla **Dostane Düello** yapıp savaş tecrübesi kazanabilirsin!
  - **Kütüphane Köşkü:** Klanın sakladığı 1. ve 2. kademe temel kılıç ve nefes teknikleri (klan katkınla açılır).
  - **Simya & Demirci Avlusu:** Klan demircisi (*Usta Kaya*) ve şifacısı (*Şifacı Mei*) sana otlardan hap damıtmayı ve silahını bilemeyi öğretir.
  - **Klan Kapısı & Nöbet Kulesi:** Geceleyin meşaleler yanar, klan muhafızları sınır devriyesi atar.

### 7.2. Klan İçi Rolün ve Gelişim Basamakları
Ana karakter doğuştan **Gölge Söğüt Klanı Üyesi**dir; ama kaderi tamamen senin seçimlerine bağlıdır:
1. **Klanda Yükselme:** Klan görevlerini yap (köyü kurtlardan koru, şifalı ot topla, rakip klanın sınır baskınını püskürt, vergi kervanına eşlik et) → **Genç Üye → Koruyucu → İç Konsey Üyesi → Klan Varisi → Klan Lideri** ol!
2. **Büyük Tarikatlara Gönderilme / Seçilme:** Her 2 yılda bir Yeşim Vadi'ye gelen büyük tarikat elçilerinin (ör. *Bulut Kılıç Tarikatı*) **Mürit Seçme Sınavı**na girip hem klanının onurunu koruyabilir hem de büyük tarikata **Dış Mürit** olarak girebilirsin!
3. **Klandan Ayrılma veya Gezgin (Bağımsız) Olma:** İstersen klanından ayrılıp tek başına gezgin bir kılıç ustası olabilir, başka bir klana/tarikata sığınabilir veya yeterince güçlenince **kendi tarikatını/şehrini kurabilirsin**!

### 7.3. "Her Şeyle ve Herkesle Etkileşim" Sistemi (8 Etkileşim Çarkı)
Dünyadaki herhangi bir insanın (klan üyesi, köylü, tüccar, muhafız, gezgin yetiştirici, tarikat yaşlısı, krallık askeri) yanına yaklaştığında ekranda tek dokunuşla açılan **Etkileşim Menüsü** çıkar:

| Etkileşim | Ne Yapar? |
| :--- | :--- |
| **💬 Konuş / Dedikodu Sor** | Karakterin kişiliğine, mevsime, klan durumuna ve senin Hayat # (Regresyon) sayına göre dinamik konuşma; yakındaki gizli hazineler, canavar yuvaları veya yaklaşan savaşlar hakkında ipucu verir! |
| **🎁 Hediye Ver** | Çantandan ruhsal ot, hap, taş veya silah hediye edersin → **İlişki Puanı (`-100 .. +100`)** yükselir. |
| **⚖️ Takas / Ticaret Yap** | Sadece tüccarlarla değil, **her gezgin NPC ile** üstündeki otları, haritaları veya silahları pazarlık ederek takas edebilirsin! |
| **⚔️ Dostane Düello / Eğitim İste** | İlişkin `+20` üzerindeyse senden güçlü bir ustadan **Ders / Teknik Eğitimi** veya dostane düello (ölümsüz pratik) isteyebilirsin — gerçek dövüş tecrübesi ve teknik ustalığı verir! |
| **🤝 Yoldaş Olarak Çağır** | İlişkin `+50` üzerindeyse (veya aynı klandansanız) o NPC'yi **yanına yoldaş (parti üyesi)** olarak alabilirsin; seninle birlikte yolculuk eder, savaşır ve sırtını kollar! |
| **📜 Görev / Yardım Sor** | Kişisel sorunlarını dinleyip (kayıp kardeş, haydut baskını, nadir bitki) mini görev alırsın. |
| **🕵️ İncele (Stat & Hafıza)** | Karakterin seviyesini, silahını, klanını, sana karşı hislerini (*Dost / Rakip / Hayran / Düşman*) ve bildiği teknikleri görürsün. |
| **🗡️ Meydan Oku / Saldır / Soy** | Ölümüne düello ilan edebilir veya saldırabilirsin — ancak dikkat: bir klanın üyesini öldürürsen o klan sana **Kan Davası (Aranıyor)** açar ve yüksek seviyeli yaşlıları peşine düşer! |

### 7.4. İtibar, İlişki Hafızası ve Regresyon Etkisi
- Her önemli NPC'nin **kişisel hafızası** vardır: Onu bir kurt sürüsünden kurtardıysan seni ömür boyu dost olarak hatırlar ve indirim/yardım verir; ona ihanet ettiysen düşman olur.
- **Regresyon (Zaman Döngüsü) Farkı:** Öldüğünde zaman başa sarıldığında NPC'ler seni tanımaz (ilişkiler sıfırlanır) **ANCAK** senin **"Geçmiş Hayat Bilgisi"** açılır! Örneğin 1. hayatta klanına ihanet eden kişinin kim olduğunu öğrendiysen, 2. hayatta o daha ihanet etmeden onunla yüzleşebilir ve özel **Regresör Diyalog Seçeneklerini** kullanabilirsin!

---

## BÖLÜM 8: Yaşayan Dünya Simülasyonu — Ölümlü Krallıklar, Tarikatlar, Ekonomi ve Savaşlar

Dünya sadece senin etrafında dönmez; sen uyurken, medite ederken veya başka bir kıtadayken tüm 100× harita **Bannerlord tarzı canlı simülasyonla** nefes almaya devam eder:

### 8.1. Ölümlü Krallıklar ve Sınır Savaşları
- Yeşim Vadi, Demir Bozkır ve Kızıl Çöl'de yer alan **Ölümlü Krallıklar** (Demir Taht Krallığı, Altın Başak İmparatorluğu, Kül Hanedanı) kendi köylerinden vergi toplar, piyade/okçu/süvari orduları kurar ve sınır kaleleri için **gerçek ölümlü savaşları** yaparlar.
- Ölümlü askerler düşüktür (`Sv.1–Sv.15`) ama yüzlercesi bir arada formasyon kurarak savaşır; bir yetiştirici bu savaşa paralı asker veya klan müttefiki olarak katılıp savaşın kaderini değiştirebilir!
- **Savaş Sonuçları:** Bir köy yağmalanırsa o bölgede gıda ve ot fiyatları fırlar, köylüler komşu şehre göç eder, yollarda haydutlar çoğalır!

### 8.2. Yetiştirme Tarikatları ve Periyodik Mürit Seçmeleri
- Büyük tarikatlar (Bulut Kılıç, Kızıl Ocak, Yeşim Lotus, Kara Yıldırım, Gök Gözlem) ölümlü krallıkları koruma altına alır; karşılığında her 2 yılda bir krallık şehirlerinde **Ruhsal Kök Ölçüm Taşı** kurup genç ölümlüler arasından yetenekli çocukları **Dış Mürit** olarak toplarlar.
- Oyuncu bu töreni canlı izleyebilir, törene katılabilir veya kendi kurduğu/yönettiği klan adına yetenekli gençleri kendisi toplayabilir!
- Tarikatlar arası **Kaynak Savaşı:** Bir Qi Damarı veya kadim maden keşfedildiğinde komşu tarikatlar oraya mürit ve yaşlı gönderip bölgeyi ele geçirmeye çalışır; kazanan tarikat oraya **Koruma Formasyonu ve Yıldırım Sütunu** diker.

### 8.3. Canlı Kervan Ekonomisi ve Sarı Hazine Cenneti
- Şehirler ve limanlar arasında gerçek harita yollarından ilerleyen **Kervanlar** vardır:
  - Orman bölgesinde ucuz olan Ruhsal Ot, Çöl şehrinde 3 kat pahalıya satılır!
  - Volkanik kıtada ucuz olan Ateş Cevheri, Kılıç Tarikatı şehrinde çok değerlidir!
- Oyuncu ister kervanlara **koruma (eskort)** olarak katılıp para kazanabilir, ister kendisi kıtalar arası ticaret yapabilir, ister **Sarı Hazine Cenneti** (yüksek alemde açılan ruhsal pazar ağı) üzerinden dünyanın öbür ucundaki nadir hazinelere açık artırmayla teklif verebilir.

---

## BÖLÜM 9: Regresyon Hikaye Dünyası — 7 Büyük Perde ve Karakter Arkları

*A Regressor's Tale of Cultivation* romanının o unutulmaz hissini — yani *"zayıf ve sıradan birinin defalarca ölerek, acı çekerek, zamanı geri sarıp sevdiklerini kurtararak yavaşça göklere yükselmesi"* duygusunu — oyunun kalbine yerleştiriyoruz.

### 9.1. Ana Karakterin Çekirdek Kadrosu (Önemli Hikaye NPC'leri)
1. **Ağabeyin — *Han Rüzgar* (Gölge Söğüt Klanı, Sv.8):** Seni her zaman koruyan, sıcakkanlı ama 1. hayatta klan baskınında seni kurtarmak için kendini feda eden ağabeyin! Onu 2. hayatta kurtarmak ilk büyük duygusal hedefin.
2. **Klan Büyük Yaşlısı — *Han Demir* (Sv.38):** Sert ama adil; klanın ayakta kalması için ölümlü krallığa ağır vergi ödemek zorunda.
3. **Kıdemli Rakip — *Sui Kara* (Sv.12):** Klan içindeki hırslı genç; 1. hayatta gizlice rakip *Kızıl Ocak* tarikatıyla anlaşıp klan kapısını içeriden açan hain!
4. **Gezgin Kılıç Ustası — *Yaşlı Sis* (Gizli Üstat, Sv.145):** Köy hanında sarhoş gibi oturan ama aslında kadim bir kılıç mirasını taşıyan gizemli akıl hocası. Ona saygı ve sabır gösterirsen gerçek kılıç niyetinin sırlarını öğretir.
5. **Tarikat Dehası — *Leydi Yeşim* (Bulut Kılıç Tarikatı, Sv.42):** Soğuk ama onurlu; mürit seçmelerinde senin imkansız görünen gelişimini ilk fark eden kişi.

### 9.2. 7 Büyük Hikaye Perdesi (Ana Senaryo Akışı)
- **Perde 1 — Söğütlü Konak'ın Son Baharı (`Sv.1–Sv.12`):** Klanında günlük hayat, ilk Qi nefesi, köy çevresinde kurt avı, ağabeyinle talim, ilk ruhsal silahını seçme ve yaklaşan fırtınanın fısıltıları.
- **Perde 2 — Kızıl Gece & İlk Regresyon (`Sv.10–Sv.18`):** 1. yılın kışında rakip klan ve hain *Sui Kara* yüzünden Gölge Söğüt Konağı baskına uğrar. İlk hayatta neredeyse kesin olarak düşersin — tam ölürken göğsündeki **Kadim Zaman Mührü** uyanır ve zamanı 1. günün baharına geri sarar! (*Artık kim hain, baskın ne zaman olacak ve gizli kaçış tüneli nerede biliyorsun!*)
- **Perde 3 — Kaderi Değiştirmek (`Sv.15–Sv.36`):** Regresyon bilginle haini önceden açığa çıkarabilir, ağabeyini kurtarabilir, klanı güçlendirip baskını püskürtebilir ve Yeşim Vadi'de adını duyurabilirsin!
- **Perde 4 — Büyük Tarikat Seçmeleri ve Kıta Yolculuğu (`Sv.37–Sv.108`):** İlk **Gök Sınavı**nı aşıp Qi Yoğunlaştırma'ya geçtikten sonra nehirleri ve denizleri aşıp Gök Sıradağları'ndaki büyük tarikatlara veya Kızıl Çöl simya şehirlerine ulaşırsın.
- **Perde 5 — Kıtalararası Savaş ve Kutup Sırrı (`Sv.109–Sv.216`):** Ölümlü imparatorluklar ve büyük tarikatlar arasındaki dev kaynak savaşı patlak verir. Merkez Kutup Adası'ndaki **Dao Ekseni**nde dünyanın neden düz bir disk olduğu ve Güneş/Ay yörüngesinin kadim bir formasyon olduğu ortaya çıkar!
- **Perde 6 — 360° Buz Duvarı Seferi (`Sv.217–Sv.360`):** Kendi tarikatını/ittifakını kurup Güney Buz Denizi'ni aşar, 1.000 px kalınlığındaki **Buz Duvarı**ndaki kadim geçidi zorlarsın.
- **Perde 7 — Buz Ötesi ve Gök Kubbe Gerçeği (`Sv.361–Sv.468`):** Buz Duvarı'nın ardındaki unutulmuş Ölümsüz Enkazı'nda Regresyon Mührü'nün gerçek sahibini ve bu düz dünyayı çevreleyen Gök Kubbe'nin ardındaki yıldız denizinin kapısını keşfedersin!


---

## BÖLÜM 10: Mobil Öncelikli Yeni Arayüz (UX/UI) ve Kontrol Tasarımı

Kullanıcının *"menüler çok kötü, kullanışsız"* eleştirisini kökten çözmek için tüm arayüz **dar telefon yatay ekranına (`844×390` ve `640×360`)** göre sıfırdan, parmak ergonomisiyle tasarlanır.

### 10.1. Temiz ve Ferah Oyun İçi HUD (Ekranda Sadece Gerekli Olanlar!)
Üst çubuktaki 8 küçük kalabalık buton kaldırılır; ekranda sadece 3 temiz alan kalır:

1. **Sol Üst — Kompakt Karakter Kartı (`195px`):**
   - `Sv.1 · Gölge Söğüt` + `Hayat #1`
   - **3 İnce, Net Çubuk:**
     - **Kırmızı (`HP`):** Can
     - **Mavi (`MP`):** Savaş Ruhsal Enerjisi (silah/teknik enerjisi!)
     - **Yeşil (`QI`):** Yetişim İlerlemesi (doluysa yanıp söner → Atılım hazır!)
2. **Üst Orta — Takvim, Güneş/Gece İkonu & Bölge Adı:**
   - `☀️ Y1 İlkbahar G12 · Söğütlü Konak` + `⏸` / `1×–20×`
   - Güneşin o anki konumu (Gündüz / Şafak / Gece / Dolunay) tek ikonla görünür.
3. **Sağ Üst — Sadece 3 Temiz Buton + Mini Pusula:**
   - **`☰ MENÜ`** (Tüm sekmeleri tek çatıda toplayan ana oyun menüsü!)
   - **`🗺 HARİTA`** (100× BM Düz Dünya haritası + Serbest Gezinme Kamerası)
   - **`🛠 ADMIN`** (Gelişmiş Sandbox / Hile Stüdyosu)
4. **Sağ Orta — Dinamik Kombo & Zincir Paneli (Sadece Savaşta Görünür):**
   - `🔥 7x KOMBO · A-RANK`
   - Altında parlayan canlı sonraki adım önerisi: `👉 [🦘 ZIPLA] → GÖK YARAN!`
5. **Alt Kontroller (Ergonomik Başparmak Yerleşimi):**
   - **Sol Alt:** Sanal Joystick + üstünde küçük **`🧘 MEDİTE`** ve **`💬 ETKİLEŞ`** (yakında NPC/sandık/kapı varsa otomatik parlar!).
   - **Sağ Alt (Yarım Daire / Aksiyon RPG Dizilimi):**
     - En büyük ana buton (sağ alt köşe): **`⚔️ SALDIR`** (basılı tut = şarjlı darbe)
     - Etrafında yarım daire: **`🛡️ SAVUN/PARRY`**, **`💨 ATIL`**, **`🦘 ZIPLA`**
     - Üst yayda 3 aktif teknik slotu: **`T1`**, **`T2`**, **`T3`** (her birinin üstünde MP maliyeti ve bekleme süresi yazar!) + küçük **`⇄` Hızlı Silah Değiştir** butonu!

### 10.2. Tek Ana Menü (`☰ MENÜ`) — Sol Sekme Çubuğu + Sağ 2 Sütunlu Kartlar
Dar yatay telefon ekranında uzun ince listeler yerine modern mobil RPG düzeni:
- **Sol Sütun (`125px` sabit dikey sekmeler):**
  1. `👤 Karakter & Stat` (HP/MP/ATK/DEF/RES, Ruhsal Kök, Toksisite, Dantian Doygunluğu, Atılım & Darboğaz)
  2. `⚔️ Silahlar & Çanta` (6+ Ruhsal Silah, Dövme seviyesi, İksirler, Malzemeler)
  3. `📜 Teknikler & Dao` (15 Teknik Ağacı + Kombo Rehberi + Dao Derleyicisi)
  4. `⛩️ Klanım & İlişkiler` (Gölge Söğüt Klanı / Tarikat rütben, görevler, tanıdığın NPC'ler ve ilişki puanları!)
  5. `📖 Hikaye & Görevler` (7 Perdelik Ana Senaryo + Yan Görevler + Regresyon Günlüğü)
  6. `⚖️ Ticaret & Simya` (Yakındaki Tüccar, Sarı Hazine Cenneti, Simya Ocağı & Dövme)
  7. `💾 Kayıt & Ayarlar` (Şimdi Kaydet, Son Kaydı Yükle, Kod Kopyala/Yapıştır, Ses, Tam Ekran, 2 Kademeli Sıfırlama, Regresyon)
- **Sağ Sütun (Geniş alan — 2 Sütunlu Büyük Dokunmatik Kartlar):** Her kartta net ikon, 2 satır açıklama, maliyet ve tek dokunuşla aksiyon butonu! Sıfır taşma, minimum kaydırma!

---

## BÖLÜM 11: Gelişmiş Yaratıcı / Admin Sandbox Modu (Test & Simülasyon Stüdyosu)

Kullanıcının *"hile yapıp deneyebildiğimiz admin modunu da geliştir"* isteğine göre `🛠 ADMIN` artık basit bir hile listesi değil, **tam teşekküllü bir Oyun İçi Geliştirici & Test Stüdyosu** olacak:

1. **⚡ Güç, Stat & Denge Sekmesi:**
   - 13 Ana Alem / 4 Kademe / 9 Seviye anında geçiş + özel **Seviye Sürgüsü (`Sv.1 → Sv.468`)**.
   - **Hasar & Denge Test Kuklası Çağır:** Yanına istediğin seviyede (`Sv.1`, `Sv.10`, `Sv.50`, `Sv.100`) ölümsüz bir **DPS Test Kuklası** koy; vurduğunda gerçek `Ham Hasar / Zırh Azaltma / Net Hasar / DPS` tablosunu canlı gör!
   - Tanrı Modu, Sonsuz MP (Savaş Enerjisi), Sonsuz Yetişim Qi, Tek Vuruş, Toksisite Sıfırla, Tüm Teknikleri & Silahları Aç.
2. **🌍 Dünya, Güneş, Karanlık & Mevsim Kontrolü:**
   - **Güneş Açısı Sürgüsü (`0° – 360°`):** Güneşi elinle çevirip ışık konisinin ve karanlığın kıtalar üzerinde nasıl kaydığını canlı izle!
   - **Mevsim & Dönence Seçici:** `İç Yaz (Yengeç)` / `Ekinoks` / `Dış Yaz (Oğlak)` / `Dolunay` / `Kanlı Tutulma` anında tetikle!
   - **100× Harita Hızlı Işınlanma:** 6 Kıtaya, Merkez Kutup Sütununa, 360° Buz Duvarına, Buz Ötesi Enkaza veya herhangi bir şehre/klana tek tıkla ışınlan!
3. **👥 Klan, NPC & Savaş Stüdyosu:**
   - İstediğin türde NPC, yoldaş, haydut grubu, kervan, tarikat yaşlısı veya **Alem Bossu** çağır.
   - İki krallık veya iki tarikat arasında anında **Savaş İlan Et / Barış Yap**, **Mürit Seçme Töreni Başlat** veya **Gök Sınavı Tetikle**!
   - Herhangi bir NPC'nin üzerine tıklayıp **İlişkisini `+100` (Dost) veya `-100` (Düşman)** yap, seviyesini değiştir!
4. **📊 Teknik & Performans Monitörü:**
   - Aktif FPS, yüklü Chunk sayısı (`X / 25`), sahnedeki canlı varlık sayısı, çarpışma/saldırı telgraf kutuları (`Hitbox / Telegraph Debug`), serbest kamera hızı (`1× – 10×`).

---

## BÖLÜM 12: Teknik Mimari, Modüler Dosya Planı ve Adım Adım Uygulama Yol Haritası

Tüm bu devasa dönüşümü oyunu hiç bozmadan, her aşamada tarayıcıda (`1280×720` + `390×844` zorunlu yatay) test edip GitHub Pages'e güvenle yayınlayarak **6 net alt fazda (Faz 6A → 6F)** hayata geçireceğiz:

### 12.1. Yeni Modüler Klasör Yapısı
```text
kadim-dongu/
├── data/
│   ├── realms.json          # 468 aşama + organik HP/ATK/DEF/RES/MP eğri parametreleri
│   ├── biomes.json          # 12 biyom, 6 kıta, nehirler, dağlar ve Qi yoğunluğu haritası
│   ├── settlements.json     # 40+ köy, klan konağı, şehir, liman ve tarikat yerleşkesi
│   ├── weapons.json         # MP maliyetli/kazançlı ruhsal silahlar
│   ├── techniques.json      # 15 özgün teknik + 12 kombo/element zinciri tanımı
│   ├── characters.json      # Gölge Söğüt Klanı + ana hikaye NPC'leri ve diyalog ağaçları
│   └── story_acts.json      # 7 perdelik Regresyon hikaye akışı
└── src/
    ├── world_gen.js         # 100× BM Düz Dünya deterministik yükseklik/nehir/biyom/chunk üretici
    ├── astronomy.js         # Gelişmiş düz dünya spiral Güneş/Ay yörüngesi, ışık konisi & mevsimler
    ├── combat.js            # Organik zırhlı hasar (alem baskısı YOK!), MP havuzu, telgraf, parry & 12 kombo
    ├── social.js            # NPC etkileşim çarkı, ilişki hafızası, yoldaş AI & klan yönetimi
    ├── simulation.js        # Arka plan krallık savaşları, kervanlar, tarikat mürit seçmeleri
    ├── renderer.js          # 3-LOD chunk çizici + gerçek karanlık ışık maskesi + efektler
    ├── ui_menu.js           # Yeni temiz sol-sekmeli, sağ 2-sütunlu mobil Ana Menü
    └── ui_admin.js          # Gelişmiş Admin Sandbox & DPS Test Stüdyosu
```

### 12.2. Adım Adım Uygulama Sırası (Faz 6A → 6F)

| Alt Faz | Kapsam | Doğrulama Hedefi |
| :--- | :--- | :--- |
| **Faz 6A — Organik Denge & Yavaş Yetişim** | Yapay alem baskısını tamamen kaldırma; yeni `HP/ATK/DEF/RES` ve zırh azaltma formülleri; `Sv.1 vs Sv.10` tek atma hatasının kesin çözümü; yavaş yetişim + Dantian doygunluğu + 9. seviye darboğazı + Hap toksisitesi. | DPS kuklasında `Sv.1 → Sv.10` net hasar `~7`, öldürme `~35–70` vuruş; `Sv.10 → Sv.1` `2–3` vuruş. |
| **Faz 6B — Enerjili Taktik Dövüş & Kombo HUD** | Ayrı `MP` (Savaş Ruhsal Enerjisi) havuzu; silahların enerji maliyeti/kazancı; düşman saldırı telgrafları; **`🛡️ SAVUN/PARRY`** ve Sersemletme; ekranda canlı **Kombo & 12 Kombinasyon Zinciri**; 15 özgün teknik. | Enerji bitince teknik kilitlenir, yakın kombo/parry MP doldurur, ekranda `☄️ GÖK YARAN` / `🌩️ İLETKEN ŞİMŞEK` komboları patlar. |
| **Faz 6C — 100× Tek Dev BM Düz Dünya & Karanlık/Mevsim** | 7 dünyayı kaldırıp tek `37.000×37.000 px` (100× alan) chunk akışlı dünya kurma; 6 kıta, 12 biyom, nehirler, dağlar, 360° Buz Duvarı; **Spiral Güneş/Ay yörüngesi**, **gerçek karanlık gece + meşale/aura ışık maskesi** ve bölgesel mevsimler. | `🗺 HARİTA` tam görünümde 100× BM diski, dönen ışık konisi ve karanlık karşı taraf 60 FPS görünür. |
| **Faz 6D — Yeni Mobil Menü & Gelişmiş Admin Stüdyosu** | Üst çubuğu 3 butona (`☰ MENÜ`, `🗺 HARİTA`, `🛠 ADMIN`) sadeleştirme; sol sekmeli + sağ 2 sütunlu kartlı yeni Ana Menü; gelişmiş Admin Stüdyosu (Güneş sürgüsü, DPS kuklası, hızlı kıta ışınlanma, NPC düzenleyici). | `390×844` yatay telefonda sıfır taşma, tek dokunuşla her menüye rahat erişim. |
| **Faz 6E — Ana Karakter Klanı & Herkesle Etkileşim** | **Gölge Söğüt Klanı** başlangıç yerleşkesi (Atalar Salonu, Avlu, Demirci, Kütüphane); 8'li **NPC Etkileşim Çarkı** (Konuş, Hediye, Takas, Eğitim/Düello, Yoldaş Al, Görev, İncele, Meydan Oku); ilişki hafızası ve kan davası. | Oyuncu ağabeyiyle talim yapabilir, köylüyle konuşup görev alabilir, yoldaş alıp birlikte savaşabilir. |
| **Faz 6F — 7 Perdelik Regresyon Hikayesi & Yaşayan Dünya** | 7 perdelik ana senaryo (Kızıl Gece baskını & Regresyon uyanışı → Kaderi değiştirme → Kutup & Buz Duvarı sırrı); arka plan kervanları, ölümlü krallık savaşları ve tarikat mürit seçmeleri. | 1. Hayat baskını → Regresyon → 2. Hayatta haini önceden durdurup kaderi değiştirme akışı uçtan uca çalışır. |

---

> **Onay & Başlangıç:** Bu ana plan hem doküman olarak kaydedildi hem de uygularken her alt fazda (`6A → 6F`) tek tek kontrol edebileceğimiz somut kurallara bağlandı. Onayladığında hemen **Faz 6A (Organik Denge, Yavaş Yetişim ve Sv.1/Sv.10 Hasar Düzeltmesi) + Faz 6B (MP Enerjisi, Parry, Telgraflar & Ekranda Kombinasyonlar)** ile uygulamaya başlayabiliriz!

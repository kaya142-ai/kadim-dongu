# Kadim Döngü — Regresörün Yetiştirme Yolu

*A Regressor's Tale of Cultivation*, *Reverend Insanity* ve *Apotheosis* romanlarından esinlenen; **mobil öncelikli, zorunlu yatay 2D piksel yetiştirme (xianxia / cultivation) RPG sandbox** oyunu.

## Canlı Oyna
- **Canlı Oyun Linki (GitHub Pages):** https://kaya142-ai.github.io/kadim-dongu/
- **GitHub Deposu:** https://github.com/kaya142-ai/kadim-dongu
- **Depo Boyutu:** Kaynak kodlar + veriler ~`200 KB` (`.git` geçmişi dahil toplam ~`1.2 MB` — telefonda anında açılır).

> **Telefonda Tam Ekran Yatay Oynama (PWA İpucu):**
> Android Chrome'da canlı linki aç → sağ üst **⋮** menüsü → **"Ana ekrana ekle"** seç. Ana ekrandan açıldığında tarayıcı çubuğu olmadan tam ekran yatay oyun gibi çalışır. Dikey tutsan bile oyun otomatik 90° yatay döner.

---

## Tamamlanan Özellikler (Faz 1 – Faz 5)

### Faz 1 — Çekirdek Yetişim & Piksel Motoru
- **13 Ana Alem × 4 Kademe (I–IV) × 9 Seviye = 468 Aşama** ([data/realms.json](data/realms.json))
- **Ruhsal Kökler** (Tahta, Ateş, Su, Toprak, Metal, Yıldırım, Boşluk vb. + 6 kalite kademesi)
- **4 Kademeli Ruh Taşı Ekonomisi** (`D` Düşük · `O` Orta · `Y` Yüksek · `İ` İlahi)
- **24×32 Detaylı Piksel Karakterler** (alemle büyüyen aura, lotus, rün halkası, uçan kılıçlar)
- **Regresyon Döngüsü & Kalıcı Kayıt (`localStorage`)** + **Yaratıcı / Admin Modu (`🛠 ADMIN`)**

### Faz 2 — Çevik Dövüş & Dünya Mekanikleri
- Baş üstünde net sürekli seviye göstergesi (**`Sv.1`–`Sv.468`**)
- **Z-Ekseni Zıplama (`🦘 ZIPLA`) & Meteor Çakılması**, 3'lü kombo, basılı tutarak şarjlı kılıç dalgası, Mükemmel Kaçınma
- **Yeri Yar** (fay hattı) ve **Denizi Yar** (suların ikiye ayrılıp batık ruhsal hazine çıkması)
- Klan koruma formasyonları & **Gök Yıldırımı Sütunları**

### Faz 3 — 7 Düz Dünya, Aktif Teknikler & Canlı Klanlar
- **Sağ Altta Aktif Teknik Hotbar (`T1 / T2 / T3`)** + **`📜 TEKNİK`** (Teknik Ağacı + yazılım mantığıyla çalışan **Dao Derleyicisi**)
- **10× Büyük BM Haritası Düz Dünya:** 360° Buz Duvarı Setti, Büyük Ruh Denizi, 5 kıta ve gelişmiş **dairesel Güneş & Ay yörüngesi**
- **7 Aşamalı Dünya** (*Ölümlü Vadi Diyarı* `×1 Qi` → *Yüce Dao Diyarı* `×450 Qi`) + **`👁 GEZİN`** haritada serbest kamera modu
- **Bannerlord Tarzı Takvim** (`Yıl / Mevsim / Gün`, `⏸`, `1× / 4× / 20×`) + Ölümlü Krallıklar, Tarikat hiyerarşisi ve periyodik **Mürit Seçmeleri**

### Faz 4 — Otomatik Nişan & 8 Ruhsal Silah
- **Akıllı Otomatik & Manuel Hedef Kilidi:** Saldırı ve teknikler düşmana kilitlenir (dost/tarafsız tarikatlara yanlışlıkla kilitlenmez); ekranda düşmana tıklayarak hedef seçebilirsin
- **8 Ruhsal Silah** ([data/weapons.json](data/weapons.json)): Demir Ruh Kılıcı, **Ruhsal Av Yayı (oklar)**, **Yeşim Uçan Kılıç (bumerang)**, Ejder Mızrağı, Gök Yıldırım Asası, On Bin Kılıç Dizisi, **Boşluk Yaran Mızrak**, **Yüce Dao Yıldırım Asası**
- **Adil Stat Tabanlı Savaş:** Alem Uçurumu/Bağışıklık engeli kaldırıldı; her düşmana yeteneğin ve ekipmanınla hasar verebilir, telegraphed saldırılardan atılarak kaçınabilirsin

### Faz 5 — Tarikatlar, Sarı Hazine Cenneti, Gök Sınavı, Bosslar & Regresyon Hikayesi
- **⛩️ Tarikat Katılımı, Rütbeler & Müttefikler:** Tarikata katılma, Dış Mürit → Tarikat Lideri rütbeleri, kendi tarikatının dost müritleri/sütunları, tarikat görevleri ve arena turnuvası
- **🏛️ Sarı Hazine Cenneti + ⚗️ Simya & Dövme:** 7 dünya arası günlük güncellenen pazar, tüccardan ~%40 daha ucuz simya üretimi ve sahip olunan tüm silahları dövme ocağı
- **⚡ Gök Sınavı (Tribulation) & 🐉 Alem Bossları:** Büyük alem geçişlerinde kaçınmalı yıldırım sınavı, telegraphed alan saldırılı Alem Bossları ve üst Boss Can Çubuğu
- **📖 Regresyon Hikaye Modu (8 Bölüm):** Dinamik NPC diyalogları (Hayat #2+ regresyonda değişen tepkiler), HUD görev takibi ve tek tıkla ödül alma

### Faz 6 (Master Plan v2) — Organik Savaş, 100× BM Düz Dünya, Yeni Mobil HUD, Klan & 7 Perdelik Hikaye
- **Faz 6A–6B — Organik Savaş & MP/Parry/Kombo:** Yapay alem baskısı yok; saf `HP / ATK / DEF` zırh azaltma (`100 / (100 + DEF)`), yavaş ve anlamlı yetişim, ayrı **Savaş MP** havuzu, **`🛡️ SAVUN` Mükemmel Parry** (`0` hasar, `+18 MP`, `1.65 sn` sersemletme, Ani Karşı Kesik) ve canlı **Kombo HUD** (`D → DAO` rütbesi, Element Zinciri, Gök Okçusu, Gök Yaran).
- **Faz 6C — 100× Tek Dev BM Düz Dünya & Gerçek Gece Karanlığı:** `37.000 × 37.000 px` tek dev disk, **6 kıta**, **6 nehir** (lav nehri dahil), **6 sıradağ**, **360° Buz Duvarı + Yasak Topraklar**, 60 FPS `512×512` chunk dekor akışı, Yengeç–Oğlak dönenceleri arası spiral **Güneş & Ay yörüngesi** ve güneş ışığı ulaşmayan yerde **gerçek gece karanlığı + aura/meşale aydınlatması**.
- **Faz 6D — 3 Butonlu Mobil HUD & Admin Stüdyosu:** Sadeleştirilmiş **`☰ MENÜ`**, **`🗺 HARİTA`**, **`🛠 ADMIN`** üst barı; 2 sütunlu kart pencereleri; canlı **☀️ Güneş Açısı Kaydırıcısı (`0°–360°`)**, 4 mevsim seçici ve **🎯 Ölümsüz DPS Test Mankeni**.
- **Faz 6E — Tamamen Dokunmatik 8 Seçenekli NPC Etkileşim Paneli & Yoldaşlar:** Gölge Söğüt Konağı'nda **%100 Türkçe** 4 isimli klan karakteri (**Büyük Usta Demirhan, Kıdemli Aybike, Simyacı Bilge Ana, Genç Kardeş Alper**), kalıcı ilişki puanı (`0–100`), 4×2 dokunmatik etkileşim paneli (*Konuş, Hediye, Ticaret, Ölümsüz İdman, Yoldaş Al, Görev, İncele, Meydan Oku*).
- **Faz 6F — 7 Perdelik Regresyon Hikayesi, Kızıl Gece Baskını & Canlı Kervanlar:** Kızıl Ocak baskınını püskürtüp kaderi değiştirme, Hayat #2+ Regresör diyalogları ve kıtalar arası gezen canlı ticaret kervanları.

### Faz 7 & Faz 8 — Klan Binaları, Pet & Binekler, Kadim Harabeler & Doğu Müziği
- **🏛️ Etkileşimli Klan Binaları & Yükseltme (`Sv.1 → Sv.5`):** Avludaki **⚗️ Simya Ocağı** (`+%8 Qi/Sv`), **📜 Teknik Kitaplığı** (`+%10 Teknik Gücü/Sv`) ve **⚡ Klan Koruma Dizisi** (`Sv.2+` avluya otomatik **Yeşim Yıldırım Sütunları** diker!).
- **🐾 5 Ruhsal Pet & 🐎 5 Ruhsal Binek:** Yanında koşan/savaşan/şifa veren ruhsal petler (*Yeşim Tilki, Gök Yılanı, Demir Kaplumbağa, Alev Kaplanı, Gök Ankası*) ve hız/uçuş/gece görüşü veren binekler (*Yeleli Kır At, Yeşim Ruh Geyiği, Gölge Kurt, Uçan Kadim Kılıç, Altın Bulut Ejderhası*).
- **🕳️ 6 Kıtada 6 Kadim Harabe / Zindan:** Dokunup girilebilen muhafızlı kadim mezarlar ve büyük hazine ödülleri.
- **🌦 Dinamik Biyom Hava Durumu & 🎵 Sakin Doğu Müziği:** Biyoma göre kar, yağmur, mor ruhsal sis ve 0 KB prosedürel WebAudio pentatonik arka plan müziği (aç/kapa).
- **Faz 8D — Gerçek Zamanlı Maks 10× Hız, 100 Günlük Yıl & Kavisli Dokunmatik Savaş Paneli:** Alt-adımlı gerçek oyun hızı (`1×/2×/5×/10×`), `4 mevsim × 25 gün = 100 gün/yıl` takvim, sağ alt başparmak kavisli savaş kümesi (canlı MP/CD rozetleri) ve alt orta hızlı çubuk (`MEDİTE · ATILIM % · SİLAH · İKSİR`).

### Faz 9 – Faz 16 (Master Plan v3.0 — Yaşayan Bannerlord + Xianxia Dünyası)
- **Faz 9 — 3 Fazlı Alem Bossları, Kendi Tarikatını Kurma & Bölge Fethi:** Bosslar `%60 HP` (Öfke Faz II) ve `%25 HP` (Kıyamet Faz III + Muhafız çağırma) geçişleri yapar; **Kadim Döngü Tarikatı**'nı kurup İttifak (`+5D/5G`) ve Bölge Fethi (`+25D/5G` haraç) yönetebilirsin.
- **Faz 10 — Gerçekçi Fraktal Kıtalar, Ticaret Yolları & 48 Etkileşimli Yerleşim:** Elips kıtalar yerine 84 köşeli organik körfez/yarımada/ada kıyı şeritleri, kıvrımlı nehirler, sivri sıradağlar, taş yollar ve 6 kıtada **48 canlı yerleşim** (6 Şehir, 12 Kale, 18 Ölümlü Köy, 6 Tarikat, 6 Harabe) + her yerleşime özel dokunmatik panel (`🔮 Ruhsal Kök Taraması`, `🍺 Han & Söylenti`, `⚔️ Arena`, `🛌 Dinlen`).
- **Faz 11 — 64×64 Katmanlı Piksel Sanat Motoru & 13 Alem Kıyafet Evrimi:** [sprites64.js](src/sprites64.js) ile 64×64 gölgeli piksel karakterler, 96×96 Alem Bossları, 13 Alem boyunca evrimleşen cübbeler/zırhlar/taçlar/pelerinler/İlahi Kanatlar ve `🎒 ÇANTA` içinde canlı 64×64 karakter vitrini.
- **Faz 12 — Gerçek Mürit Kadrosu, Vaaz, Özel Çırak, 5 Rol & 4 Butonlu Bölük Komutası:** Köylerden toplanan gençler kalıcı mürit olur; **`📜 Meydan Vaazı`**, **`🌟 Özel Çırak` (2× gelişim)**, 5 rol (`Bölük / Madenci / Simyacı / Nöbetçi / Elçi`) ve ekranda 4 butonlu dokunmatik **Bölük Komuta Çubuğu (`🛡️ KORU · ⚔️ HÜCUM · 📍 TUT · 🏃 ÇEKİL`)**.
- **Faz 13 & Faz 14 — Dinamik Faksiyon Kuruluşu/Yıkılışı, Göç, Akıllı NPC AI & Harita Sefer Grupları:** [living_world.js](src/living_world.js) ile yeni NPC klanları/tarikatları doğar, yıkılanların hayatta kalanları **Mülteci & Sürgün Haydut** olarak haritaya dağılır; 15+ canlı **Sefer Grubu** (Avcılar, Keşif Ekipleri, Elçiler, Kervanlar, Devriyeler, Haydutlar) haritada dolaşıp birbirleriyle çarpışır ve NPC'ler otonom olarak seviye atlar.
- **Faz 15 & Faz 16 — Bannerlord Canlı Ansiklopedisi, Hap Toksisitesi & Regresör Hafızası:** 4 sekmeli **📚 Canlı Dünya Ansiklopedisi** (*Sefer Grupları, Klan & Yıkılanlar, Kişiler & Müritler, 10.000 Yıllık Kadim Tarih*), Hap Toksisitesi dengesi (Meditasyon ve Ot ile arındırma) ve hayatlar arası taşınan **Regresör Hafızası** (keşfedilen 48 yerleşim + efsanevi köklü köyler).
- **Faz 17 — Sefer Grubu Etkileşimleri, 4 Seçenekli Esir Kaderi & Uzaktan Mürit Seferleri:** Haritadaki kervan, mülteci, avcı veya haydut gruplarına dokunarak doğrudan ticaret, mülteci himayesi (ücretsiz üstün köklü mürit), ortak av veya saldırı; yenilen komutan ve liderler için 4 seçenekli **⛓️ Esir Kaderi** (*Serbest Bırak / Fidye İste / İkna Et & Mürit Yap / İnfaz Et*) ve tarikat müritlerini uzaktan kaynak/keşif seferine gönderme.
- **Faz 18 — Kıtalararası Bölgesel Pazar Fiyatları & Bilgisayarsız Android APK Hattı:** 6 kıtaya özel arz-talep fiyatları (*Yeşim Vadi*'de ucuz Ot/Qi Hapı alıp *Kızıl Çöl* veya *Güney Buz Kıyısı*'nda +%55 kârla satma) ve **Capacitor + GitHub Actions** ile bilgisayarsız doğrudan telefona `.apk` derleme hattı.

---

## Bilgisayarsız Android `.apk` İndirme (Play Store Hazırlık)
Bu depo **Capacitor + GitHub Actions** ile hazırdır. Bilgisayar olmadan doğrudan telefonundan `.apk` üretip kurabilirsin:
1. GitHub'da **`Actions`** sekmesine gir → sol listeden **`Android APK Olustur (Play Store Hazirlik)`** iş akışını seç.
2. **`Run workflow`** butonuna bas (yaklaşık 2–3 dakika içinde GitHub sunucuları oyunu zorunlu yatay Android `.apk` olarak derler).
3. İşlem bitince sayfanın altındaki **`Artifacts` → `kadim-dongu-android-apk`** dosyasına dokunup indir ve telefonuna kur!

---

## Klasör Yapısı
```text
kadim-dongu/
├── index.html                        # Zorunlu yatay sahne, kavisli dokunmatik savaş paneli, Bölük Barı & tüm modallar
├── manifest.webmanifest              # Tam ekran yatay PWA bildirimi
├── package.json                      # Capacitor 6 Android derleme bağımlılıkları ve scriptler
├── capacitor.config.json             # Android uygulama kimliği (com.kadimdongu.app) ve WebView ayarları
├── scripts/prepare-web.mjs           # Web dosyalarını Capacitor www/ paketine kopyalayan betik
├── .github/workflows/android-apk.yml # Bilgisayarsız bulut Android APK derleme iş akışı
├── styles/main.css                   # WebView uyumlu kavisli mobil ARPG & Bannerlord arayüz stilleri
├── data/                             # JSON verileri (realms, roots, beasts, items, perks, worlds, techniques, weapons, story)
├── src/                              # Modüler ES6 oyun kaynak kodları
│   ├── main.js                       # Veri yükleme, boyutlandırma, kayıt geri yükleme ve oyun döngüsü
│   ├── state.js                      # Ortak durum, organik statlar, mürit/dinamik klan/hafıza ve localStorage kayıt
│   ├── astronomy.js                  # BM Düz Dünya spiral Güneş/Ay yörüngesi (100 günlük yıl) ve gerçek gece karanlığı
│   ├── audio.js                      # Prosedürel Web Audio SFX + Doğu Pentatonik Ambiyans Müziği
│   ├── settlements.js                # 84 köşeli fraktal kıta kıyıları, kıyı adaları, 48 yerleşim ve taş yol ağı
│   ├── sprites64.js                  # 64×64 & 96×96 katmanlı piksel sanat motoru ve 13 Alem kıyafet/zırh/kanat evrimi
│   ├── living_world.js               # Mürit kadrosu, dinamik klan kuruluşu/yıkılışı, göç, sefer grupları & otonom AI
│   ├── world.js                      # 100× BM Düz Dünya, nehir/dağ, klan binaları, harabeler, bosslar ve fetih muharebesi
│   ├── systems.js                    # 10× alt-adımlı simülasyon, parry/kombo, 3 fazlı boss, bölük AI ve toksisite
│   ├── renderer.js                   # 64×64/96×96 Canvas çizici (fraktal kıtalar, yollar, 48 yerleşim, sefer grupları)
│   ├── ui.js                         # Merkez Menü, Yerleşim/Grup/Esir Panelleri, Canlı Ansiklopedi, Bölgesel Pazar & Admin
│   └── input.js                      # %100 dokunmatik joystick, kavisli savaş kümesi, Bölük Barı ve harita dokunma
└── docs/                             # MASTER_PLAN_V3.md, MASTER_PLAN_V2.md, GDD ve mimari dokümanlar
```


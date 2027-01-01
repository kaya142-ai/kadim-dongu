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

---

## Klasör Yapısı
```text
kadim-dongu/
├── index.html              # Zorunlu yatay sahne + 3 butonlu HUD + tüm dokunmatik modallar
├── manifest.webmanifest    # Tam ekran yatay PWA bildirimi
├── styles/main.css         # WebView uyumlu 2 sütunlu kart & dokunmatik arayüz stilleri
├── data/                   # JSON verileri (realms, roots, beasts, items, perks, worlds, techniques, weapons, story)
├── src/                    # Modüler ES6 oyun kaynak kodları
│   ├── main.js             # Veri yükleme, boyutlandırma, kayıt geri yükleme ve oyun döngüsü
│   ├── state.js            # Ortak durum, organik statlar, pet/binek/klan binası ve localStorage kayıt
│   ├── astronomy.js        # BM Düz Dünya spiral Güneş/Ay yörüngesi ve gerçek gece karanlığı fiziği
│   ├── audio.js            # Prosedürel Web Audio SFX + Doğu Pentatonik Ambiyans Müziği
│   ├── world.js            # 100× BM Düz Dünya, 6 kıta, nehir/dağ, kervan, klan binaları ve 6 Kadim Harabe
│   ├── systems.js          # Yetişim, parry/kombo, Yoldaş & Pet AI, Kızıl Gece Baskını ve Harabe dövüşü
│   ├── renderer.js         # 2D piksel Canvas çizici (gerçek gece + meşale, hava durumu, pet/binek, minimap)
│   ├── ui.js               # 4×2 Merkez Menü, 8 seçenekli NPC paneli, Pet/Binek, Teknik/Dao, Admin Stüdyosu
│   └── input.js            # %100 dokunmatik joystick, aksiyonlar, harita/NPC/bina/kervan dokunma
└── docs/                   # MASTER_PLAN_V2.md, GDD ve mimari dokümanlar
```

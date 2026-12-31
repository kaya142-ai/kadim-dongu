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

### Faz 4 — Otomatik Nişan, Ruhsal Silahlar & Alem Baskısı
- **Akıllı Otomatik Hedef Kilidi:** Saldırı ve teknikler otomatik en yakın düşmana döner; hedefin altında dönen nişangah halkası (yüksek alemde `☠️ TEHLİKE`) görünür
- **6 Ruhsal Silah** ([data/weapons.json](data/weapons.json)): Demir Ruh Kılıcı, **Ruhsal Av Yayı (oklar)**, **Yeşim Uçan Kılıç (bumerang)**, Ejder Mızrağı, Gök Yıldırım Asası, On Bin Kılıç Dizisi
- **Gerçekçi Alem Baskısı (`computeRealmSuppression`):** Düşük seviye biri çok yüksek seviyeli bir üstadı yenemez (`🛡️ BAĞIŞIK! / Baskı`, karşı saldırıda `💥 Alem Ezmesi!`)

### Faz 5 — Tarikatlar, Sarı Hazine Cenneti, Gök Sınavı, Bosslar & Regresyon Hikayesi
- **⛩️ Tarikat Katılımı & Rütbeler:** Tarikata katılma, Dış Mürit → Tarikat Lideri rütbeleri, tarikat görevleri ve arena turnuvası
- **🏛️ Sarı Hazine Cenneti + ⚗️ Simya & Dövme:** 7 dünya arası canlı ticaret pazarı, nadir açık artırmalar, otlardan hap üretimi ve silah dövme yükseltmesi
- **⚡ Gök Sınavı (Tribulation) & 🐉 Alem Bossları:** Büyük alem geçişlerinde 3 dalgalı kaçınmalı yıldırım sınavı ve her kıtada dev Alem Bossları
- **📖 Regresyon Hikaye Modu:** Dinamik NPC diyalogları (Hayat #2+ regresyonda değişen tepkiler) ve ödüllü görev zinciri

---

## Sıradaki Hedefler
- [ ] Kendi tarikatını kurma, bölge fethi ve diplomatik ittifaklar
- [ ] Gizli Kadim Harabe zindanları ve çok aşamalı boss mekanikleri
- [ ] Özel piksel ses/müzik paketi ve görsel efekt cilası
- [ ] **Capacitor + GitHub Actions** ile otomatik Android `.apk` / Google Play Store `.aab` paketleme

## Klasör Yapısı
```text
kadim-dongu/
├── index.html              # Zorunlu yatay sahne + HUD + modallar
├── manifest.webmanifest    # Tam ekran yatay PWA bildirimi
├── styles/main.css         # WebView uyumlu mobil arayüz stilleri
├── data/                   # JSON verileri (realms, roots, beasts, items, perks, worlds, techniques, weapons, story)
├── src/                    # Modüler ES6 oyun kaynak kodları
│   ├── main.js             # Veri yükleme, boyutlandırma ve oyun döngüsü
│   ├── state.js            # Ortak durum, formüller, Alem Baskısı ve localStorage kayıt
│   ├── audio.js            # Prosedürel Web Audio SFX
│   ├── world.js            # 10× dairesel düz dünya, 7 diyar, klanlar, bosslar ve spawn
│   ├── systems.js          # Yetişim, otomatik nişan, silahlar, Gök Sınavı, takvim ve yapay zeka
│   ├── renderer.js         # 2D piksel Canvas çizici (Buz Duvarı, yörünge, uçan kılıç, ok, boss)
│   ├── ui.js               # HUD, Çanta/Silahlar, Teknik/Dao Derleyici, 7 Dünya, Tarikat, Sarı Hazine Cenneti, Hikaye, Admin
│   └── input.js            # Klavye, dokunmatik butonlar ve 90° telafili joystick
└── docs/                   # Tasarım (GDD), sanat, mimari ve yol haritası dokümanları
```

## Denge & Hata Düzeltmeleri (Faz 5.1)
- Yaratık seviyesi artık merkezden uzaklığa göre ölçekleniyor (başlangıç tilkileri Sv.1-3, uç bölgelerde çok daha güçlü).
- Menü/pencere açıkken oyun duruyor (çanta, ticaret vb. sırasında ölmezsin).
- Regresyon penceresi kapatılarak oyun kilitlenemiyor; yalnızca "Yeni Hayat" ile çıkılır.
- Savaş dışında yavaş HP yenilenmesi eklendi.

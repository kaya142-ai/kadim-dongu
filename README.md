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

---

## Sıradaki Hedefler
- [ ] Kendi tarikatını kurma, bölge fethi ve diplomatik ittifaklar
- [ ] Gizli Kadim Harabe zindanları ve çok aşamalı boss mekanikleri
- [ ] Özel piksel ses/müzik paketi ve görsel efekt cilası
- [ ] **Capacitor + GitHub Actions** ile otomatik Android `.apk` / Google Play Store `.aab` paketleme

## Klasör Yapısı
```text
kadim-dongu/
├── index.html              # Zorunlu yatay sahne + HUD + Boss barı + modallar
├── manifest.webmanifest    # Tam ekran yatay PWA bildirimi
├── styles/main.css         # WebView uyumlu mobil arayüz stilleri
├── data/                   # JSON verileri (realms, roots, beasts, items, perks, worlds, techniques, weapons, story)
├── src/                    # Modüler ES6 oyun kaynak kodları
│   ├── main.js             # Veri yükleme, boyutlandırma ve oyun döngüsü
│   ├── state.js            # Ortak durum, stat/ekonomi formülleri ve localStorage kayıt
│   ├── audio.js            # Prosedürel Web Audio SFX
│   ├── world.js            # 7 benzersiz kıta düzeni, ruhsal köprüler, biyomlar, klanlar ve bosslar
│   ├── systems.js          # Yetişim, akıllı nişan, dost tarikat, boss AoE, Dao modülleri ve yapay zeka
│   ├── renderer.js         # 2D piksel Canvas çizici (köprüler, biyomlar, mini harita, debug hitbox)
│   ├── ui.js               # HUD, Çanta/Silahlar, Teknik/Dao Derleyici, 7 Dünya, Tarikat, Pazar, Hikaye, Admin
│   └── input.js            # Klavye, dokunmatik butonlar, mini harita tıklama ve gezinme sürükle/zoom
└── docs/                   # Tasarım (GDD), sanat, mimari ve yol haritası dokümanları
```

## Denge & Kapsamlı İyileştirmeler (Faz 5.1 – 5.2)
- **Alem Uçurumu / Bağışıklık kaldırıldı:** Artık tüm savaş saf stat, konumlanma ve kaçınma yeteneğine dayanır.
- **Savaş ve Yaşam Döngüsü:** Düşman saldırı uyarıları (kırmızı halka + `!`), Boss alan saldırıları, tarikat müriti Qi mermileri, kendi tarikatının dost koruması, yenilince anında hayat sıfırlama yerine sığınakta uyanma (−%25 taş, −%50 Qi, −3 yıl ömür), öldürülen düşmandan Qi özü emme ve Sv.1–8 otomatik küçük atılım.
- **7 Benzersiz Dünya & Ruhsal Köprüler:** Her dünyanın kendine özgü kıta düzeni ve biyom dekorları (lav kuleleri, fırtına dikilitaşları, kadim kılıçlar, Dao taşları), Merkez Sunak Adasını kıtalara bağlayan 4 Ruhsal Köprü, ve hiçbir tarikat/krallık/boss'un okyanusta doğmaması garantisi.
- **Menü & Ekonomi Dengesi:** Menü açıkken oyun durur (`Esc` kapatır), Gezinme Modu dünya önizleme açığı kapatıldı, Dao Derleyicisinde tüm modüller çalışır ve özel teknik silinebilir, Sarı Hazine Cenneti günlük yenilenir, Simya tüccardan ucuzdur, tüm silahlar dövülebilir, hikaye 8 bölüme çıkarıldı.
- **HUD & Mini Harita:** İstatistik kartı/log çakışması giderildi, tıklanabilir mini harita + yön oku, Boss HP çubuğu, tıklanabilir hikaye hedefi, `Admin → Hitbox` görselleştirmesi ve Gezinme Modunda sürükle-bırak/tekerlek yakınlaştırma eklendi.

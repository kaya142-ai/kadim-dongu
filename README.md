# Kadim Döngü — Regresörün Yetiştirme Yolu

*A Regressor's Tale of Cultivation* romanından esinlenen, **mobil öncelikli 2D piksel yetiştirme (xianxia / cultivation) RPG sandbox** oyunu.

## Canlı Oyna
- **Canlı Oyun Linki (GitHub Pages):** https://kaya142-ai.github.io/kadim-dongu/
- **GitHub Deposu:** https://github.com/kaya142-ai/kadim-dongu

> **Telefonda Tam Ekran Yatay Oynama (PWA İpucu):**
> Android Chrome'da canlı linki aç → sağ üst **⋮** menüsü → **"Ana ekrana ekle"** seç. Ana ekrandan açıldığında tarayıcı çubuğu olmadan tam ekran yatay oyun gibi çalışır. (Ayrıca oyun içi üst sağdaki `⛶` butonuyla tam ekran ve ekran yönü kilidi açılabilir; dikey tutsanız bile oyun otomatik 90° yatay döner.)

## Öne Çıkan Özellikler
- **6 Büyük Alem × 3 Alt Aşama:** Ölümlü → Qi Yoğunlaştırma → Temel Kurma → Çekirdek Oluşumu → Ruh Bebek → İlahi Dönüşüm (her alemde değişen aura, lotus, rün halkası, uçan ruhsal kılıçlar ve göksel sınav yıldırımları).
- **Regresyon Döngüsü + Kalıcı Kayıt:** Hayat sayısı, İdrak puanları ve kalıtsal yatkınlıklar tarayıcı `localStorage` alanında otomatik saklanır.
- **Canlı Sandbox Dünyası:** 4 ruhsal yaratık türü, 2 rakip klan (Bulut Kılıç ve Kızıl Ocak), Qi damarları, ruhsal otlar, ruh taşı madenleri ve gezgin tüccar.
- **Merkez Sunağı Güvenli Bölge:** Başlangıç sunağında (`92px` yarıçap) yaratıklar saldırmaz; rahatça menüleri ve `ADMIN` panelini inceleyebilirsin.
- **Yaratıcı / Admin Modu (`🛠 ADMIN`):** Tek dokunuşla alem değiştirme, Tanrı Modu, Sonsuz Qi, Tek Vuruş, Ömür Dondur, zaman hızı (`1x–100x`), yaratık/klan/kaynak spawn, Klan Savaşı, Oto-Savaş, yıldırım ve **`🗑 Kaydı Sıfırla`**.

## Kontroller
- **Mobil:** Sol alt sanal joystick (dikey modda 90° dönüşe göre otomatik hizalanır) + sağ alt aksiyon butonları (`MEDİTE`, `ATILIM`, `ÇANTA`, `ATIL`, `TİCARET`, `SALDIR`).
- **Klavye:** `WASD` / Oklar (hareket), `Space` / `J` (saldırı), `K` / `M` (meditasyon), `Shift` (atıl), `B` (atılım), `I` (çanta), `E` (ticaret), `G` (Admin).

## Klasör Yapısı
```text
kadim-dongu/
├── index.html              # Ana giriş sayfası (zorunlu yatay sahne + ES module yükleyici)
├── favicon.svg             # 16×16 piksel ikon
├── manifest.webmanifest    # Tam ekran yatay PWA bildirimi
├── styles/main.css         # WebView uyumlu mobil arayüz stilleri
├── data/                   # Oyun veri JSON dosyaları (realms, beasts, items, perks)
├── src/                    # Modüler ES6 oyun kaynak kodları
│   ├── main.js             # Veri yükleme, boyutlandırma ve oyun döngüsü
│   ├── state.js            # Ortak durum, formüller ve localStorage kalıcılık
│   ├── audio.js            # Prosedürel Web Audio SFX
│   ├── world.js            # Piksel harita üretimi ve spawn fonksiyonları
│   ├── systems.js          # Yetişim, savaş, yapay zeka, regresyon ve simülasyon
│   ├── renderer.js         # 2D piksel Canvas çizici
│   ├── ui.js               # HUD, Çanta, Ticaret, Regresyon ve Admin panelleri
│   └── input.js            # Klavye, buton ve 90° telafili joystick
└── docs/                   # Tasarım (GDD), sanat, mimari ve yol haritası dokümanları
```

## Yol Haritası
- [x] Google Drive proje iskeleti & tasarım dokümanları
- [x] Oynanabilir 2D piksel prototip sandbox + Admin modu
- [x] Modüler GitHub deposu + GitHub Pages canlı test yayını
- [ ] Kılıç teknikleri / aktif skill butonları ve simya ocağı
- [ ] Klan diplomasisi, görev tahtası ve boss yaratıklar
- [ ] **Capacitor + GitHub Actions** ile otomatik Android `.apk` / Play Store `.aab` üretimi

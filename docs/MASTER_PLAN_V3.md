# KADİM DÖNGÜ — MASTER TASARIM VE MİMARİ PLANI v3.0
## Yaşayan Yetiştirme Dünyası, Dinamik Tarikatlar, Akıllı NPC Ekosistemi, 64×64 Piksel Motoru ve Bannerlord Tarzı Strateji-RPG Dönüşümü

> [!IMPORTANT]
> **Bu belgenin amacı:** *Kadim Döngü — Regresörün Yetiştirme Yolu* projesini bir "mekanik prototipi" olmaktan çıkarıp, **gerçekten oynanabilir, yaşayan, tutarlı, görsel olarak etkileyici ve mobil-öncelikli (%100 dokunmatik, zorunlu yatay) bir başyapıt Xianxia + Bannerlord RPG'sine** dönüştürmek için gereken tüm tasarım, mantık, yapay zekâ, piksel sanat, dünya coğrafyası, tarih, ekonomi ve teknik mimari kararlarını tek bir kesin referans belgesinde toplamak.
>
> **Temel Kullanıcı İlkeleri (Değişmez Kurallar):**
> 1. **Alem Baskısı KESİNLİKLE YOK:** Güç farkı yalnızca organik `HP / ATK / DEF / Hız / Teknik / Formasyon` ile oluşur; yapay "%90 hasar azaltma" veya tek atma hileleri yasaktır.
> 2. **Tek Dev 100× BM Düz Dünya Diski (`37.000 × 37.000 px`):** Spiral Güneş/Ay yörüngesi, güneş ışığının ulaşmadığı yerde gerçek gece karanlığı, 360° Buz Duvarı ve Buz Ötesi Yasak Topraklar; **1 yıl = 100 oyun günü (4 mevsim × 25 gün)**, gerçek zamanlı **maksimum `10×` oyun hızı**.
> 3. **%100 Türkçe İsimlendirme ve %100 Dokunmatik Mobil Tasarım:** Klavye kısayolu veya PC merkezli arayüz yok; her sistem telefonda başparmakla rahatça oynanır.
> 4. **Gerçekçi ve Tutarlı Yaşayan Dünya:** Taslak gibi elips kıtalar, boş gezen kukla NPC'ler, kaba 16×16 blok pikseller ve mantıksız etkileşimler kökten yenilenecek.

---

# BÖLÜM 1: MEVCUT OYUNUN ACIMASIZ TEKNİK VE TASARIM DENETİMİ
*(Saçmalıkların, Mantıksızlıkların ve Kısıtların Eksiksiz Tespiti ve Kökten Çözümleri)*

Bir oyunu gerçekten büyük yapmanın ilk kuralı, mevcut sürümdeki her zayıflığı dürüstçe ve acımasızca masaya yatırmaktır. Faz 1'den Faz 9'a kadar çok güçlü bir temel (468 aşamalı yetiştirme, 100× düz dünya astronomisi, kavisli dokunmatik savaş paneli, 3 fazlı bosslar, 10× gerçek hız, kayıt/sıfırlama, Admin Stüdyosu) kuruldu. Ancak oyunu "gerçek bir oyun" gözüyle oynadığımızda göze batan **14 kritik yapısal sorun ve mantıksızlık** mevcuttur. Aşağıda her birini tek tek tespit edip kesin çözüm mimarisini belirliyoruz.

## 1.1. Coğrafya ve Harita Mantıksızlıkları ("Taslak Gibi Kıtalar")

### Mevcut Sorunlar
1. **Geometrik Elips Kıtalar:** `src/world.js` ve `src/renderer.js` içinde 6 kıta neredeyse pürüzsüz matematiksel elipsler (`rx, ry`) olarak çiziliyor. Bu yüzden haritayı uzaklaştırdığında gerçek bir kıta değil, "boya programında çizilmiş 6 renkli yumurta" hissi veriyor.
2. **Anlamsız Nehirler ve Dağlar:** Nehirler kıtanın gerçek yükselti haritasından (dağdan denize) akmıyor; düz çizgi/yay gibi duruyor. Dağ sıraları aşılmaz doğal sınır veya stratejik geçit (kanyon/boğaz) oluşturmuyor — karakter dağın içinden yürüyüp geçebiliyor.
3. **Boş ve Ruhsuz Arazi:** 100× haritada kilometrelerce yürüyünce etrafta sadece rastgele birkaç ağaç/kaya ve tek tük yaratık var. Köyler, tarlalar, taş yollar, köprüler, sınır karakolları, limanlar, hanlar, terk edilmiş savaş alanları ve bölgesel mimari farkları eksik.
4. **Yerleşim Eksikliği:** Şu an tüm dev dünyada sadece birkaç krallık/tarikat noktası ve 6 harabe var. Ölümlü köyler, kasabalar, şehirler, kaleler ve bunları birbirine bağlayan gerçek yol ağı yok.

### Kökten Çözüm
- **Çok Oktavlı Fraktal Kıyı Şeridi (Simplex/FBM Polygon Mesh):** Her kıta artık elips değil; gerçekçi körfezler, yarımadalar, iç denizler, fiyortlar, burunlar ve kıyı adacıklarından oluşan **deterministik fraktal çokgen (64–96 köşeli kıyı konturu)** + iç yükselti katmanları (*Sahil Kumsalı → Ova/Tarla → Orman/Tepe → Yayla → Karlı Zirve*) ile üretilecek.
- **Gerçekçi Hidroloji (Dağdan Denize Nehirler + Köprüler):** Her nehir bir dağ zirvesinden doğup alçak ovadan geçerek denize dökülür; nehir üzerindeki ana ticaret yollarında **taş köprüler** ve stratejik geçiş noktaları bulunur.
- **48 Canlı Yerleşim + Gerçek Taş/Toprak Yol Ağı:** 6 kıtaya yayılmış **6 Başkent/Büyük Şehir, 12 Kale/Hisar, 18 Ölümlü Köy/Kasaba, 6 Büyük Tarikat Zirvesi ve 6 Kadim Harabe/Zindan**. Yerleşimler arasında kervanların, devriyelerin ve avcı gruplarının gerçekten takip ettiği **görünür yollar** çizilecek.

## 1.2. Piksel Sanatı ve Görsel Kalite Sorunları ("Pikseller Kötü")

### Mevcut Sorunlar
1. **Kaba Blok Çizimler:** Şu anki `renderer.js`, karakterleri ve yaratıkları ~12–18 piksel büyüklüğünde 4–5 adet `fillRect` dikdörtgeniyle çiziyor. Karakterin yüzü, saç detayı, cübbe kıvrımları, zırh plakaları, silah kabzası, binek anatomisi ve animasyon akıcılığı neredeyse yok.
2. **Seviye Atlayınca Görünüm Değişmiyor:** Seviye 1 köylü ile Seviye 250 Ölümlü Kral neredeyse aynı 5 dikdörtgen kutu gibi görünüyor; sadece etrafındaki daire rengi değişiyor. Yetiştirme romanlarındaki o "alem atladıkça cübbesi parlayan, sırtında uçan kılıç halkası dönen, ilahi taç ve ruhsal zırh kuşanan kadim ölümsüz" hissi oluşmuyor.
3. **Animasyon Eksikliği:** Saldırı sadece bir yay çizgisi; karakterin kılıç savurma duruşu, yay germe, büyü mührü (el işareti) yapma, lotus oturuşunda havaya yükselerek meditasyon yapma, pelerin dalgalanması, darbe yeme ve ölüm animasyonu yok.

### Kökten Çözüm
- **64×64 Piksel Katmanlı Sprite Motoru (Bosslar için 96×96 / 128×128):**
  - Her karakter, NPC, yaratık ve bina, oyun başında bir kez **offscreen 64×64 piksel kanvaslara** piksel-piksel (*pixel-accurate procedural pixel art with shading, highlights, anti-banding, dark-colored outlines*) işlenip önbelleğe alınır. Böylece **0 harici resim yükleme hatası** ile gerçek **64×64 yüksek kaliteli piksel sanatı** 60 FPS çalışır!
- **Katmanlı Kâğıt-Bebek (Layered Paper-Doll) Ekipman & Alem Evrimi:**
  - Karakter 7 ayrı piksel katmanından oluşur: `1) Gölge & Zemin Aurası` → `2) Pelerin / Kanat / Uçan Kılıç Halkası` → `3) Gövde & Alem Cübbesi/Zırhı` → `4) Baş, Yüz, Saç & Taç/Miğfer` → `5) Ana Silah (Kılıç, Mızrak, Yay, Asa, Uçan Kılıç)` → `6) Ön El / Büyü Mührü` → `7) Üst İlahi Hale & Parçacıklar`.
  - **13 Ana Alem boyunca görsel evrim:** Ölümlü kenevir tunikten → Yeşim işlemeli mürit cübbesine → Gümüş ruhsal zırha → Altın bulut işlemeli kıdemli pelerine → Sırtında 7 uçan kılıç dönen Yıldız Hükümdarı zırhına → Evrensel Dao Işık Tacına kadar gözle görülür muazzam bir görsel yükseliş!

## 1.3. NPC, Klan, Tarikat ve Krallık Mantıksızlıkları

### Mevcut Sorunlar
1. **Statik ve Ölümsüz Faksiyon Listesi:** Şu an haritadaki krallıklar ve tarikatlar oyunun başında sabit bir listeden doğuyor; hiçbiri gerçekten yıkılmıyor, yenisi kurulmuyor, lideri ölünce yerine kimse geçmiyor, hayatta kalanlar dağılıp başka yere göç etmiyor.
2. **Klan = Tarikat = Krallık Karışıklığı:** Ölümlü bir krallıkla bir yetiştirme tarikatı mekanik olarak neredeyse aynı davranıyor. Oysa Xianxia evreninde ölümlü krallıklar nüfus/altın/ordu üretir, tarikatlar ise ruhsal köklü gençleri toplayıp onları gökyüzünü yaran yetiştiricilere dönüştürür; klanlar ise kan bağına dayalı soylu ailelerdir.
3. **Kukla NPC'ler:** Gölge Söğüt dışındaki NPC'ler sadece rastgele daire çizip yürür. Kendi başlarına Qi damarına gidip medite olmazlar, seviye atlamazlar, ot/taş toplayıp tarikatlarına getirmezler, ruh yaratığı avına çıkmazlar, birbirleriyle kaynak için kavga etmezler.
4. **Yapay Savaş Doğurma (Teleport Spawn):** Şu an "Fethet" veya "Turnuva" deyince düşmanlar bir anda oyuncunun 150 piksel yanında yoktan var oluyor. Bu geçici bir çözüm olsa da gerçek bir strateji-RPG dünyasında ordular, avcı partileri ve baskın grupları **haritada gerçekten yol alarak** gelmelidir (veya oyuncu bizzat o yerleşimin kapısına gidip kuşatma/meydan okuma başlatmalıdır).
5. **Etkileşim Tutarsızlığı:** Gölge Söğüt'teki 4 NPC ile 8 seçenekli etkileşime girebiliyoruz ama diğer şehirlerdeki liderlerle, tüccarlarla, gezgin yetiştiricilerle veya rakip tarikat elçileriyle aynı derinlikte konuşamıyoruz, pazarlık yapamıyoruz, bilgi satın alamıyoruz veya onları kendi tarikatımıza çekemiyoruz.

### Kökten Çözüm
- **Tam Dinamik Faksiyon Yaşam Döngüsü:** Klanlar büyüyüp Tarikat olabilir; güçlü bir Gezgin Yetişimci kendi Klanını/Tarikatını kurabilir; savaşta merkezi düşen ve lideri öldürülen her Klan/Tarikat/Krallık **gerçekten yıkılır**, hayatta kalan üyeler haritaya **Mülteci / Gezgin / İntikamcı / Haydut** olarak dağılır, başka şehirlere göç eder veya yeni bir bayrak altında toplanır.
- **Haritada Yaşayan Sefer Grupları (Parties — Bannerlord Tarzı):** Haritada bağımsız hareket eden **Avcı Grupları, Tarikat Keşif Ekipleri, Elçi Kafileleri, Ticaret Kervanları, Krallık Devriyeleri, Haydut Çeteleri ve Savaş Orduları** dolaşır. Her grup gerçekten hedef belirler (ruh yaratığı avlamak, harabe yağmalamak, köyden mürit toplamak, ticaret yapmak) ve karşılaştıkları rakip gruplarla **gerçekten çarpışır**!
- **Her İsimli NPC ile Evrensel Etkileşim:** Dünyadaki her lider, kıdemli, köy muhtarı, gezgin yetiştirici, avcı kaptanı ve tüccar ile dokunmatik **Bannerlord Tarzı Etkileşim Paneli** açılır (Konuş, Bilgi/Söylenti Al, Ticaret, Hediye, Tarikata Davet Et / İkna Et, İdman, Düello, İttifak/Savaş, Yoldaş/Bölük Emri).

## 1.4. Ekonomi, Savaş ve Menü Mantıksızlıkları

### Mevcut Sorunlar
1. **Sonsuz/Havadan Ekonomi:** Tüccarların stokları ve parası gerçek ticaret yollarına bağlı değil; şehirler kıtlık veya bolluk yaşamıyor; fethedilen bölgelerin refahı ve güvenliği haraç gelirini etkilemiyor.
2. **İksir ve Zehir (Hap Toksisitesi) Eksikliği:** `state.player.toxicity` alanı var ama aktif bir mekanik olarak hap spam'ini dengelemiyor. Oysa yetiştirme romanlarında art arda kalitesiz hap yutmak **Hap Zehri (Toksisite)** biriktirir; arındırma meditasyonu veya yüksek saflıkta simya gerektirir.
3. **Menü Dağınıklığı ve Ansiklopedi Eksikliği:** Oyuncu dünyadaki kimin kiminle düşman olduğunu, hangi klanın yıkıldığını, hangi köyde efsanevi ruhsal köklü genç söylentisi çıktığını veya kendi müritlerinin hangi kıtada ne yaptığını tek bir **Bannerlord Tarzı Canlı Ansiklopedi & Yönetim Merkezi**nden izleyemiyor.

### Mevcut Sorunlar ve Çözüm Özeti Tablosu

| # | Mevcut Saçmalık / Zayıflık | Yeni Sistem (v3.0 Çözümü) | Hedef Faz |
|---|---|---|---|
| 1 | Elips "taslak" kıtalar, düz çizgi nehirler | 64–96 köşeli fraktal kıyı şeridi, yükselti biyomları, dağdan denize nehirler & köprüler | Faz 10 |
| 2 | Kaba 16×16 blok pikseller, değişmeyen karakter görünümü | 64×64 (Boss 96×96) katmanlı piksel motoru + 13 Alem boyunca evrimleşen kıyafet/silah/aura | Faz 11 |
| 3 | Boş 100× harita, az yerleşim | 48 canlı yerleşim (6 Şehir, 12 Kale, 18 Köy, 6 Tarikat, 6 Harabe) + taş yol ağı | Faz 10 |
| 4 | Klan / Tarikat / Krallık farkının belirsizliği | 3 tamamen ayrı yönetim, ekonomi, vergi, himaye ve mürit toplama mekaniği | Faz 12 |
| 5 | Sabit faksiyonlar (kurulmaz, yıkılmaz) | Dinamik kuruluş, yıkılış, lider varisi, hayatta kalanların göçü ve intikam döngüsü | Faz 13 |
| 6 | Kukla NPC'ler (gelişmez, avlanmaz) | Utility AI: Meditasyon, av, ot/maden, seviye atlama, kendi tarikatını büyütme | Faz 14 |
| 7 | Haritada sadece tekil moblar olması | Ruh yaratığı avına çıkan sefer grupları, kervanlar, elçiler, haydutlar & grup savaşları | Faz 14 |
| 8 | Köy keşfi ve mürit eğitimi olmaması | Ölümlü köy taraması (`🔮 Kök Test Taşı`), mürit eğitimi, rol atama, 4 butonlu bölük komutası | Faz 12 |
| 9 | Ansiklopedi ve derin karakter menüsü eksikliği | Bannerlord tarzı dokunmatik Ansiklopedi, Klan/Ordu/Diplomasi ve 64×64 Karakter Ekranı | Faz 15 |
| 10 | Sığ ekonomi ve havadan kaynak | Bölgesel fiyatlar, kervan arz-talebi, köy refahı, hap toksisitesi ve gerçek haraç | Faz 15 |
| 11 | Basit tekdüze savaş animasyonları | Çok kareli kılıç/yay/mızrak/asa animasyonları, darbe yönü, şok dalgaları, zemin izleri | Faz 11 |
| 12 | Regresyonun sadece istatistik sıfırlaması olması | Kader Çarkı: Önceki hayatta öğrendiğin harita sırları, ihanetler ve gizli hazineler akılda kalır | Faz 16 |

---

# BÖLÜM 2: GERÇEKÇİ KITA COĞRAFYASI, 10.000 YILLIK TARİH VE 48 YERLEŞİMLİ DÜNYA

## 2.1. Düz Dünya Diskinin Kozmolojisi ve 10.000 Yıllık Tarihi (Kadim Kronik)

*Kadim Döngü* dünyası rastgele dağıtılmış bir harita değil, derin bir tarihe sahip **Göksel Disk (Yüce Düzlem)**tir. Her yerleşimin, her harabenin ve her tarikatın bu tarihten gelen gerçek bir sebebi vardır:

### Çağ I: Gök Kubbenin Doğuşu ve İlk Dao Çağı (Yıl -10.000 → -6.500)
- Diskin tam merkezindeki **Kuzey Kutbu (Dao Ekseni — Yıldız Kulesi)** gökyüzüne uzanan saf bir Qi sütunuydu.
- Güneş ve Ay, Göksel Diskin üzerinde spiral yörüngede dönerken 6 büyük kıtada 6 kadim ruhsal damar oluştu.
- İlk ölümsüzler bu damarların üzerine **Altı Kadim Mabed**i kurdu (bugünün 6 Kadim Harabesi).

### Çağ II: Dokuz Tarikat Savaşı ve Buz Duvarının Mühürlenmesi (Yıl -6.500 → -3.200)
- Buz Duvarının ötesindeki **Dış Boşluk Canavarları (Kadim İblisler)** diske saldırdı.
- Dokuz büyük ölümsüz tarikat birleşip tüm diski çevreleyen **360° Ebedi Buz Duvarını** ve **Yıldırım Mühür Dizilerini** ördü.
- Ancak savaşın sonunda zafer ganimeti yüzünden tarikatlar birbirine düştü; **Kuzey Kutbu'ndaki Dao Ekseni çatladı**, kıtalar arası antik ışınlanma kapılarının çoğu yıkıldı ve dünyanın Qi yoğunluğu düştü.

### Çağ III: Ölümlü Krallıkların Yükselişi ve Himaye Düzeni (Yıl -3.200 → -200)
- Qi azalınca sıradan insanlar büyük **Ölümlü Krallıklar ve İmparatorluklar** kurdu (Demir Taht, Altın Başak, Kül Bozkırı Hanlığı, Yeşim Liman Birliği, Buzul Kalesi).
- Kalan yetiştirme tarikatları yüksek dağ zirvelerine çekilip krallıklarla **"Himaye Anlaşması"** yaptı: Tarikatlar krallıkları yüksek seviyeli canavarlardan ve rakip yetiştiricilerden koruyacak, karşılığında krallıklar her 25 günde (mevsim sonu) vergi ödeyecek ve köylerdeki ruhsal köklü çocukları tarikat elçilerine teslim edecekti.

### Çağ IV: Kızıl Ocak Gölgesi ve Regresyonun Başlangıcı (Yıl 1 — Oyunun Başlangıcı)
- Son 50 yılda **Kızıl Ocak Tarikatı** yasak kan teknikleriyle hızla büyüyüp küçük klanları yutmaya başladı.
- Oyuncunun doğduğu **Gölge Söğüt Klanı** (Yeşim Söğüt Kıtası'nın güneybatısında küçük ama köklü bir klan) ilk hedef haline geldi.
- Oyuncu ilk hayatında **Kızıl Gece Baskını**nda klanının yok oluşuna tanık olup gizemli **Kadim Döngü Mührü** ile zamanı geriye sararak **16 yaşına, Yıl 1 İlkbahar G1'e** döner. Artık sadece kendi klanını değil, tüm 6 kıtanın kaderini değiştirme şansı elindedir!

## 2.2. Gerçekçi Kıta Tasarımı (Taslak Elipslerin Sonu)

Her kıta artık `src/world_geo.js` içinde **gerçekçi kıyı şeridi, yükselti haritası, dağ omurgası, nehir havzası ve bitki örtüsü katmanları** ile tanımlanacak:

```mermaid
flowchart LR
    A["Kıta Omurgası (Yükselti & Dağ Sırası)"] --> B["Fraktal Kıyı Şeridi (64-96 Köşe + Körfezler + Adalar)"]
    A --> C["Gerçek Hidroloji (Zirveden Denize Nehir + Delta + Köprü)"]
    B --> D["5 Katmanlı Biyom Haritası (Sahil/Ova/Orman/Yayla/Zirve)"]
    C --> E["48 Yerleşim Yerleşimi (Kıyı=Liman, Ova=Köy, Geçit=Kale, Zirve=Tarikat)"]
    E --> F["Taş & Toprak Ticaret Yolları Ağı"]
```

### 6 Gerçekçi Kıtanın Coğrafi ve Stratejik Kimliği

| # | Kıta Adı | Konum & Şekil | Coğrafi Özellikler | Qi Çarpanı | Hakim Güçler & Kültür |
|---|---|---|---|---|---|
| 1 | **Yeşim Söğüt Kıtası** *(Başlangıç)* | Güneybatı (`-9500..-2200, +1200..+8800`) — Yarımada + iç körfez + 3 kıyı adası | Bereketli söğüt ovaları, Yeşim Nehri deltası, zümrüt bambu ormanları, kuzeyde Söğüt Sırtı dağları | `×1.0 – ×1.3` | **Gölge Söğüt Klanı**, **Altın Başak İmparatorluğu**, **Yeşim Kılıç Tarikatı** |
| 2 | **Gök Fırtına Yaylası** | Doğu (`+3800..+12600, -5200..+2400`) — Yüksek platolu kıta + doğuda fırtına takımadaları | Sürekli gök gürültülü siyah bazalt yaylalar, Yıldırım Kanyonu, rüzgârla oyulmuş uçurumlar | `×1.6 – ×2.2` | **Gök Yıldırım Tarikatı**, **Fırtına Kartalı Klanı**, **Demir Taht Krallığı** |
| 3 | **Kızıl Kül ve Volkan Diyarı** | Güneydoğu (`+2400..+11200, +4200..+11800`) — Hilal şeklinde volkanik kıta + lav körfezi | Aktif lav nehirleri, obsidyen geçitler, sıcak kükürt kaplıcaları, küllü bozkırlar | `×2.0 – ×2.8` | **Kızıl Ocak Tarikatı**, **Kül Bozkırı Hanlığı**, **Alev Dövme Loncası** |
| 4 | **Gölge Bataklık ve Kara Orman** | Kuzeybatı (`-12400..-3600, -10800..-2400`) — Girintili çıkıntılı bataklık yarımadası + sisli fiyortlar | Zehirli sis bataklıkları, dev kadim çınar ormanları, yeraltı ruhsal maden tünelleri | `×2.4 – ×3.4` | **Kara Lotus Tarikatı**, **Gece Kurtları Klanı**, **Sis Limanı Birliği** |
| 5 | **Buzul Hilal Kıtası** | Dış Halka (Buz Duvarına komşu kuzeydoğu/güney yayları) — Kırıklı buz fiyortları | Donmuş nehirler, kristal buz mağaraları, kutup fırtınaları, buzul geçitleri | `×3.5 – ×5.0` | **Buzul Kılıcı Tarikatı**, **Kuzey Kalkanı Krallığı** |
| 6 | **Kutup Dao Ekseni (Merkez Kıta)** | Tam Merkez (`r < 2800`) — Yıldız biçimli kutsal ada + 4 yönlü kadim köprü | Saf altın/yeşim gökyüzü, 6 aylık yaz/kış döngüsü, çatlak Yıldız Kulesi | `×6.0 – ×10.0` | **Yüce Dao Konseyi**, **Kadim Muhafızlar** (Yüksek Alem bölgesi) |

*(Ayrıca 360° Buz Duvarının dışındaki **Buz Ötesi Yasak Topraklar (`r > 16.500`)**: Alem 7+ geçişli, antik canavarların ve kayıp yıldız madenlerinin diyarı!)*

## 2.3. 48 Canlı Yerleşim Sistemi (Bannerlord Tarzı Yerleşim Hiyerarşisi)

Haritada artık 5 farklı yerleşim tipi bulunacak ve her yerleşimin **kendi canlı ekranı, ekonomisi, nüfusu, garnizonu ve etkileşim menüsü** olacak:

1. **🏙️ Büyük Şehirler (6 Adet — Her Kıtada 1 Ticaret Merkezi):**
   - *Örn:* **Altınbaşak Başkenti, Demirtaht Kalesi, Külhan Şehri, Sisliman, Buzulkapı, Yıldızkapı**.
   - Özellikler: Geniş pazar (dinamik fiyatlar), Han (gezgin yetiştiriciler, söylentiler, paralı askerler), Arena/Turnuva, Saray (Kral/Vali ile görüşme), Liman (deniz yolculuğu), 3 bağlı köy!
2. **🏰 Kaleler ve Sınır Hisarları (12 Adet):**
   - Stratejik dağ geçitlerinde ve nehir köprülerinde yer alır.
   - Özellikler: Garnizon (piyade/şövalye/muhafız), zindan (esir düşen rakip liderler), kuşatma/fetih noktası, 1–2 bağlı köy.
3. **🏡 Ölümlü Köyler ve Kasabalar (18 Adet):**
   - *Örn:* **Söğütlü Köyü, Taşköprü, Bakırtepe, Çayırbaşı, Külköy, Sisli dere, Buzkıyı...**
   - Özellikler: Ölümlü nüfus (`200 – 2.500`), refah puanı (`0–100`), üretim ürünü (*Tahıl, Ruhsal Ot, Demir, İpek, Şifalı Su*), bağlı olduğu Krallık ve Himaye Tarikatı, **🔮 Ruhsal Kök Taraması** (mürit toplama) ve köy koruma görevleri!
4. **⛩️ Tarikat Zirveleri ve Klan Konakları (6 Büyük + Dinamik Yeni Kurulanlar):**
   - Yüksek Qi damarları üzerinde kurulu, etrafı **Koruma Dizisi ve Yıldırım Sütunları** ile çevrili kutsal merkezler.
   - Özellikler: Simya Ocağı, Teknik Kitaplığı, Eğitim Meydanı (Vaaz), Hazine, Mürit Yatakhanesi, İç/Dış/Çekirdek Mürit hiyerarşisi.
5. **🕳️ Kadim Harabeler ve Zindanlar (6+ Adet):**
   - Çok odalı/dalgalı kadim miras alanları, mühürlü teknik parşömenleri, kadim silah kalıpları ve 3 fazlı muhafız bosslar.

## 2.4. Dinamik Düz Dünya Astronomisi ve Yerleşimlere Etkisi

Mevcut **100 Günlük Yıl (`4 Mevsim × 25 Gün`)** ve spiral Güneş/Ay yörüngesi artık sadece görsel değil, **oynanışı ve ekonomiyi doğrudan etkiler**:
- **Gerçek Gece Karanlığı:** Güneşin aydınlatma konisi dışındaki kıtalar zifiri karanlığa gömülür; gece canavarları `%20` daha agresif olur, haydut pusuları artar, **Gölge Kurdu** gibi gece görüşlü binekler ve meşale/aura yarıçapı hayati önem kazanır.
- **Mevsimsel Ekonomi ve Savaş:**
  - *İlkbahar (G1–25):* Ruhsal otlar `%40` daha hızlı yetişir, tarikatlar yıllık **Büyük Mürit Seçmesi** düzenler.
  - *Yaz (G26–50):* İç kıtalar (Kutup & Yeşim Söğüt) ısınır, ticaret kervanları zirveye ulaşır, krallık sefer mevsimidir.
  - *Sonbahar (G51–75):* Hasat ve vergi mevsimi; köy refahı ve haraç gelirleri `%25` artar.
  - *Kış (G76–100):* Dış kıtalarda kar fırtınası ve don başlar; hareket yavaşlar ama Buz/Yıldırım elementli teknikler `%20` güçlenir, donmuş göllerden yürüyerek gizli adalara geçilebilir!


---

# BÖLÜM 3: YAŞAYAN TOPLUM, HİYERARŞİ, KURULUŞ/YIKILIŞ VE MÜRİT KOMUTA SİSTEMİ

## 3.1. Klan · Tarikat · Ölümlü Krallık Arasındaki Keskin Mekanik Farklar

Oyuncunun en çok vurguladığı noktalardan biri, **Klan**, **Tarikat** ve **Ülke/Krallık** arasındaki gerçek farkların oyuna derinlemesine işlenmesi. Bu üç yapı artık birbirinin kopyası değil, birbirine bağımlı **3 farklı siyasi-ekonomik katman** olacak:

| Özellik | 🏡 Klan (Soy / Aile) | ⛩️ Tarikat (Yetiştirme Okulu) | 🏰 Ölümlü Krallık / İmparatorluk |
|---|---|---|---|
| **Üyelik Temeli** | Kan bağı, evlilik, yeminli kardeşlik | Ruhsal Kök kalitesi & yetenek sınavı | Toprak, vatandaşlık, askerlik hizmeti |
| **Merkez Tipi** | Klan Konağı / Aile Köyü | Dağ Zirvesi / Qi Damarı Mabedi | Başkent Şehri + Kaleler + Köyler |
| **İç Hiyerarşi** | Klan Reisi → Büyükler → Soy Üyeleri → Hizmetkârlar | Patrik → Yüce Kıdemliler → Çekirdek → İç → Dış → Hizmetkâr | Kral/İmparator → Beyler/Valiler → Şövalyeler → Piyadeler → Köylüler |
| **Askerî Güç** | Az sayıda ama çok sadık yetiştirici + koruma dizisi | Yüksek alemli yetiştiriciler, uçan kılıç bölükleri, Yıldırım Sütunları | Kalabalık ölümlü piyade/okçu/süvari orduları + 1–2 saray yetiştiricisi |
| **Ekonomi Kaynağı** | Aile tarlası, yerel maden, kervan ticareti | Krallıklardan himaye haracı, simya satışı, harabe ganimeti, madenler | Köy/şehir vergisi, gümrük, tahıl/demir/ipek üretimi |
| **Sadakat / İhanet** | Çok yüksek sadakat (`+25` doğal bonus); kolay dağılmaz | Yetenek ve kaynak odaklı; hazine boşalırsa iç müritler rakibe geçebilir | Refah ve vergi odaklı; vergi çok yükselirse köylü isyanı/haydutluk artar |
| **Evrim / Dönüşüm** | Yeterli güç + Qi damarı + 15 üye ile **Tarikata dönüşebilir** | Çökünce parçalara ayrılıp **küçük Klanlara** bölünebilir | Bir tarikatın himayesine girer veya güçlü kral başka krallığı ilhak eder |

### Himaye (Koruma) Sözleşmesi Dinamiği
- Her **Ölümlü Krallık**, yüksek seviyeli ruhsal canavarlara ve rakip tarikatlara karşı korunmak için bir **Tarikatla Himaye Anlaşması** yapar.
- **Himaye Tarikatının Kazancı:** Krallığın tüm köylerinde **öncelikli Ruhsal Kök Taraması** hakkı + her 25 günde (mevsim sonu) krallık vergisinin `%20`'si Ruh Taşı olarak tarikat hazinesine akar.
- **Himaye Tarikatının Sorumluluğu:** Krallığın bir şehrine/köyüne güçlü bir ruh yaratığı sürüsü veya rakip tarikat saldırırsa yardım göndermek zorundadır! Yardım etmezse krallık **Himaye Anlaşmasını bozar** ve başka bir tarikatla anlaşır!

---

## 3.2. Dinamik Faksiyon Yaşam Döngüsü: Yeni Klan/Tarikat Kurulması, Yıkılması ve Hayatta Kalanların Dağılması

Dünyanın gerçekten "yaşadığını" hissettiren en büyük özellik, haritanın donmuş olmamasıdır. Her yıl dünyada yeni güçler doğar, eskiler yıkılır, sürgünler yeni diyarlara göçer:

```mermaid
stateDiagram-v2
    [*] --> AktifGuc: Mevcut Klan / Tarikat / Krallık
    AktifGuc --> Buyume: Hazine + Zafer + Yeni Muritler
    Buyume --> TarikataDonusum: Klan guc>=200 & 15 uye
    TarikataDonusum --> AktifGuc: Yeni Tarikat Kuruldu!
    AktifGuc --> KusatmaAltinda: Rakip Saldirisi / Ic Isyan / Boss Baskini
    KusatmaAltinda --> AktifGuc: Savunma Basarili
    KusatmaAltinda --> Yikildi: Merkez Dustu & Lider Oldu/Kacti
    Yikildi --> Dagilma: Hayatta Kalanlar Haritaya Dagilir
    Dagilma --> MulteciGocu: Baska Sehir/Kitaya Goc & Katilim
    Dagilma --> HaydutCetesi: Umutsuz/Kinci Uyeler Haydut Olur
    Dagilma --> IntikamTarikat: Guclu Hayatta Kalan 1-3 Yil Sonra Yeni Klan Kurar
    IntikamTarikat --> AktifGuc
```

### A. NPC'lerin Yeni Klan veya Tarikat Kurması
1. **Gezgin Yetişimci Yükselişi:** Haritada tek başına avlanıp **Alem 2 (Temel Kurma) veya üstüne** ulaşan, cebinde `400D+` Ruh Taşı biriktiren hırslı bir Gezgin Yetişimci, boş bir dağ zirvesinde veya terk edilmiş bir harabede **yeni bir Klan/Tarikat kurabilir**!
   - *Örn:* Ansiklopedide ve kronikte duyuru düşer: *"⚡ Gezgin Usta Karahan (Sv.44), Gök Fırtına Yaylası'nda **Karahan Kılıç Klanı**'nı kurdu!"*
2. **İç Bölünme (Tarikat Çatlağı):** Bir tarikatın Kıdemlisi ile Patriği arasında sadakat `< 20` seviyesine düşerse, o Kıdemli yanına 3–5 sadık müriti alıp ayrılarak **rakip bir tarikat** kurar!
3. **Klanın Tarikata Yükselmesi:** Oyuncunun kendi klanı (veya herhangi bir NPC klanı) yeterli güce ve üye sayısına ulaşınca törenle **Tarikat** statüsüne yükselir, etrafındaki ölümlü krallıklara himaye teklif edebilir.

### B. Bir Klan / Tarikat / Krallığın Yıkılması
Bir faksiyon şu 3 şarttan biri gerçekleştiğinde **resmen yıkılır (`status: 'destroyed'`)**:
1. Son kalesi/konağı fethedilip yakılır veya ele geçirilir **VE** lideri savaşta ölür/esir düşer.
2. Tüm yetiştirici üyeleri savaşta/baskında yok edilir (üye sayısı `0`).
3. Hazine iflas eder (`stones < 0` 3 mevsim boyunca) ve son üyeler de terk eder.

### C. Hayatta Kalanların Dağılması, Göç Etmesi ve İntikam Döngüsü
Bir klan veya tarikat yıkıldığında hayatta kalan üyeler "silinip kaybolmaz"! Her hayatta kalan NPC, kendi kişiliğine ve seviyesine göre **gerçek bir göç kararı** verir:
1. **Başka Şehre / Kıtaya Göç (Mülteci Grubu):** Hayatta kalanlar bir *Mülteci Kafile*si oluşturup haritada yürüyerek en yakın dost şehre veya başka bir kıtaya göç eder. Yolda haydutlara yakalanabilirler — **oyuncu onları kurtarırsa minnetle oyuncunun tarikatına katılabilirler!**
2. **Başka Tarikata Sığınma:** Yetenekli iç müritler başka büyük tarikatlara başvurup üye olur (Ansiklopedide *"Eski Kızıl Ocak üyesi, Kara Lotus'a sığındı"* yazar).
3. **Haydut / Sürgün Çetesi Kurma:** Kinci veya acımasız üyeler dağ geçitlerine çekilip **Sürgün Haydut Çetesi** kurar, özellikle kendilerini yıkan tarafın kervanlarına pusu atar!
4. **İntikam Yemini ve Geri Dönüş:** Yıkılan klanın yüksek potansiyelli bir genci (tıpkı roman kahramanları gibi!) gizli bir mağaraya çekilip yıllarca güçlenir; 2–3 oyun yılı sonra yüksek seviyeyle dönüp klanını yeniden kurar ve kendisini yıkan kişiye (oyuncuya veya rakip tarikata) **Kan Davası** açar!

---

## 3.3. Ölümlü Köyleri Keşfetme ve Ruhsal Kök Taraması (Mürit Toplama Seferi)

Yetiştirme dünyasının kalbi, ölümlü köylerden elmas gibi parlayan ruhsal köklü gençleri bulup çıkarmaktır:

1. **Köye Seyahat veya Elçi Gönderme:**
   - Oyuncu bizzat 18 ölümlü köyden birine gider (veya `🧭 Elçi` rolündeki müritini gönderir).
   - Köy etkileşim panelinde **`🔮 Ruhsal Kök Taraması Yap`** butonuna dokunur (her köy her mevsimde / 25 günde 1 kez taranabilir; yeni nesil büyüdükçe tekrar taranır).
2. **Kök Test Taşı Aşaması (Dokunmatik Kart Seçimi):**
   - Köy meydanında 3–5 genç aday sıraya girer ve Test Taşına elini koyar. Taş, adayın kök kalitesine göre parlar:
     - **Gri (Kök Yok — `%45`):** Yetiştirici olamaz, ama tarikatın **Hizmetkâr / Çiftçi / Madenci / Piyade** kadrosuna alınabilir.
     - **Yeşil (Sıradan Kök — `%32`):** Standart Dış Mürit adayı (`Qi ×1.0`).
     - **Mavi (Üstün Kök — `%15`):** Hızlı gelişen İç Mürit adayı (`Qi ×1.45`).
     - **Mor (Gök Kökü — `%6`):** Nadir deha (`Qi ×2.1`, özel element bonusu)!
     - **Altın (Efsanevi / Kadim Kök — `%2`):** Yüzyılda bir çıkan efsane (`Qi ×3.2`, doğuştan kılıç/yıldırım niyeti)! **Duyulursa rakip tarikatlar da bu çocuğun peşine düşer!**
3. **İkna ve Rekabet Mekanikleri:**
   - Her adayın kendi **Türkçe adı, yaşı (`12–19`), elementi, kişilik özelliği** (*Çalışkan, Sadık, Savaşçı, Simyacı, Hırslı, Kibirli*) vardır.
   - Adayı almak için 3 yol:
     - `💰 Aileye Çeyiz/Destek Öde` (Ruh Taşı vererek gönül rızasıyla al — yüksek sadakat).
     - `⛩️ Tarikat İtibarıyla Davet Et` (Oyuncunun alemi veya tarikat şöhreti yüksekse ücretsiz katılır).
     - `⚔️ Rakip Elçiyle Düello Et` (Eğer o sırada köyde rakip bir tarikatın elçisi varsa, çocuk için kılıç çekersiniz; kazanan adayı alır!).

---

## 3.4. Mürit Eğitimi, Görevlendirme ve Canlı Bölük Komuta Sistemi

Toplanan müritler sadece bir sayı değildir; her biri haritada yürüyen, güçlenen ve emir alan gerçek karakterlerdir:

### A. Eğitim ve Yetiştirme Araçları
1. **📜 Meydan Vaazı / Toplu Ders (Her 10 Günde 1):** Oyuncu tarikat meydanında Dao anlayışını anlatır. Katılan tüm müritler oyuncunun alemine göre toplu Qi ve teknik ustalığı kazanır; bir kısmı anında seviye atlar!
2. **🌟 Özel Çırak (Usta–Çırak Bağı, Maks 3 Kişi):** En güvendiğin ve en yüksek köklü müritleri şahsi çırağın yaparsın. Onlara kendi çantandan **silah, zırh, ruhsal hap ve teknik parşömeni** verebilirsin; normal müritlerden **2× hızlı** gelişirler ve sana sadakatleri maksimumdur.
3. **🛠️ 5 Tarikat İçi Rol (Tek Dokunuşla Değiştirilebilir):**
   - `⛏️ Madenci:` Yakındaki ruhsal madenlere gidip tarikat hazinesine düzenli Ruh Taşı taşır.
   - `🌿 Simyacı / Toplayıcı:` Ot toplar ve Simya Ocağında tarikat için ücretsiz Qi Hapı üretir.
   - `🛡️ Nöbetçi:` Tarikat konağını, Yıldırım Sütunlarını ve bağlı köyleri haydut/canavar/baskınlardan korur.
   - `🧭 Elçi / Keşifçi:` Haritada ölümlü köyleri gezip yüksek köklü aday söylentisi getirir (hatta izninle doğrudan mürit toplar).
   - `⚔️ Savaş Bölüğü:` Seninle birlikte haritada gezen, savaşan, avlanan aktif yoldaş grubun!

### B. Ekranda %100 Dokunmatik Bölük Komuta Çubuğu (Bannerlord Tarzı)
Yanında `1–5` kişilik Savaş Bölüğü (mürit + yoldaş) varken, ekranın sol üst veya orta-üst kenarında tek dokunuşla açılıp kapanan **kompakt 4 butonlu Komuta Çubuğu** bulunur:
- **`🛡️ KORU (Formasyon)`:** Bölük etrafında koruyucu çember/hilal dizilimi kurar, yaklaşan düşmanları keser.
- **`⚔️ HÜCUM`:** Tüm bölük kilitli hedefe veya çevredeki düşmanlara tam güçle saldırır, tekniklerini kullanır.
- **`📍 MEVZİLEN`:** Oldukları noktaya bayrak dikerler ve o bölgeyi (örn. bir geçidi veya köy kapısını) savunurlar.
- **`🏃 GERİ ÇEKİL`:** Bölük savaştan kopup güvenli mesafeye çekilir ve yaralılar otomatik medite olur.

### C. Otonom Sefer Gönderme (Uzaktan Görev)
Oyuncu tarikat panelinden 2–4 mürit seçip haritadaki bir **Ruh Yaratığı Yuvasına, Kadim Harabeye veya Maden Damarına** sefere yollayabilir. Bu ekip haritada **gerçek bir Sefer Grubu (Party)** olarak yola çıkar! Oyuncu isterse haritada onları izleyebilir, başları derde girerse koşup yardımlarına yetişebilir!

---

# BÖLÜM 4: AKILLI OTONOM NPC YAPAY ZEKÂSI, SEFER GRUPLARI VE 60 FPS HİBRİT SİMÜLASYON

## 4.1. Her NPC'nin Kendi Aklı: Utility AI (Fayda Tabanlı Karar Motoru)

Mevcut oyundaki "rastgele dolaşan kukla NPC" mantıksızlığını tamamen ortadan kaldırıyoruz. Her isimli NPC ve her harita grubu (Party), her 1–2 oyun saniyesinde (veya makro simülasyonda her oyun gününde) kendi durumunu değerlendirip **en mantıklı kararı** veren bir **Utility AI** çalıştırır:

### NPC Durum Değişkenleri
Her NPC şu gerçek verilere sahiptir:
- `hp / maxHp`, `mp / maxMp`, `qi / maxQi`, `realm / tier / level`, `age / maxAge`
- `stones` (kişisel ruh taşı), `inv` (ot/hap), `loyalty` (tarikatına sadakat `0–100`)
- `personality`: `['Dürüst', 'Hırslı', 'Kinci', 'Tüccar', 'Münzevi', 'Savaşçı']`
- `goals`: Kişisel hedefi (*"Alem 2'ye atlamak", "Klanımın intikamını almak", "500D Taş biriktirip kendi klanımı kurmak", "Kıdemli olmak"*)
- `relations`: Diğer NPC'ler ve oyuncuyla ilişkisi (`-100` Kan Düşmanı ↔ `+100` Kan Kardeşi).

### Utility AI Karar Puanlama Örneği
```
Skor(İyileş / Kaç)      = (1 - hp/maxHp) × 120   [HP < %30 ise en yüksek öncelik!]
Skor(Atılım Yap)        = (qi >= maxQi) ? 150 : 0 [NPC gerçekten seviye & alem atlar!]
Skor(Qi Damarında Medite)= (1 - qi/maxQi) × 70 + (kişilik === 'Münzevi' ? 25 : 0)
Skor(Ruh Yaratığı Avla) = (hp/maxHp > 0.75) × (65 + (kişilik === 'Savaşçı' ? 25 : 0))
Skor(Kaynak Topla/Sat)  = (stones < 50 ? 80 : 30) + (kişilik === 'Tüccar' ? 30 : 0)
Skor(Köyden Mürit Tara) = (rol === 'elçi' && tarikatÜyeAz) ? 95 : 0
Skor(Tarikat Binası Bas)= (tarikatHazine >= maliyet) ? 90 : 0
Skor(Rakibe Saldır)     = (düşmanYakın && kendiGücü > rakipGücü × 0.85) ? 105 : 10
```

**Sonuç:**
- Akıllı bir NPC, kendisinden 30 seviye yüksek bir canavara veya oyuncuya intihar edercesine saldırmaz — **güç farkını ölçer**, zayıfsa kaçar veya grup toplar!
- Yaralanan NPC ölümü beklemez; geri çekilip hap içer veya güvenli bölgede medite olur.
- Qi'si dolan NPC gerçekten **Atılım yapar** (`Sv.8 → Sv.9 → Alem 2`), etrafında ışık patlaması olur ve üstündeki seviye etiketi canlı yükselir!
- Tarikat müritleri topladıkları taş ve otların bir kısmını kendi tarikat hazinesine yatırır; hazinesi büyüyen NPC tarikatları **kendi Simya Ocağını, Teknik Kitaplığını ve Yıldırım Sütunlarını otomatik yükseltir!**

---

## 4.2. Haritada Yaşayan Sefer Grupları (Parties) ve Birbirleriyle Mücadeleler

Artık 100× haritada sadece tek başına gezen canavarlar olmayacak. Bannerlord'daki gibi haritada **6 farklı canlı Sefer Grubu (Party)** tipi gerçek rotalar üzerinde hareket edecek:

| Grup Tipi | İçeriği | Haritadaki Görevi & Davranışı |
|---|---|---|
| **🏹 Ruh Yaratığı Avcı Grubu** | 2–5 yetişimci (aynı klandan veya paralı avcı loncasından) | Kendi seviyelerine uygun ruh yaratığı yuvalarına gider, yaratıkları avlar, çekirdek/ot toplar ve şehre dönüp satar. |
| **🧭 Tarikat Keşif & Harabe Ekibi** | 1 Kıdemli + 3–4 İç/Dış Mürit | Kadim harabelere, nadir Qi damarlarına veya yeni keşfedilen hazine noktalarına sefer düzenler. |
| **📜 Tarikat Elçi Kafilesi** | 1 Elçi + 2 Muhafız | Ölümlü köylere gidip `Ruhsal Kök Taraması` yapar; bulduğu yetenekli gençleri koruma altında tarikatına götürür! |
| **🐪 Ticaret Kervanı** | 1 Tüccar + 2–4 Kervan Muhafızı | Şehirler ve tarikatlar arasında ucuz ürünü alıp pahalı yerde satar; haritada gerçek yolları takip eder. |
| **⚔️ Krallık Devriyesi / Savaş Ordusu** | 1 Komutan + 4–10 Piyade/Şövalye (+1 Saray Yetiştiricisi) | Köyleri haydut/canavarlardan korur; savaş durumunda rakip krallığın kalesine yürür. |
| **💀 Haydut / İblis Yağmacı Çetesi** | 3–6 kanun kaçağı veya yıkılmış tarikat sürgünü | Ormanlarda ve geçitlerde pusu kurar; zayıf kervanlara, avcı gruplarına ve mültecilere saldırır! |

### Gruplar Arası Gerçek Çatışmalar ve Oyuncunun Müdahalesi
- **Kaynak Kavgası:** İki farklı tarikatın Avcı Grubu aynı nadir Ruh Yaratığı sürüsüne veya Kadim Harabeye denk gelirse **önce sözlü uyarı, sonra açık çatışma** çıkar!
- **Pusu & Kurtarma:** Bir Haydut Çetesi bir Ticaret Kervanını veya Mülteci Kafilesini sıkıştırıp savaşırken oyuncu oradan geçebilir!
  - Oyuncu **Kervanı kurtarırsa:** Büyük itibar, ücretsiz nadir eşya ve o şehirde kalıcı `%15` indirim kazanır!
  - Oyuncu **iki rakip tarikatın savaşmasını uzaktan izleyip** ikisi de yorulunca son vuruşu yapıp ganimeti kapabilir (*gerçek Xianxia fırsatçılığı* — ama sağ kurtulan olursa **Kan Davası** kazanırsın!).
  - Oyuncu **rakip Elçi Kafilesinin** bulduğu Altın Köklü genci yolda ikna ederek (veya savaşarak) kendi tarikatına çekebilir!

---

## 4.3. 60 FPS Mobil Performans Garantisi: Mikro–Makro Hibrit Simülasyon Mimarisi

*"Bu kadar akıllı NPC, 48 yerleşim ve onlarca sefer grubu telefonumu kasmaz mı?"*
**HAYIR!** Bannerlord ve RimWorld'ün kullandığı **2 Katmanlı Hibrit Simülasyon (LOD AI)** mimarisi sayesinde telefon sabit 60 FPS kalır:

1. **Mikro Katman (Aktif Çember — Oyuncunun `1.400 px` Çevresi):**
   - Bu alandaki tüm NPC'ler, sefer grupları, canavarlar ve kervanlar **gerçek 64×64 piksel karakterler** olarak fizik, çarpışma, teknik, mermi ve animasyonlarla birebir çalışır.
   - Ekranda aynı anda en fazla ~25–35 aktif birim bulunur → mobil GPU/CPU için çok hafif!
2. **Makro Katman (Uzak Kıtalar — `> 1.400 px`):**
   - Uzak kıtalardaki sefer grupları harita üzerinde tek bir hafif veri düğümü (`{ x, y, targetX, targetY, members[], power, goal }`) olarak hareket eder.
   - Her **1 oyun gününde** (veya her 2 saniyede 1 hafif tikle) uzak karşılaşmalar, av sonuçları, tarikat hazine büyümeleri, köy taramaları ve faksiyon savaşları **O(1) matematiksel çözümleme** ile hesaplanır ve önemli olaylar **Canlı Ansiklopedi / Kronik**'e yazılır!
   - Oyuncu bir uzak gruba yaklaştığında (veya Harita/Gezinme modunda oraya odaklandığında) o grup **anında sorunsuzca Mikro Katmana (gerçek piksel birimlere)** dönüşür!


---

# BÖLÜM 5: 64×64 YÜKSEK DETAYLI PİKSEL SANAT MOTORU, ALEM KIYAFET EVRİMİ VE BANNERLORD TARZI DOKUNMATİK MENÜLER

## 5.1. 64×64 / 96×96 Katmanlı Piksel Sprite Motoru (`src/sprites64.js`)

Kullanıcının haklı olarak belirttiği *"pikseller kötü, 64×64 veya daha fazla olabilir, level atladığında havalı kıyafetler, silahlar, efektler, animasyonlar olsun"* hedefi için mevcut kaba `fillRect` kutularını tamamen emekliye ayırıyoruz.

### Teknik Mimari: Sıfır Dış Dosya Hatalı, Önbellekli 64×64 Piksel Motoru
- **Çözünürlük:**
  - İnsanlar, Oyuncu, İsimli NPC'ler, Müritler: **`64×64` piksel kanvas** (ekranda keskin `image-rendering: pixelated` ile çizilir).
  - Binekli Karakterler & Büyük Ruh Yaratıkları: **`80×80` piksel kanvas**.
  - Alem Bossları, Ejderhalar & Tarikat Binaları: **`96×96` – `128×128` piksel kanvas**.
- **Sanat Kalitesi Kuralları (Gerçek Piksel Sanatı):**
  - **Renkli Koyu Kontur (*Colored Outlines*):** Sert siyah çizgi yerine her malzemenin koyu gölgesiyle dış kontur (örn. yeşim cübbe için derin zümrüt kontur, altın zırh için koyu bronz kontur).
  - **3–4 Tonlu Işık & Gölge (*Hue-Shifted Shading*):** Düz tek renk yok; üst-soldan gelen ışıkla highlight, ana ton, gölge ve derin kıvrım tonları.
  - **Piksel Kumaş & Metal Dokusu:** Cübbe eteklerinde altın şeritler, zırh omuzluklarında parlama pikselleri, saç telleri, göz parlaması, bel kuşağı ve asılı yeşim kolye detayı!
- **Performans (LRU Sprite Önbelleği):** Her `(görünümAnahtarı, animasyonDurumu, kareNo)` kombinasyonu ilk çizildiğinde bir kez `OffscreenCanvas` (veya mini `<canvas>`) üzerine çizilip önbelleğe alınır; sonraki karelerde tek bir `ctx.drawImage(...)` çağrısıyla **0.02 ms**'de çizilir!

### 7 Katmanlı Kâğıt-Bebek (Paper-Doll) Sistemi
Her karakter dinamik olarak 7 katmandan birleştirilir:
1. **Zemin & Aura Katmanı:** Yumuşak gölge + Alem 2'den itibaren dönen **Dao Formasyon Çemberi** / rune halkası.
2. **Sırt Katmanı:** Dalgalanan pelerin, kınında kılıç, yüksek alemlerde **sırtında süzülen 3–9 adet Uçan Kılıç Halkası** veya **İlahi Enerji Kanatları**.
3. **Bacak & Çizme Katmanı:** Yürürken/koşarken 4 kareli adım ve cübbe eteği dalgalanması.
4. **Gövde & Kıyafet/Zırh Katmanı:** Alemine, tarikatına ve giydiği zırha göre tam detaylı cübbe/zırh.
5. **Baş, Yüz, Saç & Başlık Katmanı:** Yüz ifadesi (savaşta çatık kaş, meditasyonda kapalı göz), uzun dalgalanan xianxia saçı, saç tokası, yeşim taç veya imparator miğferi.
6. **Silah & El Katmanı:** Takılı olan silahın gerçek 64×64 piksel çizimi (Demir Kılıç, Yeşim Kılıç, Gök Mızrağı, Ruhsal Yay, Yıldırım Asası, Uçan Kılıç Dizisi, Dao Kılıcı) — saldırı karesinde silahın açısı ve ışıklı kesik izi değişir!
7. **Üst Efekt & İlahi Hale Katmanı:** Başın arkasında dönen ilahi ışık halesi, omuzlardan yükselen element kıvılcımları (Ateş, Yıldırım, Buz, Yeşim, Altın Dao).

---

## 5.2. 13 Ana Alem Boyunca Havalı Kıyafet, Zırh ve Aura Evrimi

Seviye ve alem atlamak artık sadece bir sayı artışı değil, **göz kamaştıran bir görsel dönüşüm** olacak:

| Alem | Türkçe Adı | Kıyafet & Zırh Evrimi (64×64 Piksel) | Saç / Taç & Sırt Aksesuarı | Zemin & Aura Efekti |
|---|---|---|---|---|
| **1** | Ölümlü Beden | Sade kenevir/keten köy tuniği, deri kemer, bez çizme | Kısa dağınık saç, basit bez bant | Yok (hafif toz izi) |
| **2** | Qi Toplama | Tarikat işlemeli yeşim/lacivert mürit cübbesi, kumaş kuşak | Toplu topuz, ahşap saç tokası | Zayıf yeşim kıvılcımları |
| **3** | Temel Kurma | Gümüş kenarlı ipek savaş cübbesi + hafif omuzluk | Gümüş saç tokası, kısa pelerin | Ayak altında ince Qi halkası |
| **4** | Altın Çekirdek | Altın işlemeli zırhlı cübbe, göğüste parlayan altın çekirdek mührü | Altın taç, uzun dalgalanan pelerin | Dönen altın enerji halkası |
| **5** | Başlangıç Ruhu | Süzülen gök ipeği cübbe, omuzlarda ruhsal kristal plakalar | Sırtında **3 dönen Uçan Kılıç** | Havada süzülme (yürürken hafif uçuş!) |
| **6** | Ruh Dönüşümü | Mor-altın yıldırım/alev nakışlı kadim büyük usta zırhı | Parlayan yeşim taç + enerji atkısı | Çift katmanlı Dao formasyon çemberi |
| **7** | Boşluk Arındırma | Yıldız gecesi pelerini (içinde parlayan yıldız pikselleri!) | Sırtında **5 Uçan Kılıç** + ince ilahi hale | Uzay kırılması parçacıkları |
| **8** | Beden Birleşmesi | Ejderha pullu ruhsal imparator zırhı, parlayan rünlü kolçaklar | İmparator tacı + uzun ışık pelerini | Adım attıkça zemin rünleri yanar |
| **9** | Büyük Çarpışma | Gök gürültüsü işlemeli antik savaş lordu cübbesi | Sırtında **7 Uçan Kılıç** + şimşek halesi | Etrafında küçük yıldırımlar çakar |
| **10** | Yükseliş (Aşkın) | Beyaz-altın saf göksel ipek cübbe, ışık kanatlı omuzluk | Yüce Göksel Taç + çift ışık halesi | Gökyüzünden süzülen ışık huzmeleri |
| **11** | Gerçek Ölümsüz | Kristal-altın ölümsüz kral zırhı, süzülen altın kurdeleler | Sırtında **9 Uçan Kılıç Halkası** | Geniş altın-yeşim kutsal alan |
| **12** | Altın Ölümsüz | Güneş-Ay nakışlı kadim imparator cübbesi | Başın arkasında dönen **Güneş-Ay Diski** | Geceleri bile etrafı gündüz gibi aydınlatır |
| **13** | Yüce Dao Lordu | Evrensel kozmik cübbe, süzülen Dao sembolleri | **Kozmik Dao Tacı + İlahi Kanatlar** | Tüm ekranı etkileyen kutsal Dao halesi |

*(Ayrıca oyuncu **Karakter / Ekipman** ekranından dilediği açılmış kıyafet/zırh görünümünü kozmetik olarak seçip giyebilir!)*

---

## 5.3. Çok Kareli Akıcı Animasyonlar ve Savaş Efektleri

Her 64×64 karakter **8 gerçek animasyon durumuna** sahip olacak:
1. **`idle` (2–4 kare):** Nefes alma, saç ve pelerin hafif rüzgârda salınımı.
2. **`walk / run` (4 kare):** Akıcı adım, cübbe eteği savrulması, koşarken hafif öne eğilme ve ayak tozu.
3. **`attack_1 / attack_2 / attack_3` (3×3 kare):** 3'lü kombo için **3 farklı vuruş pozu** (sağdan yatay kesik → soldan çapraz kesik → 360° dönen bitirici kesik + geniş hilal enerji dalgası!). Yayda germe+bırakma, mızrakta ileri saplama, asada göğe kaldırma!
4. **`cast` (3 kare):** İki parmakla **Xianxia Kılıç/Büyü Mührü** kaldırma + ayak altında büyüyen element mührü.
5. **`parry` (2 kare):** Kılıcı çapraz savunma pozisyonuna alma + mükemmel parry anında ekran çapında altın kıvılcım çakması!
6. **`dash / jump` (2 kare):** Havada akrobatik sıçrama, atılırken 4 adet yarı saydam gölge kopyası (*afterimage*).
7. **`meditate` (4 kare):** Bağdaş kurup (Lotus oturuşu) yerden 12 piksel havaya yükselme, etraftaki Qi parçacıklarının karakterin göğsüne spiral çekilmesi!
8. **`hurt / death` (2 kare):** Geri savrulma, beyaz darbe flaşı, yenilince diz çökme / ruhsal kıvılcımlara dağılma.

---

## 5.4. Bannerlord Tarzı %100 Dokunmatik Oyuncu Menüleri ve Canlı Ansiklopedi

Oyuncunun istediği *"Bannerlord gibi oyuncu menülerinden de faydalan"* vizyonunu, mobil yatay ekrana (`844×390` ve üstü) mükemmel sığan **6 ana dokunmatik sekme** ile kuruyoruz:

1. **👤 Karakter & Ekipman (Bannerlord Character Screen):**
   - Sol panelde **canlı dönen 64×64 (2× yakınlaştırılmış) karakter önizlemesi**!
   - Sağ panelde 6 ekipman yuvası (*Silah, Zırh/Cübbe, Taç/Başlık, Yeşim Tılsım, Binek, Pet*) + detaylı organik istatistikler (`HP, MP, ATK, DEF, Hız, Zırh Delme, Qi Hızı, Ömür, Hap Toksisitesi`).
2. **⛩️ Klan & Tarikat Yönetimi (Bannerlord Clan Screen):**
   - **Üyeler & Müritler:** Her üyenin 64×64 portresi, seviyesi, ruhsal kökü, sadakati ve tek dokunuşla **Rol Değiştirme** (`Savaş Bölüğü / Madenci / Simyacı / Nöbetçi / Elçi`) + **Özel Çırak Yap** + **Ekipman/Hap Ver**.
   - **Binalar & Diziler:** Simya Ocağı, Teknik Kitaplığı, Yıldırım Sütunları, Mürit Yatakhanesi yükseltmeleri.
   - **Seferler:** Haritadaki aktif mürit seferlerinin canlı durumu ve yeni sefer gönderme.
3. **⚔️ Bölük & Ordu Yönetimi (Bannerlord Party Screen):**
   - Yanındaki Savaş Bölüğü (`1–5` kişi), toplam bölük gücü, yaralı durumu, dizilim seçimi (*Çember / Kama / Okçu Hattı*) ve hızlı iyileştirme.
4. **👑 Diplomasi, Krallıklar & Himaye (Bannerlord Kingdom Screen):**
   - Aktif tüm Klanlar, Tarikatlar ve Krallıklar (yeni kurulanlar dahil!), himaye anlaşmaları, ittifaklar, savaşlar, haraç gelirleri ve barış/savaş ilanları.
5. **📚 Canlı Ansiklopedi (Bannerlord Encyclopedia — Tek Dokunuşla Arama & Filtre):**
   - 5 sekme: **Kişiler (Tüm İsimli NPC'ler)** · **Klanlar & Tarikatlar (Aktif + Yıkılanlar!)** · **48 Yerleşim (Şehir/Kale/Köy/Tarikat)** · **Kadim Tarih & Kronik** · **Ruh Yaratıkları & Bosslar**.
   - Herhangi bir isme dokununca onun son görüldüğü kıta, seviyesi, dostları/düşmanları ve geçmişi anında açılır; **"🗺 Haritada Göster"** butonuyla direkt üstüne odaklanırsın!
6. **🎒 Çanta, Ticaret & Simya:**
   - Bölgesel fiyat karşılaştırmalı ticaret (örn. *"Söğütlü'de Ruhsal Ot ucuz `8D`, Külhan'da pahalı `18D`!"*), hap toksisitesi barı ve yüksek saflıkta simya üretimi.

---

# BÖLÜM 6: DERİN EKONOMİ, ORGANİK DENGE, VERİ ŞEMALARI VE FAZ 10 → FAZ 16 YOL HARİTASI

## 6.1. Gerçekçi Ekonomi ve Hap Toksisitesi Dengesi

- **Bölgesel Arz–Talep Fiyatları:** Her şehir ve köy, kendi ürettiği malı ucuza satar (`×0.75`), kıtasında bulunmayan malı pahalıya alır (`×1.45`). Böylece oyuncu (ve NPC kervanları) gerçekten ticaret yaparak zenginleşebilir!
- **Köy Refahı (`0–100`):** Haydutlardan korunan ve ticareti canlı köylerin refahı yükselir → daha fazla vergi/haraç ve daha yüksek ruhsal köklü genç çıkma şansı! Yağmalanan köyler fakirleşir.
- **Hap Toksisitesi (`0–100`):** Art arda çok fazla düşük kalite Qi Hapı içmek toksisiteyi artırır (`+18/hap`). Toksisite `> 70` olursa hap verimi yarıya düşer; **Meditasyon yapmak** veya **Arındırma Otu** kullanmak toksisiteyi hızla temizler. Böylece meditasyon + avlanma + simya dengesi mükemmel korunur.
- **Organik Denge (Alem Baskısı KESİNLİKLE YOK):**
  - Hasar formülü daima saf ve şeffaf kalır:
    $$\text{Net Hasar} = \max\left(1,\; \text{ATK} \times \text{TeknikÇarpanı} \times \frac{100}{100 + \text{DEF} \times (1 - \text{ZırhDelme})}\right)$$
  - Seviye atlama hızı sabır ve taktik gerektirir; büyük atılımlar (Ana Alem geçişleri) **Gök Sınavı (Yıldırım Tribülasyonu)** ile taçlanır.

## 6.2. Regresyon Kader Çarkı (Anlamlı Yeniden Doğuş)

Öldüğünde veya ömrün bittiğinde zamanı geriye sarmak sadece bir sıfırlama değil, **gerçek bir regresör avantajı** olur:
- **Hafızada Kalan Sırlar:** Önceki hayatında keşfettiğin 48 yerleşim, gizli harabeler ve hangi köyde **Altın Köklü deha** doğduğu hafızanda kalır!
- **Kader Değiştirme Bonusları:** Kızıl Gece'yi engellemek, yıkılacak bir dost klanı önceden kurtarmak veya bir ihaneti başlamadan durdurmak kalıcı **Kader Puanı & İdrak** kazandırır.
- **Kalıcı Miras:** Öğrendiğin teknik ustalıkları, Dao Derleyicisi yazılımların, İdrak puanların ve açtığın kozmetik/kıyafet unvanları korunur.

## 6.3. Temel Veri Şemaları (Temiz & Modüler Mimari)

Mevcut çalışan yapıyı bozmadan, yeni sistemleri temiz ES modülleri olarak ekleyeceğiz:
- `src/world_geo.js` — 6 gerçekçi fraktal kıta çokgeni, yükselti/biyom fonksiyonları, dağdan denize nehirler, köprüler ve yol ağı.
- `src/settlements.js` — 48 yerleşim verisi (Şehir, Kale, Köy, Tarikat, Harabe), nüfus/refah/pazar fiyatları ve köy tarama motoru.
- `src/sprites64.js` — 64×64 / 96×96 katmanlı piksel sanat üreticisi, 13 alem kıyafet/zırh/silah/aura paleti ve LRU sprite önbelleği.
- `src/parties.js` — Haritada gezen Avcı Grupları, Keşif Ekipleri, Elçiler, Kervanlar, Ordular, Haydutlar ve Makro–Mikro geçiş motoru.
- `src/npc_ai.js` — Utility AI beyin motoru, otomatik meditasyon/av/seviye atlama, dinamik klan/tarikat kuruluşu, yıkılışı ve hayatta kalan göçü.
- `src/encyclopedia.js` — Bannerlord tarzı Canlı Ansiklopedi, Karakter/Ekipman, Mürit/Bölük Yönetimi ve Diplomasi arayüzleri.

## 6.4. Bozmadan Adım Adım Uygulama Yol Haritası (Faz 10 → Faz 16)

Her faz ayrı ayrı kodlanacak, `node --check` + masaüstü (`1280×720`) + mobil yatay (`390×844`) tarayıcı testinden geçmeden GitHub'a gönderilmeyecek, eski kayıtlarla %100 uyumlu kalacak:

| Faz | Odak Alanı | Teslim Edilecek Somut Özellikler |
|---|---|---|
| **Faz 10** | **Gerçekçi Kıta Coğrafyası & 48 Yerleşim** | Elips kıtaların yerine 64–96 köşeli fraktal kıyılar, yükselti biyomları, gerçek nehirler/köprüler, taş yol ağı ve 48 yerleşim (6 Şehir, 12 Kale, 18 Köy, 6 Tarikat, 6 Harabe) + her yerleşime dokunarak girilen Yerleşim Paneli. |
| **Faz 11** | **64×64 Piksel Motoru & Alem Kıyafet Evrimi** | `src/sprites64.js` 64×64 katmanlı piksel sanat motoru (Bosslar 96×96), 13 Alem boyunca evrimleşen havalı cübbeler/zırhlar/taçlar/uçan kılıç halkaları, çok kareli saldırı/koşma/meditasyon/parry animasyonları ve canlı Karakter Ekranı önizlemesi. |
| **Faz 12** | **Klan/Tarikat/Krallık Farkı, Köy Taraması & Bölük Komutası** | 18 ölümlü köyde `🔮 Ruhsal Kök Taraması`, Türkçe isimli mürit toplama, Vaaz/Özel Çırak/5 Rol atama, ekranda 4 butonlu **Dokunmatik Bölük Komuta Çubuğu** (`KORU / HÜCUM / TUT / ÇEKİL`) ve Himaye Sözleşmeleri. |
| **Faz 13** | **Dinamik Kuruluş, Yıkılış & Hayatta Kalanların Göçü** | Güçlü NPC'lerin yeni klan/tarikat kurması, tarikat bölünmeleri, merkez düşünce faksiyon yıkılışı, hayatta kalanların Mülteci/Göçmen/Haydut/İntikamcı olarak haritaya dağılıp yeni hayat kurması. |
| **Faz 14** | **Akıllı Otonom NPC AI & Harita Sefer Grupları** | Utility AI (otomatik meditasyon, av, seviye atlama, kendi tarikatını büyütme), haritada ruh yaratığı avına çıkan Avcı/Keşif/Elçi/Kervan/Haydut grupları, rakip grup çatışmaları ve 60 FPS Mikro–Makro hibrit motoru. |
| **Faz 15** | **Bannerlord Tarzı Ansiklopedi & Derin Ekonomi** | 5 sekmeli Canlı Ansiklopedi (Kişiler, Klanlar+Yıkılanlar, 48 Yerleşim, Tarihçe, Yaratıklar), bölgesel dinamik pazar fiyatları, köy refahı ve Hap Toksisitesi dengesi. |
| **Faz 16** | **Regresyon Kader Çarkı, 10.000 Yıllık Tarih & Play Store Hazırlığı** | Regresyonda harita/deha hafızası, hikâye sonları, son denge/performans cilası ve isteğe bağlı Capacitor + GitHub Actions ile Android `.apk` / `.aab` üretimi. |

---

> [!TIP]
> **Onay & Başlangıç:** Bu Master Plan v3'ü inceleyip onayladığında (veya eklemek/değiştirmek istediğin bir detay varsa söylediğinde), doğrudan **Faz 10: Gerçekçi Kıta Coğrafyası & 48 Yerleşim** veya istersen önce **Faz 11: 64×64 Piksel Motoru & Kıyafet Evrimi** ile başlayabiliriz!


---

# BÖLÜM 7: 48 YERLEŞİMİN TAM KATALOĞU, KITA ATLASI VE TİCARET YOLLARI AĞI

Her yerleşimin haritada **neden orada bulunduğu**, **ne ürettiği**, **hangi krallık veya tarikatın himayesinde olduğu** ve **oyuncuya hangi özgün fırsatı sunduğu** aşağıda tek tek belirlenmiştir. Bu katalog doğrudan `src/settlements.js` veri dosyasına kaynaklık edecektir.

## 7.1. Kıta 1: Yeşim Söğüt Kıtası *(Başlangıç Kıtası — Güneybatı)*
*Coğrafi Karakter:* Söğüt Sırtı Dağları'ndan doğup güneydeki Yeşim Körfezi'ne dökülen üç kollu **Yeşim Nehri**, geniş pirinç ve ruhsal ot ovaları, kıyı boyunca uzanan 3 zümrüt ada.

| # | Yerleşim Adı | Tür | Hakim Güç | Nüfus / Refah | Ana Üretim & Pazar | Özel Mekanik & Söylenti |
|---|---|---|---|---|---|---|
| 1 | **Gölge Söğüt Konağı** | 🏡 Klan Konağı | Gölge Söğüt Klanı | 180 / 62 | Ruhsal Ot, Genç Çay | Oyuncunun evi; 3 yükseltilebilir bina, 4 klan üyesi, Kızıl Gece savunma noktası. |
| 2 | **Altınbaşak Başkenti** | 🏙️ Büyük Şehir | Altın Başak İmp. | 18.500 / 82 | Tahıl, İpek, Demir, Hap | Geniş pazar, Turnuva Arenası, Kraliyet Hanı (gezgin yetiştiriciler), Saray. |
| 3 | **Yeşim Kılıç Zirvesi** | ⛩️ Tarikat Zirvesi | Yeşim Kılıç Tarikatı | 420 / 88 | Kılıç Cevheri, Yeşim | 4 Yeşim Yıldırım Sütunu; kılıç teknikleri okulu, Altın Başak'ın himaye tarikatı. |
| 4 | **Taşköprü Hisarı** | 🏰 Kale | Altın Başak İmp. | 1.400 / 70 | Demir, Kalkan | Yeşim Nehri ana köprüsünü tutan stratejik kale; gümrük noktası. |
| 5 | **Söğütgeçidi Kalesi** | 🏰 Kale | Altın Başak İmp. | 1.150 / 65 | Kereste, Ok | Doğu sınırında Gök Fırtına deniz geçidini izleyen kıyı hisarı. |
| 6 | **Söğütlü Köyü** | 🏡 Ölümlü Köy | Altın Başak İmp. | 640 / 68 | Ruhsal Ot, Tahıl | Başlangıç köyü; ilk `🔮 Ruhsal Kök Taraması` için ideal, düşük maliyetli adaylar. |
| 7 | **Zümrütkıyı Köyü** | 🏡 Ölümlü Köy | Altın Başak İmp. | 510 / 74 | İnci, Balık, Su Otu | Deniz kenarı balıkçı köyü; su elementli ruhsal kök şansı `+%15`. |
| 8 | **Çayırbaşı Köyü** | 🏡 Ölümlü Köy | Altın Başak İmp. | 780 / 72 | At, Deri, Ot | Binek yemi ve hızlı at yetiştiriciliği; kervanların dinlenme durağı. |
| 9 | **Yeşim Ejderha Harabesi** | 🕳️ Kadim Harabe | Sahipsiz (Muhafız) | — | Kadim Kılıç Parşömeni | 1. Çağdan kalma yeşim mabedi; **Kadim Yeşim Ejderhası** (3 Fazlı Boss) yakında devriye gezer. |

## 7.2. Kıta 2: Gök Fırtına Yaylası *(Doğu Kıtası)*
*Coğrafi Karakter:* Siyah bazalt kayalıklardan oluşan yüksek platolar, yılın 60 günü şimşek çakan **Yıldırım Kanyonu**, doğuda rüzgârla oyulmuş Fırtına Takımadaları.

| # | Yerleşim Adı | Tür | Hakim Güç | Nüfus / Refah | Ana Üretim & Pazar | Özel Mekanik & Söylenti |
|---|---|---|---|---|---|---|
| 10 | **Demirtaht Başkenti** | 🏙️ Büyük Şehir | Demir Taht Krallığı | 15.200 / 76 | Çelik, Yıldırım Taşı | Ağır zırh ve mızrak dövme merkezi; savaşçı paralı asker hanı. |
| 11 | **Gök Yıldırım Zirvesi** | ⛩️ Tarikat Zirvesi | Gök Yıldırım Tarikatı | 560 / 91 | Şimşek Kristali | 6 Mor Yıldırım Sütunu; yüksek Alem 3–5 yetiştiricileri, Demir Taht'ın hamisi. |
| 12 | **Fırtına Kartalı Konağı** | 🏡 Klan Konağı | Fırtına Kartalı Klanı | 260 / 70 | Rüzgâr Tüyü, Yay | Rüzgâr okçuluğuyla ünlü bağımsız soylu klan; Gök Yıldırım ile gergin ilişki. |
| 13 | **Şimşekboğazı Kalesi** | 🏰 Kale | Demir Taht Krallığı | 1.600 / 72 | Demir, Zırh | Yıldırım Kanyonu girişini tutan dar geçit kalesi. |
| 14 | **Kartalburun Kalesi** | 🏰 Kale | Demir Taht Krallığı | 1.250 / 68 | Kereste, Gemi | Batı kıyı limanını ve kervan deniz yolunu koruyan kale. |
| 15 | **Bakırtepe Köyü** | 🏡 Ölümlü Köy | Demir Taht Krallığı | 590 / 64 | Bakır, Ruh Taşı | Maden köyü; Yıldırım/Metal ruhsal köklü aday oranı `+%18`. |
| 16 | **Rüzgârdere Köyü** | 🏡 Ölümlü Köy | Demir Taht Krallığı | 470 / 66 | Yün, Rüzgâr Otu | Yayla köyü; sık sık Gök Kartalı canavarlarının saldırısına uğrar (koruma görevi!). |
| 17 | **Bulutçayır Köyü** | 🏡 Ölümlü Köy | Demir Taht Krallığı | 620 / 70 | Tahıl, At | Kervanların Gök Fırtına'daki ana erzak ikmal köyü. |
| 18 | **Gök Rüzgârı Harabesi** | 🕳️ Kadim Harabe | Sahipsiz (Muhafız) | — | Yıldırım Tekniği | Antik fırtına dizisi kalıntısı; **Gök Rüzgârı Ankası** yuvası. |

## 7.3. Kıta 3: Kızıl Kül ve Volkan Diyarı *(Güneydoğu Kıtası)*
*Coğrafi Karakter:* Hilal biçimli volkanik ada kıtası, ortasında lav gölüne akan **Alev Nehri**, küllü siyah bozkırlar ve doğal kükürt simya kaplıcaları.

| # | Yerleşim Adı | Tür | Hakim Güç | Nüfus / Refah | Ana Üretim & Pazar | Özel Mekanik & Söylenti |
|---|---|---|---|---|---|---|
| 19 | **Külhan Başkenti** | 🏙️ Büyük Şehir | Kül Bozkırı Hanlığı | 13.800 / 71 | Obsidyen, Alev Otu | Büyük silah ve simya ocağı pazarı; ruhsal ot fiyatları çok yüksektir (ticaret fırsatı!). |
| 20 | **Kızıl Ocak Mabedi** | ⛩️ Tarikat Zirvesi | Kızıl Ocak Tarikatı | 490 / 85 | Kan Kristali, Alev | Ana düşman tarikat! Kızıl Gece baskınının kaynağı; güçlü ama iç çekişmeleri var. |
| 21 | **Alev Dövme Loncası** | 🏡 Klan Konağı | Alev Dövme Klanı | 310 / 80 | Efsanevi Silahlar | Tarafsız demirci klanı; yüksek seviye silah dövme ve özel kalıp ticareti. |
| 22 | **Obsidyen Kapı Kalesi** | 🏰 Kale | Kül Bozkırı Hanlığı | 1.550 / 69 | Obsidyen, Demir | Lav geçidini kapatan kara taş kale; Kızıl Ocak'a yakın stratejik üs. |
| 23 | **Kükürt Hisarı** | 🏰 Kale | Kül Bozkırı Hanlığı | 1.100 / 63 | Kükürt, İksir | Kuzey kıyısındaki sıcak su kaplıcalarını koruyan hisar. |
| 24 | **Külköy** | 🏡 Ölümlü Köy | Kül Bozkırı Hanlığı | 530 / 56 | Kömür, Alev Otu | Kızıl Ocak'ın ağır vergisi altında ezilen köy; oyuncu kurtarırsa sadık müttefik olur. |
| 25 | **Sıcaksu Köyü** | 🏡 Ölümlü Köy | Kül Bozkırı Hanlığı | 480 / 72 | Şifalı Su, Hap | Simya ustalarının uğrak yeri; Ateş köklü aday çıkma şansı `+%20`. |
| 26 | **Kızılbozkır Köyü** | 🏡 Ölümlü Köy | Kül Bozkırı Hanlığı | 610 / 60 | Savaş Atı, Deri | Hanlığın süvari yetiştirdiği bozkır köyü. |
| 27 | **Cehennem Ocağı Harabesi** | 🕳️ Kadim Harabe | Sahipsiz (Muhafız) | — | Alev Dao Kalıbı | Lav ortasındaki kadim demirci mabedi; **Kızıl Cehennem İblisi** bölgesi. |

## 7.4. Kıta 4: Gölge Bataklık ve Kara Orman *(Kuzeybatı Kıtası)*
*Coğrafi Karakter:* Derin sisli fiyortlar, dev kadim çınar ve kara lotus bataklıkları, yeraltı ruhsal maden tünelleri.

| # | Yerleşim Adı | Tür | Hakim Güç | Nüfus / Refah | Ana Üretim & Pazar | Özel Mekanik & Söylenti |
|---|---|---|---|---|---|---|
| 28 | **Sisliman Şehri** | 🏙️ Büyük Şehir | Sis Limanı Birliği | 16.400 / 84 | Zehir Otu, Nadir Eşya | Özgür tüccar şehri; **Sarı Hazine Cenneti**'nin en büyük dünyevi bağlantı limanı! |
| 29 | **Kara Lotus Zirvesi** | ⛩️ Tarikat Zirvesi | Kara Lotus Tarikatı | 440 / 86 | Zehir/Gölge Tekniği | Gizemli suikast ve simya tarikatı; gece saldırılarında çok tehlikeli. |
| 30 | **Gece Kurtları Konağı** | 🏡 Klan Konağı | Gece Kurtları Klanı | 290 / 73 | Gölge Kurdu Bineği | Gece avcıları; yüksek dostlukla özel Gölge Kurdu ve gece görüş tılsımı satar. |
| 31 | **Bataklık Burcu** | 🏰 Kale | Sis Limanı Birliği | 1.300 / 71 | Kereste, Zehir | Bataklık geçidini tutan ahşap-taş kale. |
| 32 | **Karanlık Geçit Kalesi** | 🏰 Kale | Sis Limanı Birliği | 1.200 / 67 | Gümüş Cevheri | Kuzeydeki buz denizine bakan gözetleme kalesi. |
| 33 | **Sislidere Köyü** | 🏡 Ölümlü Köy | Sis Limanı Birliği | 550 / 69 | Gece Otu, Mantar | Simya malzemeleri cenneti; Gölge/Su ruhsal köklü adaylar boldur. |
| 34 | **Karaçınar Köyü** | 🏡 Ölümlü Köy | Sis Limanı Birliği | 620 / 66 | Kadim Odun, Yay | Yay ve asa yapımında kullanılan kadim çınar kerestesi üretir. |
| 35 | **Batıfiyort Köyü** | 🏡 Ölümlü Köy | Sis Limanı Birliği | 440 / 74 | Balık, İnci | Deniz ticareti durağı; sık sık korsan/haydut baskınına uğrar. |
| 36 | **Kara Yıldırım Harabesi** | 🕳️ Kadim Harabe | Sahipsiz (Muhafız) | — | Gölge Kılıç Mirası | Batık kadim tapınak; **Kara Yıldırım Leviathanı** alanı. |

## 7.5. Kıta 5: Buzul Hilal Kıtası *(Dış Halka — Buz Duvarı Sınırı)*
*Coğrafi Karakter:* 360° Buz Duvarı'na paralel uzanan kırıklı buz fiyortları, kristal mağaralar, donmuş göller. Kışın donan deniz üstünden gizli adalara yürünür.

| # | Yerleşim Adı | Tür | Hakim Güç | Nüfus / Refah | Ana Üretim & Pazar | Özel Mekanik & Söylenti |
|---|---|---|---|---|---|---|
| 37 | **Buzulkapı Şehri** | 🏙️ Büyük Şehir | Kuzey Kalkanı Krallığı | 11.200 / 74 | Buz Kristali, Kürk | Buz Duvarı nöbetçilerinin lojistik başkenti; yüksek alem iksir pazarı. |
| 38 | **Buzul Kılıcı Zirvesi** | ⛩️ Tarikat Zirvesi | Buzul Kılıcı Tarikatı | 380 / 90 | Saf Buz Özü | Buz Duvarını koruyan onurlu kadim tarikat; Alem 5–8 kıdemlileri. |
| 39 | **Duvar Nöbeti Hisarı** | 🏰 Kale | Kuzey Kalkanı Krallığı | 1.800 / 78 | Buz Çeliği | Buz Duvarı ana kapısını tutan dev kale; Alem 7+ geçiş kapısı burada! |
| 40 | **Kristal Boğaz Kalesi** | 🏰 Kale | Kuzey Kalkanı Krallığı | 1.150 / 70 | Ruh Taşı | Donmuş nehir üzerindeki gümrük ve savunma hisarı. |
| 41 | **Buzkıyı Köyü** | 🏡 Ölümlü Köy | Kuzey Kalkanı Krallığı | 410 / 62 | Kürk, Buz Balığı | Soğuğa dayanıklı halk; Buz köklü nadir adaylar çıkar. |
| 42 | **Karlıvadi Köyü** | 🏡 Ölümlü Köy | Kuzey Kalkanı Krallığı | 390 / 65 | Kar Lotusu (Nadir!) | Hap toksisitesini sıfırlayan **Kar Lotusu**'nun tek doğal yetişme köyü! |
| 43 | **Donmuş Mabed Harabesi** | 🕳️ Kadim Harabe | Sahipsiz (Muhafız) | — | Buzul Dao Mührü | 2. Çağdan kalma buz zindanı; çok yüksek seviye ganimet. |

## 7.6. Kıta 6: Kutup Dao Ekseni *(Merkez Kutsal Kıta — `r < 2800`)*
*Coğrafi Karakter:* Göksel Diskin tam kalbi; 4 yönden antik köprülerle bağlanan yıldız biçimli kutsal ada, ortasında göğe yükselen çatlak **Yıldız Kulesi**.

| # | Yerleşim Adı | Tür | Hakim Güç | Nüfus / Refah | Ana Üretim & Pazar | Özel Mekanik & Söylenti |
|---|---|---|---|---|---|---|
| 44 | **Yıldızkapı Şehri** | 🏙️ Büyük Şehir | Yüce Dao Konseyi | 9.500 / 95 | Gök Taşı, İksir | Tüm kıtaların en yüksek alemli tüccar ve yetiştiricilerinin buluşma şehri. |
| 45 | **Yüce Dao Mabedi** | ⛩️ Tarikat Zirvesi | Yüce Dao Konseyi | 320 / 98 | Evrensel Teknikler | Alem 7+ büyük ustaların konseyi; kıtalar arası büyük barış/savaş kararları. |
| 46 | **Kuzey Köprü Hisarı** | 🏰 Kale | Yüce Dao Konseyi | 1.500 / 90 | Yıldız Çeliği | Merkez adanın güney giriş köprüsünü tutan kutsal hisar. |
| 47 | **Yıldızköy** | 🏡 Ölümlü Köy | Yüce Dao Konseyi | 680 / 92 | Gök Çayı, Altın Ot | Kadim soy torunlarının yaşadığı köy; Gök/Efsanevi kök şansı en yüksek yer (`%12`). |
| 48 | **Çatlak Yıldız Kulesi** | 🕳️ Kadim Harabe | Kadim Muhafızlar | — | Dao Lordu Mirası | Oyunun zirve zindanı; **Yüce Dao Muhafızı** (3 Fazlı Efsanevi Boss). |

---

# BÖLÜM 8: 64×64 PİKSEL SANAT ŞARTNAMESİ, ANATOMİ, SİLAH VE VFX KATALOĞU

Bu bölüm, `src/sprites64.js` piksel motorunun sanat yönetmenliği belgesidir. Amaç, mobilde küçük ekranda bile **hem keskin hem zengin hem de anında ayırt edilebilir** gerçek 64×64 piksel sanatı üretmektir.

## 8.1. 64×64 İnsan Karakteri Piksel Anatomi Izgarası
64×64 piksel tuvalde karakterin silueti (merkez `x = 32`, ayak tabanı `y = 58`):
- **Baş, Yüz ve Saç (`y: 10..25`, genişlik `14–18 px`):**
  - Ten tonu (3 gölge kademesi), belirgin gözler (`2×2 px` + `1 px` parlama), kaş ifadesi, yanlardan omuzlara dökülen uzun xianxia saç tutamları (`x: 22..42`), tepede saç topuzu + Alem 2'den itibaren saç tokası / Alem 4'ten itibaren **Altın/Yeşim Taç** (`y: 4..12`).
- **Omuz, Gövde ve Cübbe/Zırh (`y: 25..45`, genişlik `18–26 px`):**
  - Çapraz yakalı geleneksel doğu yetiştirme cübbesi (V-yaka konturu, göğüs arması / Alem 4+ parlayan Altın Çekirdek rünü), omuzlarda Alem 3+ katmanlı zırh plakaları, belde işlemeli kuşak + yan tarafta sallanan **Yeşim Tılsım** (`2×4 px`).
- **Kollar ve Silah Tutuşu (`y: 26..42`):**
  - Geniş sallanan cübbe yenleri (kol hareketine göre 4 karede farklı poz), ön elde takılı silahın kabzası ve tam piksel namlusu/kirişi!
- **Alt Cübbe Eteği ve Çizmeler (`y: 44..58`):**
  - Rüzgârda ve koşuda savrulan 2 katmanlı cübbe eteği, altın şerit kenarlık ve koyu deri/metal işlemeli çizmeler.
- **Sırt Katmanı (`y: 14..52`, gövdenin arkasında çizilir):**
  - Alem 3+: Rüzgârda dalgalanan uzun pelerin (4 kareli sinüs dalgası).
  - Alem 5+: Sırtın arkasında dairesel dönen **3, 5, 7 veya 9 adet parlayan Uçan Kılıç**!
  - Alem 10+: Omuzlardan açılan yarı saydam **İlahi Enerji Kanatları** ve başın arkasında dönen **Dao Güneş-Ay Halesi**!

## 8.2. 8 Silah Tipinin 64×64 Piksel ve Animasyon Tasarımı

| Silah Tipi | 64×64 Piksel Görünümü | Saldırı Animasyonu & Efekt İzi |
|---|---|---|
| **Demir / Yeşim Kılıç** | İnce çift ağızlı doğu kılıcı (*Jian*), kabzada altın püskül | 3'lü kombo: Yatay hilal → ters çapraz hilal → 360° dönen kılıç fırtınası |
| **Gök Mızrağı** | Uzun koyu ahşap/metal gövde, ucunda kızıl püskül ve gümüş mızrak başı | İleri atılan keskin saplama ışını + zırh delen şok halkası |
| **Ruhsal Yay** | Kıvrımlı boynuz/yeşim yay, parlayan enerji kirişi | Yay germe pozu + enerji okları + havada 3'lü Gök Okçusu yağmuru |
| **Uçan Kılıç Dizisi** | Elde kılıç mührü (iki parmak), etrafta süzülen 2–5 parlak kılıç | Parmak işaretiyle fırlayan, düşmanı delip bumerang gibi dönen kılıç izleri |
| **Yıldırım / Dao Asası** | Tepesinde dönen kristal küre bulunan kadim asa | Asayı göğe kaldırma + yere vurunca elektrik/alev küresi ve şimşek düşüşü |
| **Büyük Kılıç / Pala (Yeni)** | Geniş ağır gövde, altın ejderha oymalı sırt | Ağır yere indirme + yeri yaran toprak/alev dalgası |

## 8.3. Ruhsal Yaratık ve Boss Piksel Anatomisi (`64×64` → `96×96`)
- **Yeşim Tilki (`64×64`):** İnce zarif gövde, 3 (yüksek seviyede 9!) dalgalanan parlak yeşim kuyruk, sivri kulaklar, parlayan amber gözler.
- **Gök Yılanı (`64×64`):** S-kıvrımlı pullu gövde, boynuzlu ejderha-yılan başı, ağzından çıkan mavi kıvılcım dili.
- **Demir Kaplumbağa (`64×64`):** Altıgen rünlü ağır kristal-demir kabuk, yere bastıkça toz çıkaran kalın ayaklar.
- **Alev Kaplanı (`80×80`):** Kaslı gövde, sırtı boyunca yanan turuncu-altın alev yelesi, keskin pençe izi.
- **Alem Bossları (`96×96` – `128×128`):** *Kadim Yeşim Ejderhası, Gök Rüzgârı Ankası, Kızıl Cehennem İblisi, Kara Yıldırım Leviathanı, Yüce Dao Muhafızı* — her birinin kendi 96×96 detaylı piksel gövdesi, Faz II'de kırmızı/altın öfke parlaması, Faz III'te etrafında dönen kıyamet halkası!

---

# BÖLÜM 9: YAŞAYAN DÜNYA VERİ ŞEMALARI, DİPLOMASİ VE ETKİLEŞİM MİMARİSİ

## 9.1. Temiz JSON Veri Şemaları

### Yerleşim (`Settlement`) Şeması
```json
{
  "id": "sogutlu_koyu",
  "name": "Söğütlü Köyü",
  "type": "village",
  "continentId": "jade_willow",
  "x": -6350,
  "y": 3520,
  "ownerFactionId": "golden_grain",
  "protectorSectId": "jade_sword",
  "population": 640,
  "prosperity": 68,
  "garrison": 12,
  "produces": ["herb", "grain"],
  "priceMult": { "herb": 0.78, "qi_pill": 1.15, "ore": 1.25 },
  "lastRootScanDay": -99,
  "rootAffinityBonus": { "element": "wood", "chance": 0.15 },
  "connectedTo": ["altinbasak_baskent", "golge_sogut_konagi"]
}
```

### Harita Sefer Grubu (`Party`) Şeması
```json
{
  "id": "party_hunt_14",
  "kind": "hunter_party",
  "name": "Yeşim Kılıç Avcı Bölüğü",
  "factionId": "jade_sword",
  "leaderNpcId": "npc_alp_32",
  "members": [
    { "npcId": "npc_alp_32", "level": 18, "hp": 420, "maxHp": 420 },
    { "npcId": "npc_ece_19", "level": 14, "hp": 310, "maxHp": 310 },
    { "npcId": "npc_kaan_08", "level": 11, "hp": 250, "maxHp": 250 }
  ],
  "x": -5200,
  "y": 2900,
  "goal": "hunt_beasts",
  "targetX": -4800,
  "targetY": 2400,
  "lootStones": 42,
  "lootHerbs": 6,
  "isMicroSpawned": false
}
```

### Dinamik Faksiyon (`Faction`) Yaşam Döngüsü Şeması
```json
{
  "id": "karahan_kilic_klani",
  "name": "Karahan Kılıç Klanı",
  "type": "clan",
  "status": "active",
  "foundedDay": 142,
  "founderNpcId": "npc_karahan",
  "leaderNpcId": "npc_karahan",
  "homeSettlementId": "karahan_zirve",
  "treasuryStones": 340,
  "power": 145,
  "buildings": { "alchemy": 2, "tech": 2, "defense": 1 },
  "protectorOf": [],
  "allies": ["shadow_willow"],
  "enemies": ["crimson_furnace"],
  "survivorsMigrated": []
}
```

## 9.2. Evrensel NPC Etkileşim & İkna Kuralları (Saçmalıkların Çözümü)
- **Konuşma Bağlamı Gerçek Olacak:** Bir NPC ile konuştuğunda rastgele tek bir cümle söylemez; **o anki dünya durumuna göre** konuşur:
  - *"Dün Kızıl Ocak elçileri Söğütlü Köyü'nden iki genç aldı, dikkatli ol!"*
  - *"Buzulkapı'da Ruhsal Ot kıtlığı var, oraya götüren iki katına satıyor."*
  - *"Kara Lotus'un bir avcı ekibi bataklık harabesinde pusuya düşmüş."*
- **İkna / Tarikata Çekme Formülü:**
  $$\text{İkna Şansı} = 20\% + (\text{İlişki} \times 0.45\%) + (\text{OyuncuAlem} - \text{NpcAlem}) \times 8\% + (\text{TarikatGücüBonusu}) - (\text{NpcSadakat} \times 0.5\%)$$
- **Esir Alma & Fidye / Affetme:** Savaşta yenilen isimli bir rakip lideri öldürmek zorunda değilsin!
  - `🕊️ Serbest Bırak` (+25 İlişki, +Onur, ileride sana borçlu kalır!)
  - `💰 Fidye İste` (Klanından yüksek Ruh Taşı al)
  - `⛓️ İkna Et / Katılmasını İste` (Sadakati düşükse senin tarikatına geçebilir!)
  - `⚔️ İnfaz Et` (Tüm ekipmanını alırsın ama klanı sana kalıcı **Kan Davası** açar!)

---

# BÖLÜM 10: PERFORMANS BÜTÇESİ, KAYIT UYUMLULUĞU VE KALİTE GÜVENCE PROTOKOLÜ

## 10.1. Mobil 60 FPS Bütçe Sınırları
- **Kare Süresi Hedefi:** `< 16.6 ms` (Android orta seviye telefon + mobil WebView).
- **Piksel Sprite Önbelleği:** Maksimum `256` önbellekli 64×64 kanvas (`~4 MB` VRAM — mobil için neredeyse sıfır yük).
- **Mikro Katman Aktif Birim Sınırı:** Oyuncu çevresinde en fazla `32` tam simüle edilen birim; geri kalan tüm kıtalar Makro Katmanda `O(1)` çalışır.
- **Chunk Tabanlı Harita Çizimi:** Fraktal kıta kıyıları ve nehirler bir kez yol (`Path2D`) olarak hesaplanır; her karede sadece görünür kamera dikdörtgeni içindeki yerleşimler, yollar ve chunk dekorları çizilir.

## 10.2. Eski Kayıtları Bozmama (Zero-Breakage Migration) Garantisi
- Her yeni fazda `meta` ve `run` kayıtları `loadMeta()` / `applyLoadedRun()` içinde **geriye dönük varsayılan değerlerle** birleştirilir (`{ ...defaults, ...saved }`).
- `index.html` her sürümde `?v=` parametresini artırır ve eski önbellekler için gizli uyumluluk butonları korunur.
- **Her Fazın Kabul Testi (Push Öncesi Zorunlu):**
  1. Tüm `src/*.js` dosyalarında `node --check` sıfır hata.
  2. Masaüstü `1280×720` tarayıcı testi: 0 konsol/sayfa hatası, tüm yeni mekanikler fonksiyonel doğrulama.
  3. Mobil dikey zorunlu yatay `390×844` testi: `body.force-rotate` aktif, 0 taşan veya üst üste binen buton, tüm modallar parmakla rahatça kaydırılabilir.
  4. GitHub Pages `status: "built"` doğrulaması.

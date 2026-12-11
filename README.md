<div align="center">

# SOVEREIGN BUILDER
## THE MASTER ARCHITECT

**Gerçek zamanlı 3B yapım, yapısal statik ve mühendislik simülasyonu.**

Zemin etüdünden temel betonuna, kesme taş kemerden çelik kaynağa, kule vinçten hidroelektrik baraja kadar tüm şantiyeyi tek bir WebGL sahnesinde yönetin.

<br />

[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=0B0B0B)](https://react.dev/)
[![Three.js](https://img.shields.io/badge/Three.js-r187-000000?style=for-the-badge&logo=three.js&logoColor=white)](https://threejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![WebGL 2](https://img.shields.io/badge/WebGL-2-990000?style=for-the-badge&logo=webgl&logoColor=white)](https://www.khronos.org/webgl/)
[![Lisans](https://img.shields.io/badge/Lisans-MIT-22C55E?style=for-the-badge&logo=opensourceinitiative&logoColor=white)](LICENSE)
[![E-Studios](https://img.shields.io/badge/E--Studios-Engineering-F59E0B?style=for-the-badge&logo=autodesk&logoColor=0B0B0B)](#)

<br />

> **Yapımcı & Baş Mimar:** Enes Öztürk  
> **Stüdyo:** E-Studios · **Sürüm:** v1.0

</div>

---

## İçindekiler

- [Proje Hakkında](#proje-hakkında)
- [Ekran Görüntüleri](#ekran-görüntüleri)
- [Öne Çıkan Özellikler](#öne-çıkan-özellikler)
- [Mühendislik Motoru](#mühendislik-motoru)
- [Kampanyalar](#kampanyalar)
- [Kontroller](#kontroller)
- [Mimari ve Teknoloji Yığını](#mimari-ve-teknoloji-yığını)
- [Kurulum](#kurulum)
- [Kullanım Akışı](#kullanım-akışı)
- [Proje Yapısı](#proje-yapısı)
- [Lisans](#lisans)

---

## Proje Hakkında

**SOVEREIGN BUILDER: THE MASTER ARCHITECT**, tarayıcıda çalışan bir 3B yapım ve mühendislik simülasyonudur. Oyuncu; zemin sondajı yapar, temel kazısını açar, nervürlü donatı örer, beton döker, kesme taş duvar ve kilit taşı kemer inşa eder, çelik I-profil kaynaklar ve sonunda eserini deprem ile rüzgâr testlerinden geçirir.

Simülasyon yalnızca görsel bir kum havuzu değildir. Her elemanın taşıyıcı sürekliliği, zemin taşıma gücü, beton kürlenmesi, rüzgâr ve deprem katsayısı gerçek zamanlı olarak hesaplanır. Yük yolu kopan veya kritik gerilme oranını aşan yapılar önce çatlar, ardından fiziksel olarak çöker.

Proje tamamen **ücretsiz ve istemci taraflıdır**; harici bir API anahtarı, bulut servisi veya ücretli abonelik gerektirmez.

---

## Ekran Görüntüleri

<div align="center">

### 3B Şantiye ve İnşa Simülasyonu

<img src="docs/ekran-1-insa-simulasyonu.png" alt="Sovereign Builder 3B şantiye, kesme taş kemer ve vinç görünümü" width="100%" />

*Kesme taş kemerler, ahşap kirişler, kule vinç ve ekskavatör ile tamamlanmış portfolyo karesi.*

<br />

### Teknik Ozalit Planı

<img src="docs/ekran-2-teknik-ozalit-plani.png" alt="Sovereign Builder teknik ozalit planı ve proje seçim ekranı" width="100%" />

*Ölçekli ozalit çizimi, proje geçişi ve mühendislik notları.*

</div>

---

## Öne Çıkan Özellikler

| Alan | Yetenek |
| --- | --- |
| **11 inşaat aracı** | Zemin etüdü, kazı, donatı, beton, taş & ahşap, çelik kaynak, tesisat, iskele, lazer nivo, yıkım ve peyzaj/kitabe |
| **16 malzeme kategorisi** | Temel betonu, donatı kafesi, kesme taş, kilit taşı kemer, ahşap kiriş, I-profil, çelik kolon, cam cephe, baraj kemeri ve daha fazlası |
| **Gerçek zamanlı statik** | Taşıyıcı süreklilik grafiği, tributary yük hesabı ve FEM gerilim haritası |
| **Zemin mekaniği** | Bitkisel toprak, kil ve anakaya katmanları; taşıma gücü (kPa) ve temel önerisi |
| **Ağır makine kontrolü** | Kule vinç (dönüş, araba, kaldırma, yük), ekskavatör, mikser, damperli kamyon ve beton pompası |
| **Deprem & rüzgâr testleri** | Sismik yük katsayısı, rüzgâr tüneli ve ağır kamyon konvoyu ile yük testi |
| **Hidroelektrik baraj** | Kapak kontrolü, rezervuar seviyesi, hidrostatik basınç ve MW cinsinden türbin üretimi |
| **İklim ve zaman** | 4 mevsim, 24 saatlik gün döngüsü, 1× / 10× / 60× zaman ölçeği, yağmur ve don koşulları |
| **Kamera sistemleri** | Orbit, birinci şahıs, üçüncü şahıs, vinç kabini, ekskavatör kabini, ozalit masası ve fotoğraf modu |
| **Portfolyo fotoğrafı** | Güneş açısı, yükseklik ve FOV ayarlı, imzalı PNG kare yakalama |
| **Kaydet / Yükle** | `.enesbuild` formatında tam saha arşivi; otomatik yerel yedek |
| **Çift dil** | Türkçe / İngilizce arayüz ve mühendislik rehberi |

---

## Mühendislik Motoru

Kararlar; `src/engine/structuralPhysics.ts`, `src/engine/terrain.ts` ve `src/engine/SovereignWorld.ts` içindeki gerçek zamanlı çözücüler tarafından üretilir.

| Model | Bağıntı | Uygulama |
| --- | --- | --- |
| Zemin taşıma gücü | `q_allow = q_ult / FS`, `FS ≥ 2.5` | Zayıf toprakta temel pabucu anakayaya indirilir |
| Beton hidrasyonu | `f_ck(t) = f_c28 · exp(s · (1 − √(28/t)))` | Taze beton kürlenene kadar düşük kapasiteyle taşır |
| Kemer itkisi | `H_thrust = (w · L²) / (8 · h_rise)` | Kilit taşı, düşey yükü yan ayaklara basınç olarak aktarır |
| FEM gerilme oranı | `η = (N/A + M·y/I) / f_yd ≤ 1.0` | `η > 1.06` taşıyıcı elemanın çöküşünü tetikler |
| Çelik atalet momenti | `I_x = (b·h³ − (b−t_w)(h−2t_f)³) / 12` | I-profil flanşları eğilme momentine karşı çalışır |
| Hidroelektrik güç | `P = η · ρ · g · Q · H` | Rezervuar yüksekliği ve debi türbin MW çıkışını belirler |

**Taşıyıcı süreklilik:** Her elemanın zeminle teması kontrol edilir; ardından destek grafiği yukarı doğru yayılır. Desteksiz konsol veya yük yolu kopmuş elemanlar kırmızı gerilme rengiyle işaretlenir, çatlar ve yerçekimi altında devrilir.

**Rüzgâr ve deprem:** Etkin rüzgâr hızı `1 + (v/120)² · 0.38`, sismik durum ise `1.42` katsayısıyla talebe eklenir. Rüzgâr tüneli testinde hız en az `145 km/sa` kabul edilir.

---

## Kampanyalar

| Kod | Proje | Bölge | Bütçe | Hedef Eleman |
| --- | --- | --- | ---: | ---: |
| `PRJ-01` | Kırsal Taş Konak ve Su Değirmeni | Anadolu Yaylası — Dere Vadisi | 850.000 ₺ | 18 |
| `PRJ-02` | Boğaz Geçidi Asma Köprüsü | Derin Kanyon — Çift Yaka | 2.400.000 ₺ | 22 |
| `PRJ-03` | Dağ Zirvesi Gözlemevi ve Kulesi | Yüksek İrtifa — Dağ Geçidi | 1.950.000 ₺ | 20 |
| `PRJ-04` | Dev Hidroelektrik Barajı | Akarsu Kanyonu — Havza | 3.800.000 ₺ | 24 |
| `PRJ-05` | Modern Otonom Teknoloji Kampüsü | E-Studios Merkez Vadi | 3.200.000 ₺ | 26 |
| `FREE-00` | Serbest Mimar Modu | Açık Vadi — Sınırsız Şantiye | 9.900.000 ₺ | 12 |

Her kampanya; yıkım, zemin etüdü, kazı, donatı, beton, taş/çelik imalatı ve sertifikasyon aşamalarından oluşan kendi mühendislik akışına sahiptir. **Serbest Mimar Modu** tüm malzeme ve makinelerin kilidini açar.

---

## Kontroller

| Girdi | İşlev |
| --- | --- |
| `Sol tık` | Seçili araçla zemin/elemanda işlem yap |
| `Sürükle` | Orbit kamera ile sahneyi döndür |
| `W A S D` | Birinci/üçüncü şahıs modunda yürü |
| `Q / E` | Karakteri sola / sağa döndür |
| `V` | Kamera modları arasında geçiş yap |
| `H` | Alt kontrol panelini (HUD) gizle / göster |
| `Tekerlek` | Yakınlaş / uzaklaş |

Üst çubuktan **Ozalit Plan**, **Mühendislik Rehberi**, **Fotoğraf Modu**, **.enesbuild Kaydet**, dil ve ses kontrollerine erişilir.

---

## Mimari ve Teknoloji Yığını

| Katman | Teknoloji |
| --- | --- |
| Arayüz | React 19, TypeScript 7, Tailwind CSS 4, Lucide ikonları |
| 3B motor | Three.js r187, WebGL 2, PCF soft shadows, ACES Filmic tone mapping |
| Fizik | Özel taşıyıcı süreklilik grafiği, gerilme çözücü, sarkaç vinç dinamiği |
| Arazi | Prosedürel yükseklik haritası, deforme edilebilir vertex grid, mevsim renkleri |
| Ses | Prosedürel Foley motoru (kazma, çelik, beton, çöküş, vinç) |
| Derleme | Vite 8, ES modules, sıfır arka uç bağımlılığı |

---

## Kurulum

**Gereksinimler:** Node.js 20+ ve modern bir WebGL 2 destekli tarayıcı.

```bash
git clone https://github.com/EnesBinMalik/sovereign-builder-the-master-architect.git
cd sovereign-builder-the-master-architect
npm install
npm run dev
```

Geliştirme sunucusu varsayılan olarak `http://localhost:3000` adresinde açılır.

Üretim derlemesi:

```bash
npm run build
npm run preview
```

Tip kontrolü:

```bash
npm run lint
```

> Proje herhangi bir API anahtarı veya `.env` dosyası gerektirmez.

---

## Kullanım Akışı

1. **Kampanya seçin** — ozalit planından projeyi ve bölgeyi belirleyin.
2. **Zemin etüdü yapın** — taşıma gücünü ölçün, zayıf katmanları kazıyla geçin.
3. **Donatı ve beton** — donatı kafesi olmadan beton dökümü kilitlidir.
4. **İnşa edin** — kesme taş, kilit taşı kemer, ahşap kiriş veya çelik I-profil kullanın.
5. **Denetleyin** — FEM gerilim haritasını açın, deprem ve rüzgâr testlerini çalıştırın.
6. **Mühürleyin** — sertifikayı alın, Enes Öztürk pirinç kitabesini yerleştirin.
7. **Kaydedin** — eserinizi `.enesbuild` olarak dışa aktarın veya fotoğraf modunda portfolyo karesi çekin.

---

## Proje Yapısı

```text
sovereign-builder-the-master-architect/
├── docs/                        # README ekran görüntüleri
├── src/
│   ├── components/              # HUD, ozalit, rehber, fotoğraf modu
│   ├── data/                    # Kampanyalar ve mühendislik rehberi
│   ├── engine/
│   │   ├── SovereignWorld.ts    # Sahne, simülasyon ve etkileşim çekirdeği
│   │   ├── structuralPhysics.ts # Taşıyıcı sistem ve FEM gerilme çözücüsü
│   │   ├── terrain.ts           # Deformasyonlu arazi ve zemin katmanları
│   │   ├── materials.ts         # PBR malzeme kütüphanesi
│   │   ├── proceduralModels.ts  # Vinç, ekskavatör, yapı elemanları
│   │   └── audioEngine.ts       # Prosedürel Foley ses motoru
│   ├── i18n/                    # TR / EN çeviriler
│   └── types/                   # Simülasyon veri modelleri
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

---

## Lisans

Bu proje **MIT Lisansı** ile yayımlanmıştır. Ayrıntılar için [LICENSE](LICENSE) dosyasına bakın.

---

<div align="center">

**SOVEREIGN BUILDER: THE MASTER ARCHITECT**  
Tasarım, mühendislik ve inşaatta egemenlik.

**Yapımcı & Baş Mimar:** Enes Öztürk  
**E-Studios** · 2026

</div>

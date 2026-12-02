# Vocabulary Studio & Masaüstü Uygulaması

**Vocabulary**, İngilizce kelime, kalıp ve phrasal verb öğrenimini keyifli, hızlı ve kalıcı hale getiren modern bir öğrenme uygulamasıdır.

Bu depoda iki sürüm birlikte yer alır:
1. **`web/` — Vocabulary Studio (Modern Web Uygulaması):** Cam efektli, hareketli arka planlı, mobil uyumlu ve sunucusuz çalışan yeni web arayüzü. GitHub Pages üzerinden 7/24 ücretsiz yayınlanmaya hazırdır.
2. **Kök dizin (`Vocabulary.py`, `dist/Vocabulary.exe`) — Klasik Masaüstü Uygulaması:** Orijinal Windows masaüstü uygulaması olduğu gibi korunmuştur (2. fazda profesyonel masaüstü sürümüne yükseltilecektir).

---

## Web Studio Özellikleri (`web/`)

- **Hazır Veri Seti (`kelimeler.xlsx`):** 983 Kelime, 259 Kalıp ve 74 Phrasal Verb (toplam 1.316 içerik).
- **Çalışma Modları:** Çoktan Seçmeli (4 şıklı + `1–4` klavye kısayolları) ve akıllı yazım toleranslı Boşluk Doldurma.
- **Esnek Yön & Kapsam:** `EN → TR`, `TR → EN`, `Karışık` yönler; `Rastgele 20`, `İlk 50`, `Tümünü Sor` veya `Özel Aralık` seçimi.
- **Akıllı Tekrar (Bilinmeyenlerim):** Yanlış yapılan öğeler kaydedilir; art arda **3 kez** doğru bilindiğinde otomatik olarak listeden mezun edilir.
- **Telaffuz & Ses Efektleri:** Tarayıcı yerleşik İngilizce ses motoru (`R` kısayolu, hız/ses seviyesi/otomatik okuma ayarları) ve Web Audio arayüz efektleri.
- **Kişiselleştirme & Yedekleme:** Koyu/Açık tema, 4 renk paleti, `localStorage` kalıcı ilerleme ve cihazlar arası `.json` yedek indir/yükle.

---

## Yerel Geliştirme (`web/`)

`kelimeler.xlsx` üzerinde değişiklik yaptığınızda `sync-data` komutu web verisini otomatik günceller:

```bash
cd web
npm install
npm run sync-data
npm run dev
```

Test ve üretim derlemesi için:

```bash
cd web
npm run test
npm run build
```

---

## GitHub Pages ile Ücretsiz Yayınlama

Depoda [`.github/workflows/deploy-web.yml`](.github/workflows/deploy-web.yml) iş akışı hazırdır:
1. GitHub deponuzda **Settings → Pages → Source** bölümünden **GitHub Actions** seçeneğini seçin.
2. Değişiklikleri `main` dalına `git push` ettiğinizde uygulama otomatik olarak derlenip `https://<kullanici-adin>.github.io/Vocabulary/` adresinde yayınlanır.

---

## İletişim

- **İsmail Sular** — [ismailsularmf@gmail.com](mailto:ismailsularmf@gmail.com)

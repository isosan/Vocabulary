# Vocabulary Uygulaması

**Vocabulary**, İngilizce kelime ve kalıp öğrenimini kolaylaştırmayı amaçlayan, kullanıcı dostu ve esnek bir öğrenme uygulamasıdır. Bu uygulama ile kelime, kalıp ve phrasal verb çalışmaları yapabilir, boşluk doldurma veya çoktan seçmeli modlarda kendinizi geliştirebilirsiniz.

---

## 🎯 Özellikler

### 📝 Çalışma Modları
- **Kelimeler**: İngilizce kelimeleri ve anlamlarını öğrenin.
- **Kalıplar**: İngilizce cümle yapılarında pratik yapın.
- **Phrasal Verbs**: İngilizcede sık kullanılan phrasal verb'leri öğrenin.
- **Karışık Mod**: Rastgele İngilizce <-> Türkçe yön değişimiyle çalışın.
- **Boşluk Doldurma**: Kelime ve kalıplar üzerinde boşluk doldurarak kendinizi test edin.

### 🔊 Sesli Destek
- İngilizce kelimelerin doğru telaffuzunu öğrenmek için sesli okuma özelliği (
`pyttsx3` ve `gTTS` entegrasyonu).

### 🎨 Kişiselleştirme
- Renk ve tema ayarları ile arayüzü isteğinize göre düzenleyebilirsiniz.

### 📊 İlerleme Takibi
- Bilinmeyen kelimeleri kaydeder ve ilerlemenizi takip eder.

### 🔍 Ek Özellikler
- **Çeviri Modu**: Google Translator API entegrasyonu ile metin çevirisi.
- **Kullanıcı Dostu Arayüz**: Öğrenme sürecini kolaylaştıran tasarım.

---

## 🚀 Başlangıç

### Gereksinimler
Bu uygulamayı çalıştırmak için aşağıdaki yazılımlar ve paketler gereklidir:
- Python 3.9+
- Gerekli Python kütüphaneleri: 
  ```bash
  pip install -r requirements.txt
  ```

### Kurulum
1. Bu projeyi klonlayın:
   ```bash
   git clone https://github.com/kullaniciadi/vocabulary.git
   ```
2. Gerekli bağımlılıkları yükleyin:
   ```bash
   pip install -r requirements.txt
   ```
3. Uygulamayı çalıştırın:
   ```bash
   python main.py
   ```

---

## 📂 Proje Yapısı

```plaintext
vocabulary/
├── main.py               # Ana dosya
├── renk_ayarlar.json     # Renk ve tema ayarları
├── bilinmeyenler.json    # Bilinmeyen kelimelerin kaydedildiği dosya
├── kelimeler.xlsx        # Kelime ve kalıp verileri
├── requirements.txt      # Gerekli kütüphaneler
├── resources/            # İkonlar ve arka plan görselleri
│   ├── icon.ico
│   ├── sound_icon.png
│   ├── settings.png
│   └── arka_plan.png
└── README.md             # Proje açıklamaları
```

---

## 📜 Kullanım

1. Uygulamayı başlattıktan sonra giriş ekranından bir mod seçin:
   - **Kelimeler**: İngilizce kelime çalışmaları.
   - **Kalıplar**: İngilizce cümle yapıları.
   - **Phrasal Verbs**: İngilizce deyimler.
   - **Çeviri**: Metin çevirileri.

2. Modunuza göre çalışma tarzınızı seçin:
   - Çoktan seçmeli testler.
   - Boşluk doldurma testleri.

3. Bilinmeyen kelimeleriniz otomatik olarak kaydedilir. Bunları "Bilinmeyen Kelimeler" bölümünden görebilirsiniz.

4. Renk ve tema ayarları ile uygulamanızı kişiselleştirin.

---

## 🛠️ Teknoloji ve Araçlar

- **Python**: Uygulama backend'i.
- **Tkinter**: Kullanıcı arayüzü.
- **Pandas**: Veri yükleme ve işleme.
- **Google Translator API**: Çeviri desteği.
- **Pyttsx3 & gTTS**: Sesli okuma ve telaffuz desteği.

---

## 📖 Lisans
Bu proje MIT Lisansı altında lisanslanmıştır. Daha fazla bilgi için [LICENSE](LICENSE) dosyasını inceleyin.

---

## 🤝 Katkıda Bulunma
Katkılarınızı memnuniyetle kabul ederiz! Yeni özellikler, düzeltmeler veya iyileştirmeler eklemek için bir "pull request" oluşturabilirsiniz.

---

## 📧 İletişim
Herhangi bir sorunuz veya öneriniz varsa, benimle iletişime geçebilirsiniz:

- **İsmail Sular**
- [E-posta](mailto:ismailsularmf@gmail.com)
- [LinkedIn](https://www.linkedin.com/in/ismailsular)

---

**Vocabulary ile İngilizce öğreniminizi bir adım öteye taşıyın!** 🌟

import tkinter as tk
from tkinter import messagebox, colorchooser, ttk
from PIL import Image, ImageTk
from deep_translator import GoogleTranslator
from difflib import SequenceMatcher
import random
import json
import pandas as pd
import time
import pyttsx3
import os
from gtts import gTTS
import playsound
import requests
import zipfile
import unicodedata
import io
import subprocess
import shutil
import sys

__version__ = "1.0.2"

UPDATE_URL = "https://github.com/isosan/Vocabulary"
DOWNLOAD_URL = "https://github.com/isosan/Vocabulary/releases/download/v1.0.1/Vocabulary.v1.0.1.zip"

def check_for_updates():
    try:
        response = requests.get(UPDATE_URL)
        response.raise_for_status()
        latest_version = response.text.strip()
        if latest_version > __version__:
            return latest_version
        else:
            return None
    except Exception as e:
        log_message(f"Güncelleme kontrolü sırasında hata: {e}")
        return 

def download_update(download_url):
    try:
        response = requests.get(download_url)
        response.raise_for_status()
        with zipfile.ZipFile(io.BytesIO(response.content)) as zip_ref:
            zip_ref.extractall("update_temp")
        log_message("Güncelleme indirildi ve extract edildi.")
        return True
    except Exception as e:
        log_message(f"Güncelleme indirme sırasında hata: {e}")
        return False


def update_files():
    try:
        time.sleep(2)  # Ana uygulamanın kapanmasını beklemek için kısa bir süre
        # Güncellenen dosyaları ana uygulama dizinine kopyala
        for filename in os.listdir("update_temp"):
            src = os.path.join("update_temp", filename)
            dst = os.path.join(os.getcwd(), filename)
            if os.path.isfile(src):
                shutil.copy2(src, dst)
        # Güncelleme temp klasörünü sil
        shutil.rmtree("update_temp")
        # Uygulamayı yeniden başlat
        subprocess.Popen([sys.executable, "Vocabulary.exe"])
    except Exception as e:
        log_message(f"Güncelleme sırasında hata: {e}")

if __name__ == "__main__":
    # `DOWNLOAD_URL` ve `UPDATE_URL` burada tanımlanmalı veya başka bir yerden alınmalı
    DOWNLOAD_URL = "https://github.com/isosan/Vocabulary/releases/download/v1.0.1/Vocabulary.v1.0.1.zip"
    update_files()

def perform_update(latest_release):
    try:
        if download_update(latest_release):
            subprocess.Popen([sys.executable, "updater.py"])
            log_message("Güncelleme uygulandı. Uygulama kapatılıyor.")
            os._exit(0)
        else:
            log_message("Güncelleme indirilemedi.")
            messagebox.showerror("Güncelleme Hatası", "Güncelleme indirilemedi. Lütfen daha sonra tekrar deneyin.")
    except Exception as e:
        log_message(f"Güncelleme uygulanırken hata: {e}")
        messagebox.showerror("Güncelleme Hatası", f"Güncelleme uygulanırken bir hata oluştu: {e}")


def initialize():
    latest_version = check_for_updates()
    if latest_version:
        if messagebox.askyesno("Güncelleme Mevcut", f"Yeni bir güncelleme mevcut: {latest_version}. Güncellemek ister misiniz?"):
            perform_update(latest_version)
    else:
        log_message("Güncelleme yok.")


# pyttsx3 motorunu başlatma
engine = pyttsx3.init()
engine.setProperty('rate', 150)  # Ses hızı
engine.setProperty('volume', 1.0)  # Ses seviyesi (0.0 - 1.0)


# Ses listesini almak ve belirli bir sesi seçmek için
voices = engine.getProperty('voices')
if voices:
    engine.setProperty('voice', voices[0].id)  # 0: Erkek sesi, 1: Kadın sesi

def resource_path(relative_path):
    """PyInstaller için kaynak yolunu ayarlar."""
    try:
        base_path = sys._MEIPASS
    except Exception:
        base_path = os.path.abspath(".")
    return os.path.join(base_path, relative_path)

# Global değişkenler
tum_kelimeler = {}
kelimeler = {}
tum_kaliplar = {}
kaliplar = {}
tum_phrasal_verblar = {}
phrasal_verblar = {}
mod = None  # Mod değişkenini başlangıçta tanımlayın

# Varsayılan renk ayarları
varsayilan_arka_plan_rengi = "#F0EAD6"
varsayilan_buton_rengi = "#D3CCE3"

# Renk ayarları dosya adı
renk_ayar_dosyasi = "renk_ayarlar.json"

# Bilinmeyen kelimeleri dosyaya kaydetmek için dosya adı
dosya_adi = "bilinmeyenler.json"

# Pencereyi ortalama fonksiyonu
def pencereyi_ortala(pencere):
    pencere.update()
    ekran_genisligi = pencere.winfo_screenwidth()
    ekran_yuksekligi = pencere.winfo_screenheight()
    pencere_genisligi = pencere.winfo_width()
    pencere_yuksekligi = pencere.winfo_height()
    x = (ekran_genisligi // 2) - (pencere_genisligi // 2)
    y = (ekran_yuksekligi // 2) - (pencere_yuksekligi // 2)
    pencere.geometry(f"{pencere_genisligi}x{pencere_yuksekligi}+{x}+{y}")

# Renk ayarlarını yükleme fonksiyonu
def renk_ayarlarini_yukle():
    try:
        with open(renk_ayar_dosyasi, "r", encoding="utf-8") as dosya:
            renk_ayarlar = json.load(dosya)
            return renk_ayarlar
    except FileNotFoundError:
        return {"arka_plan_rengi": varsayilan_arka_plan_rengi, "buton_rengi": varsayilan_buton_rengi}

# Renk ayarlarını kaydetme fonksiyonu
def renk_ayarlarini_kaydet(arka_plan_rengi, buton_rengi):
    renk_ayarlar = {
        "arka_plan_rengi": arka_plan_rengi,
        "buton_rengi": buton_rengi
    }
    with open(renk_ayar_dosyasi, "w", encoding="utf-8") as dosya:
        json.dump(renk_ayarlar, dosya, ensure_ascii=False, indent=4)

# Log mesajlarını kaydetme fonksiyonu
def log_message(message):
    with open("debug_log.txt", "a", encoding="utf-8") as log_file:
        log_file.write(f"{time.strftime('%Y-%m-%d %H:%M:%S')} - {message}\n")

# Bilinmeyen kelimeleri yükleme fonksiyonu
def bilinmeyenleri_yukle(dosya_adi):
    try:
        with open(dosya_adi, "r", encoding="utf-8") as dosya:
            veri = json.load(dosya)
            return [tuple(item) if isinstance(item, list) else item for item in veri]
    except FileNotFoundError:
        return []

def kelime_sesini_cal(ingilizce_kelime):
    global ses_ikonu
    try:
        if motor_var.get() == 'gTTS':
            tts = gTTS(text=ingilizce_kelime, lang=dil_var.get())
            temp_file = "temp_audio.mp3"
            tts.save(temp_file)
            playsound.playsound(temp_file)
            os.remove(temp_file)
        else:
            engine.say(ingilizce_kelime)
            engine.runAndWait()
    except Exception as e:
        messagebox.showerror("Hata", f"Ses oynatılırken bir hata oluştu: {str(e)}")
        log_message(f"Ses oynatma hatası: {str(e)}")

    finally:
        # İkonu tekrar orijinal haline getirin
        ses_ikonu.config(image=window.sound_icon)
        ses_ikonu.image = window.sound_icon  # Referansı saklayın

# Bilinmeyen kelimeleri gösterme fonksiyonu
from tkinter import ttk  # en üstte yer almalı


import openai

# OpenAI API anahtarınızı burada tanımlayın veya güvenli bir şekilde yönetin
OPENAI_API_KEY = "YOUR_OPENAI_API_KEY"

openai.api_key = OPENAI_API_KEY

def yapay_zeka_soru_olustur():
    prompt = (
        "Generate a multiple-choice question about English tenses. "
        "Provide the question followed by four answer options, labeled A, B, C, and D. "
        "Also, specify which option is the correct answer."
    )
    try:
        response = openai.Completion.create(
            engine="text-davinci-003",  # GPT-4 için uygun engine'i seçin
            prompt=prompt,
            max_tokens=150,
            n=10,
            stop=None,
            temperature=0.7,
        )

        sorular = []
        for choice in response.choices:
            metin = choice.text.strip()
            # Örneğin, format:
            # Soru: "Which sentence is in the past perfect tense?"
            # A) "I have seen that movie."
            # B) "I had seen that movie."
            # C) "I see that movie."
            # D) "I will see that movie."
            # Cevap: B

            # Metni parçalama
            lines = metin.split('\n')
            soru = ""
            secenekler = []
            cevap = ""
            for line in lines:
                if line.startswith("Soru:"):
                    soru = line.replace("Soru:", "").strip()
                elif line.startswith(("A)", "B)", "C)", "D)")):
                    secenekler.append(line.strip())
                elif line.lower().startswith("cevap:"):
                    cevap = line.replace("Cevap:", "").strip()
            if soru and len(secenekler) == 4 and cevap:
                dogru_cevap = cevap.replace("A)", "").replace("B)", "").replace("C)", "").replace("D)", "").strip()
                sorular.append({
                    "soru": soru,
                    "secenekler": secenekler,
                    "cevap": dogru_cevap
                })
        return sorular

    except Exception as e:
        log_message(f"Yapay zeka sorusu oluşturma hatası: {e}")
        return []

def initialize_tenses_questions():
    global tenses_questions
    tenses_questions = yapay_zeka_soru_olustur()
    if not tenses_questions:
        messagebox.showerror("Hata", "Tenses soruları yüklenemedi.")
        log_message("Tenses soruları yüklenemedi.")
    else:
        log_message(f"{len(tenses_questions)} adet Tenses sorusu yüklendi.")


def bilinmeyenleri_goster():
    # Yeni bir pencere oluştur
    bilinmeyen_penceresi = tk.Toplevel(window)
    bilinmeyen_penceresi.title("Bilinmeyen Kelimeler")
    bilinmeyen_penceresi.geometry("500x400")  # Genişliği artırdık
    bilinmeyen_penceresi.config(bg=renk_ayarlar["arka_plan_rengi"])
    
    # İkonu ayarlama
    icon_path = resource_path("icon.ico")
    try:
        bilinmeyen_penceresi.iconbitmap(icon_path)
    except Exception as e:
        messagebox.showwarning("Uyarı", f"İkon yüklenemedi: {str(e)}")

    pencereyi_ortala(bilinmeyen_penceresi)

    # Başlık etiketi
    tk.Label(
        bilinmeyen_penceresi, 
        text="Bilinmeyen Kelimeler", 
        font=("Arial", 14, "bold"), 
        bg=renk_ayarlar["arka_plan_rengi"]
    ).pack(pady=10)

    # Stil tanımlama
    style = ttk.Style()
    style.theme_use('clam')  # 'clam' temasını kullanmak stil üzerinde daha fazla kontrol sağlar
    style.configure("Centered.Treeview",
                    rowheight=25,
                    font=("Arial", 12))
    style.configure("Centered.Treeview.Heading",
                    font=("Arial", 12, "bold"),
                    anchor="center")
    style.configure("Centered.Treeview.Cell",
                    anchor="center")
    style.map("Centered.Treeview.Cell",
            foreground=[('selected', 'black')],
            background=[('selected', '#347083')])
    
        # Treeview oluşturma
    tree = ttk.Treeview(
        bilinmeyen_penceresi, 
        columns=('İngilizce', 'Türkçe', 'Doğru Sayısı'), 
        show='headings',
        style="Centered.Treeview"
    )

    
    # Sütun başlıklarını ayarlama
    tree.heading('İngilizce', text='İngilizce', anchor='center')
    tree.heading('Türkçe', text='Türkçe', anchor='center')
    tree.heading('Doğru Sayısı', text='Doğru Sayısı', anchor='center')

    tree.column('İngilizce', anchor='center', width=150, stretch=False)
    tree.column('Türkçe', anchor='center', width=150, stretch=False)
    tree.column('Doğru Sayısı', anchor='center', width=100, stretch=False)

    # Scrollbar ekleme
    scrollbar = ttk.Scrollbar(bilinmeyen_penceresi, orient="vertical", command=tree.yview)
    tree.configure(yscroll=scrollbar.set)
    scrollbar.pack(side='right', fill='y')
    tree.pack(pady=10, fill='both', expand=True)

    # Bilinmeyen kelimeleri Treeview içine ekleme
    for ingilizce, turkce, dogru_bilme_sayisi in bilinmeyenler:
        tree.insert('', tk.END, values=(ingilizce, turkce, dogru_bilme_sayisi))

    # Kapatma butonu
    tk.Button(
        bilinmeyen_penceresi, 
        text="Kapat", 
        command=bilinmeyen_penceresi.destroy, 
        bg=renk_ayarlar["buton_rengi"]
    ).pack(pady=10)

# "Home" butonu için fonksiyon
def home():
    window.withdraw()  # Ana pencereyi gizle
    baslat()  # Giriş penceresini yeniden başlat


# Ayar menüsü fonksiyonu
def ayar_menusu():
    global ayar_penceresi

    # Eğer ayar_penceresi zaten açıksa, yeni bir pencere oluşturmak yerine öne getirir
    if ayar_penceresi is not None and ayar_penceresi.winfo_exists():
        ayar_penceresi.lift()  # Mevcut pencereyi öne getir
        return

    # Yeni bir ayar penceresi oluştur
    ayar_penceresi = tk.Toplevel(window)
    ayar_penceresi.title("Ayarlar")
    ayar_penceresi.geometry("300x350")  # Pencere boyutunu artırdık
    ayar_penceresi.config(bg=renk_ayarlar["arka_plan_rengi"])
    # Ayar penceresi de ikonbitmap kullanarak ikonu ayarlar
    icon_path = resource_path("icon.ico")
    try:
        ayar_penceresi.iconbitmap(icon_path)
    except Exception as e:
        messagebox.showwarning("Uyarı", f"İkon yüklenemedi: {str(e)}")

    # Pencereyi kapattığınızda değişkeni None yaparak yeni bir pencerenin tekrar açılabilmesini sağlıyoruz
    ayar_penceresi.protocol("WM_DELETE_WINDOW", lambda: (ayar_penceresi.destroy(), set_ayar_penceresi_none()))

    pencereyi_ortala(ayar_penceresi)

    # Arka plan rengini seçme butonu
    tk.Label(ayar_penceresi, text="Arka Plan Rengini Seç:", bg=renk_ayarlar["arka_plan_rengi"]).pack(pady=5)
    arka_plan_buton = tk.Button(ayar_penceresi, text="Arka Plan Rengi", command=arka_plan_rengi_sec)
    arka_plan_buton.pack(pady=5)

    # Buton rengini seçme butonu
    tk.Label(ayar_penceresi, text="Buton Rengini Seç:", bg=renk_ayarlar["arka_plan_rengi"]).pack(pady=5)
    buton_rengi_buton = tk.Button(ayar_penceresi, text="Buton Rengi", command=buton_rengi_sec)
    buton_rengi_buton.pack(pady=5)

    # **Ses Ayarları Butonu**
    tk.Label(ayar_penceresi, text="Ses Ayarları:", bg=renk_ayarlar["arka_plan_rengi"]).pack(pady=5)
    ses_ayar_butonu = tk.Button(ayar_penceresi, text="Ses Ayarlarını Değiştir", command=ses_ayarlarini_ac)
    ses_ayar_butonu.pack(pady=5)

    # Varsayılana dön butonu
    varsayilan_buton = tk.Button(ayar_penceresi, text="Varsayılana Dön", command=varsayilan_ayarlar, bg="#D3CCE3")
    varsayilan_buton.pack(pady=10)

    # Mesaj kutusu
    tk.Label(ayar_penceresi, text="Ayarlar kaydedildi.", fg="green", bg=renk_ayarlar["arka_plan_rengi"]).pack(pady=10)

def ses_ayarlarini_ac():
    global ses_ayar_penceresi, motor_var, dil_var, ses_var, ses_hizi_scale, ses_seviyesi_scale

    # Eğer ses_ayar_penceresi zaten açıksa, yeni bir pencere oluşturmak yerine öne getirir
    if 'ses_ayar_penceresi' in globals() and ses_ayar_penceresi.winfo_exists():
        ses_ayar_penceresi.lift()  # Mevcut pencereyi öne getir
        return

    ses_ayar_penceresi = tk.Toplevel(window)
    ses_ayar_penceresi.title("Ses Ayarları")
    ses_ayar_penceresi.geometry("300x450")
    ses_ayar_penceresi.config(bg=renk_ayarlar["arka_plan_rengi"])

    # Pencereyi ortala
    pencereyi_ortala(ses_ayar_penceresi)

    # Ses Hızı Ayarı
    tk.Label(ses_ayar_penceresi, text="Ses Hızı:", bg=renk_ayarlar["arka_plan_rengi"]).pack(pady=5)
    ses_hizi_scale = tk.Scale(ses_ayar_penceresi, from_=100, to=300, orient="horizontal", length=200, bg=renk_ayarlar["arka_plan_rengi"])
    ses_hizi_scale.set(engine.getProperty('rate'))
    ses_hizi_scale.pack(pady=5)

    # Ses Seviyesi Ayarı
    tk.Label(ses_ayar_penceresi, text="Ses Seviyesi:", bg=renk_ayarlar["arka_plan_rengi"]).pack(pady=5)
    ses_seviyesi_scale = tk.Scale(ses_ayar_penceresi, from_=0.0, to=1.0, resolution=0.1, orient="horizontal", length=200, bg=renk_ayarlar["arka_plan_rengi"])
    ses_seviyesi_scale.set(engine.getProperty('volume'))
    ses_seviyesi_scale.pack(pady=5)

    # Ses Seçimi
    tk.Label(ses_ayar_penceresi, text="Ses Seçimi (pyttsx3 için):", bg=renk_ayarlar["arka_plan_rengi"]).pack(pady=5)
    voices = engine.getProperty('voices')
    voice_names = [voice.name for voice in voices]
    ses_secimi = tk.OptionMenu(ses_ayar_penceresi, ses_var, *voice_names)
    ses_secimi.pack(pady=5)

    
    # Dil Seçimi
    tk.Label(ses_ayar_penceresi, text="Dil Seçimi:", bg=renk_ayarlar["arka_plan_rengi"]).pack(pady=5)
    dil_secimi = tk.OptionMenu(ses_ayar_penceresi, dil_var, 'en', 'tr')
    dil_secimi.pack(pady=5)
    
    # Ses Motoru Seçimi
    tk.Label(ses_ayar_penceresi, text="Ses Motoru Seçimi:", bg=renk_ayarlar["arka_plan_rengi"]).pack(pady=5)
    motor_secimi = tk.OptionMenu(ses_ayar_penceresi, motor_var, 'pyttsx3', 'gTTS')
    motor_secimi.pack(pady=5)
    
    # Ayarları Kaydet Butonu
    kaydet_butonu = tk.Button(ses_ayar_penceresi, text="Ayarları Kaydet", command=lambda: ses_ayarlarini_kaydet(ses_hizi_scale.get(), ses_seviyesi_scale.get(), ses_var.get()))
    kaydet_butonu.pack(pady=10)

    # Pencereyi kapattığınızda değişkeni None yaparak yeni bir pencerenin tekrar açılabilmesini sağlıyoruz
    ses_ayar_penceresi.protocol("WM_DELETE_WINDOW", lambda: (ses_ayar_penceresi.destroy()))

    def kapat_uygulamayi():
        log_message("Uygulama kapatılıyor.")
        try:
            engine.stop()  # pyttsx3 motorunu durdur
        except:
            pass
        window.destroy()  # Ana pencereyi yok et
        sys.exit(0)       # Uygulamayı tamamen kapat

    window.protocol("WM_DELETE_WINDOW", kapat_uygulamayi)


def ses_ayarlarini_kaydet(hiz, seviye, ses_adi):
    # Ses hızını ayarla
    engine.setProperty('rate', hiz)
    # Ses seviyesini ayarla
    engine.setProperty('volume', seviye)
    # Seçilen sesi bul ve ayarla
    for voice in voices:
        if voice.name == ses_adi:
            engine.setProperty('voice', voice.id)
            # Ses ayarlarını dosyaya kaydet
            ses_ayarlarini_dosyaya_kaydet(hiz, seviye, voice.id, motor_var.get(), dil_var.get(), ses_adi)
            break
    messagebox.showinfo("Bilgi", "Ses ayarları kaydedildi.")

# Ses ayarları dosya adı
ses_ayar_dosyasi = "ses_ayarlar.json"

def ses_ayarlarini_dosyaya_kaydet(hiz, seviye, ses_id, motor, dil, ses_adi):
    ses_ayarlar = {
        "hiz": hiz,
        "seviye": seviye,
        "ses_id": ses_id,
        "motor": motor,
        "dil": dil,
        "ses_adi": ses_adi
    }
    with open(ses_ayar_dosyasi, "w", encoding="utf-8") as dosya:
        json.dump(ses_ayarlar, dosya, ensure_ascii=False, indent=4)


def ses_ayarlarini_yukle():
    global motor_var, dil_var
    try:
        with open(ses_ayar_dosyasi, "r", encoding="utf-8") as dosya:
            ses_ayarlar = json.load(dosya)
            engine.setProperty('rate', ses_ayarlar["hiz"])
            engine.setProperty('volume', ses_ayarlar["seviye"])
            engine.setProperty('voice', ses_ayarlar["ses_id"])
            motor_var.set(ses_ayarlar.get("motor", "gTTS"))
            dil_var.set(ses_ayarlar.get("dil", "en"))
            ses_var.set(ses_ayarlar.get("ses_adi", ""))
    except FileNotFoundError:
        pass  # Dosya yoksa varsayılan ayarlar kullanılır


# Ayar penceresi kapandığında `ayar_penceresi` değişkenini None yapar
def set_ayar_penceresi_none():
    global ayar_penceresi
    ayar_penceresi = None

def kelimeleri_yukle():
    global kelimeler, tum_kelimeler, mod

    try:
        # "Tümünü Sor" seçilmişse, başlangıç ve bitiş değerlerini yok sayıyoruz
        if tumunu_sor_var.get():
            baslangic = None
            bitis = None
        else:
            baslangic = entry_baslangic.get().strip()
            bitis = entry_bitis.get().strip()
            log_message(f"Girilen başlangıç: '{baslangic}', bitiş: '{bitis}'")

            # Girdi kontrolleri
            if not baslangic.isdigit() or not bitis.isdigit():
                messagebox.showerror("Hata", "Başlangıç ve bitiş değerleri sayı olmalıdır.")
                log_message("Başlangıç ve bitiş değerleri geçersiz.")
                return

            baslangic = int(baslangic)
            bitis = int(bitis)

            # Excel dosyasının tamamını yükleyin
            # Mod'a göre farklı sayfalar veya yükleme yöntemleri kullanabilirsiniz
            if mod == "turkce_kelime":
                # Türkçe kelimeler için fonksiyon
                tum_kelimeler = excelden_kelimeleri_yukle_turkce_sor("kelimeler.xlsx", baslangic=None, bitis=None)
            else:
                # Diğer kelimeler için fonksiyon
                tum_kelimeler = excelden_kelimeleri_yukle("kelimeler.xlsx", baslangic=None, bitis=None)

            # Toplam kelime sayısını kontrol edin
            toplam_kelimeler = len(tum_kelimeler)
            log_message(f"Toplam kelime sayısı: {toplam_kelimeler}")

            # Başlangıç ve bitiş değerlerini kontrol edin
            if baslangic < 0 or bitis <= baslangic or (bitis > toplam_kelimeler and not tumunu_sor_var.get()):
                messagebox.showerror("Hata", "Başlangıç ve bitiş değerleri geçerli olmalıdır.")
                log_message("Başlangıç ve bitiş değerleri geçersiz.")
                return

            # "Tümünü Sor" seçili değilse, aralıkla kelimeleri kırpın
            if not tumunu_sor_var.get():
                tum_kelimeler = {k: v for i, (k, v) in enumerate(tum_kelimeler.items()) if baslangic <= i < bitis}
                log_message(f"Kırpılmış kelime sayısı: {len(tum_kelimeler)}")

            kelimeler = tum_kelimeler.copy()

            if not kelimeler:
                messagebox.showwarning("Uyarı", "Seçilen aralıkta kelime bulunamadı.")
                log_message("Seçilen aralıkta kelime bulunamadı.")
                return

            log_message(f"{len(kelimeler)} adet kelime yüklendi.")

            # Mod ayarı
            bosluk = bosluk_doldurma_var.get()
            karisik = karisik_sor_var.get()

            if bosluk and karisik:
                mod = "bosluk_doldurma_karisik"
            elif bosluk:
                mod = "bosluk_doldurma"
            elif karisik:
                mod = "karisik_kelime"
            else:
                mod = "kelime"

            log_message(f"Seçilen mod: {mod}")

            # İlk soruyu başlat
            ilk_soru()

    except ValueError as e:
        messagebox.showerror("Hata", "Başlangıç ve bitiş değerleri sayı olmalıdır.")
        log_message(f"Hata: {str(e)}")

    except Exception as e:
        messagebox.showerror("Hata", f"Beklenmeyen bir hata oluştu: {str(e)}")
        log_message(f"Beklenmeyen hata: {str(e)}")

    finally:
        # Butonu tekrar etkinleştir
        btn_yukle.config(state='normal')

        
def bosluk_doldurma_modu():
    log_message("Boşluk Doldurma modu seçildi.")
    global mod, kelimeler, tum_kelimeler

    # Ana penceredeki Entry’leri okuyalım (eğer giriş penceresinde veya ortak bir yerdeyse)
    try:
        bas = int(entry_baslangic.get().strip())  # giriş penceresinde var mı?
        bit = int(entry_bitis.get().strip())
    except:
        bas = None
        bit = None

    mod = "bosluk_doldurma"
    tum_kelimeler = excelden_kelimeleri_yukle("kelimeler.xlsx", baslangic=bas, bitis=bit)
    kelimeler = tum_kelimeler.copy()

    giris_penceresi.destroy()
    window.deiconify()
    pencereyi_ortala(window)
    ilk_soru()

def bosluk_doldurma_sor():
    if not kelimeler:
        messagebox.showinfo("Bilgi", "Tüm kelimeler soruldu veya kelime listesi boş.")
        log_message("Kelime listesi boş veya tüm kelimeler soruldu.")
        return
    soru_sor("bosluk_doldurma", kelimeler)
    
def bosluk_doldurma_karisik_sor():
    if not kelimeler:
        messagebox.showinfo("Bilgi", "Tüm kelimeler soruldu veya kelime listesi boş.")
        log_message("Kelime listesi boş veya tüm kelimeler soruldu.")
        return
    soru_sor("bosluk_doldurma_karisik", kelimeler)
   

# Excel dosyasını okuma fonksiyonları
def excelden_veri_yukle(dosya_adi, sayfa, baslangic=None, bitis=None):
    try:
        log_message(f"Excel verisi yükleniyor: {dosya_adi}, sayfa: {sayfa}, aralık: {baslangic}-{bitis}")
        excel_yol = resource_path(dosya_adi)  # <-- ekledik
        df = pd.read_excel(excel_yol, sheet_name=sayfa)
        if baslangic is not None and bitis is not None:
            df = df.iloc[baslangic:bitis]
        # Sütunlardaki kelimeleri temizleyin
        df['İngilizce'] = df['İngilizce'].astype(str).str.strip()
        df['Türkçe'] = df['Türkçe'].astype(str).str.strip()
        veri_sozlugu = dict(zip(df['İngilizce'], df['Türkçe']))
        log_message("Excel verisi başarıyla yüklendi.")
        return veri_sozlugu
    except Exception as e:
        log_message(f"Excel yükleme hatası: {str(e)}")
        return {}

def excelden_kelimeleri_yukle_turkce_sor(dosya_adi, baslangic=None, bitis=None):
    try:
        log_message(f"Excel verisi yükleniyor: {dosya_adi}, aralık: {baslangic}-{bitis}")
        df = pd.read_excel(resource_path(dosya_adi), sheet_name=0)
        if baslangic is not None and bitis is not None:
            df = df.iloc[baslangic:bitis]
        # İngilizce ve Türkçe sütunlarını temizle
        df['İngilizce'] = df['İngilizce'].astype(str).str.strip().str.lower()
        df['Türkçe'] = df['Türkçe'].astype(str).str.strip().str.lower()
        
        veri_sozlugu = {}
        for index, row in df.iterrows():
            ingilizce = row['İngilizce']
            turkce_listesi = row['Türkçe'].split(',')  # Virgülle ayrılmış Türkçe kelimeler
            turkce_listesi = [kelime.strip() for kelime in turkce_listesi]
            for turkce in turkce_listesi:
                if turkce:  # Boş kelimeleri atla
                    veri_sozlugu[turkce] = ingilizce
        log_message("Excel verisi başarıyla yüklendi.")
        return veri_sozlugu
    except Exception as e:
        log_message(f"Excel yükleme hatası: {str(e)}")
        return {}


def turkce_kelime_sor():
    if not kelimeler:
        messagebox.showinfo("Bilgi", "Tüm kelimeler soruldu veya kelime listesi boş.")
        log_message("Kelime listesi boş veya tüm kelimeler soruldu.")
        return
    soru_sor("turkce_kelime", kelimeler)

    

def excelden_kelimeleri_yukle(dosya_adi, baslangic=None, bitis=None):
    return excelden_veri_yukle(resource_path(dosya_adi), sayfa=0, baslangic=baslangic, bitis=bitis)

def excelden_kaliplari_yukle(dosya_adi, baslangic=None, bitis=None):
    return excelden_veri_yukle(resource_path(dosya_adi), sayfa=1, baslangic=baslangic, bitis=bitis)

def excelden_phrasal_verblari_yukle(dosya_adi, baslangic=None, bitis=None):
    return excelden_veri_yukle(resource_path(dosya_adi), sayfa=2, baslangic=baslangic, bitis=bitis)

def bilinmeyenleri_kaydet(dosya_adi, bilinmeyenler):
    try:
        log_message(f"Bilinmeyen kelimeler kaydediliyor: {dosya_adi}")
        with open(dosya_adi, "w", encoding="utf-8") as dosya:
            json.dump(bilinmeyenler, dosya, ensure_ascii=False, indent=4)
        log_message("Bilinmeyen kelimeler başarıyla kaydedildi.")
    except Exception as e:
        log_message(f"Bilinmeyen kelimeler kaydetme hatası: {str(e)}")
        
        
def turkce_kelime_giris():
    log_message("Türkçe Kelimeler modu seçildi.")
    global mod, kelimeler, tum_kelimeler
    mod = "turkce_kelime"
    tum_kelimeler = excelden_kelimeleri_yukle_turkce_sor("kelimeler.xlsx", baslangic=None, bitis=None)
    kelimeler = tum_kelimeler.copy()
    log_message(f"Yüklendi: {len(kelimeler)} Türkçe kelime.")
    giris_penceresi.destroy()
    window.deiconify()
    pencereyi_ortala(window)
    ilk_soru()  # Mod seçildikten sonra ilk soruyu başlat
 

def secenekler_olustur(dogru_cevap, sozluk):
    tum_cevaplar = list(set(sozluk.values()))
    if dogru_cevap in tum_cevaplar:
        tum_cevaplar.remove(dogru_cevap)
    num_to_sample = min(3, len(tum_cevaplar))
    yanlis_cevaplar = random.sample(tum_cevaplar, num_to_sample)
    secenekler = yanlis_cevaplar + [dogru_cevap]
    random.shuffle(secenekler)
    return secenekler, None  # max_length kullanılmıyorsa None döndürebilirsiniz



def soru_sor(veri_turu, kelimeler):
    global suanki_soru, secenekler, max_length

    if not kelimeler:
        messagebox.showinfo("Bilgi", "Tüm sorular soruldu! Tebrikler!")
        log_message("Tüm sorular soruldu.")
        return

    soru, cevap = random.choice(list(kelimeler.items()))
    log_message(f"Seçilen soru: {soru}, Cevap: {cevap}")
    suanki_soru = (soru, cevap, veri_turu)
    log_message(f"Seçilen soru set edildi: {suanki_soru}")

    # Çoktan seçmeli seçenekler oluştur
    if veri_turu in ["kelime", "turkce_kelime", "kalip", "phrasal verb"]:
        secenekler, max_length = secenekler_olustur(cevap, tum_kelimeler)
        log_message(f"Seçenekler oluşturuldu: {secenekler}")
        soru_goster(veri_turu, (suanki_soru, (secenekler, max_length)))
    elif veri_turu in ["bosluk_doldurma", "bosluk_doldurma_karisik"]:
        log_message(f"Boşluk doldurma modunda soru gösteriliyor.")
        soru_goster(veri_turu, (suanki_soru, None))


from deep_translator import GoogleTranslator
from difflib import SequenceMatcher

def cevap_kontrol(kullanici_cevabi_or_secim, dogru_cevap, kelimeler, soru_sonrasi, yon):
    global mod, bilinmeyenler, suanki_soru
    log_message(f"Cevap kontrolü başlatıldı. Mod: {mod}, Yön: {yon}")

    def normalize_metin(metin):
        """Metin içeriğini normalize et (küçük harfe çevir, boşlukları kaldır)."""
        import unicodedata
        return unicodedata.normalize('NFKD', metin.strip().lower()).encode('ascii', 'ignore').decode('utf-8')

    def dogrulugu_kontrol_et(kullanici_cevabi, dogru_cevap):
        """Kullanıcı cevabını doğru cevap ile karşılaştır."""
        kullanici_cevabi = normalize_metin(kullanici_cevabi)
        dogru_cevap = normalize_metin(dogru_cevap)
        benzerlik_orani = SequenceMatcher(None, kullanici_cevabi, dogru_cevap).ratio()
        return benzerlik_orani > 0.8

    def bilinmeyenleri_guncelle(kelime, dogru_mu):
        """Bilinmeyenler listesini güncelle."""
        for i, (ingilizce, turkce, dogru_bilme_sayisi) in enumerate(bilinmeyenler):
            if ingilizce == kelime:
                if dogru_mu:
                    dogru_bilme_sayisi += 1
                    if dogru_bilme_sayisi >= 3:
                        bilinmeyenler.pop(i)
                        log_message(f"'{kelime}' bilinmeyenlerden çıkarıldı.")
                    else:
                        bilinmeyenler[i] = (ingilizce, turkce, dogru_bilme_sayisi)
                else:
                    bilinmeyenler[i] = (ingilizce, turkce, 0)
                break
        else:
            if not dogru_mu:
                bilinmeyenler.append((kelime, dogru_cevap, 0))
                log_message(f"Bilinmeyenlere yeni kelime eklendi: {kelime}")

    try:
        # BOŞLUK DOLDURMA MODU
        if mod in ["bosluk_doldurma", "bosluk_doldurma_karisik"]:
            kullanici_cevabi = str(kullanici_cevabi_or_secim).strip()
            dogru_cevap_temiz = dogru_cevap.strip()

            # Doğru cevabı virgüllere göre parçala
            # Örnek: "kabiliyet, yetenek" -> ["kabiliyet", "yetenek"]
            dogru_parcalar = [s.strip() for s in dogru_cevap_temiz.split(",")]

            # Kullanıcının girdiği metni boşluklara göre parçala
            # Örnek: "kabiliyet yetenek" -> ["kabiliyet", "yetenek"]
            kullanici_kelime_listesi = [x.strip() for x in kullanici_cevabi.split()]

            # Bu mantık: "TÜM kelimeler eşleşsin" kuralı
            # Her user_word için, dogru_parcalar içinde en az bir kelime %80 benzerlik sağlamalı
            tumu_eslesti = True  # başlangıçta varsayalım tümü eşleşecek
            for user_word in kullanici_kelime_listesi:
                eslesen_yok = True  # bu user_word herhangi bir dogru_parca ile eşleşti mi?
                for alt_dogru in dogru_parcalar:
                    if dogrulugu_kontrol_et(user_word, alt_dogru):
                        eslesen_yok = False  # bu kelime bir dogru_parca ile eşleşti
                        break
                if eslesen_yok:
                    # user_word hiçbir dogru_parca ile eşleşmedi -> tüm cevap yanlış
                    tumu_eslesti = False
                    break

            if tumu_eslesti:
                log_message(f"Doğru cevap: {dogru_cevap_temiz}")
                silinen = kelimeler.pop(suanki_soru[0], None)
                log_message(
                    f"Kelime silme denemesi -> Soru: '{suanki_soru[0]}' | "
                    f"Silinen: {silinen} | Kalan: {list(kelimeler.keys())}"
                )

                geri_bildirim_label.config(text="Doğru!", fg="green")
                kelimeler.pop(suanki_soru[0], None)
                bilinmeyenleri_guncelle(suanki_soru[0], dogru_mu=True)
                guncelle_bilinmeyen_sayisi()
                window.after(700, soru_sonrasi)
            else:
                log_message(f"Yanlış cevap: {kullanici_cevabi}, Doğru cevap: {dogru_cevap_temiz}")
                geri_bildirim_label.config(text=f"Yanlış! Doğru cevap: {dogru_cevap_temiz}", fg="red")
                bilinmeyenleri_guncelle(suanki_soru[0], dogru_mu=False)
                guncelle_bilinmeyen_sayisi()
                window.after(4000, soru_sonrasi)

        # ÇOKTAN SEÇMELİ MODU
        else:
            secim = kullanici_cevabi_or_secim
            if secenekler[secim].strip().lower() == dogru_cevap.strip().lower():
                log_message(f"Doğru cevap: {dogru_cevap}")

                silinen = kelimeler.pop(suanki_soru[0], None)
                log_message(f"Kelime silme denemesi -> Soru: '{suanki_soru[0]}' | Silinen: {silinen} | Kalan: {list(kelimeler.keys())}")



                geri_bildirim_label.config(text="Doğru!", fg="green")
                kelimeler.pop(suanki_soru[0], None)
                bilinmeyenleri_guncelle(suanki_soru[0], dogru_mu=True)
                guncelle_bilinmeyen_sayisi()
                window.after(700, soru_sonrasi)
            else:
                log_message(f"Yanlış cevap: {secenekler[secim]}, Doğru cevap: {dogru_cevap}")
                geri_bildirim_label.config(text=f"Yanlış! Doğru cevap: {dogru_cevap}", fg="red")
                bilinmeyenleri_guncelle(suanki_soru[0], dogru_mu=False)
                guncelle_bilinmeyen_sayisi()
                window.after(4000, soru_sonrasi)

    except Exception as e:
        log_message(f"Cevap kontrol sırasında hata: {e}")
        geri_bildirim_label.config(text="Bir hata oluştu. Lütfen tekrar deneyin.", fg="red")

def soru_sonrasi():
    log_message(f"soru_sonrasi fonksiyonu çağrıldı. mod: {mod}")
    if mod == "kelime":
        kelime_sor()
    elif mod == "turkce_kelime":
        turkce_kelime_sor()
    elif mod == "karisik_kelime":
        karisik_kelime_sor()
    elif mod == "bosluk_doldurma":
        bosluk_doldurma_sor()
    elif mod == "bosluk_doldurma_karisik":
        bosluk_doldurma_karisik_sor()
    elif mod == "kalip":
        kalip_sor()
    elif mod == "phrasal_verb":
        phrasal_verb_sor()
    else:
        log_message("Mod tanımlanamadı veya geçersiz.")

        
def geri_bildirim_yerlestir():
    # Mevcut yerleşimi kaldır
    geri_bildirim_label.place_forget()
    geri_bildirim_label.pack_forget()
    
    if mod in ["bosluk_doldurma", "bosluk_doldurma_karisik"]:
        geri_bildirim_label.place(relx=0.5, rely=0.38, anchor="center")
    else:
        geri_bildirim_label.place(relx=0.5, rely=0.85, anchor="center")

def soru_goster(veri_turu, soru):
    global suanki_soru, secenekler, max_length
    suanki_soru = soru[0]
    soru_metin, dogru_cevap, yon = suanki_soru

    log_message(f"soru_goster çağrıldı. veri_turu: {veri_turu}, soru: {soru_metin}, cevap: {dogru_cevap}")

    if soru[1] is not None:
        secenekler, max_length = soru[1]
    else:
        secenekler = None
        max_length = None

    # Boşluk doldurma modunda
    if veri_turu in ["bosluk_doldurma", "bosluk_doldurma_karisik"]:
        cevap_entry.delete(0, tk.END)  # Önceki cevabı temizle
        cevap_entry.place(relx=0.5, rely=0.45, anchor="center")  # Ortada konumlandır
        gonder_butonu.place(relx=0.5, rely=0.55, anchor="center")  # Gönder butonunu giriş kutusunun hemen altına yerleştir

        # Seçenek butonlarını gizle
        for btn in secenek_butonlari:
            btn.pack_forget()
            btn.config(command=lambda: None)  # Butonları etkisiz hale getir

        geri_bildirim_label.config(text="")

        # Soru metnini ayarla
        if veri_turu == "bosluk_doldurma_karisik":
            if yon == "ingilizce":
                # Soru İngilizce, cevap Türkçe
                soru_label.config(text=f"Bu kelimenin anlamı nedir?\n{soru_metin}")
                ses_ikonu.bind("<Button-1>", lambda event: kelime_sesini_cal(soru_metin))
            else:
                # Soru Türkçe, cevap İngilizce
                soru_label.config(text=f"Bu kelimenin İngilizcesi nedir?\n{soru_metin}")
                ses_ikonu.bind("<Button-1>", lambda event: kelime_sesini_cal(dogru_cevap))
        else:
            # Diğer boşluk doldurma modlarında
            soru_label.config(text=f"Lütfen cevabı yazın:\n{soru_metin}")
            ses_ikonu.bind("<Button-1>", lambda event: kelime_sesini_cal(soru_metin))

    # Çoktan seçmeli mod için
    elif veri_turu in ["kelime", "turkce_kelime", "karisik_kelime", "kalip", "phrasal_verb"]:
        cevap_entry.pack_forget()
        gonder_butonu.pack_forget()

        # Seçenek butonlarını göster ve güncelle
        for i, btn in enumerate(secenek_butonlari):
            if i < len(secenekler):
                btn.config(
                        text=secenekler[i],
                        anchor="center",
                        justify="center",
                        command=lambda cev=secenekler[i]: cevap_kontrol(cev, dogru_cevap, kelimeler, soru_sonrasi, suanki_soru[2])
                    )
                btn.pack(pady=5, padx=10, anchor="center")
            else:
                btn.pack_forget()

        geri_bildirim_label.config(text="")
        geri_bildirim_yerlestir()

        # Soru metnini ayarla
        if veri_turu == "karisik_kelime":
            if soru_metin in tum_kelimeler:
                soru_label.config(text=f"Bu kelimenin anlamı nedir?\n{soru_metin}")
                ses_ikonu.bind("<Button-1>", lambda event: kelime_sesini_cal(soru_metin))
            else:
                soru_label.config(text=f"Bu kelimenin İngilizcesi nedir?\n{soru_metin}")
                ses_ikonu.bind("<Button-1>", lambda event: kelime_sesini_cal(dogru_cevap))
        elif veri_turu == "turkce_kelime":
            soru_label.config(text=f"Bu kelimenin İngilizcesi nedir?\n{soru_metin}")
            ses_ikonu.bind("<Button-1>", lambda event: kelime_sesini_cal(dogru_cevap))
        else:
            soru_label.config(text=f"Bu kelimenin anlamı nedir?\n{soru_metin}")
            ses_ikonu.bind("<Button-1>", lambda event: kelime_sesini_cal(soru_metin))

    # GUI'nin güncellenmesini zorlayın
    window.update_idletasks()

def tenses_sor():
    if not tenses_questions:
        messagebox.showinfo("Bilgi", "Tüm sorular soruldu veya soru listesi boş.")
        log_message("Tenses soru listesi boş veya tüm sorular soruldu.")
        return
    soru = random.choice(tenses_questions)
    tenses_soru_label.config(text=soru['soru'])
    for i, secenek in enumerate(soru['secenekler']):
        tenses_secenekleri[i].config(text=secenek)
    tenses_questions.remove(soru)
    log_message(f"Yeni Tense sorusu yüklendi: {soru['soru']}")


def kelime_sor():
    if not kelimeler:
        messagebox.showinfo("Bilgi", "Tüm kelimeler soruldu veya kelime listesi boş.")
        log_message("Kelime listesi boş veya tüm kelimeler soruldu.")
        return
    soru_sor("kelime", kelimeler)

def kalip_sor():
    if not kaliplar:
        messagebox.showinfo("Bilgi", "Tüm kalıplar soruldu veya kalıp listesi boş.")
        log_message("Kalıp listesi boş veya tüm kalıplar soruldu.")
        return
    soru_sor("kalip", kaliplar)

def phrasal_verb_sor():
    if not phrasal_verblar:
        messagebox.showinfo("Bilgi", "Tüm phrasal verb'ler soruldu veya liste boş.")
        log_message("Phrasal verb listesi boş veya tüm phrasal verb'ler soruldu.")
        return
    soru_sor("phrasal verb", phrasal_verblar)


# Bilinmeyen kelimelerin sayısını güncelle
def guncelle_bilinmeyen_sayisi():
    bilinmeyen_sayisi_label.config(text=f"Bilinmeyen Kelime Sayısı: {len(bilinmeyenler)}")

# Varsayılan renk ayarlarını yükleme fonksiyonu
def varsayilan_ayarlar():
    global renk_ayarlar

    renk_ayarlarini_kaydet(varsayilan_arka_plan_rengi, varsayilan_buton_rengi)
    # Ayarları hemen uygula
    window.config(bg=varsayilan_arka_plan_rengi)
    ust_frame.config(bg=varsayilan_arka_plan_rengi)
    soru_label.config(bg=varsayilan_arka_plan_rengi)
    geri_bildirim_label.config(bg=varsayilan_arka_plan_rengi)
    bilinmeyen_sayisi_label.config(bg=varsayilan_arka_plan_rengi)
    powered_label.config(bg=varsayilan_arka_plan_rengi)
    label_baslangic.config(bg=varsayilan_arka_plan_rengi)
    label_bitis.config(bg=varsayilan_arka_plan_rengi)
    check_tumunu_sor.config(bg=varsayilan_arka_plan_rengi)

    for btn in secenek_butonlari:
        btn.config(bg=varsayilan_buton_rengi)
    btn_yukle.config(bg=varsayilan_buton_rengi)
    ayar_butonu.config(bg=varsayilan_buton_rengi)

# Arka plan rengini seçme fonksiyonu
def arka_plan_rengi_sec():
    renk = colorchooser.askcolor(title="Arka Plan Rengi Seç")[1]
    if renk:
        window.config(bg=renk)
        ust_frame.config(bg=renk)
        soru_label.config(bg=renk)
        geri_bildirim_label.config(bg=renk)
        bilinmeyen_sayisi_label.config(bg=renk)
        powered_label.config(bg=renk)
        label_baslangic.config(bg=renk)
        label_bitis.config(bg=renk)
        check_tumunu_sor.config(bg=renk)
        renk_ayarlarini_kaydet(renk, btn_yukle.cget("bg"))

# Buton rengini seçme fonksiyonu
def buton_rengi_sec():
    renk = colorchooser.askcolor(title="Buton Rengi Seç")[1]
    if renk:
        for btn in secenek_butonlari:
            btn.config(bg=renk)
        btn_yukle.config(bg=renk)
        ayar_butonu.config(bg=renk)
        renk_ayarlarini_kaydet(window.cget("bg"), renk)  # Arka plan rengini koruyarak kaydet

# Önce ayar_penceresi değişkenini None olarak başlatıyoruz
ayar_penceresi = None

def karisik_kelime_sor():
    if not kelimeler:
        messagebox.showinfo("Bilgi", "Tüm kelimeler soruldu veya kelime listesi boş.")
        log_message("Kelime listesi boş veya tüm kelimeler soruldu.")
        return
    soru_sor("karisik_kelime", kelimeler)

# İlk soruyu yükleme
def ilk_soru():
    if mod == "kelime":
        kelime_sor()
    elif mod == "turkce_kelime":
        turkce_kelime_sor()
    elif mod == "karisik_kelime":
        karisik_kelime_sor()
    elif mod == "kalip":
        kalip_sor()
    elif mod == "bosluk_doldurma":
        bosluk_doldurma_sor()
    elif mod == "phrasal_verb":
        phrasal_verb_sor()
    elif mod == "tenses":
        tenses_sor()
    else:
        log_message("Mod seçilmedi, soru sorma işlemi başlatılamadı.")

def main():
    # Güncellemeyi kontrol et
    initialize()

# Ana pencereyi tanımla
window = tk.Tk()
window.withdraw()  # Pencereyi başlangıçta gizle
log_message("Uygulama başlatıldı.")
window.title("Kelime Testi")
renk_ayarlar = renk_ayarlarini_yukle()
window.config(bg=renk_ayarlar["arka_plan_rengi"])

# Pencerenin başlangıç boyutunu ayarlama
window.geometry("560x500")  # Genişlik x Yükseklik
window.minsize(550, 500)    # Minimum genişlik ve yükseklik


# Ses ayarları için global değişkenleri tanımlayın
motor_var = tk.StringVar(value='gTTS')
dil_var = tk.StringVar(value='en')
ses_var = tk.StringVar()

# Uygulama başlatıldığında ses ayarlarını yükle
ses_ayarlarini_yukle()

# İkon resmini yükleme ve atama
icon_path = resource_path("icon.ico")
try:
    window.iconbitmap(icon_path)
except Exception as e:
    messagebox.showwarning("Uyarı", f"İkon yüklenemedi: {str(e)}")
    
    # Giriş kutusu ve gönder butonu
cevap_entry = tk.Entry(window, font=("Arial", 12), justify='center')


def cevap_gonder():
    global kelimeler
    #if mod in ["kelime", "turkce_kelime", "karisik_kelime"]:
     #   kelimeler = kelimeler
    if mod == "kalip":
        kelimeler = kaliplar
    elif mod == "phrasal_verb":
        kelimeler = phrasal_verblar
    elif mod in ["bosluk_doldurma", "bosluk_doldurma_karisik"]:
       # kelimeler = kelimeler
        pass
    else:
        kelimeler = {}

    cevap_kontrol(
        cevap_entry.get(),
        suanki_soru[1],
        kelimeler,
        soru_sonrasi,
        suanki_soru[2]
    )


# Gönder butonu
gonder_butonu = tk.Button(window, text="Gönder", command=cevap_gonder, bg=renk_ayarlar["buton_rengi"], width=20)

# Enter tuşuna basıldığında cevap gönderme
window.bind("<Return>", lambda event: cevap_gonder())

# Ayar simgesini yükleme
settings_path = resource_path("settings.png")
try:
    orijinal_resim = Image.open(settings_path)
    kucuk_resim = orijinal_resim.resize((25, 25), Image.LANCZOS)
    ayar_simgesi = ImageTk.PhotoImage(kucuk_resim)
except Exception as e:
    messagebox.showerror("Hata", f"Ayar simgesi yüklenemedi: {str(e)}")
    log_message(f"Ayar simgesi yüklenemedi: {str(e)}")
    sys.exit(1)

def ceviri_penceresi():
    from tkinter import ttk  # ttk modülünü içe aktar

    ceviri_pencere = tk.Toplevel(window)
    ceviri_pencere.title("Çeviri")
    ceviri_pencere.geometry("500x450")
    ceviri_pencere.config(bg=renk_ayarlar["arka_plan_rengi"])

    # İkonu ayarla
    icon_path = resource_path("icon.ico")
    try:
        ceviri_pencere.iconbitmap(icon_path)
    except Exception as e:
        messagebox.showwarning("Uyarı", f"İkon yüklenemedi: {str(e)}")

    # Pencereyi ortala
    pencereyi_ortala(ceviri_pencere)

    style = ttk.Style()
    style.theme_use('clam')

    main_frame = ttk.Frame(ceviri_pencere, padding="10 10 10 10")
    main_frame.grid(row=0, column=0, sticky="nsew")

    ceviri_pencere.columnconfigure(0, weight=1)
    ceviri_pencere.rowconfigure(0, weight=1)

    ttk.Label(main_frame, text="Çevirmek istediğiniz metni girin:").grid(row=0, column=0, columnspan=3, sticky="w")

    metin_giris = tk.Text(main_frame, height=5, width=50)
    metin_giris.grid(row=1, column=0, columnspan=3, pady=5)

    dil_sozlugu = {
        'Türkçe': 'tr',
        'İngilizce': 'en',
        'Almanca': 'de',
        'Fransızca': 'fr',
        'İspanyolca': 'es',
        'İtalyanca': 'it',
        'Rusça': 'ru',
    }


    # Kaynak dil seçimi
    ttk.Label(main_frame, text="Kaynak Dil:").grid(row=2, column=0, sticky="w", pady=(10, 0))
    kaynak_dil_var = tk.StringVar(value='Türkçe')
    kaynak_dil_secimi = ttk.Combobox(main_frame, textvariable=kaynak_dil_var, values=list(dil_sozlugu.keys()), state="readonly")
    kaynak_dil_secimi.grid(row=3, column=0, sticky="w")
    kaynak_dil_secimi.current(0)

    # Dili Değiştir Butonu
    degistir_butonu = ttk.Button(main_frame, text="⇄", command=lambda: dili_degistir())
    degistir_butonu.grid(row=3, column=1, padx=5)

    # Hedef dil seçimi
    ttk.Label(main_frame, text="Hedef Dil:").grid(row=2, column=2, sticky="w", pady=(10, 0))
    hedef_dil_var = tk.StringVar(value='İngilizce')
    hedef_dil_secimi = ttk.Combobox(main_frame, textvariable=hedef_dil_var, values=list(dil_sozlugu.keys()), state="readonly")
    hedef_dil_secimi.grid(row=3, column=2, sticky="w")
    hedef_dil_secimi.current(1)

    # Çeviri butonu
    ceviri_butonu = ttk.Button(main_frame, text="Çevir", command=lambda: cevir_ve_goster())
    ceviri_butonu.grid(row=4, column=0, columnspan=3, pady=10)

    # Çeviri sonucu label
    ttk.Label(main_frame, text="Çeviri Sonucu:").grid(row=5, column=0, columnspan=3, sticky="w")

    # Çeviri sonucu metin alanı
    sonuc_metni = tk.Text(main_frame, height=5, width=50, state='disabled')
    sonuc_metni.grid(row=6, column=0, columnspan=3, pady=5)

    # Dili Değiştir Fonksiyonu
    def dili_degistir():
        # Kaynak ve hedef dil değerlerini al
        kaynak_dil = kaynak_dil_var.get()
        hedef_dil = hedef_dil_var.get()
        # Değerleri değiştir
        kaynak_dil_var.set(hedef_dil)
        hedef_dil_var.set(kaynak_dil)

    # Çevir ve sonucu göster fonksiyonu
    def cevir_ve_goster():
        metin = metin_giris.get("1.0", tk.END).strip()
        kaynak_dil = dil_sozlugu[kaynak_dil_var.get()]
        hedef_dil = dil_sozlugu[hedef_dil_var.get()]
        ceviri = ceviri_yap(metin, kaynak_dil, hedef_dil)
        if ceviri:
            sonuc_metni.config(state='normal')
            sonuc_metni.delete("1.0", tk.END)
            sonuc_metni.insert(tk.END, ceviri)
            sonuc_metni.config(state='disabled')
        else:
            messagebox.showerror("Hata", "Çeviri yapılamadı.")

def ceviri_yap(metin, kaynak_dil='auto', hedef_dil='tr'):
    try:
        ceviri = GoogleTranslator(source=kaynak_dil, target=hedef_dil).translate(metin)
        return ceviri
    except Exception as e:
        messagebox.showerror("Hata", f"Çeviri yapılamadı: {e}")
        log_message(f"Çeviri hatası: {e}")
        return None

# Tenses sayfası için Frame oluşturma
def tenses_frame_olustur():
    global tenses_frame, tenses_soru_label, tenses_secenekleri, tenses_gonder_butonu, tenses_geri_bildirim_label

    tenses_frame = tk.Frame(window, bg=renk_ayarlar["arka_plan_rengi"])

    # Soru etiketi
    tenses_soru_label = tk.Label(tenses_frame, text="Tense Sorusu", font=("Arial", 14), bg=renk_ayarlar["arka_plan_rengi"])
    tenses_soru_label.pack(pady=20)

    # Seçenek butonları
    tenses_secenekleri = []
    for i in range(4):
        btn = tk.Button(
            tenses_frame,
            text="",  
            font=("Arial", 12),
            pady=5,
            bg=renk_ayarlar["buton_rengi"],
            width=30,
            command=lambda i=i: tenses_cevap_kontrol(i)
        )
        btn.pack(pady=5, padx=10)
        tenses_secenekleri.append(btn)

    # Gönder butonu
    tenses_gonder_butonu = tk.Button(tenses_frame, text="Gönder", command=lambda: tenses_cevap_kontrol(None), bg=renk_ayarlar["buton_rengi"], width=20)
    tenses_gonder_butonu.pack(pady=10)

    # Geri bildirim etiketi
    tenses_geri_bildirim_label = tk.Label(tenses_frame, text="", font=("Arial", 12), bg=renk_ayarlar["arka_plan_rengi"])
    tenses_geri_bildirim_label.pack(pady=10)

    # Bilinmeyen kelime sayısı label'ı (Sol alt köşe)
    bilinmeyen_sayisi_label.config(text=f"Bilinmeyen Kelime Sayısı: {len(bilinmeyenler)}")

    # Diğer UI öğelerini gizle
    # (Örneğin, soru_label, ses ikonu vb.)
    soru_label.pack_forget()
    ses_ikonu.pack_forget()
    cevap_entry.pack_forget()
    gonder_butonu.pack_forget()
    for btn in secenek_butonlari:
        btn.pack_forget()
    geri_bildirim_label.pack_forget()

    # Tenses Frame'ini göster
    tenses_frame.pack(fill="both", expand=True)

def tenses_cevap_kontrol(secim):
    global tenses_questions

    current_question = tenses_soru_label.cget("text")
    dogru_cevap = None
    for soru in tenses_questions:
        if soru['soru'] == current_question:
            dogru_cevap = soru['cevap']
            break

    if dogru_cevap is None:
        messagebox.showerror("Hata", "Doğru cevap bulunamadı.")
        log_message("Doğru cevap bulunamadı.")
        return

    if secim is not None:
        kullanici_cevap = tenses_secenekleri[secim].cget("text")
    else:
        # Eğer manuel gönderme yapıldıysa (örn. boşluk doldurma için)
        kullanici_cevap = cevap_entry.get().strip()

    if kullanici_cevap.lower() == dogru_cevap.lower():
        tenses_geri_bildirim_label.config(text="Doğru!", fg="green")
        log_message(f"Doğru cevap verildi: {kullanici_cevap}")
    else:
        tenses_geri_bildirim_label.config(text=f"Yanlış! Doğru cevap: {dogru_cevap}", fg="red")
        log_message(f"Yanlış cevap verildi: {kullanici_cevap}, Doğru cevap: {dogru_cevap}")

    # Soru sonrası bir süre sonra yeni soruya geç
    window.after(2000, tenses_sor)

# Ayarlar butonu (Simge ile)
ayar_butonu = tk.Button(window, image=ayar_simgesi, command=ayar_menusu, borderwidth=0, bg=renk_ayarlar["arka_plan_rengi"])

# Ayar butonunu sağ alt köşeye, "Powered by" yazısının üstüne yerleştirme
ayar_butonu.place(relx=1.0, rely=1.0, anchor="se", x=-10, y=-40)  # y değerini ayarlayarak "Powered by" yazısının üstüne alın

# Bilinmeyen kelimeleri yükle
bilinmeyenler = bilinmeyenleri_yukle(dosya_adi)

# Üst kısım için bir Frame oluşturun
ust_frame = tk.Frame(window, bg=renk_ayarlar["arka_plan_rengi"])
ust_frame.pack(side="top", pady=10, fill="x")

# Başlangıç İndeksi için etiket ve giriş kutusu
label_baslangic = tk.Label(ust_frame, text="Başlangıç İndeksi:", bg=renk_ayarlar["arka_plan_rengi"])
label_baslangic.grid(row=0, column=0, padx=5, pady=5, sticky='e')
entry_baslangic = tk.Entry(ust_frame, width=5)
entry_baslangic.grid(row=0, column=1, padx=5, pady=5, sticky='w')

# Bitiş İndeksi için etiket ve giriş kutusu
label_bitis = tk.Label(ust_frame, text="Bitiş İndeksi:", bg=renk_ayarlar["arka_plan_rengi"])
label_bitis.grid(row=0, column=2, padx=5, pady=5, sticky='e')
entry_bitis = tk.Entry(ust_frame, width=5)
entry_bitis.grid(row=0, column=3, padx=5, pady=5, sticky='w')

# "Tümünü Sor" Checkbutton
tumunu_sor_var = tk.BooleanVar()
check_tumunu_sor = tk.Checkbutton(ust_frame, text="Tümünü Sor", variable=tumunu_sor_var, bg=renk_ayarlar["arka_plan_rengi"])
check_tumunu_sor.grid(row=0, column=4, padx=10, pady=5, sticky='w')

# "Karışık Sor" Checkbutton
karisik_sor_var = tk.BooleanVar()
check_karisik_sor = tk.Checkbutton(ust_frame, text="Karışık Sor", variable=karisik_sor_var, bg=renk_ayarlar["arka_plan_rengi"])
check_karisik_sor.grid(row=0, column=5, padx=10, pady=5, sticky='w')
check_karisik_sor.config(state='disabled')

# Yükle Butonu
btn_yukle = tk.Button(ust_frame, text="Kelimeleri Yükle", command=kelimeleri_yukle,
                      bg=renk_ayarlar["buton_rengi"], fg="black")
btn_yukle.grid(row=0, column=6, padx=10, pady=5, sticky='w')

# "Boşluk Doldurma" Checkbutton
bosluk_doldurma_var = tk.BooleanVar()
check_bosluk_doldurma = tk.Checkbutton(ust_frame, text="Boşluk Doldurma", variable=bosluk_doldurma_var, bg=renk_ayarlar["arka_plan_rengi"])
check_bosluk_doldurma.grid(row=1, column=0, padx=10, pady=5, columnspan=2, sticky='w')

# Sütunları ortalamak için sütun yapılandırması
for i in range(7):  # Artık 7 sütun var
    ust_frame.grid_columnconfigure(i, weight=1)

# Ses butonunu oluşturma (sadece ikon)
def load_sound_icon_with_root():
    sound_icon_path = resource_path("sound_icon.png")  # İkon dosyanızın adı
    try:
        original_sound_icon = Image.open(sound_icon_path)
        small_sound_icon = original_sound_icon.resize((20, 20), Image.LANCZOS)  # İkon boyutunu ayarlayın
        sound_icon = ImageTk.PhotoImage(small_sound_icon)
        return sound_icon
    except Exception as e:
        messagebox.showerror("Hata", f"Ses ikonu yüklenirken bir hata oluştu: {str(e)}")
        log_message(f"Ses ikonu yüklenemedi: {str(e)}")
        sys.exit(1)

# Ses ikonu şimdi ana pencere oluşturulduktan sonra yüklenecek
sound_icon = load_sound_icon_with_root()
window.sound_icon = sound_icon  # Referansı saklama
# Soru label'ı
soru_label = tk.Label(window, text="Sorulan kelime", font=("Arial", 14), bg=renk_ayarlar["arka_plan_rengi"])
soru_label.pack(pady=5, anchor='center')

# Ses ikonunu ekliyoruz
ses_ikonu = tk.Label(
    window, 
    image=window.sound_icon, 
    bg=renk_ayarlar["arka_plan_rengi"], 
    bd=0, 
    highlightthickness=0,
    cursor="hand2"
)
ses_ikonu.pack(pady=(0, 10), anchor='center')

# İlk tıklama olayını ekliyoruz (gerekirse)
ses_ikonu.bind("<Button-1>", lambda event: kelime_sesini_cal("kelime"))

# Seçenek butonları
secenek_butonlari = []

for i in range(4):
    btn = tk.Button(
        window,
        text="",  
        font=("Arial", 12),
        pady=5,
        bg=renk_ayarlar["buton_rengi"],
        # width parametresi kaldırıldı
    )
    btn.pack(pady=5, padx=10, anchor="center")
    secenek_butonlari.append(btn)

# Geri bildirim label'ı
geri_bildirim_label = tk.Label(
    window, 
    text="", 
    font=("Arial", 12), 
    bg=renk_ayarlar["arka_plan_rengi"],
    justify='center',
    anchor='center'
)

# Bilinmeyen kelime sayısı label'ı (Sol alt köşe)
bilinmeyen_sayisi_label = tk.Label(window, text="Bilinmeyen Kelime Sayısı: 0", font=("Arial", 10), bg=renk_ayarlar["arka_plan_rengi"])
bilinmeyen_sayisi_label.pack(side="left", anchor="sw", padx=10, pady=5)

# Sağ alt köşeye "Powered by Ismail Sular" yazısı ekle
powered_label = tk.Label(window, text="Powered by Ismail Sular", font=("Arial", 8), fg="grey", bg=renk_ayarlar["arka_plan_rengi"])
powered_label.place(relx=1.0, rely=1.0, anchor="se", x=-10, y=-10)

# Home ve Bilinmeyen Kelimeler butonları
home_butonu = tk.Button(window, text="Home", command=home, bg=renk_ayarlar["buton_rengi"], fg="black")
home_butonu.place(relx=0.0, rely=1.0, anchor='sw', x=10, y=-60)  # Sol alt köşeye sabitle


# Bilinmeyen Kelimeler butonu
bilinmeyenler_butonu = tk.Button(window, text="Bilinmeyen Kelimeler", command=bilinmeyenleri_goster, bg=renk_ayarlar["buton_rengi"], fg="black")
bilinmeyenler_butonu.place(relx=0.0, rely=1.0, anchor='sw', x=10, y=-30)  # Sol alt köşeye sabitle, biraz yukarı

# Pencereyi ortala
pencereyi_ortala(window)

# Giriş penceresini oluşturma fonksiyonu
def baslat():
    global giris_penceresi, background_image, image, background_label

    giris_penceresi = tk.Toplevel()
    giris_penceresi.withdraw()  # Pencereyi gizle
    giris_penceresi.title("Kelime ve Kalıp Öğrenme")
    giris_penceresi.geometry("540x450")
    giris_penceresi.resizable(False, False)
    icon_path = resource_path("icon.ico")
    try:
        giris_penceresi.iconbitmap(icon_path)
    except Exception as e:
        messagebox.showwarning("Uyarı", f"İkon yüklenemedi: {str(e)}")

    # Canvas oluştur
    canvas = tk.Canvas(giris_penceresi, width=540, height=450, highlightthickness=0)
    canvas.pack(fill="both", expand=True)

    # Arka plan resmini yükle ve canvas üzerine ekle
    arka_plan_path = resource_path("arka_plan.png")
    try:
        image = Image.open(arka_plan_path)
        resized_image = image.resize((540, 450), Image.LANCZOS)
        background_image = ImageTk.PhotoImage(resized_image)
        canvas.create_image(0, 0, image=background_image, anchor="nw")
    except Exception as e:
        messagebox.showerror("Hata", f"Arka plan resmi yüklenemedi: {str(e)}")
        log_message(f"Arka plan resmi yüklenemedi: {str(e)}")
        giris_penceresi.destroy()
        return

    # Metinleri canvas üzerine ekle
    canvas.create_text(270, 50, text="Kelime ve Kalıp Öğrenme Uygulamasına Hoş Geldiniz",
                       font=("Arial", 14, "bold"), fill="white", anchor="center")

    canvas.create_text(270, 100, text="Lütfen bir mod seçin:",
                       font=("Arial", 12), fill="white", anchor="center")

    # Butonları oluştur
    stil_buton = {"font": ("Arial", 12), "bg": "#C93328", "fg": "white", "activebackground": "#D60000", "width": 20}


    bosluk_doldurma_buton = tk.Button(
            giris_penceresi, 
            text="Boşluk Doldurma", 
            command=bosluk_doldurma_modu, 
            **stil_buton
        )

    def kelime_giris():
        log_message("Kelimeler modu seçildi.")
        global mod, kelimeler, tum_kelimeler
        mod = "kelime"
        tum_kelimeler = excelden_kelimeleri_yukle("kelimeler.xlsx", baslangic=None, bitis=None)
        kelimeler = tum_kelimeler.copy()
        giris_penceresi.destroy()
        window.deiconify()
        pencereyi_ortala(window)
        ilk_soru()  # Mod seçildikten sonra ilk soruyu başlat

    def kalip_giris():
        log_message("Kalıplar modu seçildi.")
        global mod, kaliplar, tum_kaliplar
        mod = "kalip"
        tum_kaliplar = excelden_veri_yukle("kelimeler.xlsx", sayfa=1, baslangic=None, bitis=None)
        kaliplar = tum_kaliplar.copy()
        giris_penceresi.destroy()
        window.deiconify()
        pencereyi_ortala(window)
        ilk_soru()  # Mod seçildikten sonra ilk soruyu başlat
        
    def phrasal_verb_giris():
        log_message("Phrasal Verb modu seçildi.")
        global mod, phrasal_verblar, tum_phrasal_verblar
        mod = "phrasal_verb"
        tum_phrasal_verblar = excelden_phrasal_verblari_yukle("kelimeler.xlsx", baslangic=None, bitis=None)
        phrasal_verblar = tum_phrasal_verblar.copy()
        giris_penceresi.destroy()
        window.deiconify()
        pencereyi_ortala(window)
        ilk_soru()  # Mod seçildikten sonra ilk soruyu başlat

    def tenses_giris():
        log_message("Tenses modu seçildi.")
        global mod, tenses_questions
        mod = "tenses"
        initialize_tenses_questions()
        giris_penceresi.destroy()
        window.deiconify()
        pencereyi_ortala(window)
        tenses_frame_olustur()
        tenses_sor()  # İlk soruyu başlat



    kelime_buton = tk.Button(giris_penceresi, text="Kelimeler", command=kelime_giris, **stil_buton)
    kalip_buton = tk.Button(giris_penceresi, text="Kalıplar", command=kalip_giris, **stil_buton)
    phrasal_verb_buton = tk.Button(giris_penceresi, text="Phrasal Verbs", command=phrasal_verb_giris, **stil_buton)
    ceviri_butonu = tk.Button(giris_penceresi, text="Çeviri", command=ceviri_penceresi,**stil_buton )
    turkce_kelime_buton = tk.Button(giris_penceresi, text="Türkçe Kelimeler", command=turkce_kelime_giris, **stil_buton)
    tenses_buton = tk.Button(giris_penceresi, text="Tenses", command=tenses_giris, **stil_buton)  # Yeni buton




    # Butonları canvas üzerine yerleştiriyoruz
    canvas.create_window(270, 150, window=kelime_buton, anchor="center")
    canvas.create_window(270, 200, window=turkce_kelime_buton, anchor="center")
    canvas.create_window(270, 250, window=kalip_buton, anchor="center")
    canvas.create_window(270, 300, window=phrasal_verb_buton, anchor="center")
    canvas.create_window(270, 350, window=ceviri_butonu, anchor="center")
    canvas.create_window(270, 400, window=tenses_buton, anchor="center")  # Yeni buton

    #canvas.create_window(270, 400, window=bosluk_doldurma_buton, anchor="center")


    # "Powered by Ismail Sular" yazısını ekliyoruz
    canvas.create_text(530, 440, text="Powered by Ismail Sular",
                       font=("Arial", 8), fill="white", anchor="se")

    # Pencereyi ortala
    pencereyi_ortala(giris_penceresi)

    # Pencereyi göster
    giris_penceresi.deiconify()

# Uygulama başlatıldığında giriş penceresini göster
window.after(100, baslat)

# Ana döngüyü başlatma
window.mainloop()

# Bilinmeyen kelimeleri kaydetme (Bu satırı mainloop'dan sonra kaldırabilirsiniz)
bilinmeyenleri_kaydet(dosya_adi, bilinmeyenler)

if __name__ == "__main__":
        main()

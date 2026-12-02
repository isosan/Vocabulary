# updater.py
import shutil
import os
import sys
import time
import subprocess

def log_message(message):
    with open("debug_log.txt", "a", encoding="utf-8") as log_file:
        log_file.write(f"{time.strftime('%Y-%m-%d %H:%M:%S')} - {message}\n")

def update_files():
    try:
        time.sleep(2)  # Ana uygulamanın kapanmasını beklemek için kısa bir süre
        # Güncellenen dosyaları ana uygulama dizinine kopyala
        update_dir = os.path.join(os.getcwd(), "update_temp")
        for root, dirs, files in os.walk(update_dir):
            for file in files:
                src_file = os.path.join(root, file)
                # Güncellenen dosyanın tam yolunu belirlemek için relative path kullanın
                relative_path = os.path.relpath(src_file, update_dir)
                dst_file = os.path.join(os.getcwd(), relative_path)
                shutil.copy2(src_file, dst_file)
        # Güncelleme temp klasörünü sil
        shutil.rmtree(update_dir)
        # Uygulamayı yeniden başlat
        subprocess.Popen([sys.executable, "Vocabulary.py"])
        log_message("Güncelleme tamamlandı ve uygulama yeniden başlatıldı.")
    except Exception as e:
        log_message(f"Güncelleme sırasında hata: {e}")

if __name__ == "__main__":
    update_files()

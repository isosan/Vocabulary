# -*- mode: python ; coding: utf-8 -*-


a = Analysis(
    ['Vocabulary.py'],
    pathex=[],
    binaries=[],
    datas=[('arka_plan.png', '.'), ('kelimeler.xlsx', '.'), ('settings.png', '.'), ('sound_icon.png', '.'), ('bilinmeyenler.json', '.'), ('icon.ico', '.'), ('renk_ayarlar.json', '.'), ('ses_ayarlar.json', '.')],
    hiddenimports=['openpyxl', 'pandas', 'gtts', 'playsound', 'pyttsx3'],
    hookspath=[],
    hooksconfig={},
    runtime_hooks=[],
    excludes=[],
    noarchive=False,
    optimize=0,
)
pyz = PYZ(a.pure)

exe = EXE(
    pyz,
    a.scripts,
    a.binaries,
    a.datas,
    [],
    name='Vocabulary',
    debug=False,
    bootloader_ignore_signals=False,
    strip=False,
    upx=True,
    upx_exclude=[],
    runtime_tmpdir=None,
    console=False,
    disable_windowed_traceback=False,
    argv_emulation=False,
    target_arch=None,
    codesign_identity=None,
    entitlements_file=None,
    icon=['icon.ico'],
)

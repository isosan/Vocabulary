import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Download,
  Moon,
  Palette,
  RotateCcw,
  Sun,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import { getEnglishVoices, speakEnglish } from '../lib/speech';
import type { AccentTheme, UserSettings } from '../types/vocabulary';

interface SettingsModalProps {
  open: boolean;
  settings: UserSettings;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  onExportBackup: () => void;
  onImportBackup: (jsonText: string) => void;
  onResetProgress: () => void;
  onClose: () => void;
}

const ACCENTS: { id: AccentTheme; label: string; swatch: string }[] = [
  { id: 'oxford', label: 'Oxford Yeşili', swatch: '#1E4D3B' },
  { id: 'terracotta', label: 'Kiremit', swatch: '#B84A27' },
  { id: 'ink', label: 'Mürekkep', swatch: '#1E3A5F' },
  { id: 'graphite', label: 'Grafit', swatch: '#27272A' },
];

export function SettingsModal({
  open,
  settings,
  onUpdateSettings,
  onExportBackup,
  onImportBackup,
  onResetProgress,
  onClose,
}: SettingsModalProps) {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [confirmReset, setConfirmReset] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) {
      setConfirmReset(false);
      setStatusMsg(null);
      return;
    }

    const load = () => setVoices(getEnglishVoices(settings.speechAccent));
    load();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.onvoiceschanged = load;
    }
  }, [open, settings.speechAccent]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      onImportBackup(text);
      setStatusMsg({ ok: true, text: 'Yedek başarıyla geri yüklendi!' });
    } catch (err) {
      setStatusMsg({
        ok: false,
        text: err instanceof Error ? err.message : 'Yedek dosyası okunamadı.',
      });
    } finally {
      e.target.value = '';
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[3px]"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ type: 'spring', stiffness: 350, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="paper-card max-h-[88vh] w-full max-w-xl overflow-y-auto rounded-2xl p-6"
          >
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-serif-display text-2xl font-semibold">
                Ayarlar
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Kapat"
                className="rounded-xl p-2 transition hover:bg-black/5 dark:hover:bg-white/5"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Appearance */}
            <section className="mt-6">
              <h3
                className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider"
                style={{ color: 'var(--text-secondary)' }}
              >
                <Palette className="h-4 w-4" />
                Görünüm &amp; Mürekkep Paleti
              </h3>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ theme: 'light' })}
                  className="flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold transition"
                  style={{
                    backgroundColor:
                      settings.theme === 'light'
                        ? 'var(--accent-soft)'
                        : 'var(--bg-subtle)',
                    border:
                      settings.theme === 'light'
                        ? '1.5px solid var(--accent)'
                        : '1px solid var(--border-subtle)',
                  }}
                >
                  <Sun className="h-4 w-4" />
                  Açık (Kağıt)
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ theme: 'dark' })}
                  className="flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold transition"
                  style={{
                    backgroundColor:
                      settings.theme === 'dark'
                        ? 'var(--accent-soft)'
                        : 'var(--bg-subtle)',
                    border:
                      settings.theme === 'dark'
                        ? '1.5px solid var(--accent)'
                        : '1px solid var(--border-subtle)',
                  }}
                >
                  <Moon className="h-4 w-4" />
                  Koyu (Kömür)
                </button>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {ACCENTS.map((acc) => (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => onUpdateSettings({ accent: acc.id })}
                    className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold transition"
                    style={{
                      backgroundColor:
                        settings.accent === acc.id
                          ? 'var(--accent-soft)'
                          : 'var(--bg-subtle)',
                      border:
                        settings.accent === acc.id
                          ? '1.5px solid var(--accent)'
                          : '1px solid var(--border-subtle)',
                    }}
                  >
                    <span
                      className="h-4 w-4 shrink-0 rounded-full border border-black/15"
                      style={{ backgroundColor: acc.swatch }}
                    />
                    <span className="truncate">{acc.label}</span>
                  </button>
                ))}
              </div>
            </section>

            {/* Speech & Sound */}
            <section className="mt-7">
              <h3
                className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider"
                style={{ color: 'var(--text-secondary)' }}
              >
                <Volume2 className="h-4 w-4" />
                Telaffuz &amp; Ses Efektleri
              </h3>

              <div
                className="space-y-3 rounded-xl p-4"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                {/* Engine selection */}
                <div>
                  <label className="mb-1.5 block text-xs font-semibold">
                    Ses Kaynağı
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        {
                          id: 'natural',
                          label: 'Doğal Ses (Önerilen)',
                          desc: 'Gerçek stüdyo & Google sesi',
                        },
                        {
                          id: 'browser',
                          label: 'Tarayıcı Sesi',
                          desc: 'Çevrimdışı yerel ses',
                        },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          onUpdateSettings({ speechEngine: opt.id })
                        }
                        className="rounded-lg p-2.5 text-left transition"
                        style={{
                          backgroundColor:
                            settings.speechEngine === opt.id
                              ? 'var(--accent-soft)'
                              : 'var(--bg-surface)',
                          border:
                            settings.speechEngine === opt.id
                              ? '1.5px solid var(--accent)'
                              : '1px solid var(--border-subtle)',
                        }}
                      >
                        <div
                          className="text-xs font-bold"
                          style={{
                            color:
                              settings.speechEngine === opt.id
                                ? 'var(--accent)'
                                : 'var(--text-primary)',
                          }}
                        >
                          {opt.label}
                        </div>
                        <div
                          className="text-[11px]"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          {opt.desc}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Accent selection */}
                <div>
                  <label className="mb-1.5 block text-xs font-semibold">
                    İngilizce Aksan
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        { id: 'en-US', label: 'Amerikan (US)' },
                        { id: 'en-GB', label: 'İngiliz (UK)' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          onUpdateSettings({ speechAccent: opt.id })
                        }
                        className="rounded-lg py-2 text-center text-xs font-bold transition"
                        style={{
                          backgroundColor:
                            settings.speechAccent === opt.id
                              ? 'var(--accent-soft)'
                              : 'var(--bg-surface)',
                          border:
                            settings.speechAccent === opt.id
                              ? '1.5px solid var(--accent)'
                              : '1px solid var(--border-subtle)',
                          color:
                            settings.speechAccent === opt.id
                              ? 'var(--accent)'
                              : 'var(--text-primary)',
                        }}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    Tarayıcı Sesi (Çevrimdışı / Yedek)
                  </label>
                  <select
                    value={settings.speechVoiceURI}
                    onChange={(e) =>
                      onUpdateSettings({ speechVoiceURI: e.target.value })
                    }
                    className="w-full rounded-lg px-3 py-2 text-xs font-medium focus:outline-none"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      border: '1px solid var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <option value="">Otomatik (En Doğal Ses)</option>
                    {voices.map((v) => (
                      <option key={v.voiceURI} value={v.voiceURI}>
                        {v.name} ({v.lang})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <div className="mb-1 flex justify-between text-xs font-semibold">
                      <span>Okuma Hızı</span>
                      <span className="font-mono-num">
                        {settings.speechRate.toFixed(2)}x
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.6}
                      max={1.5}
                      step={0.05}
                      value={settings.speechRate}
                      onChange={(e) =>
                        onUpdateSettings({ speechRate: Number(e.target.value) })
                      }
                      className="w-full"
                      style={{ accentColor: 'var(--accent)' }}
                    />
                  </div>

                  <div>
                    <div className="mb-1 flex justify-between text-xs font-semibold">
                      <span>Ses Seviyesi</span>
                      <span className="font-mono-num">
                        {Math.round(settings.speechVolume * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.1}
                      value={settings.speechVolume}
                      onChange={(e) =>
                        onUpdateSettings({ speechVolume: Number(e.target.value) })
                      }
                      className="w-full"
                      style={{ accentColor: 'var(--accent)' }}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold">
                    <input
                      type="checkbox"
                      checked={settings.autoSpeak}
                      onChange={(e) =>
                        onUpdateSettings({ autoSpeak: e.target.checked })
                      }
                      className="h-4 w-4"
                      style={{ accentColor: 'var(--accent)' }}
                    />
                    Her soruda otomatik telaffuz
                  </label>

                  <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold">
                    <input
                      type="checkbox"
                      checked={settings.sfxEnabled}
                      onChange={(e) =>
                        onUpdateSettings({ sfxEnabled: e.target.checked })
                      }
                      className="h-4 w-4"
                      style={{ accentColor: 'var(--accent)' }}
                    />
                    Arayüz ses efektleri
                  </label>

                  <button
                    type="button"
                    onClick={() =>
                      speakEnglish('Practice makes perfect!', {
                        rate: settings.speechRate,
                        volume: settings.speechVolume,
                        voiceURI: settings.speechVoiceURI,
                        engine: settings.speechEngine,
                        accent: settings.speechAccent,
                      })
                    }
                    className="rounded-lg px-3 py-1.5 text-xs font-bold transition hover:brightness-95"
                    style={{
                      backgroundColor: 'var(--accent-soft)',
                      color: 'var(--accent)',
                    }}
                  >
                    Sesi Test Et
                  </button>
                </div>
              </div>
            </section>

            {/* Backup & Reset */}
            <section className="mt-7">
              <h3
                className="mb-3 text-xs font-bold uppercase tracking-wider"
                style={{ color: 'var(--text-secondary)' }}
              >
                İlerleme &amp; Cihazlar Arası Yedek
              </h3>

              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    onExportBackup();
                    setStatusMsg({
                      ok: true,
                      text: 'Yedek dosyası (.json) indirildi.',
                    });
                  }}
                  className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition hover:brightness-95"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <Download className="h-4 w-4" />
                  Yedek İndir (.json)
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition hover:brightness-95"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <Upload className="h-4 w-4" />
                  Yedek Yükle
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleFileChange}
                  className="hidden"
                />

                {!confirmReset ? (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition hover:brightness-95"
                    style={{
                      border: '1px solid var(--status-danger-border)',
                      color: 'var(--status-danger-text)',
                    }}
                  >
                    <RotateCcw className="h-4 w-4" />
                    İlerlemeyi Sıfırla
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      onResetProgress();
                      setConfirmReset(false);
                      setStatusMsg({
                        ok: true,
                        text: 'Tüm ilerleme verileri sıfırlandı.',
                      });
                    }}
                    className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-red-700"
                  >
                    Emin misin? Onayla ve Sıfırla
                  </button>
                )}
              </div>

              {statusMsg && (
                <p
                  className="mt-3 text-xs font-semibold"
                  style={{
                    color: statusMsg.ok
                      ? 'var(--status-success-text)'
                      : 'var(--status-danger-text)',
                  }}
                >
                  {statusMsg.text}
                </p>
              )}
            </section>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

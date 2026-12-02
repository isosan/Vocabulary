import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BookmarkCheck,
  Play,
  Search,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { speakEnglish } from '../lib/speech';
import type { Category, UnknownEntry, UserSettings } from '../types/vocabulary';

interface UnknownsModalProps {
  open: boolean;
  unknowns: UnknownEntry[];
  settings: UserSettings;
  onClose: () => void;
  onRemove: (id: string) => void;
  onPracticeUnknowns: () => void;
}

const FILTER_TABS: { id: Category | 'all'; label: string }[] = [
  { id: 'all', label: 'Tümü' },
  { id: 'word', label: 'Kelimeler' },
  { id: 'pattern', label: 'Kalıplar' },
  { id: 'phrasal_verb', label: 'Phrasal Verbs' },
];

export function UnknownsModal({
  open,
  unknowns,
  settings,
  onClose,
  onRemove,
  onPracticeUnknowns,
}: UnknownsModalProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Category | 'all'>('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return unknowns.filter((u) => {
      if (filter !== 'all' && u.category !== filter) return false;
      if (!q) return true;
      return (
        u.en.toLowerCase().includes(q) || u.tr.toLowerCase().includes(q)
      );
    });
  }, [unknowns, query, filter]);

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
            className="paper-card flex max-h-[85vh] w-full max-w-2xl flex-col rounded-2xl p-6"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-serif-display text-2xl font-semibold">
                  Bilinmeyenlerim ({unknowns.length})
                </h2>
                <p
                  className="mt-0.5 text-xs"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Bir öğeyi art arda 3 kez doğru bildiğinde otomatik olarak bu
                  listeden çıkarılır.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Kapat"
                className="rounded-xl p-2 transition hover:bg-black/5 dark:hover:bg-white/5"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2"
                  style={{ color: 'var(--text-muted)' }}
                />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Kelime veya anlam ara..."
                  className="w-full rounded-xl py-2 pl-9 pr-3 text-sm focus:outline-none"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    border: '1px solid var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {FILTER_TABS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilter(tab.id)}
                    className="rounded-lg px-3 py-1.5 text-xs font-bold transition"
                    style={{
                      backgroundColor:
                        filter === tab.id
                          ? 'var(--accent-soft)'
                          : 'var(--bg-subtle)',
                      color:
                        filter === tab.id
                          ? 'var(--accent)'
                          : 'var(--text-secondary)',
                      border:
                        filter === tab.id
                          ? '1px solid var(--accent)'
                          : '1px solid var(--border-subtle)',
                    }}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4 flex-1 space-y-2 overflow-y-auto pr-1">
              {unknowns.length === 0 ? (
                <div className="py-14 text-center">
                  <BookmarkCheck
                    className="mx-auto h-11 w-11"
                    style={{ color: 'var(--accent)' }}
                  />
                  <p className="mt-3 text-base font-bold">
                    Bilinmeyen kelimen yok!
                  </p>
                  <p
                    className="mt-1 text-xs"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    Testlerde yanlış yaptığın kelimeler burada birikir.
                  </p>
                </div>
              ) : filtered.length === 0 ? (
                <div
                  className="py-10 text-center text-sm"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Aramana uygun öğe bulunamadı.
                </div>
              ) : (
                filtered.map((entry) => (
                  <div
                    key={entry.id}
                    className="flex items-center justify-between gap-3 rounded-xl p-3.5"
                    style={{
                      backgroundColor: 'var(--bg-subtle)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate font-bold">{entry.en}</span>
                        <span
                          className="flex items-center gap-1"
                          title="Doğru sayacı (3 olunca öğrenilir)"
                        >
                          {[0, 1, 2].map((dot) => (
                            <span
                              key={dot}
                              className="h-2 w-2 rounded-full"
                              style={{
                                backgroundColor:
                                  dot < entry.correctCount
                                    ? 'var(--status-success-text)'
                                    : 'var(--border-strong)',
                              }}
                            />
                          ))}
                        </span>
                      </div>
                      <p
                        className="mt-0.5 truncate text-xs"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {entry.tr}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          speakEnglish(entry.en, {
                            rate: settings.speechRate,
                            volume: settings.speechVolume,
                            voiceURI: settings.speechVoiceURI,
                            engine: settings.speechEngine,
                            accent: settings.speechAccent,
                          })
                        }
                        aria-label={`${entry.en} telaffuz`}
                        className="rounded-lg p-2 transition hover:bg-black/5 dark:hover:bg-white/5"
                      >
                        <Volume2 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemove(entry.id)}
                        title="Öğrendim, listeden çıkar"
                        aria-label={`${entry.en} kaldır`}
                        className="rounded-lg p-2 transition hover:bg-black/5 dark:hover:bg-white/5"
                        style={{ color: 'var(--status-danger-text)' }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {unknowns.length > 0 && (
              <div
                className="mt-5 flex justify-end border-t pt-4"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onPracticeUnknowns();
                  }}
                  className="primary-btn inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold"
                >
                  <Play className="h-4 w-4 fill-current" />
                  Bilinmeyenleri Çalış ({unknowns.length})
                </button>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

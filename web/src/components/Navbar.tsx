import {
  BookmarkX,
  CalendarClock,
  Flame,
  Moon,
  Settings,
  Sun,
  Trophy,
} from 'lucide-react';
import type { ThemeMode } from '../types/vocabulary';

interface NavbarProps {
  theme: ThemeMode;
  unknownCount: number;
  dueCount: number;
  masteredCount: number;
  bestStreak: number;
  onToggleTheme: () => void;
  onStartSrsReview: () => void;
  onOpenUnknowns: () => void;
  onOpenSettings: () => void;
  onGoHome: () => void;
}

export function Navbar({
  theme,
  unknownCount,
  dueCount,
  masteredCount,
  bestStreak,
  onToggleTheme,
  onStartSrsReview,
  onOpenUnknowns,
  onOpenSettings,
  onGoHome,
}: NavbarProps) {
  return (
    <header className="paper-header sticky top-0 z-30 w-full">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3 sm:gap-4 sm:px-6">
        <button
          type="button"
          onClick={onGoHome}
          className="group flex min-w-0 items-center gap-3 text-left focus:outline-none"
        >
          <div
            className="font-serif-display flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xl font-bold italic transition-transform duration-150 group-hover:scale-105"
            style={{
              backgroundColor: 'var(--accent)',
              color: 'var(--accent-fg)',
            }}
          >
            V
          </div>
          <div className="min-w-0">
            <span className="font-serif-display block truncate text-xl font-semibold tracking-tight sm:text-2xl">
              Vocabulary
            </span>
          </div>
        </button>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
          {/* Due SRS review quick button */}
          {dueCount > 0 && (
            <button
              type="button"
              onClick={onStartSrsReview}
              className="hidden items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition hover:brightness-95 lg:flex"
              style={{
                backgroundColor: 'var(--accent-soft)',
                border: '1px solid var(--accent-border)',
                color: 'var(--accent)',
              }}
              title="Bugün tekrar zamanı gelen kartları çalış"
            >
              <CalendarClock className="h-3.5 w-3.5" />
              <span>Tekrar</span>
              <span
                className="font-mono-num rounded-md px-1.5 py-0.5 text-[11px]"
                style={{
                  backgroundColor: 'var(--accent)',
                  color: 'var(--accent-fg)',
                }}
              >
                {dueCount}
              </span>
            </button>
          )}

          {/* Mastered badge */}
          <div
            className="hidden items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold md:flex"
            style={{
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
            }}
            title="Öğrenilen toplam öğe"
          >
            <Trophy className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
            <span className="font-mono-num">{masteredCount}</span>
            <span style={{ color: 'var(--text-secondary)' }}>Öğrenildi</span>
          </div>

          {/* Best Streak badge */}
          <div
            className="hidden items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold sm:flex"
            style={{
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
            }}
            title="En iyi doğru serin"
          >
            <Flame className="h-3.5 w-3.5 text-orange-600 dark:text-orange-400" />
            <span className="font-mono-num">{bestStreak}</span>
            <span style={{ color: 'var(--text-secondary)' }}>Seri</span>
          </div>

          {/* Unknowns button */}
          <button
            type="button"
            onClick={onOpenUnknowns}
            className="flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-semibold transition hover:brightness-95 sm:gap-2 sm:px-3 sm:text-sm"
            style={{
              backgroundColor:
                unknownCount > 0 ? 'var(--status-danger-bg)' : 'var(--bg-surface)',
              border:
                unknownCount > 0
                  ? '1px solid var(--status-danger-border)'
                  : '1px solid var(--border-subtle)',
              color:
                unknownCount > 0
                  ? 'var(--status-danger-text)'
                  : 'var(--text-primary)',
            }}
          >
            <BookmarkX className="h-4 w-4 shrink-0" />
            <span className="hidden sm:inline">Bilinmeyenler</span>
            <span
              className="font-mono-num rounded-md px-1.5 py-0.5 text-[11px] font-bold"
              style={{
                backgroundColor:
                  unknownCount > 0
                    ? 'var(--status-danger-text)'
                    : 'var(--bg-subtle)',
                color:
                  unknownCount > 0 ? 'var(--bg-surface)' : 'var(--text-secondary)',
              }}
            >
              {unknownCount}
            </span>
          </button>

          {/* Theme quick toggle */}
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Açık temaya geç' : 'Koyu temaya geç'}
            title={theme === 'dark' ? 'Açık Tema (Kağıt)' : 'Koyu Tema (Kömür)'}
            className="flex h-9 w-9 items-center justify-center rounded-xl transition hover:brightness-95"
            style={{
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4" style={{ color: 'var(--text-secondary)' }} />
            )}
          </button>

          {/* Settings */}
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Ayarlar"
            title="Ayarlar"
            className="flex h-9 w-9 items-center justify-center rounded-xl transition hover:brightness-95"
            style={{
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <Settings className="h-4 w-4" style={{ color: 'var(--text-secondary)' }} />
          </button>
        </div>
      </div>
    </header>
  );
}

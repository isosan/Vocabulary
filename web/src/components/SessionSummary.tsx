import { useEffect } from 'react';
import { motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import {
  BookmarkX,
  CheckCircle2,
  Flame,
  Home,
  RotateCcw,
  Sparkles,
  Trophy,
  XCircle,
} from 'lucide-react';
import { playCompleteSfx } from '../lib/sfx';
import type { SessionResult } from '../types/vocabulary';

interface SessionSummaryProps {
  result: SessionResult;
  sfxEnabled: boolean;
  onRetrySame: () => void;
  onPracticeUnknowns: () => void;
  onGoHome: () => void;
  unknownCount: number;
}

const EDITORIAL_CONFETTI = ['#1E4D3B', '#B84A27', '#D97706', '#1E3A5F', '#F6F4EF'];

export function SessionSummary({
  result,
  sfxEnabled,
  onRetrySame,
  onPracticeUnknowns,
  onGoHome,
  unknownCount,
}: SessionSummaryProps) {
  const accuracy =
    result.totalQuestions > 0
      ? Math.round((result.correctCount / result.totalQuestions) * 100)
      : 0;

  useEffect(() => {
    if (sfxEnabled) {
      playCompleteSfx();
    }
    if (accuracy >= 70) {
      confetti({
        particleCount: 85,
        spread: 70,
        colors: EDITORIAL_CONFETTI,
        origin: { y: 0.6 },
      });
    }
  }, [accuracy, sfxEnabled]);

  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference - (accuracy / 100) * circumference;

  const title =
    accuracy >= 90
      ? 'Mükemmel Performans!'
      : accuracy >= 70
      ? 'Harika İş Çıkardın!'
      : 'Güzel Pratik, Devam!';

  return (
    <main className="mx-auto max-w-2xl px-4 pb-16 pt-10 sm:px-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 14 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 25 }}
        className="paper-card rounded-2xl p-7 text-center sm:p-10"
      >
        <div className="relative mx-auto flex h-36 w-36 items-center justify-center">
          <svg className="-rotate-90 h-36 w-36" viewBox="0 0 128 128">
            <circle
              cx="64"
              cy="64"
              r={radius}
              stroke="var(--bg-subtle)"
              strokeWidth="10"
              fill="none"
            />
            <motion.circle
              cx="64"
              cy="64"
              r={radius}
              stroke="var(--accent)"
              strokeWidth="10"
              strokeLinecap="round"
              fill="none"
              strokeDasharray={circumference}
              initial={{ strokeDashoffset: circumference }}
              animate={{ strokeDashoffset: strokeOffset }}
              transition={{ duration: 0.85, ease: 'easeOut' }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-mono-num text-3xl font-bold">
              {accuracy}%
            </span>
            <span
              className="text-[11px] font-semibold"
              style={{ color: 'var(--text-secondary)' }}
            >
              Başarı
            </span>
          </div>
        </div>

        <div
          className="mt-4 inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-bold"
          style={{
            backgroundColor: 'var(--accent-soft)',
            color: 'var(--accent)',
          }}
        >
          <Trophy className="h-3.5 w-3.5" />
          Oturum Tamamlandı ({result.durationSeconds} sn)
        </div>

        <h1 className="font-serif-display mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
          {title}
        </h1>

        <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div
            className="rounded-xl p-3.5"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <CheckCircle2
              className="mx-auto h-5 w-5"
              style={{ color: 'var(--status-success-text)' }}
            />
            <div className="font-mono-num mt-1.5 text-xl font-bold">
              {result.correctCount}
            </div>
            <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              Doğru
            </div>
          </div>

          <div
            className="rounded-xl p-3.5"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <XCircle
              className="mx-auto h-5 w-5"
              style={{ color: 'var(--status-danger-text)' }}
            />
            <div className="font-mono-num mt-1.5 text-xl font-bold">
              {result.wrongCount}
            </div>
            <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              Yanlış
            </div>
          </div>

          <div
            className="rounded-xl p-3.5"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <Flame className="mx-auto h-5 w-5 text-orange-500" />
            <div className="font-mono-num mt-1.5 text-xl font-bold">
              {result.bestStreakInSession}
            </div>
            <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              En İyi Seri
            </div>
          </div>

          <div
            className="rounded-xl p-3.5"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <Sparkles
              className="mx-auto h-5 w-5"
              style={{ color: 'var(--accent)' }}
            />
            <div className="font-mono-num mt-1.5 text-xl font-bold">
              {result.graduatedCount}
            </div>
            <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              Mezun Olan
            </div>
          </div>
        </div>

        {result.wrongItems.length > 0 && (
          <div
            className="mt-6 rounded-xl p-4 text-left"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <p
              className="mb-2 text-xs font-bold uppercase tracking-wider"
              style={{ color: 'var(--status-danger-text)' }}
            >
              Bilinmeyenlere Eklenenler ({result.wrongItems.length})
            </p>
            <div className="max-h-36 space-y-1.5 overflow-y-auto pr-1 text-sm">
              {result.wrongItems.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-lg px-3 py-2"
                  style={{ backgroundColor: 'var(--bg-surface)' }}
                >
                  <span className="font-semibold">{item.en}</span>
                  <span
                    className="truncate text-xs"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {item.tr}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          {unknownCount > 0 && (
            <button
              type="button"
              onClick={onPracticeUnknowns}
              className="primary-btn inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold"
            >
              <BookmarkX className="h-4 w-4" />
              Bilinmeyenleri Çalış ({unknownCount})
            </button>
          )}

          <button
            type="button"
            onClick={onRetrySame}
            className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold transition hover:brightness-95"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              border: '1px solid var(--border-strong)',
            }}
          >
            <RotateCcw className="h-4 w-4" />
            Aynı Seti Tekrarla
          </button>

          <button
            type="button"
            onClick={onGoHome}
            className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold transition hover:brightness-95"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <Home className="h-4 w-4" />
            Ana Sayfa
          </button>
        </div>
      </motion.div>
    </main>
  );
}

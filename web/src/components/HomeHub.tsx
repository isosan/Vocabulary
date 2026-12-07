import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  BookmarkX,
  CalendarClock,
  Check,
  CheckCircle2,
  GitBranch,
  Keyboard,
  ListChecks,
  MessageSquareQuote,
  Play,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  getBoxCounts,
  getNextDueInfo,
  SRS_BOX_META,
} from '../lib/srs';
import type {
  Category,
  DistractorMode,
  QuizFormat,
  RangeMode,
  SessionConfig,
  SrsCard,
  StudyDirection,
  StudySource,
  UserStats,
} from '../types/vocabulary';

interface HomeHubProps {
  counts: {
    word: number;
    pattern: number;
    phrasal_verb: number;
    total: number;
  };
  unknownCount: number;
  srsCards: SrsCard[];
  dueCount: number;
  masteredByCategory: Record<Category, number>;
  stats: UserStats;
  onStartSession: (config: SessionConfig) => void;
  onStartSrsReview: () => void;
  onOpenUnknowns: () => void;
}

interface CardMeta {
  source: StudySource;
  num: string;
  title: string;
  subtitle: string;
  badge: string;
  icon: typeof BookOpen;
}

const CATEGORY_CARDS: CardMeta[] = [
  {
    source: 'word',
    num: '01',
    title: 'Kelimeler',
    subtitle: 'Günlük ve akademik temel İngilizce kelime hazinesi.',
    badge: 'Temel Set',
    icon: BookOpen,
  },
  {
    source: 'pattern',
    num: '02',
    title: 'Kalıplar',
    subtitle: 'Konuşma ve yazmada akıcılık kazandıran hazır ifadeler.',
    badge: 'Cümle Kalıpları',
    icon: MessageSquareQuote,
  },
  {
    source: 'phrasal_verb',
    num: '03',
    title: 'Phrasal Verbs',
    subtitle: 'Günlük İngilizcenin vazgeçilmez deyimsel fiil öbekleri.',
    badge: 'Fiil Öbekleri',
    icon: GitBranch,
  },
  {
    source: 'unknowns',
    num: '04',
    title: 'Bilinmeyenlerim',
    subtitle: 'Yanlışların burada toplanır. Art arda 3 kez bil, mezun et!',
    badge: 'Akıllı Tekrar',
    icon: BookmarkX,
  },
];

function CategoryDeckCard({
  meta,
  totalCount,
  masteredCount,
  onSelect,
}: {
  meta: CardMeta;
  totalCount: number;
  masteredCount?: number;
  onSelect: () => void;
}) {
  const Icon = meta.icon;
  const isUnknowns = meta.source === 'unknowns';

  const progressPct =
    !isUnknowns && totalCount > 0 && masteredCount !== undefined
      ? Math.min(100, Math.round((masteredCount / totalCount) * 100))
      : null;

  return (
    <motion.button
      type="button"
      onClick={onSelect}
      whileHover={{ y: -4 }}
      whileTap={{ scale: 0.99 }}
      transition={{ type: 'spring', stiffness: 360, damping: 26 }}
      className="paper-card paper-card-interactive group flex h-full w-full flex-col justify-between rounded-2xl p-6 text-left focus:outline-none"
    >
      <div>
        <div className="mb-5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div
              className="flex h-10 w-10 items-center justify-center rounded-xl transition-colors"
              style={{
                backgroundColor: isUnknowns && totalCount > 0
                  ? 'var(--status-danger-bg)'
                  : 'var(--accent-soft)',
                color: isUnknowns && totalCount > 0
                  ? 'var(--status-danger-text)'
                  : 'var(--accent)',
              }}
            >
              <Icon className="h-5 w-5" />
            </div>
            <span
              className="font-mono-num text-xs font-semibold"
              style={{ color: 'var(--text-muted)' }}
            >
              {meta.num}
            </span>
          </div>

          <span
            className="rounded-lg px-2.5 py-1 text-[11px] font-semibold"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              color: 'var(--text-secondary)',
            }}
          >
            {meta.badge}
          </span>
        </div>

        <h3 className="font-serif-display text-2xl font-semibold tracking-tight">
          {meta.title}
        </h3>
        <p
          className="mt-1.5 text-sm leading-relaxed"
          style={{ color: 'var(--text-secondary)' }}
        >
          {meta.subtitle}
        </p>
      </div>

      <div className="mt-6">
        {progressPct !== null && (
          <div className="mb-4">
            <div
              className="mb-1.5 flex items-center justify-between text-xs font-medium"
              style={{ color: 'var(--text-secondary)' }}
            >
              <span>Hakimiyet</span>
              <span className="font-mono-num">
                {masteredCount}/{totalCount}
              </span>
            </div>
            <div
              className="h-1.5 w-full overflow-hidden rounded-full"
              style={{ backgroundColor: 'var(--bg-subtle)' }}
            >
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${progressPct}%` }}
                transition={{ duration: 0.65, ease: 'easeOut' }}
                className="h-full rounded-full"
                style={{ backgroundColor: 'var(--accent)' }}
              />
            </div>
          </div>
        )}

        <div
          className="flex items-center justify-between border-t pt-4"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex items-baseline gap-1.5">
            <span className="font-mono-num text-2xl font-bold tracking-tight">
              {totalCount}
            </span>
            <span
              className="text-xs font-medium"
              style={{ color: 'var(--text-muted)' }}
            >
              {isUnknowns ? 'bekleyen' : 'öğe'}
            </span>
          </div>

          <span
            className="inline-flex items-center gap-1.5 text-xs font-bold transition-transform duration-200 group-hover:translate-x-1"
            style={{ color: 'var(--accent)' }}
          >
            {isUnknowns && totalCount === 0 ? 'Listeyi Gör' : 'Çalış'}
            <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </div>
      </div>
    </motion.button>
  );
}

export function HomeHub({
  counts,
  unknownCount,
  srsCards,
  dueCount,
  masteredByCategory,
  stats,
  onStartSession,
  onStartSrsReview,
  onOpenUnknowns,
}: HomeHubProps) {
  const [launcherSource, setLauncherSource] = useState<StudySource | null>(null);
  const [format, setFormat] = useState<QuizFormat>('multiple-choice');
  const [direction, setDirection] = useState<StudyDirection>('en-tr');
  const [distractorMode, setDistractorMode] = useState<DistractorMode>('smart');
  const [rangeMode, setRangeMode] = useState<RangeMode>('random20');
  const [rangeStart, setRangeStart] = useState<number>(1);
  const [rangeEnd, setRangeEnd] = useState<number>(50);

  const totalMastered =
    masteredByCategory.word +
    masteredByCategory.pattern +
    masteredByCategory.phrasal_verb;
  const overallPct =
    counts.total > 0
      ? Math.min(100, Math.round((totalMastered / counts.total) * 100))
      : 0;

  const accuracyPct =
    stats.totalAnswered > 0
      ? Math.round((stats.totalCorrect / stats.totalAnswered) * 100)
      : 0;

  const getCountForSource = (src: StudySource) => {
    if (src === 'unknowns') return unknownCount;
    if (src === 'srs_due') return dueCount;
    return counts[src];
  };

  const boxCounts = getBoxCounts(srsCards);
  const nextDue = dueCount === 0 ? getNextDueInfo(srsCards) : null;

  const openLauncher = (src: StudySource) => {
    if (src === 'unknowns' && unknownCount === 0) {
      onOpenUnknowns();
      return;
    }
    const maxCount = getCountForSource(src);
    setLauncherSource(src);
    setRangeMode(src === 'unknowns' || maxCount <= 20 ? 'all' : 'random20');
    setRangeStart(1);
    setRangeEnd(Math.min(50, maxCount || 1));
  };

  const selectedMeta = CATEGORY_CARDS.find((c) => c.source === launcherSource);
  const maxItemsForModal = launcherSource ? getCountForSource(launcherSource) : 0;

  const customError = (() => {
    if (rangeMode !== 'custom') return null;
    if (!Number.isFinite(rangeStart) || !Number.isFinite(rangeEnd)) {
      return 'Başlangıç ve bitiş geçerli sayılar olmalı.';
    }
    if (rangeStart < 1 || rangeEnd > maxItemsForModal || rangeStart > rangeEnd) {
      return `Aralık 1 ile ${maxItemsForModal} arasında ve Başlangıç ≤ Bitiş olmalı.`;
    }
    return null;
  })();

  const effectiveCount = (() => {
    if (!launcherSource) return 0;
    if (rangeMode === 'all') return maxItemsForModal;
    if (rangeMode === 'random20') return Math.min(20, maxItemsForModal);
    if (rangeMode === 'first50') return Math.min(50, maxItemsForModal);
    if (customError) return 0;
    return rangeEnd - rangeStart + 1;
  })();

  const handleLaunch = () => {
    if (!launcherSource || effectiveCount === 0 || customError) return;
    onStartSession({
      source: launcherSource,
      format,
      direction,
      distractorMode,
      rangeMode,
      rangeStart,
      rangeEnd,
    });
    setLauncherSource(null);
  };

  return (
    <main className="mx-auto max-w-6xl px-4 pb-20 pt-8 sm:px-6 sm:pt-12">
      {/* Open Editorial Hero */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
        className="border-b pb-10"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p
              className="font-mono-num text-xs font-semibold uppercase tracking-widest"
              style={{ color: 'var(--accent)' }}
            >
              {counts.total} İngilizce Öğe • Sesli Telaffuz • Akıllı Tekrar
            </p>

            <h1 className="font-serif-display mt-3 text-4xl font-semibold tracking-tight sm:text-5xl lg:text-[54px] lg:leading-[1.08]">
              Kelimeleri{' '}
              <em className="italic" style={{ color: 'var(--accent)' }}>
                kalıcı
              </em>{' '}
              öğren.
            </h1>

            <p
              className="mt-4 max-w-xl text-sm leading-relaxed sm:text-base"
              style={{ color: 'var(--text-secondary)' }}
            >
              Çoktan seçmeli, boşluk doldurma ve çift yönlü çalışma kartlarıyla
              kendi ritminde çalış. Takıldıkların otomatik olarak{' '}
              <strong style={{ color: 'var(--text-primary)' }}>
                Bilinmeyenlerim
              </strong>{' '}
              destesine ayrılır; art arda 3 kez doğru bildiğinde listeden çıkar.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              {dueCount > 0 ? (
                <>
                  <button
                    type="button"
                    onClick={onStartSrsReview}
                    className="primary-btn inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold"
                  >
                    <CalendarClock className="h-4 w-4" />
                    Günün Tekrarını Başlat ({dueCount})
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onStartSession({
                        source: 'word',
                        format: 'multiple-choice',
                        direction: 'en-tr',
                        distractorMode: 'smart',
                        rangeMode: 'random20',
                        rangeStart: 1,
                        rangeEnd: 20,
                      })
                    }
                    className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition hover:brightness-95"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      border: '1px solid var(--border-strong)',
                    }}
                  >
                    <Play className="h-4 w-4 fill-current" />
                    Hızlı 20 Kelime
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      onStartSession({
                        source: 'word',
                        format: 'multiple-choice',
                        direction: 'en-tr',
                        distractorMode: 'smart',
                        rangeMode: 'random20',
                        rangeStart: 1,
                        rangeEnd: 20,
                      })
                    }
                    className="primary-btn inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    Hızlı 20 Kelime Başlat
                  </button>

                  {srsCards.length > 0 && (
                    <span
                      className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
                      style={{
                        backgroundColor: 'var(--status-success-bg)',
                        border: '1px solid var(--status-success-border)',
                        color: 'var(--status-success-text)',
                      }}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Bugünün tekrarı tamam
                      {nextDue
                        ? ` • Sonraki: ${nextDue.daysUntilNext} gün sonra`
                        : ''}
                    </span>
                  )}
                </>
              )}

              {unknownCount > 0 && (
                <button
                  type="button"
                  onClick={onOpenUnknowns}
                  className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition hover:brightness-95"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-strong)',
                  }}
                >
                  <BookmarkX
                    className="h-4 w-4"
                    style={{ color: 'var(--status-danger-text)' }}
                  />
                  Bilinmeyenler ({unknownCount})
                </button>
              )}
            </div>
          </div>

          {/* Clean Hairline KPI Strip */}
          <div
            className="paper-card grid shrink-0 grid-cols-3 divide-x rounded-2xl lg:w-[370px]"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <div
              className="p-4 text-center"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <div className="font-mono-num text-2xl font-bold">
                {overallPct}%
              </div>
              <div
                className="mt-1 text-[11px] font-medium"
                style={{ color: 'var(--text-secondary)' }}
              >
                Hakimiyet
              </div>
            </div>

            <div
              className="p-4 text-center"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <div className="font-mono-num text-2xl font-bold">
                {stats.totalAnswered > 0 ? `${accuracyPct}%` : '—'}
              </div>
              <div
                className="mt-1 text-[11px] font-medium"
                style={{ color: 'var(--text-secondary)' }}
              >
                Doğruluk
              </div>
            </div>

            <div
              className="p-4 text-center"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <div className="font-mono-num text-2xl font-bold">
                {stats.bestStreak}
              </div>
              <div
                className="mt-1 text-[11px] font-medium"
                style={{ color: 'var(--text-secondary)' }}
              >
                En İyi Seri
              </div>
            </div>
          </div>
        </div>
      </motion.section>

      {/* Spaced Repetition (Leitner 5-Box) Strip */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.05 }}
        className="mt-7"
      >
        <div className="paper-card rounded-2xl p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-serif-display flex items-center gap-2 text-xl font-semibold tracking-tight">
                <CalendarClock
                  className="h-5 w-5"
                  style={{ color: 'var(--accent)' }}
                />
                Aralıklı Tekrar (Leitner Kutuları)
              </h2>
              <p
                className="mt-0.5 text-xs"
                style={{ color: 'var(--text-secondary)' }}
              >
                Doğru bildiklerin daha uzun aralıklarla (3g → 7g → 14g → 30g)
                karşına çıkar; yanlışlar Kutu 1&apos;e döner.
              </p>
            </div>

            {dueCount > 0 ? (
              <button
                type="button"
                onClick={onStartSrsReview}
                className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition hover:brightness-95"
                style={{
                  backgroundColor: 'var(--accent-soft)',
                  border: '1px solid var(--accent-border)',
                  color: 'var(--accent)',
                }}
              >
                Tekrarı Başlat ({dueCount})
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <span
                className="font-mono-num text-xs font-semibold"
                style={{ color: 'var(--text-muted)' }}
              >
                {srsCards.length === 0
                  ? 'İlk testini çöz, kutular otomatik dolsun'
                  : nextDue
                  ? `Sonraki tekrar ${nextDue.daysUntilNext} gün sonra`
                  : 'Tümü güncel'}
              </span>
            )}
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
            {SRS_BOX_META.map((meta) => {
              const count = boxCounts[meta.box];
              const share =
                srsCards.length > 0
                  ? Math.round((count / srsCards.length) * 100)
                  : 0;
              return (
                <div
                  key={meta.box}
                  className="rounded-xl p-3"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <div className="flex items-center justify-between text-[11px] font-bold">
                    <span>{meta.label}</span>
                    <span
                      className="font-mono-num rounded px-1.5 py-0.5"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      {meta.shortInterval}
                    </span>
                  </div>
                  <div className="mt-2 flex items-baseline justify-between">
                    <span className="font-mono-num text-xl font-bold">
                      {count}
                    </span>
                    <span
                      className="text-[11px]"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {meta.description}
                    </span>
                  </div>
                  <div
                    className="mt-2 h-1 w-full overflow-hidden rounded-full"
                    style={{ backgroundColor: 'var(--bg-surface)' }}
                  >
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${share}%`,
                        backgroundColor:
                          meta.box === 1
                            ? 'var(--status-danger-text)'
                            : 'var(--accent)',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </motion.section>

      {/* Category Decks */}
      <section className="mt-9">
        <div className="mb-5 flex items-baseline justify-between gap-2">
          <h2 className="font-serif-display text-2xl font-semibold tracking-tight">
            Çalışma Desteleri
          </h2>
          <span
            className="text-xs font-medium"
            style={{ color: 'var(--text-muted)' }}
          >
            Özelleştirmek için bir deste seç
          </span>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {CATEGORY_CARDS.map((card, idx) => (
            <motion.div
              key={card.source}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.05 * idx }}
              className="flex"
            >
              <CategoryDeckCard
                meta={card}
                totalCount={getCountForSource(card.source)}
                masteredCount={
                  card.source === 'unknowns' || card.source === 'srs_due'
                    ? undefined
                    : masteredByCategory[card.source]
                }
                onSelect={() => openLauncher(card.source)}
              />
            </motion.div>
          ))}
        </div>
      </section>

      {/* Session Launcher Modal */}
      <AnimatePresence>
        {launcherSource && selectedMeta && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[3px]"
            onClick={() => setLauncherSource(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ type: 'spring', stiffness: 360, damping: 28 }}
              onClick={(e) => e.stopPropagation()}
              className="paper-card w-full max-w-lg rounded-2xl p-6 sm:p-7"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div
                    className="flex h-11 w-11 items-center justify-center rounded-xl"
                    style={{
                      backgroundColor: 'var(--accent-soft)',
                      color: 'var(--accent)',
                    }}
                  >
                    <selectedMeta.icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-serif-display text-2xl font-semibold">
                      {selectedMeta.title}
                    </h3>
                    <p
                      className="text-xs font-medium"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      Toplam {maxItemsForModal} öğe mevcut
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setLauncherSource(null)}
                  aria-label="Kapat"
                  className="rounded-xl p-2 transition hover:bg-black/5 dark:hover:bg-white/5"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Format selection */}
              <div className="mt-6">
                <label
                  className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  Soru Tipi
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setFormat('multiple-choice')}
                    className="flex items-center gap-2.5 rounded-xl p-3 text-left text-sm font-semibold transition"
                    style={{
                      backgroundColor:
                        format === 'multiple-choice'
                          ? 'var(--accent-soft)'
                          : 'var(--bg-subtle)',
                      border:
                        format === 'multiple-choice'
                          ? '1.5px solid var(--accent)'
                          : '1px solid var(--border-subtle)',
                    }}
                  >
                    <ListChecks
                      className="h-4 w-4 shrink-0"
                      style={{
                        color:
                          format === 'multiple-choice'
                            ? 'var(--accent)'
                            : 'var(--text-secondary)',
                      }}
                    />
                    <div>
                      <div>Çoktan Seçmeli</div>
                      <div
                        className="text-[11px] font-normal"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        4 şıklı hızlı test
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setFormat('fill-blank')}
                    className="flex items-center gap-2.5 rounded-xl p-3 text-left text-sm font-semibold transition"
                    style={{
                      backgroundColor:
                        format === 'fill-blank'
                          ? 'var(--accent-soft)'
                          : 'var(--bg-subtle)',
                      border:
                        format === 'fill-blank'
                          ? '1.5px solid var(--accent)'
                          : '1px solid var(--border-subtle)',
                    }}
                  >
                    <Keyboard
                      className="h-4 w-4 shrink-0"
                      style={{
                        color:
                          format === 'fill-blank'
                            ? 'var(--accent)'
                            : 'var(--text-secondary)',
                      }}
                    />
                    <div>
                      <div>Boşluk Doldurma</div>
                      <div
                        className="text-[11px] font-normal"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        Yazarak akıllı kontrol
                      </div>
                    </div>
                  </button>
                </div>
              </div>

              {/* Direction selection */}
              <div className="mt-5">
                <label
                  className="mb-2 block text-xs font-bold uppercase tracking-wider"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Soru Yönü
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'en-tr', label: 'EN → TR' },
                      { id: 'tr-en', label: 'TR → EN' },
                      { id: 'mixed', label: 'Karışık' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setDirection(opt.id)}
                      className="rounded-xl py-2.5 text-center text-xs font-bold transition sm:text-sm"
                      style={{
                        backgroundColor:
                          direction === opt.id
                            ? 'var(--accent-soft)'
                            : 'var(--bg-subtle)',
                        border:
                          direction === opt.id
                            ? '1.5px solid var(--accent)'
                            : '1px solid var(--border-subtle)',
                        color:
                          direction === opt.id
                            ? 'var(--accent)'
                            : 'var(--text-primary)',
                      }}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Distractor difficulty (multiple-choice only) */}
              {format === 'multiple-choice' && (
                <div className="mt-5">
                  <label
                    className="mb-2 block text-xs font-bold uppercase tracking-wider"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    Şık Zorluğu
                  </label>
                  <div className="grid grid-cols-2 gap-2.5">
                    {(
                      [
                        {
                          id: 'smart',
                          label: 'Benzer & Zorlayıcı',
                          desc: 'Yakın yapı ve anlamda şıklar',
                        },
                        {
                          id: 'random',
                          label: 'Rastgele Şıklar',
                          desc: 'Karışık genel şıklar',
                        },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setDistractorMode(opt.id)}
                        className="rounded-xl p-2.5 text-left transition"
                        style={{
                          backgroundColor:
                            distractorMode === opt.id
                              ? 'var(--accent-soft)'
                              : 'var(--bg-subtle)',
                          border:
                            distractorMode === opt.id
                              ? '1.5px solid var(--accent)'
                              : '1px solid var(--border-subtle)',
                        }}
                      >
                        <div
                          className="text-xs font-bold sm:text-sm"
                          style={{
                            color:
                              distractorMode === opt.id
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
              )}

              {/* Scope selection */}
              <div className="mt-5">
                <label
                  className="mb-2 block text-xs font-bold uppercase tracking-wider"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Kapsam Seçimi
                </label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {(
                    [
                      { id: 'random20', label: 'Rastgele 20' },
                      { id: 'first50', label: 'İlk 50' },
                      { id: 'all', label: 'Tümünü Sor' },
                      { id: 'custom', label: 'Özel Aralık' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setRangeMode(opt.id)}
                      className="rounded-xl px-2 py-2.5 text-center text-xs font-bold transition"
                      style={{
                        backgroundColor:
                          rangeMode === opt.id
                            ? 'var(--accent-soft)'
                            : 'var(--bg-subtle)',
                        border:
                          rangeMode === opt.id
                            ? '1.5px solid var(--accent)'
                            : '1px solid var(--border-subtle)',
                        color:
                          rangeMode === opt.id
                            ? 'var(--accent)'
                            : 'var(--text-primary)',
                      }}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                {rangeMode === 'custom' && (
                  <div className="mt-3 grid grid-cols-2 gap-3">
                    <div>
                      <label
                        className="mb-1 block text-xs font-medium"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        Başlangıç (min 1)
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={maxItemsForModal}
                        value={rangeStart}
                        onChange={(e) => setRangeStart(Number(e.target.value))}
                        className="font-mono-num w-full rounded-xl px-3 py-2 text-sm focus:outline-none"
                        style={{
                          backgroundColor: 'var(--bg-subtle)',
                          border: '1px solid var(--border-strong)',
                          color: 'var(--text-primary)',
                        }}
                      />
                    </div>
                    <div>
                      <label
                        className="mb-1 block text-xs font-medium"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        Bitiş (maks {maxItemsForModal})
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={maxItemsForModal}
                        value={rangeEnd}
                        onChange={(e) => setRangeEnd(Number(e.target.value))}
                        className="font-mono-num w-full rounded-xl px-3 py-2 text-sm focus:outline-none"
                        style={{
                          backgroundColor: 'var(--bg-subtle)',
                          border: '1px solid var(--border-strong)',
                          color: 'var(--text-primary)',
                        }}
                      />
                    </div>
                  </div>
                )}

                {customError && (
                  <p
                    className="mt-2 text-xs font-semibold"
                    style={{ color: 'var(--status-danger-text)' }}
                  >
                    {customError}
                  </p>
                )}
              </div>

              <div className="mt-7 flex items-center justify-between gap-3">
                <div
                  className="flex items-center gap-1.5 text-xs font-medium"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  <Check
                    className="h-4 w-4"
                    style={{ color: 'var(--accent)' }}
                  />
                  <span>
                    Seçilen:{' '}
                    <strong
                      className="font-mono-num"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {effectiveCount} soru
                    </strong>
                  </span>
                </div>

                <button
                  type="button"
                  disabled={effectiveCount === 0 || Boolean(customError)}
                  onClick={handleLaunch}
                  className="primary-btn inline-flex items-center gap-2 rounded-xl px-6 py-2.5 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Play className="h-4 w-4 fill-current" />
                  Çalışmaya Başla
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}

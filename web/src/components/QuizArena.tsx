import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Flame,
  HelpCircle,
  Lock,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import { checkFillBlankAnswer } from '../lib/matching';
import { playCorrectSfx, playStreakSfx, playWrongSfx } from '../lib/sfx';
import {
  prefetchWordAudio,
  speakEnglish,
  stopSpeech,
} from '../lib/speech';
import type {
  Category,
  QuizQuestion,
  SessionConfig,
  SessionResult,
  SrsBox,
  SrsCard,
  UnknownEntry,
  UserSettings,
  VocabItem,
} from '../types/vocabulary';

interface QuizArenaProps {
  questions: QuizQuestion[];
  config: SessionConfig;
  settings: UserSettings;
  unknowns: UnknownEntry[];
  srsCards: SrsCard[];
  onRecordAnswer: (
    item: VocabItem,
    isCorrect: boolean
  ) => { graduated: boolean; nextBox: SrsBox; intervalDays: number };
  onComplete: (result: SessionResult) => void;
  onExit: () => void;
}

const CATEGORY_LABELS: Record<Category, string> = {
  word: 'Kelime',
  pattern: 'Kalıp',
  phrasal_verb: 'Phrasal Verb',
};

const EDITORIAL_CONFETTI = [
  '#1E4D3B',
  '#B84A27',
  '#D97706',
  '#1E3A5F',
  '#F6F4EF',
];

export function QuizArena({
  questions,
  config,
  settings,
  unknowns,
  srsCards,
  onRecordAnswer,
  onComplete,
  onExit,
}: QuizArenaProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [fillInput, setFillInput] = useState('');
  const [hintRevealed, setHintRevealed] = useState(false);
  const [feedback, setFeedback] = useState<{
    isCorrect: boolean;
    message: string;
    graduated: boolean;
  } | null>(null);

  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speakingOptionIdx, setSpeakingOptionIdx] = useState<number | null>(
    null
  );
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [graduatedCount, setGraduatedCount] = useState(0);
  const [wrongItems, setWrongItems] = useState<VocabItem[]>([]);
  const [shakeCard, setShakeCard] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);

  const startedAtRef = useRef<number>(Date.now());
  const autoAdvanceTimerRef = useRef<number | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const question = questions[currentIndex];
  const total = questions.length;
  const answeredCount = correctCount + wrongCount;
  const accuracy =
    answeredCount > 0 ? Math.round((correctCount / answeredCount) * 100) : 100;

  // Spoiler-free rule: in TR -> EN mode, never read the answer aloud before the user submits
  const canSpeakMain = Boolean(
    question && (question.direction === 'en-tr' || feedback)
  );

  const unknownEntry = useMemo(
    () =>
      question ? unknowns.find((u) => u.id === question.item.id) : undefined,
    [unknowns, question]
  );

  const srsEntry = useMemo(
    () =>
      question ? srsCards.find((c) => c.id === question.item.id) : undefined,
    [srsCards, question]
  );

  const clearAutoTimer = useCallback(() => {
    if (autoAdvanceTimerRef.current !== null) {
      window.clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
  }, []);

  const triggerSpeak = useCallback(
    (text: string, optionIdx: number | null = null) => {
      speakEnglish(text, {
        rate: settings.speechRate,
        volume: settings.speechVolume,
        voiceURI: settings.speechVoiceURI,
        engine: settings.speechEngine,
        accent: settings.speechAccent,
        onStart: () => {
          setIsSpeaking(optionIdx === null);
          setSpeakingOptionIdx(optionIdx);
        },
        onEnd: () => {
          setIsSpeaking(false);
          setSpeakingOptionIdx(null);
        },
        onError: () => {
          setIsSpeaking(false);
          setSpeakingOptionIdx(null);
        },
      });
    },
    [
      settings.speechRate,
      settings.speechVolume,
      settings.speechVoiceURI,
      settings.speechEngine,
      settings.speechAccent,
    ]
  );

  useEffect(() => {
    if (!question) return;

    if (settings.speechEngine === 'natural') {
      prefetchWordAudio(question.englishAudioText, settings.speechAccent);
    }

    if (settings.autoSpeak && question.direction === 'en-tr') {
      triggerSpeak(question.englishAudioText);
    }

    if (config.format === 'fill-blank') {
      const id = window.setTimeout(() => inputRef.current?.focus(), 140);
      return () => window.clearTimeout(id);
    }
    return undefined;
  }, [
    currentIndex,
    question,
    settings.autoSpeak,
    settings.speechEngine,
    settings.speechAccent,
    config.format,
    triggerSpeak,
  ]);

  useEffect(() => {
    return () => {
      clearAutoTimer();
      stopSpeech();
    };
  }, [clearAutoTimer]);

  // Safety fallback in case reduced-motion skips AnimatePresence onExitComplete
  useEffect(() => {
    if (!isTransitioning) return undefined;
    const id = window.setTimeout(() => setIsTransitioning(false), 220);
    return () => window.clearTimeout(id);
  }, [currentIndex, isTransitioning]);

  const goNext = useCallback(
    (
      nextCorrect = correctCount,
      nextWrong = wrongCount,
      nextBestStreak = bestStreak,
      nextGraduated = graduatedCount,
      nextWrongItems = wrongItems
    ) => {
      clearAutoTimer();
      stopSpeech();
      setIsSpeaking(false);
      setSpeakingOptionIdx(null);

      if (currentIndex + 1 >= total) {
        onComplete({
          config,
          totalQuestions: total,
          correctCount: nextCorrect,
          wrongCount: nextWrong,
          bestStreakInSession: nextBestStreak,
          graduatedCount: nextGraduated,
          wrongItems: nextWrongItems,
          durationSeconds: Math.max(
            1,
            Math.round((Date.now() - startedAtRef.current) / 1000)
          ),
        });
        return;
      }

      setIsTransitioning(true);
      setCurrentIndex((i) => i + 1);
      setSelectedOption(null);
      setFillInput('');
      setHintRevealed(false);
      setFeedback(null);
      setShakeCard(false);
    },
    [
      clearAutoTimer,
      currentIndex,
      total,
      onComplete,
      config,
      correctCount,
      wrongCount,
      bestStreak,
      graduatedCount,
      wrongItems,
    ]
  );

  const handleAnswerEvaluated = useCallback(
    (isCorrect: boolean, customMessage?: string) => {
      if (!question || feedback) return;

      const { graduated, nextBox, intervalDays } = onRecordAnswer(
        question.item,
        isCorrect
      );

      const nextCorrect = isCorrect ? correctCount + 1 : correctCount;
      const nextWrong = isCorrect ? wrongCount : wrongCount + 1;
      const nextStreak = isCorrect ? streak + 1 : 0;
      const nextBestStreak = Math.max(bestStreak, nextStreak);
      const nextGraduated = graduated ? graduatedCount + 1 : graduatedCount;
      const nextWrongItems =
        !isCorrect && !wrongItems.some((w) => w.id === question.item.id)
          ? [...wrongItems, question.item]
          : wrongItems;

      setCorrectCount(nextCorrect);
      setWrongCount(nextWrong);
      setStreak(nextStreak);
      setBestStreak(nextBestStreak);
      setGraduatedCount(nextGraduated);
      setWrongItems(nextWrongItems);

      if (isCorrect) {
        if (settings.sfxEnabled) {
          if (nextStreak > 0 && nextStreak % 5 === 0) {
            playStreakSfx();
          } else {
            playCorrectSfx();
          }
        }
        if (graduated || (nextStreak > 0 && nextStreak % 5 === 0)) {
          confetti({
            particleCount: graduated ? 65 : 40,
            spread: 58,
            colors: EDITORIAL_CONFETTI,
            origin: { y: 0.72 },
          });
        }
      } else {
        if (settings.sfxEnabled) {
          playWrongSfx();
        }
        setShakeCard(true);
      }

      if (settings.autoSpeak && question.direction === 'tr-en') {
        triggerSpeak(question.englishAudioText);
      }

      const srsHint = isCorrect
        ? ` • Kutu ${nextBox} (${intervalDays} gün sonra)`
        : '';

      const message = isCorrect
        ? graduated
          ? `Tebrikler! Bilinmeyenlerden mezun oldu${srsHint}`
          : `${customMessage ?? 'Doğru!'}${srsHint}`
        : `Yanlış! Doğru cevap: ${question.correctAnswer}`;

      setFeedback({ isCorrect, message, graduated });

      const delayMs = isCorrect ? 1150 : 2800;
      clearAutoTimer();
      autoAdvanceTimerRef.current = window.setTimeout(() => {
        goNext(
          nextCorrect,
          nextWrong,
          nextBestStreak,
          nextGraduated,
          nextWrongItems
        );
      }, delayMs);
    },
    [
      question,
      feedback,
      onRecordAnswer,
      correctCount,
      wrongCount,
      streak,
      bestStreak,
      graduatedCount,
      wrongItems,
      settings.sfxEnabled,
      settings.autoSpeak,
      triggerSpeak,
      clearAutoTimer,
      goNext,
    ]
  );

  const handleSelectOption = useCallback(
    (expectedQuestionId: string, option: string) => {
      if (
        !question ||
        feedback ||
        isTransitioning ||
        expectedQuestionId !== question.id
      ) {
        return;
      }
      setSelectedOption(option);
      const isCorrect =
        option.trim().toLocaleLowerCase('tr-TR') ===
        question.correctAnswer.trim().toLocaleLowerCase('tr-TR');
      handleAnswerEvaluated(isCorrect);
    },
    [question, feedback, isTransitioning, handleAnswerEvaluated]
  );

  const handleFillSubmit = useCallback(
    (e?: React.FormEvent) => {
      if (e) e.preventDefault();
      if (!question || isTransitioning) return;

      if (feedback) {
        goNext();
        return;
      }

      if (!fillInput.trim()) {
        setShakeCard(true);
        window.setTimeout(() => setShakeCard(false), 380);
        return;
      }

      const match = checkFillBlankAnswer(fillInput, question.correctAnswer);
      const msg = match.isCorrect
        ? match.exact
          ? 'Tam isabet!'
          : `Doğru kabul edildi (${question.correctAnswer})`
        : undefined;
      handleAnswerEvaluated(match.isCorrect, msg);
    },
    [question, isTransitioning, feedback, fillInput, goNext, handleAnswerEvaluated]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!question || isTransitioning) return;
      const target = e.target as HTMLElement | null;
      const isInputFocused =
        target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA';

      if (e.key.toLowerCase() === 'r' && !isInputFocused) {
        if (!canSpeakMain) return;
        e.preventDefault();
        triggerSpeak(question.englishAudioText);
        return;
      }

      if (feedback) {
        if (e.key === 'Enter' || (e.key === ' ' && !isInputFocused)) {
          e.preventDefault();
          goNext();
        }
        return;
      }

      if (config.format === 'multiple-choice' && !isInputFocused) {
        const idx = ['1', '2', '3', '4'].indexOf(e.key);
        if (idx !== -1 && question.options[idx]) {
          e.preventDefault();
          handleSelectOption(question.id, question.options[idx]);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    question,
    isTransitioning,
    canSpeakMain,
    feedback,
    config.format,
    triggerSpeak,
    goNext,
    handleSelectOption,
  ]);

  if (!question) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="paper-card rounded-2xl p-8">
          <p className="text-lg font-bold">Soru bulunamadı.</p>
          <button
            type="button"
            onClick={onExit}
            className="primary-btn mt-4 rounded-xl px-6 py-2.5 text-sm font-bold"
          >
            Ana Sayfaya Dön
          </button>
        </div>
      </div>
    );
  }

  const progressPct = Math.round(
    ((currentIndex + (feedback ? 1 : 0)) / total) * 100
  );
  const hintText = question.correctAnswer
    .split(' ')
    .map((w) =>
      w.length <= 2
        ? w[0] ?? ''
        : `${w.slice(0, 2)}${'•'.repeat(Math.min(5, w.length - 2))}`
    )
    .join(' ');

  return (
    <main className="mx-auto max-w-3xl px-4 pb-20 pt-7 sm:px-6">
      {/* Top Quiz HUD */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            clearAutoTimer();
            stopSpeech();
            onExit();
          }}
          className="paper-card inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition hover:brightness-95 sm:text-sm"
        >
          <ArrowLeft className="h-4 w-4" />
          Ana Sayfa
        </button>

        <div className="flex items-center gap-2">
          <motion.div
            key={streak}
            initial={streak > 0 ? { scale: 1.16 } : false}
            animate={{ scale: 1 }}
            className="paper-card flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold sm:text-sm"
          >
            <Flame
              className={`h-4 w-4 ${
                streak > 0 ? 'text-orange-500' : 'text-stone-400'
              }`}
            />
            <span className="font-mono-num">{streak}x Seri</span>
          </motion.div>

          <div className="paper-card rounded-xl px-3 py-2 text-xs font-bold sm:text-sm">
            <span style={{ color: 'var(--text-secondary)' }}>Doğruluk </span>
            <span className="font-mono-num">{accuracy}%</span>
          </div>

          <div className="paper-card font-mono-num rounded-xl px-3 py-2 text-xs font-bold sm:text-sm">
            {currentIndex + 1} / {total}
          </div>
        </div>
      </div>

      {/* Clean Progress Track */}
      <div
        className="mb-7 h-1.5 w-full overflow-hidden rounded-full"
        style={{ backgroundColor: 'var(--bg-subtle)' }}
      >
        <motion.div
          className="h-full rounded-full"
          style={{ backgroundColor: 'var(--accent)' }}
          initial={{ width: 0 }}
          animate={{ width: `${progressPct}%` }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
        />
      </div>

      {/* Physical 3D Stacked Card Deck */}
      <div className="relative pb-4">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-6 bottom-0 top-4 rounded-2xl border transition-colors"
          style={{
            backgroundColor: 'var(--bg-subtle)',
            borderColor: 'var(--border-subtle)',
            boxShadow: 'var(--shadow-deck)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-3 bottom-2 top-2 rounded-2xl border transition-colors"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
            boxShadow: 'var(--shadow-card)',
          }}
        />

        {/* Active Flashcard */}
        <AnimatePresence mode="wait" onExitComplete={() => setIsTransitioning(false)}>
          <motion.div
            key={question.id + '-' + currentIndex}
            initial={{ opacity: 0, x: 20, rotate: 0.4 }}
            animate={{ opacity: 1, x: 0, rotate: 0 }}
            exit={{ opacity: 0, x: -16, transition: { duration: 0.12, ease: 'easeIn' } }}
            transition={{ type: 'spring', stiffness: 320, damping: 27 }}
            className={`paper-card relative z-10 rounded-2xl p-6 sm:p-9 ${
              shakeCard ? 'animate-shake' : ''
            }`}
          >
            {/* Meta badges */}
            <div className="mb-7 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="rounded-lg px-2.5 py-1 text-xs font-bold"
                  style={{
                    backgroundColor: 'var(--accent-soft)',
                    color: 'var(--accent)',
                  }}
                >
                  {CATEGORY_LABELS[question.item.category]}
                </span>
                <span
                  className="rounded-lg px-2.5 py-1 text-xs font-semibold"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  {question.direction === 'en-tr'
                    ? 'İngilizce → Türkçe'
                    : 'Türkçe → İngilizce'}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {srsEntry && (
                  <span
                    className="font-mono-num rounded-lg px-2.5 py-1 text-xs font-semibold"
                    style={{
                      backgroundColor: 'var(--bg-subtle)',
                      border: '1px solid var(--border-subtle)',
                      color: 'var(--text-secondary)',
                    }}
                    title="Leitner aralıklı tekrar kutusu"
                  >
                    Kutu {srsEntry.box}
                  </span>
                )}
                {unknownEntry && (
                  <div
                    className="flex items-center gap-2 rounded-lg px-2.5 py-1 text-xs font-semibold"
                    style={{
                      backgroundColor: 'var(--status-danger-bg)',
                      border: '1px solid var(--status-danger-border)',
                      color: 'var(--status-danger-text)',
                    }}
                    title="Bilinmeyenler listesinden çıkmak için 3 kez doğru bil"
                  >
                    <span>Tekrar:</span>
                    <span className="flex items-center gap-1">
                      {[0, 1, 2].map((dot) => (
                        <span
                          key={dot}
                          className="h-2 w-2 rounded-full"
                          style={{
                            backgroundColor:
                              dot < unknownEntry.correctCount
                                ? 'var(--status-success-text)'
                                : 'var(--status-danger-border)',
                          }}
                        />
                      ))}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Prompt + Speaker */}
            <div className="text-center">
              <p
                className="text-xs font-bold uppercase tracking-widest"
                style={{ color: 'var(--text-muted)' }}
              >
                {question.direction === 'en-tr'
                  ? 'Bu ifadenin Türkçesi nedir?'
                  : 'Bu ifadenin İngilizcesi nedir?'}
              </p>

              <h2 className="font-serif-display mt-3 break-words text-3xl font-semibold tracking-tight sm:text-5xl">
                {question.prompt}
              </h2>

              <div className="mt-5 flex justify-center">
                {canSpeakMain ? (
                  <button
                    type="button"
                    onClick={() => triggerSpeak(question.englishAudioText)}
                    className="inline-flex items-center gap-2.5 rounded-xl px-4 py-2 text-xs font-bold transition hover:brightness-95"
                    style={{
                      backgroundColor: isSpeaking
                        ? 'var(--accent-soft)'
                        : 'var(--bg-subtle)',
                      border: isSpeaking
                        ? '1px solid var(--accent)'
                        : '1px solid var(--border-subtle)',
                      color: isSpeaking ? 'var(--accent)' : 'var(--text-primary)',
                    }}
                    title="İngilizce telaffuzu dinle (Kısayol: R)"
                  >
                    <Volume2 className="h-4 w-4" />
                    <span>Telaffuzu Dinle</span>
                    {isSpeaking ? (
                      <span className="flex h-3.5 items-end gap-0.5">
                        <span
                          className="eq-bar w-0.5 rounded-full bg-current"
                          style={{ height: '100%', animationDelay: '0ms' }}
                        />
                        <span
                          className="eq-bar w-0.5 rounded-full bg-current"
                          style={{ height: '75%', animationDelay: '150ms' }}
                        />
                        <span
                          className="eq-bar w-0.5 rounded-full bg-current"
                          style={{ height: '90%', animationDelay: '300ms' }}
                        />
                      </span>
                    ) : (
                      <kbd className="keycap font-mono-num rounded px-1.5 py-0.5 text-[10px]">
                        R
                      </kbd>
                    )}
                  </button>
                ) : (
                  <div
                    className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold"
                    style={{
                      backgroundColor: 'var(--bg-subtle)',
                      border: '1px dashed var(--border-strong)',
                      color: 'var(--text-muted)',
                    }}
                    title="Cevabı ele vermemek için ana telaffuz cevap sonrası açılır; şıkların yanındaki hoparlörlerden her şıkkı ayrı dinleyebilirsin."
                  >
                    <Lock className="h-3.5 w-3.5" />
                    <span>Telaffuz cevap sonrası açılır</span>
                  </div>
                )}
              </div>
            </div>

            {/* Interaction Area */}
            {config.format === 'multiple-choice' ? (
              <div className="mt-8 grid gap-3 sm:grid-cols-2">
                {question.options.map((option, idx) => {
                  const isOptionCorrect =
                    option.trim().toLocaleLowerCase('tr-TR') ===
                    question.correctAnswer.trim().toLocaleLowerCase('tr-TR');
                  const isSelected = selectedOption === option;

                  let borderColor = 'var(--border-subtle)';
                  let bgColor = 'var(--bg-subtle)';
                  let textColor = 'var(--text-primary)';

                  if (feedback) {
                    if (isOptionCorrect) {
                      borderColor = 'var(--status-success-border)';
                      bgColor = 'var(--status-success-bg)';
                      textColor = 'var(--status-success-text)';
                    } else if (isSelected && !feedback.isCorrect) {
                      borderColor = 'var(--status-danger-border)';
                      bgColor = 'var(--status-danger-bg)';
                      textColor = 'var(--status-danger-text)';
                    } else {
                      textColor = 'var(--text-muted)';
                    }
                  }

                  const showPerOptionAudio = question.direction === 'tr-en';

                  return (
                    <div
                      key={`${question.id}-opt-${idx}`}
                      className="flex items-stretch overflow-hidden rounded-xl transition"
                      style={{
                        backgroundColor: bgColor,
                        border: `1.5px solid ${borderColor}`,
                        color: textColor,
                      }}
                    >
                      <motion.button
                        type="button"
                        disabled={Boolean(feedback) || isTransitioning}
                        onClick={() => handleSelectOption(question.id, option)}
                        whileHover={!feedback && !isTransitioning ? { x: 1 } : undefined}
                        whileTap={!feedback && !isTransitioning ? { scale: 0.99 } : undefined}
                        className="flex flex-1 items-center justify-between gap-3 p-4 text-left text-sm font-semibold disabled:cursor-default sm:text-base"
                      >
                        <div className="flex items-center gap-3">
                          <span className="keycap font-mono-num flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold">
                            {idx + 1}
                          </span>
                          <span className="break-words">{option}</span>
                        </div>

                        {feedback && isOptionCorrect && (
                          <Check className="h-5 w-5 shrink-0" />
                        )}
                        {feedback && isSelected && !isOptionCorrect && (
                          <X className="h-5 w-5 shrink-0" />
                        )}
                      </motion.button>

                      {showPerOptionAudio && (
                        <button
                          type="button"
                          onClick={() => triggerSpeak(option, idx)}
                          aria-label={`${option} telaffuzunu dinle`}
                          title="Bu şıkkın telaffuzunu dinle"
                          className="flex shrink-0 items-center justify-center border-l px-3 transition hover:bg-black/5 dark:hover:bg-white/5"
                          style={{
                            borderColor: 'var(--border-subtle)',
                            color:
                              speakingOptionIdx === idx
                                ? 'var(--accent)'
                                : 'var(--text-secondary)',
                          }}
                        >
                          <Volume2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <form onSubmit={handleFillSubmit} className="mt-8">
                <div className="flex flex-col gap-3 sm:flex-row">
                  <input
                    ref={inputRef}
                    type="text"
                    value={fillInput}
                    disabled={Boolean(feedback)}
                    onChange={(e) => setFillInput(e.target.value)}
                    placeholder="Cevabını buraya yaz..."
                    className="w-full rounded-xl px-4 py-3 text-base font-medium focus:outline-none"
                    style={{
                      backgroundColor: 'var(--bg-subtle)',
                      border: '1.5px solid var(--border-strong)',
                      color: 'var(--text-primary)',
                    }}
                  />
                  <button
                    type="submit"
                    className="primary-btn shrink-0 rounded-xl px-6 py-3 text-sm font-bold"
                  >
                    {feedback ? 'Sonraki' : 'Kontrol Et'}
                  </button>
                </div>

                {!feedback && (
                  <div className="mt-3 flex items-center justify-between gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => setHintRevealed(true)}
                      className="inline-flex items-center gap-1.5 font-semibold transition hover:underline"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      <HelpCircle className="h-3.5 w-3.5" />
                      {hintRevealed ? `İpucu: ${hintText}` : 'İpucu Göster'}
                    </button>
                    <span style={{ color: 'var(--text-muted)' }}>
                      Göndermek için Enter
                    </span>
                  </div>
                )}
              </form>
            )}

            {/* Feedback Banner */}
            <AnimatePresence>
              {feedback && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="mt-6 flex flex-col items-center justify-between gap-3 rounded-xl px-4 py-3 sm:flex-row"
                  style={{
                    backgroundColor: feedback.isCorrect
                      ? 'var(--status-success-bg)'
                      : 'var(--status-danger-bg)',
                    border: feedback.isCorrect
                      ? '1px solid var(--status-success-border)'
                      : '1px solid var(--status-danger-border)',
                    color: feedback.isCorrect
                      ? 'var(--status-success-text)'
                      : 'var(--status-danger-text)',
                  }}
                >
                  <div className="flex items-center gap-2.5 text-sm font-bold">
                    {feedback.graduated ? (
                      <Sparkles className="h-5 w-5 shrink-0" />
                    ) : feedback.isCorrect ? (
                      <Check className="h-5 w-5 shrink-0" />
                    ) : (
                      <X className="h-5 w-5 shrink-0" />
                    )}
                    <span>{feedback.message}</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => goNext()}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition hover:brightness-95"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      border: '1px solid var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    Devam Et
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </AnimatePresence>
      </div>
    </main>
  );
}

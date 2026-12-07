import { useCallback, useEffect, useMemo, useState } from 'react';
import rawDataset from './data/vocabulary.json';
import { AuroraBackground } from './components/AuroraBackground';
import { HomeHub } from './components/HomeHub';
import { Navbar } from './components/Navbar';
import { QuizArena } from './components/QuizArena';
import { SessionSummary } from './components/SessionSummary';
import { SettingsModal } from './components/SettingsModal';
import { UnknownsModal } from './components/UnknownsModal';
import { buildQuizQuestions, selectItemsForSession } from './lib/quiz';
import { getDueSrsCards, reviewSrsCard } from './lib/srs';
import {
  applyAnswerResult,
  DEFAULT_STATS,
  exportProgressBackup,
  loadMasteredIds,
  loadSettings,
  loadSrsCards,
  loadStats,
  loadUnknowns,
  parseProgressBackup,
  saveMasteredIds,
  saveSettings,
  saveSrsCards,
  saveStats,
  saveUnknowns,
} from './lib/storage';
import type {
  Category,
  QuizQuestion,
  SessionConfig,
  SessionResult,
  SrsCard,
  UnknownEntry,
  UserSettings,
  UserStats,
  VocabItem,
  VocabularyDataset,
} from './types/vocabulary';

const dataset = rawDataset as VocabularyDataset;

type Screen = 'home' | 'quiz' | 'summary';

export function App() {
  const [screen, setScreen] = useState<Screen>('home');
  const [unknowns, setUnknowns] = useState<UnknownEntry[]>(() => loadUnknowns());
  const [masteredIds, setMasteredIds] = useState<string[]>(() =>
    loadMasteredIds()
  );
  const [srsCards, setSrsCards] = useState<SrsCard[]>(() =>
    loadSrsCards(loadUnknowns())
  );
  const [settings, setSettings] = useState<UserSettings>(() => loadSettings());
  const [stats, setStats] = useState<UserStats>(() => loadStats());

  const [activeConfig, setActiveConfig] = useState<SessionConfig | null>(null);
  const [activeQuestions, setActiveQuestions] = useState<QuizQuestion[]>([]);
  const [sessionKey, setSessionKey] = useState(0);
  const [lastResult, setLastResult] = useState<SessionResult | null>(null);

  const [unknownsOpen, setUnknownsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Sync theme and accent to <html>
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', settings.theme);
    root.setAttribute('data-accent', settings.accent);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute(
        'content',
        settings.theme === 'dark' ? '#131312' : '#F6F4EF'
      );
    }
  }, [settings.theme, settings.accent]);

  // Persist local state
  useEffect(() => saveUnknowns(unknowns), [unknowns]);
  useEffect(() => saveMasteredIds(masteredIds), [masteredIds]);
  useEffect(() => saveSrsCards(srsCards), [srsCards]);
  useEffect(() => saveSettings(settings), [settings]);
  useEffect(() => saveStats(stats), [stats]);

  const dueSrsCards = useMemo(() => getDueSrsCards(srsCards), [srsCards]);

  const allItems = useMemo<VocabItem[]>(
    () => [
      ...dataset.items.word,
      ...dataset.items.pattern,
      ...dataset.items.phrasal_verb,
    ],
    []
  );

  const masteredByCategory = useMemo<Record<Category, number>>(() => {
    const set = new Set(masteredIds);
    return {
      word: dataset.items.word.filter((i) => set.has(i.id)).length,
      pattern: dataset.items.pattern.filter((i) => set.has(i.id)).length,
      phrasal_verb: dataset.items.phrasal_verb.filter((i) => set.has(i.id))
        .length,
    };
  }, [masteredIds]);

  const startSession = useCallback(
    (config: SessionConfig) => {
      let sourcePool: VocabItem[] = [];
      let distractorPool: VocabItem[] = [];

      if (config.source === 'srs_due') {
        const dueNow = getDueSrsCards(srsCards);
        sourcePool = dueNow.map((c, idx) => ({
          id: c.id,
          index: idx + 1,
          category: c.category,
          en: c.en,
          tr: c.tr,
        }));
        distractorPool = allItems;
      } else if (config.source === 'unknowns') {
        sourcePool = unknowns.map((u, idx) => ({
          id: u.id,
          index: idx + 1,
          category: u.category,
          en: u.en,
          tr: u.tr,
        }));
        distractorPool = allItems;
      } else {
        sourcePool = dataset.items[config.source];
        distractorPool = dataset.items[config.source];
      }

      const selected = selectItemsForSession(sourcePool, config);
      if (selected.length === 0) return;

      const built = buildQuizQuestions(
        selected,
        distractorPool,
        config.direction,
        allItems,
        config.distractorMode ?? 'smart'
      );

      setActiveConfig(config);
      setActiveQuestions(built);
      setSessionKey((k) => k + 1);
      setLastResult(null);
      setScreen('quiz');
    },
    [unknowns, srsCards, allItems]
  );

  const handleStartSrsReview = useCallback(() => {
    const dueNow = getDueSrsCards(srsCards);
    if (dueNow.length === 0) return;
    startSession({
      source: 'srs_due',
      format: 'multiple-choice',
      direction: 'mixed',
      distractorMode: 'smart',
      rangeMode: 'all',
      rangeStart: 1,
      rangeEnd: dueNow.length,
    });
  }, [srsCards, startSession]);

  const handlePracticeUnknowns = useCallback(() => {
    if (unknowns.length === 0) return;
    startSession({
      source: 'unknowns',
      format: 'multiple-choice',
      direction: 'en-tr',
      distractorMode: 'smart',
      rangeMode: 'all',
      rangeStart: 1,
      rangeEnd: unknowns.length,
    });
  }, [unknowns.length, startSession]);

  const handleRecordAnswer = useCallback(
    (item: VocabItem, isCorrect: boolean) => {
      const outcome = applyAnswerResult(unknowns, masteredIds, item, isCorrect);
      setUnknowns(outcome.unknowns);
      setMasteredIds(outcome.masteredIds);

      const srsOutcome = reviewSrsCard(srsCards, item, isCorrect);
      setSrsCards(srsOutcome.cards);

      setStats((prev) => ({
        ...prev,
        totalAnswered: prev.totalAnswered + 1,
        totalCorrect: prev.totalCorrect + (isCorrect ? 1 : 0),
        lastStudiedAt: new Date().toISOString(),
      }));

      return {
        graduated: outcome.graduated,
        nextBox: srsOutcome.updatedCard.box,
        intervalDays: srsOutcome.intervalDays,
      };
    },
    [unknowns, masteredIds, srsCards]
  );

  const handleCompleteSession = useCallback((result: SessionResult) => {
    setStats((prev) => ({
      ...prev,
      bestStreak: Math.max(prev.bestStreak, result.bestStreakInSession),
      sessionsCompleted: prev.sessionsCompleted + 1,
      lastStudiedAt: new Date().toISOString(),
    }));
    setLastResult(result);
    setScreen('summary');
  }, []);

  const handleUpdateSettings = useCallback((patch: Partial<UserSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleExportBackup = useCallback(() => {
    const payload = exportProgressBackup(
      unknowns,
      masteredIds,
      settings,
      stats,
      srsCards
    );
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vocabulary-yedek-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [unknowns, masteredIds, settings, stats, srsCards]);

  const handleImportBackup = useCallback((jsonText: string) => {
    const parsed = parseProgressBackup(jsonText);
    setUnknowns(parsed.unknowns);
    setMasteredIds(parsed.masteredIds);
    setSrsCards(parsed.srsCards ?? []);
    setSettings(parsed.settings);
    setStats(parsed.stats);
  }, []);

  const handleResetProgress = useCallback(() => {
    setUnknowns([]);
    setMasteredIds([]);
    setSrsCards([]);
    setStats(DEFAULT_STATS);
  }, []);

  return (
    <div className="relative min-h-screen">
      <AuroraBackground />

      <Navbar
        theme={settings.theme}
        unknownCount={unknowns.length}
        dueCount={dueSrsCards.length}
        masteredCount={masteredIds.length}
        bestStreak={stats.bestStreak}
        onToggleTheme={() =>
          handleUpdateSettings({
            theme: settings.theme === 'dark' ? 'light' : 'dark',
          })
        }
        onStartSrsReview={handleStartSrsReview}
        onOpenUnknowns={() => setUnknownsOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
        onGoHome={() => setScreen('home')}
      />

      {screen === 'home' && (
        <HomeHub
          counts={dataset.counts}
          unknownCount={unknowns.length}
          srsCards={srsCards}
          dueCount={dueSrsCards.length}
          masteredByCategory={masteredByCategory}
          stats={stats}
          onStartSession={startSession}
          onStartSrsReview={handleStartSrsReview}
          onOpenUnknowns={() => setUnknownsOpen(true)}
        />
      )}

      {screen === 'quiz' && activeConfig && (
        <QuizArena
          key={sessionKey}
          questions={activeQuestions}
          config={activeConfig}
          settings={settings}
          unknowns={unknowns}
          srsCards={srsCards}
          onRecordAnswer={handleRecordAnswer}
          onComplete={handleCompleteSession}
          onExit={() => setScreen('home')}
        />
      )}

      {screen === 'summary' && lastResult && (
        <SessionSummary
          result={lastResult}
          sfxEnabled={settings.sfxEnabled}
          unknownCount={unknowns.length}
          onRetrySame={() => startSession(lastResult.config)}
          onPracticeUnknowns={handlePracticeUnknowns}
          onGoHome={() => setScreen('home')}
        />
      )}

      <UnknownsModal
        open={unknownsOpen}
        unknowns={unknowns}
        settings={settings}
        onClose={() => setUnknownsOpen(false)}
        onRemove={(id) =>
          setUnknowns((prev) => prev.filter((item) => item.id !== id))
        }
        onPracticeUnknowns={handlePracticeUnknowns}
      />

      <SettingsModal
        open={settingsOpen}
        settings={settings}
        onUpdateSettings={handleUpdateSettings}
        onExportBackup={handleExportBackup}
        onImportBackup={handleImportBackup}
        onResetProgress={handleResetProgress}
        onClose={() => setSettingsOpen(false)}
      />
    </div>
  );
}

export default App;

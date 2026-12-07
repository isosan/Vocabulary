export type Category = 'word' | 'pattern' | 'phrasal_verb';

export type StudySource = Category | 'unknowns' | 'srs_due';

export type StudyDirection = 'en-tr' | 'tr-en' | 'mixed';

export type QuizFormat = 'multiple-choice' | 'fill-blank';

export type AccentTheme = 'oxford' | 'terracotta' | 'ink' | 'graphite';

export type ThemeMode = 'dark' | 'light';

export type SpeechEngineMode = 'natural' | 'browser';

export type SpeechAccent = 'en-US' | 'en-GB';

export type DistractorMode = 'smart' | 'random';

export interface VocabItem {
  id: string;
  index: number;
  category: Category;
  en: string;
  tr: string;
}

export interface VocabularyDataset {
  generatedAt: string;
  counts: {
    word: number;
    pattern: number;
    phrasal_verb: number;
    total: number;
  };
  items: {
    word: VocabItem[];
    pattern: VocabItem[];
    phrasal_verb: VocabItem[];
  };
}

export interface UnknownEntry {
  id: string;
  category: Category;
  en: string;
  tr: string;
  correctCount: number;
  wrongCount: number;
  updatedAt: string;
}

export type SrsBox = 1 | 2 | 3 | 4 | 5;

export interface SrsCard {
  id: string;
  category: Category;
  en: string;
  tr: string;
  box: SrsBox;
  dueAt: string;
  lastReviewedAt: string;
  lapses: number;
  reviews: number;
}

export interface UserSettings {
  theme: ThemeMode;
  accent: AccentTheme;
  speechEngine: SpeechEngineMode;
  speechAccent: SpeechAccent;
  speechRate: number;
  speechVolume: number;
  speechVoiceURI: string;
  autoSpeak: boolean;
  sfxEnabled: boolean;
}

export type RangeMode = 'all' | 'random20' | 'first50' | 'custom';

export interface SessionConfig {
  source: StudySource;
  format: QuizFormat;
  direction: StudyDirection;
  distractorMode?: DistractorMode;
  rangeMode: RangeMode;
  rangeStart: number;
  rangeEnd: number;
}

export interface UserStats {
  totalAnswered: number;
  totalCorrect: number;
  bestStreak: number;
  sessionsCompleted: number;
  lastStudiedAt: string | null;
}

export interface QuizQuestion {
  id: string;
  item: VocabItem;
  direction: 'en-tr' | 'tr-en';
  prompt: string;
  correctAnswer: string;
  englishAudioText: string;
  options: string[];
}

export interface SessionResult {
  config: SessionConfig;
  totalQuestions: number;
  correctCount: number;
  wrongCount: number;
  bestStreakInSession: number;
  graduatedCount: number;
  wrongItems: VocabItem[];
  durationSeconds: number;
}

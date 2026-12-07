import { seedSrsFromUnknowns } from './srs';
import type {
  SrsCard,
  UnknownEntry,
  UserSettings,
  UserStats,
  VocabItem,
} from '../types/vocabulary';

export const STORAGE_KEYS = {
  unknowns: 'vocab_studio_unknowns_v1',
  mastered: 'vocab_studio_mastered_v1',
  srs: 'vocab_studio_srs_v1',
  settings: 'vocab_studio_settings_v2',
  stats: 'vocab_studio_stats_v1',
} as const;

export const DEFAULT_SETTINGS: UserSettings = {
  theme: 'light',
  accent: 'oxford',
  speechEngine: 'natural',
  speechAccent: 'en-US',
  speechRate: 0.95,
  speechVolume: 1,
  speechVoiceURI: '',
  autoSpeak: false,
  sfxEnabled: true,
};

export const DEFAULT_STATS: UserStats = {
  totalAnswered: 0,
  totalCorrect: 0,
  bestStreak: 0,
  sessionsCompleted: 0,
  lastStudiedAt: null,
};

function safeReadJson<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined' || !window.localStorage) return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJson<T>(key: string, value: T): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadUnknowns(): UnknownEntry[] {
  const data = safeReadJson<unknown>(STORAGE_KEYS.unknowns, []);
  return Array.isArray(data) ? (data as UnknownEntry[]) : [];
}

export function saveUnknowns(unknowns: UnknownEntry[]): void {
  safeWriteJson(STORAGE_KEYS.unknowns, unknowns);
}

export function loadMasteredIds(): string[] {
  const data = safeReadJson<unknown>(STORAGE_KEYS.mastered, []);
  return Array.isArray(data) ? (data as string[]) : [];
}

export function saveMasteredIds(ids: string[]): void {
  safeWriteJson(STORAGE_KEYS.mastered, ids);
}

export function loadSettings(): UserSettings {
  const parsed = safeReadJson<Partial<UserSettings>>(STORAGE_KEYS.settings, {});
  return { ...DEFAULT_SETTINGS, ...parsed };
}

export function saveSettings(settings: UserSettings): void {
  safeWriteJson(STORAGE_KEYS.settings, settings);
}

export function loadStats(): UserStats {
  const parsed = safeReadJson<Partial<UserStats>>(STORAGE_KEYS.stats, {});
  return { ...DEFAULT_STATS, ...parsed };
}

export function saveStats(stats: UserStats): void {
  safeWriteJson(STORAGE_KEYS.stats, stats);
}

export function loadSrsCards(fallbackUnknowns: readonly UnknownEntry[] = []): SrsCard[] {
  if (typeof window === 'undefined' || !window.localStorage) {
    return fallbackUnknowns.length > 0 ? seedSrsFromUnknowns(fallbackUnknowns) : [];
  }
  const raw = window.localStorage.getItem(STORAGE_KEYS.srs);
  if (!raw) {
    return fallbackUnknowns.length > 0 ? seedSrsFromUnknowns(fallbackUnknowns) : [];
  }
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as SrsCard[]) : [];
  } catch {
    return [];
  }
}

export function saveSrsCards(cards: SrsCard[]): void {
  safeWriteJson(STORAGE_KEYS.srs, cards);
}

export interface AnswerUpdateOutcome {
  unknowns: UnknownEntry[];
  masteredIds: string[];
  graduated: boolean;
}

export function applyAnswerResult(
  unknowns: readonly UnknownEntry[],
  masteredIds: readonly string[],
  item: VocabItem,
  isCorrect: boolean,
  nowISO: string = new Date().toISOString()
): AnswerUpdateOutcome {
  const existingIndex = unknowns.findIndex((u) => u.id === item.id);
  const nextUnknowns = [...unknowns];
  const masteredSet = new Set(masteredIds);
  let graduated = false;

  if (!isCorrect) {
    masteredSet.delete(item.id);
    if (existingIndex >= 0) {
      const current = nextUnknowns[existingIndex];
      nextUnknowns[existingIndex] = {
        ...current,
        correctCount: 0,
        wrongCount: current.wrongCount + 1,
        updatedAt: nowISO,
      };
    } else {
      nextUnknowns.unshift({
        id: item.id,
        category: item.category,
        en: item.en,
        tr: item.tr,
        correctCount: 0,
        wrongCount: 1,
        updatedAt: nowISO,
      });
    }
    return {
      unknowns: nextUnknowns,
      masteredIds: Array.from(masteredSet),
      graduated: false,
    };
  }

  // Correct answer
  if (existingIndex >= 0) {
    const current = nextUnknowns[existingIndex];
    const nextCorrect = current.correctCount + 1;
    if (nextCorrect >= 3) {
      nextUnknowns.splice(existingIndex, 1);
      masteredSet.add(item.id);
      graduated = true;
    } else {
      nextUnknowns[existingIndex] = {
        ...current,
        correctCount: nextCorrect,
        updatedAt: nowISO,
      };
    }
  } else {
    masteredSet.add(item.id);
  }

  return {
    unknowns: nextUnknowns,
    masteredIds: Array.from(masteredSet),
    graduated,
  };
}

export interface ProgressBackup {
  version: 1;
  exportedAt: string;
  unknowns: UnknownEntry[];
  masteredIds: string[];
  srsCards?: SrsCard[];
  settings: UserSettings;
  stats: UserStats;
}

export function exportProgressBackup(
  unknowns: UnknownEntry[],
  masteredIds: string[],
  settings: UserSettings,
  stats: UserStats,
  srsCards: SrsCard[] = []
): ProgressBackup {
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    unknowns,
    masteredIds,
    srsCards,
    settings,
    stats,
  };
}

export function parseProgressBackup(jsonText: string): ProgressBackup {
  const parsed = JSON.parse(jsonText) as Partial<ProgressBackup>;
  if (!parsed || typeof parsed !== 'object' || parsed.version !== 1) {
    throw new Error('Geçersiz yedek dosyası formatı.');
  }
  if (!Array.isArray(parsed.unknowns) || !Array.isArray(parsed.masteredIds)) {
    throw new Error('Yedek dosyasında ilerleme verisi eksik.');
  }

  const validAccents = new Set(['oxford', 'terracotta', 'ink', 'graphite']);
  const mergedSettings = { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) };
  if (!validAccents.has(mergedSettings.accent)) {
    mergedSettings.accent = 'oxford';
  }
  if (
    mergedSettings.speechEngine !== 'natural' &&
    mergedSettings.speechEngine !== 'browser'
  ) {
    mergedSettings.speechEngine = 'natural';
  }
  if (
    mergedSettings.speechAccent !== 'en-US' &&
    mergedSettings.speechAccent !== 'en-GB'
  ) {
    mergedSettings.speechAccent = 'en-US';
  }

  return {
    version: 1,
    exportedAt:
      typeof parsed.exportedAt === 'string'
        ? parsed.exportedAt
        : new Date().toISOString(),
    unknowns: parsed.unknowns,
    masteredIds: parsed.masteredIds.filter((id): id is string => typeof id === 'string'),
    srsCards: Array.isArray(parsed.srsCards)
      ? (parsed.srsCards as SrsCard[])
      : seedSrsFromUnknowns(parsed.unknowns),
    settings: mergedSettings,
    stats: { ...DEFAULT_STATS, ...(parsed.stats ?? {}) },
  };
}

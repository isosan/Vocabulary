import type { SrsBox, SrsCard, UnknownEntry, VocabItem } from '../types/vocabulary';

export const SRS_INTERVAL_DAYS: Record<SrsBox, number> = {
  1: 1,
  2: 3,
  3: 7,
  4: 14,
  5: 30,
};

export const SRS_BOX_META: ReadonlyArray<{
  box: SrsBox;
  label: string;
  shortInterval: string;
  description: string;
}> = [
  { box: 1, label: 'Kutu 1', shortInterval: '1g', description: 'Yeni / Zor' },
  { box: 2, label: 'Kutu 2', shortInterval: '3g', description: 'Tanıdık' },
  { box: 3, label: 'Kutu 3', shortInterval: '7g', description: 'Gelişiyor' },
  { box: 4, label: 'Kutu 4', shortInterval: '14g', description: 'Güçlü' },
  { box: 5, label: 'Kutu 5', shortInterval: '30g', description: 'Kalıcı' },
];

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * MS_PER_DAY);
}

export interface SrsReviewOutcome {
  cards: SrsCard[];
  updatedCard: SrsCard;
  intervalDays: number;
}

export function reviewSrsCard(
  cards: readonly SrsCard[],
  item: VocabItem,
  isCorrect: boolean,
  now: Date = new Date()
): SrsReviewOutcome {
  const nowISO = now.toISOString();
  const idx = cards.findIndex((c) => c.id === item.id);
  const existing = idx >= 0 ? cards[idx] : null;
  const nextCards = [...cards];

  let nextBox: SrsBox;
  let intervalDays: number;
  let dueAtISO: string;

  if (isCorrect) {
    nextBox = existing
      ? (Math.min(5, existing.box + 1) as SrsBox)
      : 2;
    intervalDays = SRS_INTERVAL_DAYS[nextBox];
    dueAtISO = addDays(now, intervalDays).toISOString();
  } else {
    nextBox = 1;
    intervalDays = 0; // Immediately due for same-day / next review
    dueAtISO = nowISO;
  }

  const updatedCard: SrsCard = {
    id: item.id,
    category: item.category,
    en: item.en,
    tr: item.tr,
    box: nextBox,
    dueAt: dueAtISO,
    lastReviewedAt: nowISO,
    lapses: (existing?.lapses ?? 0) + (isCorrect ? 0 : 1),
    reviews: (existing?.reviews ?? 0) + 1,
  };

  if (idx >= 0) {
    nextCards[idx] = updatedCard;
  } else {
    nextCards.push(updatedCard);
  }

  return {
    cards: nextCards,
    updatedCard,
    intervalDays,
  };
}

export function getDueSrsCards(
  cards: readonly SrsCard[],
  now: Date = new Date()
): SrsCard[] {
  const nowMs = now.getTime();
  return cards
    .filter((card) => new Date(card.dueAt).getTime() <= nowMs)
    .sort((a, b) => {
      if (a.box !== b.box) return a.box - b.box;
      return new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime();
    });
}

export function getBoxCounts(cards: readonly SrsCard[]): Record<SrsBox, number> {
  const counts: Record<SrsBox, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  for (const card of cards) {
    if (card.box >= 1 && card.box <= 5) {
      counts[card.box] += 1;
    }
  }
  return counts;
}

export function getNextDueInfo(
  cards: readonly SrsCard[],
  now: Date = new Date()
): { daysUntilNext: number; nextDateISO: string } | null {
  const nowMs = now.getTime();
  let earliestMs = Infinity;
  let earliestISO: string | null = null;

  for (const card of cards) {
    const dueMs = new Date(card.dueAt).getTime();
    if (dueMs > nowMs && dueMs < earliestMs) {
      earliestMs = dueMs;
      earliestISO = card.dueAt;
    }
  }

  if (!earliestISO) return null;
  const daysUntilNext = Math.max(1, Math.ceil((earliestMs - nowMs) / MS_PER_DAY));
  return { daysUntilNext, nextDateISO: earliestISO };
}

export function seedSrsFromUnknowns(
  unknowns: readonly UnknownEntry[],
  now: Date = new Date()
): SrsCard[] {
  const nowISO = now.toISOString();
  return unknowns.map((u) => ({
    id: u.id,
    category: u.category,
    en: u.en,
    tr: u.tr,
    box: 1,
    dueAt: nowISO,
    lastReviewedAt: u.updatedAt || nowISO,
    lapses: Math.max(1, u.wrongCount),
    reviews: u.correctCount + u.wrongCount,
  }));
}

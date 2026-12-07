import { describe, expect, it } from 'vitest';
import { checkFillBlankAnswer, normalizeText } from '../matching';
import {
  buildQuizQuestions,
  hasSemanticOverlap,
  scoreDistractor,
  selectItemsForSession,
} from '../quiz';
import { rankEnglishVoices } from '../speech';
import {
  getBoxCounts,
  getDueSrsCards,
  getNextDueInfo,
  reviewSrsCard,
} from '../srs';
import {
  applyAnswerResult,
  DEFAULT_SETTINGS,
  DEFAULT_STATS,
  exportProgressBackup,
  parseProgressBackup,
} from '../storage';
import type { SessionConfig, UnknownEntry, VocabItem } from '../../types/vocabulary';

const SAMPLE_ITEMS: VocabItem[] = [
  { id: 'word-1', index: 1, category: 'word', en: 'ability', tr: 'kabiliyet, yetenek' },
  { id: 'word-2', index: 2, category: 'word', en: 'able', tr: 'yapabilmek, yapabilen' },
  { id: 'word-3', index: 3, category: 'word', en: 'about', tr: 'hakkında, ilgili' },
  { id: 'word-4', index: 4, category: 'word', en: 'above', tr: 'yukarıda' },
  { id: 'word-5', index: 5, category: 'word', en: 'accept', tr: 'kabul etmek' },
  { id: 'word-6', index: 6, category: 'word', en: 'admit', tr: 'kabul etmek' },
  { id: 'phrasal_verb-1', index: 1, category: 'phrasal_verb', en: 'Bring up', tr: 'Bahsetmek, konu açmak; çocuk büyütmek' },
];

const PATTERN_ITEMS: VocabItem[] = [
  { id: 'pattern-1', index: 1, category: 'pattern', en: 'My battery is dead.', tr: 'Şarjım bitti.' },
  { id: 'pattern-2', index: 2, category: 'pattern', en: 'My battery is low.', tr: 'Şarjım az kaldı.' },
  { id: 'pattern-3', index: 3, category: 'pattern', en: 'How is it going?', tr: 'Nasıl gidiyor?' },
  { id: 'pattern-4', index: 4, category: 'pattern', en: 'What’s up?', tr: 'Naber?' },
  { id: 'pattern-5', index: 5, category: 'pattern', en: 'Do you wanna hangout?', tr: 'Takılmak ister misin?' },
  { id: 'pattern-6', index: 6, category: 'pattern', en: 'Let’s go!', tr: 'Haydi gidelim!' },
  { id: 'pattern-7', index: 7, category: 'pattern', en: 'Let’s go on!', tr: 'Devam edelim!' },
  { id: 'pattern-8', index: 8, category: 'pattern', en: 'I am broke!', tr: 'Parasızım!' },
];

const PHRASAL_ITEMS: VocabItem[] = [
  { id: 'pv-1', index: 1, category: 'phrasal_verb', en: 'Look after', tr: 'İlgilenmek, bakmak' },
  { id: 'pv-2', index: 2, category: 'phrasal_verb', en: 'Look for', tr: 'Aramak' },
  { id: 'pv-3', index: 3, category: 'phrasal_verb', en: 'Look forward to', tr: 'Dört gözle beklemek' },
  { id: 'pv-4', index: 4, category: 'phrasal_verb', en: 'Give up', tr: 'Vazgeçmek' },
  { id: 'pv-5', index: 5, category: 'phrasal_verb', en: 'Wake up', tr: 'Uyanmak' },
];

describe('matching.ts', () => {
  it('rejects empty or whitespace-only input', () => {
    expect(checkFillBlankAnswer('', 'kabiliyet, yetenek').isCorrect).toBe(false);
    expect(checkFillBlankAnswer('   ', 'kabiliyet, yetenek').isCorrect).toBe(false);
    expect(checkFillBlankAnswer('...', 'kabiliyet, yetenek').isCorrect).toBe(false);
  });

  it('normalizes Turkish characters accurately (İ, I, ı, ş, ğ, ç, ö, ü)', () => {
    expect(normalizeText('İLGİLİ ve ŞAŞIRMIŞ ÇOCUK')).toBe('ilgili ve sasirmis cocuk');
    expect(checkFillBlankAnswer('hakkinda', 'hakkında, ilgili').isCorrect).toBe(true);
    expect(checkFillBlankAnswer('İLGİLİ', 'hakkında, ilgili').isCorrect).toBe(true);
  });

  it('supports semicolon and comma separated meanings and multi-word phrases', () => {
    expect(
      checkFillBlankAnswer('konu açmak', 'Bahsetmek, konu açmak; çocuk büyütmek').isCorrect
    ).toBe(true);
    expect(
      checkFillBlankAnswer('cocuk buyutmek', 'Bahsetmek, konu açmak; çocuk büyütmek').isCorrect
    ).toBe(true);
    expect(
      checkFillBlankAnswer('kabiliyet yetenek', 'kabiliyet, yetenek').isCorrect
    ).toBe(true);
  });

  it('accepts minor typos >= 80% similarity and rejects wrong answers', () => {
    expect(checkFillBlankAnswer('kabiliyett', 'kabiliyet, yetenek').isCorrect).toBe(true);
    expect(checkFillBlankAnswer('tamamen alakasız', 'kabiliyet, yetenek').isCorrect).toBe(false);
  });
});

describe('quiz.ts', () => {
  it('slices custom 1-based inclusive range safely', () => {
    const config: SessionConfig = {
      source: 'word',
      format: 'multiple-choice',
      direction: 'en-tr',
      rangeMode: 'custom',
      rangeStart: 2,
      rangeEnd: 4,
    };
    const sliced = selectItemsForSession(SAMPLE_ITEMS.slice(0, 5), config);
    expect(sliced.map((i) => i.id)).toEqual(['word-2', 'word-3', 'word-4']);
  });

  it('builds 4 unique options including the correct answer and excludes true synonyms', () => {
    const words = SAMPLE_ITEMS.filter((i) => i.category === 'word');
    const acceptItem = words.find((w) => w.en === 'accept')!;
    const admitItem = words.find((w) => w.en === 'admit')!;
    expect(hasSemanticOverlap(acceptItem, admitItem)).toBe(true);

    const questions = buildQuizQuestions([acceptItem], words, 'tr-en', SAMPLE_ITEMS, 'smart');
    expect(questions).toHaveLength(1);
    const q = questions[0];
    expect(q.options).toHaveLength(4);
    expect(new Set(q.options).size).toBe(4);
    expect(q.options).toContain('accept');
    expect(q.options).not.toContain('admit');
  });

  it('scores structurally similar patterns and phrasal verbs much higher as distractors', () => {
    const batteryDead = PATTERN_ITEMS[0];
    const batteryLow = PATTERN_ITEMS[1];
    const broke = PATTERN_ITEMS[7];
    expect(scoreDistractor(batteryDead, batteryLow, 'en-tr')).toBeGreaterThan(
      scoreDistractor(batteryDead, broke, 'en-tr')
    );

    const howGoing = PATTERN_ITEMS[2];
    const whatsUp = PATTERN_ITEMS[3];
    expect(scoreDistractor(howGoing, whatsUp, 'en-tr')).toBeGreaterThan(
      scoreDistractor(howGoing, broke, 'en-tr')
    );

    const letsGo = PATTERN_ITEMS[5];
    const letsGoOn = PATTERN_ITEMS[6];
    expect(scoreDistractor(letsGo, letsGoOn, 'en-tr')).toBeGreaterThan(
      scoreDistractor(letsGo, broke, 'en-tr')
    );

    const lookAfter = PHRASAL_ITEMS[0];
    const lookFor = PHRASAL_ITEMS[1];
    const wakeUp = PHRASAL_ITEMS[4];
    expect(scoreDistractor(lookAfter, lookFor, 'tr-en')).toBeGreaterThan(
      scoreDistractor(lookAfter, wakeUp, 'tr-en')
    );
  });
});

describe('speech.ts', () => {
  it('ranks Neural/Natural and Google voices ahead of legacy robotic SAPI voices', () => {
    const voices = [
      { name: 'Microsoft David Desktop - English (United States)', lang: 'en-US', voiceURI: 'david' },
      { name: 'Microsoft Zira Desktop - English (United States)', lang: 'en-US', voiceURI: 'zira' },
      { name: 'Google US English', lang: 'en-US', voiceURI: 'google-us' },
      { name: 'Microsoft Aria Online (Natural) - English (United States)', lang: 'en-US', voiceURI: 'aria-natural' },
    ];
    const ranked = rankEnglishVoices(voices, 'en-US');
    expect(ranked[0].voiceURI).toBe('aria-natural');
    expect(ranked[1].voiceURI).toBe('google-us');
  });
});

describe('storage.ts', () => {
  it('tracks unknown progression 0 -> 1 -> 2 -> graduated at 3 and resets on wrong', () => {
    const item = SAMPLE_ITEMS[0];
    let unknowns: UnknownEntry[] = [];
    let mastered: string[] = [];

    let res = applyAnswerResult(unknowns, mastered, item, false, '2026-01-01T00:00:00Z');
    unknowns = res.unknowns;
    mastered = res.masteredIds;
    expect(unknowns).toHaveLength(1);
    expect(unknowns[0].correctCount).toBe(0);
    expect(unknowns[0].wrongCount).toBe(1);

    res = applyAnswerResult(unknowns, mastered, item, true);
    unknowns = res.unknowns;
    expect(unknowns[0].correctCount).toBe(1);
    expect(res.graduated).toBe(false);

    res = applyAnswerResult(unknowns, mastered, item, true);
    unknowns = res.unknowns;
    expect(unknowns[0].correctCount).toBe(2);

    res = applyAnswerResult(unknowns, mastered, item, false);
    unknowns = res.unknowns;
    expect(unknowns[0].correctCount).toBe(0);
    expect(unknowns[0].wrongCount).toBe(2);

    for (let k = 0; k < 3; k++) {
      res = applyAnswerResult(unknowns, mastered, item, true);
      unknowns = res.unknowns;
      mastered = res.masteredIds;
    }
    expect(res.graduated).toBe(true);
    expect(unknowns).toHaveLength(0);
    expect(mastered).toContain(item.id);
  });

  it('round-trips progress backup cleanly', () => {
    const backup = exportProgressBackup(
      [
        {
          id: 'word-1',
          category: 'word',
          en: 'ability',
          tr: 'kabiliyet, yetenek',
          correctCount: 2,
          wrongCount: 1,
          updatedAt: '2026-01-01T00:00:00Z',
        },
      ],
      ['word-2'],
      DEFAULT_SETTINGS,
      { ...DEFAULT_STATS, totalAnswered: 10, totalCorrect: 8 }
    );

    const parsed = parseProgressBackup(JSON.stringify(backup));
    expect(parsed.unknowns).toHaveLength(1);
    expect(parsed.masteredIds).toEqual(['word-2']);
    expect(parsed.stats.totalCorrect).toBe(8);
    expect(parsed.settings.speechEngine).toBe('natural');
    expect(parsed.settings.speechAccent).toBe('en-US');
    expect(parsed.srsCards).toBeDefined();
  });
});

describe('srs.ts (Leitner Spaced Repetition)', () => {
  it('promotes cards through boxes 2 -> 3 -> 4 -> 5 and drops to box 1 on wrong answer', () => {
    const item = SAMPLE_ITEMS[0];
    const day0 = new Date('2026-06-01T10:00:00Z');

    // First correct -> Box 2 (+3 days)
    let res = reviewSrsCard([], item, true, day0);
    expect(res.updatedCard.box).toBe(2);
    expect(res.intervalDays).toBe(3);
    expect(getDueSrsCards(res.cards, day0)).toHaveLength(0);

    // 3 days later -> due!
    const day3 = new Date('2026-06-04T10:00:00Z');
    expect(getDueSrsCards(res.cards, day3)).toHaveLength(1);

    // Correct -> Box 3 (+7 days)
    res = reviewSrsCard(res.cards, item, true, day3);
    expect(res.updatedCard.box).toBe(3);
    expect(res.intervalDays).toBe(7);

    // Correct -> Box 4 (+14 days), then Box 5 (+30 days), capped at 5
    res = reviewSrsCard(res.cards, item, true, day3);
    expect(res.updatedCard.box).toBe(4);
    res = reviewSrsCard(res.cards, item, true, day3);
    expect(res.updatedCard.box).toBe(5);
    res = reviewSrsCard(res.cards, item, true, day3);
    expect(res.updatedCard.box).toBe(5);

    // Wrong answer -> Box 1, immediately due today, lapses incremented
    res = reviewSrsCard(res.cards, item, false, day3);
    expect(res.updatedCard.box).toBe(1);
    expect(res.intervalDays).toBe(0);
    expect(res.updatedCard.lapses).toBe(1);
    expect(getDueSrsCards(res.cards, day3)).toHaveLength(1);
  });

  it('orders due cards by lowest box first and computes next upcoming review day', () => {
    const now = new Date('2026-06-10T10:00:00Z');
    const c1 = reviewSrsCard([], SAMPLE_ITEMS[0], false, now).cards[0]; // Box 1, due now
    const c2 = reviewSrsCard([], SAMPLE_ITEMS[1], true, new Date('2026-06-01T10:00:00Z')).cards[0]; // Box 2, due June 4
    const c3 = reviewSrsCard([], SAMPLE_ITEMS[2], true, now).cards[0]; // Box 2, due June 13 (future)

    const due = getDueSrsCards([c2, c3, c1], now);
    expect(due.map((c) => c.id)).toEqual([c1.id, c2.id]);

    const counts = getBoxCounts([c1, c2, c3]);
    expect(counts[1]).toBe(1);
    expect(counts[2]).toBe(2);

    const next = getNextDueInfo([c3], now);
    expect(next?.daysUntilNext).toBe(3);
  });
});

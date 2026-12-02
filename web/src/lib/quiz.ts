import { levenshteinSimilarity, normalizeText } from './matching';
import type {
  DistractorMode,
  QuizQuestion,
  SessionConfig,
  StudyDirection,
  VocabItem,
} from '../types/vocabulary';

export function shuffleArray<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function selectItemsForSession(
  items: readonly VocabItem[],
  config: SessionConfig
): VocabItem[] {
  if (items.length === 0) return [];

  switch (config.rangeMode) {
    case 'all':
      return [...items];
    case 'random20':
      return shuffleArray(items).slice(0, Math.min(20, items.length));
    case 'first50':
      return items.slice(0, Math.min(50, items.length));
    case 'custom': {
      const total = items.length;
      const start = Math.max(
        1,
        Math.min(total, Math.floor(config.rangeStart || 1))
      );
      const end = Math.max(
        start,
        Math.min(total, Math.floor(config.rangeEnd || total))
      );
      return items.slice(start - 1, end);
    }
  }
}

function splitMeanings(tr: string): string[] {
  return tr
    .split(/[,;]/)
    .map((m) => normalizeText(m))
    .filter(Boolean);
}

export function hasSemanticOverlap(
  target: VocabItem,
  candidate: VocabItem
): boolean {
  if (target.id === candidate.id) return true;

  const normTargetEn = normalizeText(target.en);
  const normCandEn = normalizeText(candidate.en);
  if (normTargetEn && normTargetEn === normCandEn) return true;

  const targetMeanings = new Set(splitMeanings(target.tr));
  const candMeanings = splitMeanings(candidate.tr);
  if (candMeanings.some((m) => targetMeanings.has(m))) {
    return true;
  }

  return normalizeText(target.tr) === normalizeText(candidate.tr);
}

function jaccardWords(aWords: readonly string[], bWords: readonly string[]): number {
  if (aWords.length === 0 || bWords.length === 0) return 0;
  const setA = new Set(aWords);
  const setB = new Set(bWords);
  let intersection = 0;
  for (const w of setA) {
    if (setB.has(w)) intersection++;
  }
  const union = setA.size + setB.size - intersection;
  return union > 0 ? intersection / union : 0;
}

function getMood(text: string): 'question' | 'exclamation' | 'statement' {
  const trimmed = text.trim();
  if (trimmed.endsWith('?')) return 'question';
  if (trimmed.endsWith('!')) return 'exclamation';
  return 'statement';
}

function sharedPrefixLength(a: string, b: string): number {
  const max = Math.min(a.length, b.length);
  let i = 0;
  while (i < max && a[i] === b[i]) i++;
  return i;
}

export function scoreDistractor(
  target: VocabItem,
  candidate: VocabItem,
  direction: 'en-tr' | 'tr-en'
): number {
  let score = 0;

  const targetEnNorm = normalizeText(target.en);
  const candEnNorm = normalizeText(candidate.en);
  const targetTrNorm = normalizeText(target.tr);
  const candTrNorm = normalizeText(candidate.tr);

  const targetEnWords = targetEnNorm.split(' ').filter(Boolean);
  const candEnWords = candEnNorm.split(' ').filter(Boolean);
  const targetTrWords = targetTrNorm.split(' ').filter(Boolean);
  const candTrWords = candTrNorm.split(' ').filter(Boolean);

  // 1. Category-specific structural similarity
  if (target.category === 'phrasal_verb') {
    if (
      targetEnWords[0] &&
      candEnWords[0] &&
      targetEnWords[0] === candEnWords[0]
    ) {
      score += 5.0; // Same base verb (e.g., Look after vs Look for)
    }
    const targetParticle = targetEnWords[targetEnWords.length - 1];
    const candParticle = candEnWords[candEnWords.length - 1];
    if (
      targetParticle &&
      candParticle &&
      targetEnWords.length > 1 &&
      candEnWords.length > 1 &&
      targetParticle === candParticle
    ) {
      score += 2.5; // Same particle (e.g., Call off vs Put off)
    }
  } else if (target.category === 'pattern') {
    // Same first 2 normalized English words (e.g. "I am ...", "My battery ...", "Long time ...")
    if (
      targetEnWords.length >= 2 &&
      candEnWords.length >= 2 &&
      targetEnWords[0] === candEnWords[0] &&
      targetEnWords[1] === candEnWords[1]
    ) {
      score += 5.5;
    } else if (
      targetEnWords[0] &&
      candEnWords[0] &&
      targetEnWords[0] === candEnWords[0]
    ) {
      score += 2.8;
    }

    // Sentence mood / punctuation parity on the displayed option text
    const targetDisplayed = direction === 'en-tr' ? target.tr : target.en;
    const candDisplayed = direction === 'en-tr' ? candidate.tr : candidate.en;
    const targetMood = getMood(targetDisplayed);
    const candMood = getMood(candDisplayed);
    if (targetMood === candMood) {
      if (targetMood === 'question') score += 3.2;
      else if (targetMood === 'exclamation') score += 1.4;
      else score += 0.7;
    }

    // Word-level overlap on English & Turkish phrases
    score += jaccardWords(targetEnWords, candEnWords) * 4.5;
    score += jaccardWords(targetTrWords, candTrWords) * 4.5;
  } else {
    // Words: shared stem/prefix (e.g., ability/able, agency/agent, affect/after)
    const prefix = sharedPrefixLength(targetEnNorm, candEnNorm);
    if (prefix >= 3) score += 3.0;
    else if (prefix === 2) score += 1.2;
  }

  // 2. Turkish morphological / POS alignment
  const targetPrimaryTr = splitMeanings(target.tr)[0] ?? targetTrNorm;
  const candPrimaryTr = splitMeanings(candidate.tr)[0] ?? candTrNorm;
  const isVerb = (s: string) => s.endsWith('mak') || s.endsWith('mek');
  if (isVerb(targetPrimaryTr) && isVerb(candPrimaryTr)) {
    score += 2.4;
  }

  const targetLastWord =
    targetPrimaryTr.split(' ').filter(Boolean).pop() ?? '';
  const candLastWord = candPrimaryTr.split(' ').filter(Boolean).pop() ?? '';
  if (
    targetLastWord.length >= 4 &&
    candLastWord.length >= 4 &&
    targetLastWord.slice(-3) === candLastWord.slice(-3)
  ) {
    score += 1.4;
  }

  // 3. Orthographic similarity (Levenshtein)
  const enSim = levenshteinSimilarity(targetEnNorm, candEnNorm);
  if (enSim >= 0.35 && enSim <= 0.9) {
    score += enSim * 3.2;
  }
  const trSim = levenshteinSimilarity(targetTrNorm, candTrNorm);
  if (trSim >= 0.3 && trSim <= 0.88) {
    score += trSim * 2.8;
  }

  // 4. Visual option length & word-count parity
  const targetOption = (direction === 'en-tr' ? target.tr : target.en).trim();
  const candOption = (direction === 'en-tr' ? candidate.tr : candidate.en).trim();
  const targetOptWords = targetOption.split(/\s+/).filter(Boolean).length;
  const candOptWords = candOption.split(/\s+/).filter(Boolean).length;
  const wordDiff = Math.abs(targetOptWords - candOptWords);
  if (wordDiff === 0) score += 2.0;
  else if (wordDiff === 1) score += 1.0;

  const maxLen = Math.max(targetOption.length, candOption.length);
  const minLen = Math.min(targetOption.length, candOption.length);
  if (maxLen > 0) {
    const ratio = minLen / maxLen;
    if (ratio >= 0.72) score += 1.6;
    else if (ratio >= 0.5) score += 0.7;
  }

  return score;
}

function pickWeightedUnique(
  candidates: readonly { value: string; weight: number }[],
  count: number
): string[] {
  const pool = [...candidates];
  const picked: string[] = [];

  while (picked.length < count && pool.length > 0) {
    const totalWeight = pool.reduce((sum, item) => sum + item.weight, 0);
    let r = Math.random() * totalWeight;
    let chosenIdx = 0;

    for (let i = 0; i < pool.length; i++) {
      r -= pool[i].weight;
      if (r <= 0) {
        chosenIdx = i;
        break;
      }
    }

    const [chosen] = pool.splice(chosenIdx, 1);
    if (
      !picked.some(
        (existing) => existing.toLowerCase() === chosen.value.toLowerCase()
      )
    ) {
      picked.push(chosen.value);
    }
  }

  return picked;
}

function buildOptions(
  target: VocabItem,
  correctAnswer: string,
  resolvedDirection: 'en-tr' | 'tr-en',
  primaryPool: readonly VocabItem[],
  fallbackPool: readonly VocabItem[],
  distractorMode: DistractorMode
): string[] {
  const getValue = (item: VocabItem) =>
    resolvedDirection === 'en-tr' ? item.tr.trim() : item.en.trim();

  const normalizedCorrect = correctAnswer.trim().toLowerCase();

  const filterFairCandidates = (pool: readonly VocabItem[]) => {
    const seenValues = new Set<string>([normalizedCorrect]);
    const list: VocabItem[] = [];
    for (const candidate of pool) {
      const val = getValue(candidate);
      if (!val) continue;
      const valLower = val.toLowerCase();
      if (seenValues.has(valLower)) continue;
      if (hasSemanticOverlap(target, candidate)) continue;
      seenValues.add(valLower);
      list.push(candidate);
    }
    return list;
  };

  let fairPool = filterFairCandidates(primaryPool);
  if (fairPool.length < 3 && fallbackPool.length > 0) {
    const existingIds = new Set(fairPool.map((i) => i.id));
    const extras = filterFairCandidates(fallbackPool).filter(
      (i) => !existingIds.has(i.id)
    );
    fairPool = [...fairPool, ...extras];
  }

  let distractors: string[];

  if (distractorMode === 'random') {
    distractors = shuffleArray(fairPool)
      .slice(0, 3)
      .map((item) => getValue(item));
  } else {
    const scored = fairPool
      .map((candidate) => ({
        value: getValue(candidate),
        score: scoreDistractor(target, candidate, resolvedDirection),
      }))
      .sort((a, b) => b.score - a.score);

    const topBand = scored.slice(0, Math.min(8, scored.length)).map((entry) => ({
      value: entry.value,
      weight: Math.max(0.5, entry.score + 1),
    }));

    distractors = pickWeightedUnique(topBand, 3);
  }

  return shuffleArray([correctAnswer, ...distractors]);
}

export function buildQuizQuestions(
  selected: readonly VocabItem[],
  fullCategoryPool: readonly VocabItem[],
  direction: StudyDirection,
  fallbackAllPool: readonly VocabItem[] = [],
  distractorMode: DistractorMode = 'smart'
): QuizQuestion[] {
  const ordered = shuffleArray(selected);

  return ordered.map((item) => {
    const resolvedDirection: 'en-tr' | 'tr-en' =
      direction === 'mixed'
        ? Math.random() < 0.5
          ? 'en-tr'
          : 'tr-en'
        : direction;

    const prompt = resolvedDirection === 'en-tr' ? item.en : item.tr;
    const correctAnswer = resolvedDirection === 'en-tr' ? item.tr : item.en;

    const sameCategoryPool = fullCategoryPool.filter(
      (candidate) => candidate.category === item.category
    );
    const primaryPool =
      sameCategoryPool.length >= 4 ? sameCategoryPool : fullCategoryPool;

    const options = buildOptions(
      item,
      correctAnswer,
      resolvedDirection,
      primaryPool,
      fallbackAllPool,
      distractorMode
    );

    return {
      id: item.id,
      item,
      direction: resolvedDirection,
      prompt,
      correctAnswer,
      englishAudioText: item.en,
      options,
    };
  });
}

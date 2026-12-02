const TURKISH_CHAR_MAP: Record<string, string> = {
  ç: 'c',
  ğ: 'g',
  ı: 'i',
  ö: 'o',
  ş: 's',
  ü: 'u',
};

export function normalizeText(input: string): string {
  if (!input) return '';
  // Handle Turkish uppercase İ/I before lowercasing so İ -> i and I -> ı -> i
  const preLower = input
    .replace(/İ/g, 'i')
    .replace(/I/g, 'ı')
    .toLowerCase();

  return preLower
    .replace(/[’‘`´]/g, "'")
    .replace(/[çğıöşü]/g, (ch) => TURKISH_CHAR_MAP[ch] ?? ch)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[?!.,;:"()[\]{}]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function levenshteinDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const prev = new Array<number>(n + 1);
  const curr = new Array<number>(n + 1);

  for (let j = 0; j <= n; j++) {
    prev[j] = j;
  }

  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(
        curr[j - 1] + 1,
        prev[j] + 1,
        prev[j - 1] + cost
      );
    }
    for (let j = 0; j <= n; j++) {
      prev[j] = curr[j];
    }
  }

  return prev[n];
}

export function levenshteinSimilarity(a: string, b: string): number {
  if (!a && !b) return 1;
  if (!a || !b) return 0;
  if (a === b) return 1;
  const maxLen = Math.max(a.length, b.length);
  if (maxLen === 0) return 1;
  const dist = levenshteinDistance(a, b);
  return Math.max(0, (maxLen - dist) / maxLen);
}

export interface AnswerMatchResult {
  isCorrect: boolean;
  exact: boolean;
  similarity: number;
}

const SIMILARITY_THRESHOLD = 0.8;

export function checkFillBlankAnswer(
  userInput: string,
  correctAnswer: string
): AnswerMatchResult {
  const normUser = normalizeText(userInput);
  const normFullCorrect = normalizeText(correctAnswer);

  // Reject empty or punctuation-only input immediately
  if (!normUser || !normFullCorrect) {
    return { isCorrect: false, exact: false, similarity: 0 };
  }

  // Exact match on full string
  if (normUser === normFullCorrect) {
    return { isCorrect: true, exact: true, similarity: 1 };
  }

  // Split correct answer into comma/semicolon-separated meanings
  const rawCandidates = correctAnswer
    .split(/[,;]/)
    .map((part) => normalizeText(part))
    .filter(Boolean);

  const candidates = rawCandidates.length > 0 ? rawCandidates : [normFullCorrect];

  // Check exact match against any candidate
  for (const candidate of candidates) {
    if (normUser === candidate) {
      return { isCorrect: true, exact: true, similarity: 1 };
    }
  }

  // Compute best similarity against full answer and individual candidates
  let bestSim = levenshteinSimilarity(normUser, normFullCorrect);
  for (const candidate of candidates) {
    const sim = levenshteinSimilarity(normUser, candidate);
    if (sim > bestSim) {
      bestSim = sim;
    }
  }

  if (bestSim >= SIMILARITY_THRESHOLD) {
    return { isCorrect: true, exact: false, similarity: bestSim };
  }

  // Check comma/semicolon-separated multiple user answers (each part must match a candidate)
  if (/[,;]/.test(userInput)) {
    const userParts = userInput
      .split(/[,;]/)
      .map((p) => normalizeText(p))
      .filter(Boolean);
    if (userParts.length > 0) {
      let minPartSim = 1;
      const allPartsMatch = userParts.every((part) => {
        const partBest = Math.max(
          ...candidates.map((c) => levenshteinSimilarity(part, c))
        );
        if (partBest < minPartSim) minPartSim = partBest;
        return partBest >= SIMILARITY_THRESHOLD;
      });
      if (allPartsMatch) {
        return { isCorrect: true, exact: false, similarity: minPartSim };
      }
    }
  }

  // Space-separated single words (e.g. "kabiliyet yetenek" for "kabiliyet, yetenek")
  const userWords = normUser.split(' ').filter(Boolean);
  const singleWordCandidates = candidates.filter((c) => !c.includes(' '));
  if (userWords.length > 1 && singleWordCandidates.length >= userWords.length) {
    let minWordSim = 1;
    const allWordsMatch = userWords.every((word) => {
      const wordBest = Math.max(
        ...singleWordCandidates.map((c) => levenshteinSimilarity(word, c))
      );
      if (wordBest < minWordSim) minWordSim = wordBest;
      return wordBest >= SIMILARITY_THRESHOLD;
    });
    if (allWordsMatch) {
      return { isCorrect: true, exact: false, similarity: minWordSim };
    }
  }

  return { isCorrect: false, exact: false, similarity: bestSim };
}

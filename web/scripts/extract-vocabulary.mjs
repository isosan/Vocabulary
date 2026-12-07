import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import XLSX from 'xlsx';
import { DATA_CORRECTIONS } from './corrections.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const EXCEL_PATH = path.resolve(__dirname, '../../kelimeler.xlsx');
const OUTPUT_PATH = path.resolve(__dirname, '../src/data/vocabulary.json');

const SHEET_CATEGORIES = [
  { sheetIndex: 0, category: 'word' },
  { sheetIndex: 1, category: 'pattern' },
  { sheetIndex: 2, category: 'phrasal_verb' },
];

function cleanCell(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/\u00A0/g, ' ')
    .replace(/[’‘`´]/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeForCompare(str) {
  return str
    .toLocaleLowerCase('tr-TR')
    .replace(/[?!.,;:()[\]{}]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function mergeTurkishMeanings(existing, incoming) {
  const splitMeanings = (str) =>
    str
      .split(/[;,]/)
      .map((s) => normalizeForCompare(s))
      .filter(Boolean);

  const existingTokens = new Set(splitMeanings(existing));
  const incomingClean = incoming.trim();
  const incomingTokens = splitMeanings(incomingClean);

  if (incomingTokens.every((t) => existingTokens.has(t))) {
    return existing;
  }
  return `${existing}; ${incomingClean}`;
}

function applyCorrection(category, en, tr) {
  const lookupKey = `${category}:${en.toLocaleLowerCase('tr-TR')}`;
  const patch = DATA_CORRECTIONS[lookupKey];
  if (!patch) {
    return { en, tr, corrected: false };
  }
  return {
    en: patch.en ?? en,
    tr: patch.tr ?? tr,
    corrected: true,
  };
}

function extractCategory(workbook, sheetIndex, category) {
  const sheetName = workbook.SheetNames[sheetIndex];
  if (!sheetName) {
    throw new Error(`Sheet index ${sheetIndex} (${category}) bulunamadı.`);
  }

  const sheet = workbook.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });

  const deduped = new Map();
  let correctedCount = 0;

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    if (!Array.isArray(row) || row.length < 2) continue;

    const rawEn = cleanCell(row[0]);
    const rawTr = cleanCell(row[1]);

    if (!rawEn || !rawTr) continue;

    // Skip header row (handle Turkish İ combining dot safely)
    const enLower = rawEn.toLocaleLowerCase('tr-TR');
    const trLower = rawTr.toLocaleLowerCase('tr-TR');
    if (
      i === 0 &&
      (enLower === 'ingilizce' || enLower.includes('ingilizce')) &&
      (trLower === 'türkçe' || trLower.includes('türkçe'))
    ) {
      continue;
    }

    const { en, tr, corrected } = applyCorrection(category, rawEn, rawTr);
    if (corrected) correctedCount++;

    const key = en.toLocaleLowerCase('en-US');
    if (deduped.has(key)) {
      const prev = deduped.get(key);
      // If a curated correction explicitly replaced tr, prefer clean version without duplicating
      prev.tr = mergeTurkishMeanings(prev.tr, tr);
    } else {
      deduped.set(key, {
        en,
        tr,
      });
    }
  }

  const items = [];
  let idx = 1;
  for (const entry of deduped.values()) {
    items.push({
      id: `${category}-${idx}`,
      index: idx,
      category,
      en: entry.en,
      tr: entry.tr,
    });
    idx++;
  }

  return { items, correctedCount };
}

function main() {
  if (!fs.existsSync(EXCEL_PATH)) {
    throw new Error(`Excel dosyası bulunamadı: ${EXCEL_PATH}`);
  }

  const workbook = XLSX.readFile(EXCEL_PATH);
  const items = {};
  const counts = {};
  let total = 0;
  let totalCorrected = 0;

  for (const { sheetIndex, category } of SHEET_CATEGORIES) {
    const { items: list, correctedCount } = extractCategory(
      workbook,
      sheetIndex,
      category
    );
    items[category] = list;
    counts[category] = list.length;
    total += list.length;
    totalCorrected += correctedCount;
  }

  counts.total = total;

  const payload = {
    generatedAt: new Date().toISOString(),
    counts,
    items,
  };

  fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
  fs.writeFileSync(OUTPUT_PATH, JSON.stringify(payload, null, 2) + '\n', 'utf8');

  console.log(
    `Vocabulary data synced -> word: ${counts.word}, pattern: ${counts.pattern}, phrasal_verb: ${counts.phrasal_verb}, total: ${counts.total} (applied ${totalCorrected} corrections)`
  );
}

main();

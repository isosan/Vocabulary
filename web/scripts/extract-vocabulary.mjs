import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import XLSX from 'xlsx';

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
    .replace(/\s+/g, ' ')
    .trim();
}

function mergeTurkishMeanings(existing, incoming) {
  const splitMeanings = (str) =>
    str
      .split(/[;,]/)
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);

  const existingTokens = new Set(splitMeanings(existing));
  const incomingClean = incoming.trim();
  const incomingTokens = splitMeanings(incomingClean);

  if (incomingTokens.every((t) => existingTokens.has(t))) {
    return existing;
  }
  return `${existing}; ${incomingClean}`;
}

function extractCategory(workbook, sheetIndex, category) {
  const sheetName = workbook.SheetNames[sheetIndex];
  if (!sheetName) {
    throw new Error(`Sheet index ${sheetIndex} (${category}) bulunamadı.`);
  }

  const sheet = workbook.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });

  const deduped = new Map();

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    if (!Array.isArray(row) || row.length < 2) continue;

    const en = cleanCell(row[0]);
    const tr = cleanCell(row[1]);

    if (!en || !tr) continue;

    // Skip header row (handle Turkish İ combining dot safely)
    const enLower = en.toLocaleLowerCase('tr-TR');
    const trLower = tr.toLocaleLowerCase('tr-TR');
    if (
      i === 0 &&
      (enLower === 'ingilizce' || enLower.includes('ingilizce')) &&
      (trLower === 'türkçe' || trLower.includes('türkçe'))
    ) {
      continue;
    }

    const key = en.toLowerCase();
    if (deduped.has(key)) {
      const prev = deduped.get(key);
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

  return items;
}

function main() {
  if (!fs.existsSync(EXCEL_PATH)) {
    throw new Error(`Excel dosyası bulunamadı: ${EXCEL_PATH}`);
  }

  const workbook = XLSX.readFile(EXCEL_PATH);
  const items = {};
  const counts = {};
  let total = 0;

  for (const { sheetIndex, category } of SHEET_CATEGORIES) {
    const list = extractCategory(workbook, sheetIndex, category);
    items[category] = list;
    counts[category] = list.length;
    total += list.length;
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
    `Vocabulary data synced -> word: ${counts.word}, pattern: ${counts.pattern}, phrasal_verb: ${counts.phrasal_verb}, total: ${counts.total}`
  );
}

main();

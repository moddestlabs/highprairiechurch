import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const OUT_ROOT = path.join(ROOT_DIR, 'public/data/bible');

const TRANSLATIONS = [
  { id: 'BSB', apiId: 'BSB', name: 'Berean Standard Bible' },
  { id: 'WEB', apiId: 'ENGWEBP', name: 'World English Bible' },
  { id: 'KJV', apiId: 'eng_kjv', name: 'King James Version' },
];

const CONCURRENCY = 20;

function extractVerseText(contentArray) {
  const parts = [];
  for (const item of contentArray || []) {
    if (typeof item === 'string') {
      parts.push(item);
    } else if (item && typeof item === 'object') {
      if (typeof item.text === 'string') {
        parts.push(item.text);
      } else if (item.lineBreak) {
        parts.push(' ');
      }
    }
  }
  return parts
    .join(' ')
    .replace(/\s+([,.;:?!'"”’)\]])/g, '$1')
    .replace(/([(“‘\[])\s+/g, '$1')
    .replace(/\s+—\s*/g, '—')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

async function fetchJsonWithRetry(url, retries = 3) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
      return await res.json();
    } catch (err) {
      if (attempt === retries) throw err;
      await new Promise((r) => setTimeout(r, 350 * attempt));
    }
  }
}

async function runPool(items, worker, concurrency = CONCURRENCY) {
  const results = new Array(items.length);
  let nextIdx = 0;
  async function runner() {
    while (true) {
      const idx = nextIdx++;
      if (idx >= items.length) break;
      results[idx] = await worker(items[idx], idx);
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, runner));
  return results;
}

async function buildTranslation(tr) {
  const trDir = path.join(OUT_ROOT, tr.id);
  fs.mkdirSync(trDir, { recursive: true });

  console.log(`\n[${tr.id}] Fetching book catalog (${tr.name})...`);
  const booksData = await fetchJsonWithRetry(`https://bible.helloao.org/api/${tr.apiId}/books.json`);
  const books = booksData.books || [];
  let builtCount = 0;
  let skippedCount = 0;

  for (const book of books) {
    const outPath = path.join(trDir, `${book.id}.json`);
    if (fs.existsSync(outPath)) {
      skippedCount++;
      continue;
    }

    const chapterNums = Array.from({ length: book.numberOfChapters }, (_, i) => i + 1);
    const chapters = {};

    await runPool(chapterNums, async (chNum) => {
      const url = `https://bible.helloao.org/api/${tr.apiId}/${book.id}/${chNum}.json`;
      const data = await fetchJsonWithRetry(url);
      const verses = [];
      for (const node of data?.chapter?.content || []) {
        if (node.type !== 'verse') continue;
        const text = extractVerseText(node.content);
        if (text) verses.push([Number(node.number), text]);
      }
      chapters[String(chNum)] = verses;
    });

    fs.writeFileSync(outPath, JSON.stringify({ b: book.id, n: book.commonName || book.name, c: chapters }));
    builtCount++;
    if (builtCount % 10 === 0 || builtCount + skippedCount === books.length) {
      console.log(`[${tr.id}] Progress: ${builtCount + skippedCount}/${books.length} books`);
    }
  }

  console.log(`[${tr.id}] Done (built ${builtCount}, cached ${skippedCount}).`);
}

async function main() {
  const start = Date.now();
  for (const tr of TRANSLATIONS) {
    await buildTranslation(tr);
  }
  const elapsed = ((Date.now() - start) / 1000).toFixed(1);
  console.log(`\nAll Bible data ready in ${elapsed}s.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DEFAULT_OUT = path.join(ROOT_DIR, 'src/data/reading-plan.json');
const DEFAULT_MODEL = 'gemini-flash-latest';

const TRANSLATIONS = [
  { id: 'BSB', apiId: 'BSB', short: 'BSB', name: 'Berean Standard Bible' },
  { id: 'WEB', apiId: 'ENGWEBP', short: 'WEB', name: 'World English Bible' },
  { id: 'KJV', apiId: 'eng_kjv', short: 'KJV', name: 'King James Version' },
];

const SINGLE_CHAPTER_BOOKS = new Set(['OBA', 'PHM', '2JN', '3JN', 'JUD']);

const BOOK_MAP = new Map([
  // Old Testament
  ['genesis', 'GEN'], ['gen', 'GEN'], ['ge', 'GEN'], ['gn', 'GEN'],
  ['exodus', 'EXO'], ['exod', 'EXO'], ['exo', 'EXO'], ['ex', 'EXO'],
  ['leviticus', 'LEV'], ['lev', 'LEV'], ['le', 'LEV'], ['lv', 'LEV'],
  ['numbers', 'NUM'], ['num', 'NUM'], ['nu', 'NUM'], ['nm', 'NUM'], ['nb', 'NUM'],
  ['deuteronomy', 'DEU'], ['deut', 'DEU'], ['deu', 'DEU'], ['dt', 'DEU'],
  ['joshua', 'JOS'], ['josh', 'JOS'], ['jos', 'JOS'], ['jsh', 'JOS'],
  ['judges', 'JDG'], ['judg', 'JDG'], ['jdg', 'JDG'], ['jg', 'JDG'], ['jdgs', 'JDG'],
  ['ruth', 'RUT'], ['rut', 'RUT'], ['rth', 'RUT'], ['ru', 'RUT'],
  ['1 samuel', '1SA'], ['1samuel', '1SA'], ['1 sam', '1SA'], ['1sam', '1SA'], ['1sa', '1SA'], ['1 sa', '1SA'], ['i samuel', '1SA'], ['i sam', '1SA'],
  ['2 samuel', '2SA'], ['2samuel', '2SA'], ['2 sam', '2SA'], ['2sam', '2SA'], ['2sa', '2SA'], ['2 sa', '2SA'], ['ii samuel', '2SA'], ['ii sam', '2SA'],
  ['1 kings', '1KI'], ['1kings', '1KI'], ['1 kgs', '1KI'], ['1kgs', '1KI'], ['1 ki', '1KI'], ['1ki', '1KI'], ['i kings', '1KI'], ['i kgs', '1KI'],
  ['2 kings', '2KI'], ['2kings', '2KI'], ['2 kgs', '2KI'], ['2kgs', '2KI'], ['2 ki', '2KI'], ['2ki', '2KI'], ['ii kings', '2KI'], ['ii kgs', '2KI'],
  ['1 chronicles', '1CH'], ['1chronicles', '1CH'], ['1 chron', '1CH'], ['1chron', '1CH'], ['1 chr', '1CH'], ['1chr', '1CH'], ['1ch', '1CH'], ['i chronicles', '1CH'],
  ['2 chronicles', '2CH'], ['2chronicles', '2CH'], ['2 chron', '2CH'], ['2chron', '2CH'], ['2 chr', '2CH'], ['2chr', '2CH'], ['2ch', '2CH'], ['ii chronicles', '2CH'],
  ['ezra', 'EZR'], ['ezr', 'EZR'],
  ['nehemiah', 'NEH'], ['neh', 'NEH'], ['ne', 'NEH'],
  ['esther', 'EST'], ['esth', 'EST'], ['est', 'EST'], ['es', 'EST'],
  ['job', 'JOB'], ['jb', 'JOB'],
  ['psalms', 'PSA'], ['psalm', 'PSA'], ['psa', 'PSA'], ['ps', 'PSA'], ['pss', 'PSA'],
  ['proverbs', 'PRO'], ['prov', 'PRO'], ['pro', 'PRO'], ['prv', 'PRO'], ['pr', 'PRO'],
  ['ecclesiastes', 'ECC'], ['eccl', 'ECC'], ['ecc', 'ECC'], ['ec', 'ECC'], ['qoh', 'ECC'],
  ['song of solomon', 'SNG'], ['song of songs', 'SNG'], ['song', 'SNG'], ['sos', 'SNG'], ['sng', 'SNG'], ['cant', 'SNG'], ['canticles', 'SNG'],
  ['isaiah', 'ISA'], ['isa', 'ISA'], ['is', 'ISA'],
  ['jeremiah', 'JER'], ['jer', 'JER'], ['je', 'JER'], ['jr', 'JER'],
  ['lamentations', 'LAM'], ['lam', 'LAM'], ['la', 'LAM'],
  ['ezekiel', 'EZK'], ['ezek', 'EZK'], ['eze', 'EZK'], ['ezk', 'EZK'],
  ['daniel', 'DAN'], ['dan', 'DAN'], ['da', 'DAN'], ['dn', 'DAN'],
  ['hosea', 'HOS'], ['hos', 'HOS'], ['ho', 'HOS'],
  ['joel', 'JOL'], ['joe', 'JOL'], ['jol', 'JOL'], ['jl', 'JOL'],
  ['amos', 'AMO'], ['amo', 'AMO'], ['am', 'AMO'],
  ['obadiah', 'OBA'], ['obad', 'OBA'], ['oba', 'OBA'], ['ob', 'OBA'],
  ['jonah', 'JON'], ['jon', 'JON'], ['jnh', 'JON'],
  ['micah', 'MIC'], ['mic', 'MIC'], ['mc', 'MIC'],
  ['nahum', 'NAM'], ['nah', 'NAM'], ['nam', 'NAM'], ['na', 'NAM'],
  ['habakkuk', 'HAB'], ['hab', 'HAB'], ['hb', 'HAB'],
  ['zephaniah', 'ZEP'], ['zeph', 'ZEP'], ['zep', 'ZEP'], ['zp', 'ZEP'],
  ['haggai', 'HAG'], ['hag', 'HAG'], ['hg', 'HAG'],
  ['zechariah', 'ZEC'], ['zech', 'ZEC'], ['zec', 'ZEC'], ['zc', 'ZEC'],
  ['malachi', 'MAL'], ['mal', 'MAL'], ['ml', 'MAL'],
  // New Testament
  ['matthew', 'MAT'], ['matt', 'MAT'], ['mat', 'MAT'], ['mt', 'MAT'],
  ['mark', 'MRK'], ['mrk', 'MRK'], ['mar', 'MRK'], ['mk', 'MRK'], ['mr', 'MRK'],
  ['luke', 'LUK'], ['luk', 'LUK'], ['lk', 'LUK'],
  ['john', 'JHN'], ['jhn', 'JHN'], ['joh', 'JHN'], ['jn', 'JHN'],
  ['acts', 'ACT'], ['act', 'ACT'], ['ac', 'ACT'],
  ['romans', 'ROM'], ['rom', 'ROM'], ['ro', 'ROM'], ['rm', 'ROM'],
  ['1 corinthians', '1CO'], ['1corinthians', '1CO'], ['1 cor', '1CO'], ['1cor', '1CO'], ['1co', '1CO'], ['i corinthians', '1CO'], ['i cor', '1CO'],
  ['2 corinthians', '2CO'], ['2corinthians', '2CO'], ['2 cor', '2CO'], ['2cor', '2CO'], ['2co', '2CO'], ['ii corinthians', '2CO'], ['ii cor', '2CO'],
  ['galatians', 'GAL'], ['gal', 'GAL'], ['ga', 'GAL'],
  ['ephesians', 'EPH'], ['eph', 'EPH'], ['ep', 'EPH'],
  ['philippians', 'PHP'], ['phil', 'PHP'], ['php', 'PHP'], ['pp', 'PHP'],
  ['colossians', 'COL'], ['col', 'COL'], ['co', 'COL'],
  ['1 thessalonians', '1TH'], ['1thessalonians', '1TH'], ['1 thess', '1TH'], ['1thess', '1TH'], ['1 th', '1TH'], ['1th', '1TH'], ['i thessalonians', '1TH'],
  ['2 thessalonians', '2TH'], ['2thessalonians', '2TH'], ['2 thess', '2TH'], ['2thess', '2TH'], ['2 th', '2TH'], ['2th', '2TH'], ['ii thessalonians', '2TH'],
  ['1 timothy', '1TI'], ['1timothy', '1TI'], ['1 tim', '1TI'], ['1tim', '1TI'], ['1 ti', '1TI'], ['1ti', '1TI'], ['i timothy', '1TI'],
  ['2 timothy', '2TI'], ['2timothy', '2TI'], ['2 tim', '2TI'], ['2tim', '2TI'], ['2 ti', '2TI'], ['2ti', '2TI'], ['ii timothy', '2TI'],
  ['titus', 'TIT'], ['tit', 'TIT'], ['ti', 'TIT'],
  ['philemon', 'PHM'], ['philem', 'PHM'], ['phlm', 'PHM'], ['phm', 'PHM'], ['pm', 'PHM'],
  ['hebrews', 'HEB'], ['heb', 'HEB'], ['he', 'HEB'],
  ['james', 'JAS'], ['jas', 'JAS'], ['jm', 'JAS'], ['jam', 'JAS'],
  ['1 peter', '1PE'], ['1peter', '1PE'], ['1 pet', '1PE'], ['1pet', '1PE'], ['1 pe', '1PE'], ['1pe', '1PE'], ['1pt', '1PE'], ['i peter', '1PE'],
  ['2 peter', '2PE'], ['2peter', '2PE'], ['2 pet', '2PE'], ['2pet', '2PE'], ['2 pe', '2PE'], ['2pe', '2PE'], ['2pt', '2PE'], ['ii peter', '2PE'],
  ['1 john', '1JN'], ['1john', '1JN'], ['1 jn', '1JN'], ['1jn', '1JN'], ['1 joh', '1JN'], ['i john', '1JN'],
  ['2 john', '2JN'], ['2john', '2JN'], ['2 jn', '2JN'], ['2jn', '2JN'], ['2 joh', '2JN'], ['ii john', '2JN'],
  ['3 john', '3JN'], ['3john', '3JN'], ['3 jn', '3JN'], ['3jn', '3JN'], ['3 joh', '3JN'], ['iii john', '3JN'],
  ['jude', 'JUD'], ['jud', 'JUD'], ['jd', 'JUD'],
  ['revelation', 'REV'], ['revelations', 'REV'], ['rev', 'REV'], ['re', 'REV'], ['rv', 'REV'],
]);

const CANONICAL_BOOK_NAMES = {
  GEN: 'Genesis', EXO: 'Exodus', LEV: 'Leviticus', NUM: 'Numbers', DEU: 'Deuteronomy',
  JOS: 'Joshua', JDG: 'Judges', RUT: 'Ruth', '1SA': '1 Samuel', '2SA': '2 Samuel',
  '1KI': '1 Kings', '2KI': '2 Kings', '1CH': '1 Chronicles', '2CH': '2 Chronicles',
  EZR: 'Ezra', NEH: 'Nehemiah', EST: 'Esther', JOB: 'Job', PSA: 'Psalm',
  PRO: 'Proverbs', ECC: 'Ecclesiastes', SNG: 'Song of Solomon', ISA: 'Isaiah',
  JER: 'Jeremiah', LAM: 'Lamentations', EZK: 'Ezekiel', DAN: 'Daniel', HOS: 'Hosea',
  JOL: 'Joel', AMO: 'Amos', OBA: 'Obadiah', JON: 'Jonah', MIC: 'Micah',
  NAM: 'Nahum', HAB: 'Habakkuk', ZEP: 'Zephaniah', HAG: 'Haggai', ZEC: 'Zechariah',
  MAL: 'Malachi', MAT: 'Matthew', MRK: 'Mark', LUK: 'Luke', JHN: 'John',
  ACT: 'Acts', ROM: 'Romans', '1CO': '1 Corinthians', '2CO': '2 Corinthians',
  GAL: 'Galatians', EPH: 'Ephesians', PHP: 'Philippians', COL: 'Colossians',
  '1TH': '1 Thessalonians', '2TH': '2 Thessalonians', '1TI': '1 Timothy',
  '2TI': '2 Timothy', TIT: 'Titus', PHM: 'Philemon', HEB: 'Hebrews', JAS: 'James',
  '1PE': '1 Peter', '2PE': '2 Peter', '1JN': '1 John', '2JN': '2 John',
  '3JN': '3 John', JUD: 'Jude', REV: 'Revelation',
};

function loadDotEnv() {
  const envPath = path.join(ROOT_DIR, '.env');
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf-8').split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

function parseArgs(argv) {
  const args = {
    image: '',
    plan: '',
    week: '',
    out: DEFAULT_OUT,
    model: '',
  };
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token === '--image' || token === '--file') {
      args.image = argv[++i] || '';
    } else if (token === '--plan') {
      args.plan = argv[++i] || '';
    } else if (token === '--week') {
      args.week = argv[++i] || '';
    } else if (token === '--out' || token === '--output') {
      args.out = path.resolve(ROOT_DIR, argv[++i] || DEFAULT_OUT);
    } else if (token === '--model') {
      args.model = argv[++i] || '';
    } else if (!token.startsWith('--') && !args.image && !args.plan) {
      if (token.endsWith('.json')) {
        args.plan = token;
      } else {
        args.image = token;
      }
    }
  }
  return args;
}

function getMimeType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.png') return 'image/png';
  if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg';
  if (ext === '.webp') return 'image/webp';
  if (ext === '.pdf') return 'application/pdf';
  throw new Error(`Unsupported file extension: ${ext}`);
}

const EXTRACT_SCHEMA = {
  type: 'OBJECT',
  properties: {
    weekOf: {
      type: 'STRING',
      description: 'The Sunday date for this week in YYYY-MM-DD format (if visible, else empty string).',
    },
    title: {
      type: 'STRING',
      description: 'Heading of the reading plan section (e.g., "Daily Bible Reading Plan").',
    },
    days: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          day: {
            type: 'STRING',
            description: 'Day of the week (e.g., "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday").',
          },
          date: {
            type: 'STRING',
            description: 'ISO date YYYY-MM-DD for this day if determinable, else empty string.',
          },
          reference: {
            type: 'STRING',
            description: 'Human-readable passage reference(s) for that day (e.g., "Luke 2:1-20" or "Psalm 23; John 10:1-18").',
          },
          passages: {
            type: 'ARRAY',
            items: { type: 'STRING' },
            description: 'Individual Scripture passage references for that day, each with full book name (e.g., ["Luke 2:1-20"]).',
          },
        },
        required: ['day', 'reference', 'passages'],
      },
    },
  },
  required: ['title', 'days'],
};

async function extractPlanFromImage({ apiKey, model, filePath, weekHint }) {
  const absPath = path.resolve(filePath);
  if (!fs.existsSync(absPath)) {
    throw new Error(`Input file not found: ${absPath}`);
  }
  const mimeType = getMimeType(absPath);
  const base64 = fs.readFileSync(absPath).toString('base64');
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

  const prompt = `You are extracting ONLY the Daily Bible Reading Plan from a church bulletin page.

CRITICAL PRIVACY RULE:
- This page may also contain a Prayer List with personal names, health details, or military/service member information.
- COMPLETELY IGNORE the Prayer List. NEVER include any names, prayer requests, or personal information in your output.

TASK:
- Locate ONLY the "Daily Bible Reading" / "Bible Reading Plan" / "Scripture Readings" section.
- Extract each day's reading in chronological order (e.g., Sunday through Saturday, or Monday through Sunday, exactly as listed).
- Expand abbreviated book names into standard English Bible book names (e.g., "1 Cor. 13" -> "1 Corinthians 13", "Ps. 23" -> "Psalm 23").
- Split multiple separate readings on the same day into separate strings in the "passages" array, while keeping "reference" as a clean combined label.
- If a day is a reflection, rest, or catch-up day with no specific Bible verses (e.g., "Reflection", "Catch Up", "Rest"), set "reference" to that label and set "passages" to an empty array [].
${weekHint ? `- Week-of Sunday date hint: ${weekHint}. Use this to compute exact YYYY-MM-DD dates for each day.` : '- If dates are shown, convert them to YYYY-MM-DD format.'}

Return ONLY valid JSON matching the schema.`;

  console.log(`[Reading Plan] Extracting Daily Bible Reading Plan from ${path.basename(absPath)} via ${model}...`);
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    },
    body: JSON.stringify({
      contents: [
        {
          role: 'user',
          parts: [
            { inlineData: { mimeType, data: base64 } },
            { text: prompt },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.1,
        responseMimeType: 'application/json',
        responseSchema: EXTRACT_SCHEMA,
      },
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Gemini API error (${response.status}): ${errText}`);
  }

  const data = await response.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new Error('Gemini returned empty response.');
  }
  return JSON.parse(text);
}

/**
 * Parse a single Bible passage string into an array of chapter/verse ranges:
 * [{ bookCode, bookName, chapter, startVerse, endVerse }]
 */
function parsePassageReference(rawRef) {
  const cleaned = rawRef
    .replace(/[–—]/g, '-')
    .replace(/\s+/g, ' ')
    .trim();

  // Match book name (optional leading 1/2/3 or I/II/III) + rest
  const match = cleaned.match(/^((?:[1-3]|I{1,3})\s*[A-Za-z.]+|[A-Za-z.]+(?:\s+of\s+[A-Za-z.]+)?)\s*(.*)$/i);
  if (!match) {
    throw new Error(`Could not parse Bible reference: "${rawRef}"`);
  }

  const rawBook = match[1].replace(/\./g, '').replace(/\s+/g, ' ').trim().toLowerCase();
  const bookCode = BOOK_MAP.get(rawBook);
  if (!bookCode) {
    throw new Error(`Unknown Bible book "${match[1]}" in reference "${rawRef}"`);
  }
  const bookName = CANONICAL_BOOK_NAMES[bookCode];
  const rest = match[2].trim();

  // Whole single-chapter book (e.g., "Jude" or "Philemon")
  if (!rest) {
    if (SINGLE_CHAPTER_BOOKS.has(bookCode)) {
      return [{ bookCode, bookName, chapter: 1, startVerse: null, endVerse: null }];
    }
    throw new Error(`Missing chapter in reference "${rawRef}"`);
  }

  const segments = [];
  // Handle comma-separated sub-ranges within the same book (e.g., "1:1-10, 15-20" or "1, 2")
  const parts = rest.split(',').map((s) => s.trim()).filter(Boolean);
  let lastChapter = SINGLE_CHAPTER_BOOKS.has(bookCode) ? 1 : null;

  for (const part of parts) {
    // Case 1: Cross-chapter range with verses: "1:26-2:20"
    let m = part.match(/^(\d+):(\d+)\s*-\s*(\d+):(\d+)$/);
    if (m) {
      const c1 = Number(m[1]), v1 = Number(m[2]), c2 = Number(m[3]), v2 = Number(m[4]);
      for (let c = c1; c <= c2; c++) {
        segments.push({
          bookCode,
          bookName,
          chapter: c,
          startVerse: c === c1 ? v1 : 1,
          endVerse: c === c2 ? v2 : null,
        });
      }
      lastChapter = c2;
      continue;
    }

    // Case 2: Same-chapter verse range: "2:1-20"
    m = part.match(/^(\d+):(\d+)\s*-\s*(\d+)$/);
    if (m) {
      const c = Number(m[1]), v1 = Number(m[2]), v2 = Number(m[3]);
      segments.push({ bookCode, bookName, chapter: c, startVerse: v1, endVerse: v2 });
      lastChapter = c;
      continue;
    }

    // Case 3: Single verse: "5:2"
    m = part.match(/^(\d+):(\d+)$/);
    if (m) {
      const c = Number(m[1]), v = Number(m[2]);
      segments.push({ bookCode, bookName, chapter: c, startVerse: v, endVerse: v });
      lastChapter = c;
      continue;
    }

    // Case 4: Chapter range (or verse range for single-chapter book or continuation): "1-3"
    m = part.match(/^(\d+)\s*-\s*(\d+)$/);
    if (m) {
      const a = Number(m[1]), b = Number(m[2]);
      if (SINGLE_CHAPTER_BOOKS.has(bookCode) && parts.length === 1) {
        segments.push({ bookCode, bookName, chapter: 1, startVerse: a, endVerse: b });
        lastChapter = 1;
      } else if (lastChapter !== null && parts.length > 1 && rest.includes(':')) {
        // Continuation verse range like "Luke 1:1-10, 26-38"
        segments.push({ bookCode, bookName, chapter: lastChapter, startVerse: a, endVerse: b });
      } else {
        for (let c = a; c <= b; c++) {
          segments.push({ bookCode, bookName, chapter: c, startVerse: null, endVerse: null });
        }
        lastChapter = b;
      }
      continue;
    }

    // Case 5: Single number (chapter, or single verse continuation)
    m = part.match(/^(\d+)$/);
    if (m) {
      const n = Number(m[1]);
      if (SINGLE_CHAPTER_BOOKS.has(bookCode)) {
        segments.push({ bookCode, bookName, chapter: 1, startVerse: n, endVerse: n });
        lastChapter = 1;
      } else if (lastChapter !== null && parts.length > 1 && rest.includes(':')) {
        segments.push({ bookCode, bookName, chapter: lastChapter, startVerse: n, endVerse: n });
      } else {
        segments.push({ bookCode, bookName, chapter: n, startVerse: null, endVerse: null });
        lastChapter = n;
      }
      continue;
    }

    throw new Error(`Could not parse chapter/verse segment "${part}" in "${rawRef}"`);
  }

  return segments;
}

const chapterCache = new Map();

async function fetchChapter(apiId, bookCode, chapter) {
  const key = `${apiId}:${bookCode}:${chapter}`;
  if (chapterCache.has(key)) return chapterCache.get(key);

  const url = `https://bible.helloao.org/api/${encodeURIComponent(apiId)}/${encodeURIComponent(bookCode)}/${chapter}.json`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to fetch ${url} (${res.status})`);
  }
  const data = await res.json();
  chapterCache.set(key, data);
  return data;
}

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

function sliceChapterVerses(chapterData, startVerse, endVerse) {
  const verses = [];
  for (const node of chapterData?.chapter?.content || []) {
    if (node.type !== 'verse') continue;
    const num = Number(node.number);
    if (startVerse !== null && num < startVerse) continue;
    if (endVerse !== null && num > endVerse) continue;
    const text = extractVerseText(node.content);
    if (text) {
      verses.push({ n: num, t: text });
    }
  }
  return verses;
}

function formatWeekSubtitle(isoDate) {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return '';
  const d = new Date(`${isoDate}T12:00:00Z`);
  return `Week of ${d.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  })}`;
}

async function bundleReadingPlan(rawPlan, weekOverride) {
  const weekOf = weekOverride || rawPlan.weekOf || '';
  const daysOut = [];

  for (const dayEntry of rawPlan.days || []) {
    const passageRefs = Array.isArray(dayEntry.passages)
      ? dayEntry.passages.map((s) => String(s || '').trim()).filter(Boolean)
      : String(dayEntry.reference || '')
          .split(';')
          .map((s) => s.trim())
          .filter(Boolean);

    const bundledPassages = [];

    for (const ref of passageRefs) {
      let segments;
      try {
        segments = parsePassageReference(ref);
      } catch (err) {
        if (/^(reflection|rest|catch[- ]?up|review|off|none|sabbath|meditation)/i.test(ref)) {
          console.log(`[Reading Plan] Treating "${ref}" (${dayEntry.day}) as a non-passage reflection day.`);
          continue;
        }
        throw err;
      }
      const translationsObj = {};

      for (const tr of TRANSLATIONS) {
        const sections = [];
        for (const seg of segments) {
          const chapterData = await fetchChapter(tr.apiId, seg.bookCode, seg.chapter);
          const verses = sliceChapterVerses(chapterData, seg.startVerse, seg.endVerse);
          const label = SINGLE_CHAPTER_BOOKS.has(seg.bookCode)
            ? seg.bookName
            : `${seg.bookName} ${seg.chapter}`;
          sections.push({
            heading: label,
            verses,
          });
        }
        translationsObj[tr.id] = sections;
      }

      bundledPassages.push({
        reference: ref,
        bibleGatewayUrl: `https://www.biblegateway.com/passage/?search=${encodeURIComponent(ref)}&version=ESV`,
        translations: translationsObj,
      });
    }

    daysOut.push({
      day: dayEntry.day,
      date: dayEntry.date || '',
      reference: dayEntry.reference || passageRefs.join('; '),
      passages: bundledPassages,
    });
  }

  return {
    weekOf,
    title: rawPlan.title || 'Daily Bible Reading Plan',
    subtitle: formatWeekSubtitle(weekOf),
    updatedAt: new Date().toISOString(),
    defaultTranslation: 'BSB',
    translations: TRANSLATIONS.map(({ id, short, name }) => ({ id, short, name })),
    days: daysOut,
  };
}

async function main() {
  loadDotEnv();
  const args = parseArgs(process.argv.slice(2));

  if (!args.image && !args.plan) {
    console.error('Usage:');
    console.error('  node scripts/update-reading-plan.mjs --image <bulletin-page.png|pdf> [--week YYYY-MM-DD]');
    console.error('  node scripts/update-reading-plan.mjs --plan <plan.json> [--week YYYY-MM-DD]');
    process.exit(1);
  }

  let rawPlan;
  if (args.plan) {
    const planPath = path.resolve(args.plan);
    rawPlan = JSON.parse(fs.readFileSync(planPath, 'utf-8'));
  } else {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.error('[Error] GEMINI_API_KEY is required when extracting from an image or PDF.');
      process.exit(1);
    }
    const model = args.model || process.env.GEMINI_MODEL || DEFAULT_MODEL;
    rawPlan = await extractPlanFromImage({
      apiKey,
      model,
      filePath: args.image,
      weekHint: args.week,
    });
  }

  console.log(`[Reading Plan] Fetching BSB, WEB, and KJV Scripture text for ${rawPlan.days?.length || 0} day(s)...`);
  const bundled = await bundleReadingPlan(rawPlan, args.week);

  fs.mkdirSync(path.dirname(args.out), { recursive: true });
  fs.writeFileSync(args.out, JSON.stringify(bundled, null, 2) + '\n', 'utf-8');

  const totalVerses = bundled.days.reduce(
    (sum, d) => sum + d.passages.reduce((s2, p) => s2 + (p.translations.BSB || []).reduce((s3, sec) => s3 + sec.verses.length, 0), 0),
    0
  );
  console.log(`[Reading Plan] Saved ${path.relative(ROOT_DIR, args.out)} (${bundled.days.length} days, ${totalVerses} verses × ${TRANSLATIONS.length} translations).`);
}

main().catch((err) => {
  console.error('[Reading Plan] Failed:', err.message || err);
  process.exit(1);
});

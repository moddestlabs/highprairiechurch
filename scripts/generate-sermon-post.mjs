import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_FILE = path.join(ROOT_DIR, 'src/data/latest-video.json');
const SERMONS_DIR = path.join(ROOT_DIR, 'src/content/sermons');
const IMAGES_DIR = path.join(ROOT_DIR, 'public/images');

const DEFAULT_MODEL = 'gemini-flash-latest';

const PASTOR_REFERENCES = [
  {
    name: 'Pastor Vernon Welkner',
    role: 'Emeritus Pastor (also called Pastor Vern Welkner)',
    imageFile: 'Pastor_Vern.jpg',
  },
  {
    name: 'Pastor Jerry Mallonee',
    role: 'Junior / Youth Pastor',
    imageFile: 'Staff-pastor-jerry.jpg',
  },
  {
    name: 'Pastor Bobby Magee',
    role: 'Senior / Head Pastor',
    imageFile: 'Pastor_Bobby_Magee.jpg',
  },
];

function loadPastorReferenceParts() {
  const parts = [];
  for (const pastor of PASTOR_REFERENCES) {
    const imgPath = path.join(IMAGES_DIR, pastor.imageFile);
    if (!fs.existsSync(imgPath)) continue;
    const base64 = fs.readFileSync(imgPath).toString('base64');
    parts.push({
      text: `Reference photo of ${pastor.name} (${pastor.role}):`,
    });
    parts.push({
      inlineData: {
        mimeType: 'image/jpeg',
        data: base64,
      },
    });
  }
  return parts;
}

/**
 * Load key=value pairs from .env if present (without overriding existing env vars).
 */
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

/**
 * Extract an 11-character YouTube video ID from either a raw ID or a YouTube URL.
 */
function extractVideoId(input) {
  if (!input) return '';
  const trimmed = input.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;

  try {
    const url = new URL(trimmed);
    if (url.hostname === 'youtu.be') {
      return url.pathname.replace(/^\//, '').slice(0, 11);
    }
    const v = url.searchParams.get('v');
    if (v) return v.slice(0, 11);
    const liveMatch = url.pathname.match(/\/(?:live|embed|shorts)\/([a-zA-Z0-9_-]{11})/);
    if (liveMatch) return liveMatch[1];
  } catch {
    // Fall through
  }
  throw new Error(`Could not parse a valid YouTube video ID from: ${input}`);
}

function parseArgs(argv) {
  const args = {
    videoId: '',
    date: '',
    output: '',
    metaOutput: '',
    model: '',
    force: false,
    allowPending: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token === '--video-id' || token === '--video') {
      args.videoId = argv[++i] || '';
    } else if (token === '--date') {
      args.date = argv[++i] || '';
    } else if (token === '--output') {
      args.output = argv[++i] || '';
    } else if (token === '--meta-output') {
      args.metaOutput = argv[++i] || '';
    } else if (token === '--model') {
      args.model = argv[++i] || '';
    } else if (token === '--force') {
      args.force = true;
    } else if (token === '--allow-pending') {
      args.allowPending = true;
    } else if (!token.startsWith('--') && !args.videoId) {
      args.videoId = token;
    }
  }
  return args;
}

function getOrdinalSuffix(day) {
  if (day >= 11 && day <= 13) return 'th';
  switch (day % 10) {
    case 1: return 'st';
    case 2: return 'nd';
    case 3: return 'rd';
    default: return 'th';
  }
}

function formatSermonDateParts(isoDate) {
  const match = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) {
    throw new Error(`Invalid date format (expected YYYY-MM-DD): ${isoDate}`);
  }
  const year = Number(match[1]);
  const monthIdx = Number(match[2]) - 1;
  const day = Number(match[3]);

  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
  const monthName = months[monthIdx];
  const ordinal = `${day}${getOrdinalSuffix(day)}`;

  return {
    isoDate,
    year,
    monthName,
    day,
    ordinal,
    postTitle: `${monthName} ${ordinal} Sermon`,
    slug: `${monthName.toLowerCase()}-${ordinal}-sermon`,
    longDate: `${monthName} ${ordinal}, ${year}`,
  };
}

function escapeYaml(str) {
  return String(str || '').replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

function buildPrompt(dateHint) {
  return `You are transcribing and formatting a Sunday morning church service from High Prairie Church (Leavenworth, KS) into a written sermon post for the church website.

STEP 1 — DELINEATE THE SERVICE:
Listen carefully to the entire YouTube video and identify the boundaries of three sections:
1. Service Opening: welcome, announcements, opening prayer, hymns/worship music, scripture reading, offertory, special music.
2. Sermon: the main preached message, starting when the pastor begins introducing the message/illustration/scripture text and ending after the sermon's closing invitation/prayer.
3. Service Closing: closing hymn, benediction, announcements/dismissal after the sermon.

STEP 2 — EXTRACT & FORMAT ONLY THE SERMON:
Completely exclude the Service Opening and Service Closing from the sermon text.
Transform the spoken Sermon into a thorough, faithful, readable written sermon in the exact style of High Prairie Church's existing sermon archive:
- Do NOT summarize or abridge the sermon—preserve the full substance, illustrations, Scripture quotations, theological points, and closing invitation that the pastor preached.
- Clean up spoken disfluencies (filler words like "um"/"uh", false starts, mic checks, or repeated phrases) into smooth, natural written prose.
- Structure the bodyMarkdown using this exact layout:
  1. Line 1: The sermon message title in ALL CAPS (e.g., \`THE MESSAGE AND THE MESSENGER\`)
  2. Blank line, then the primary Scripture reference (e.g., \`John 1:4-13\`)
  3. Blank line, then \`Sunday Morning, <Month> <Day><st/nd/rd/th>, <Year>\`
  4. Blank line, then \`Supporting Texts: ...\` (if additional Scripture passages were cited during the sermon)
  5. Blank line, then the opening illustration / introduction paragraphs
  6. Major sermon sections using ALL-CAPS headings followed by the section's Scripture reference when applicable (e.g., \`THE LIFE AND THE LIGHT. John 1:4-5\`)
  7. Sub-points as paragraphs starting with a clear descriptive lead-in phrase followed by a period, matching standard sermon manuscript style
  8. Closing invitation / application paragraph(s)
  9. Final line: \`Transcribed from Sunday Service — <Preacher Name>\`
- Use accurate Bible book names, chapter/verse references, and clean punctuation.
- Identify the preacher who delivers the sermon (not the person leading worship or announcements) by comparing the speaker at the pulpit against the reference photos provided above AND listening for spoken introductions:
  - "Pastor Vernon Welkner" (Emeritus Pastor Vern Welkner)
  - "Pastor Jerry Mallonee" (Junior / Youth Pastor)
  - "Pastor Bobby Magee" (Senior / Head Pastor)
  - If a guest speaker who does not match any of the three reference photos preaches, use their full name as introduced in the service.
${dateHint ? `- Date hint from video metadata: ${dateHint} (use this unless the speaker explicitly states a different Sunday date).` : '- Determine the Sunday date from the video if mentioned; otherwise leave sermonDate empty.'}

Return ONLY valid JSON matching the requested schema.`;
}

const RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    sermonDate: {
      type: 'STRING',
      description: 'The Sunday date of the sermon in YYYY-MM-DD format.',
    },
    sermonTitle: {
      type: 'STRING',
      description: 'The title of the sermon message (e.g., "The Message and the Messenger").',
    },
    preacher: {
      type: 'STRING',
      description: 'Name of the preacher (default "Pastor Vernon Welkner").',
    },
    primaryScripture: {
      type: 'STRING',
      description: 'Primary Scripture passage for the sermon (e.g., "John 1:4-13").',
    },
    supportingScriptures: {
      type: 'STRING',
      description: 'Semicolon-separated list of supporting Scripture references cited in the sermon.',
    },
    sections: {
      type: 'OBJECT',
      properties: {
        openingStart: { type: 'STRING', description: 'MM:SS or HH:MM:SS timestamp where service opening begins' },
        sermonStart: { type: 'STRING', description: 'MM:SS or HH:MM:SS timestamp where the sermon begins' },
        sermonEnd: { type: 'STRING', description: 'MM:SS or HH:MM:SS timestamp where the sermon ends' },
        closingEnd: { type: 'STRING', description: 'MM:SS or HH:MM:SS timestamp where the service closing ends' },
      },
      required: ['openingStart', 'sermonStart', 'sermonEnd', 'closingEnd'],
    },
    bodyMarkdown: {
      type: 'STRING',
      description: 'The full, cleaned-up written sermon body in Markdown (no YAML frontmatter).',
    },
  },
  required: [
    'sermonDate',
    'sermonTitle',
    'preacher',
    'primaryScripture',
    'sections',
    'bodyMarkdown',
  ],
};

const MAX_GEMINI_ATTEMPTS = 3;
const BASE_RETRY_DELAY_MS = 15_000;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isRetryableStatus(status) {
  return status === 408 || status === 429 || status >= 500;
}

async function callGemini({ apiKey, model, videoId, dateHint }) {
  const youtubeUrl = `https://www.youtube.com/watch?v=${videoId}`;
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

  const referenceParts = loadPastorReferenceParts();
  console.log(
    `[Gemini] Analyzing YouTube video ${youtubeUrl} with model ${model} (${referenceParts.length / 2} pastor reference photos attached)...`
  );

  const payload = {
    contents: [
      {
        role: 'user',
        parts: [
          ...referenceParts,
          {
            fileData: {
              fileUri: youtubeUrl,
            },
            videoMetadata: {
              fps: 0.1,
            },
          },
          {
            text: buildPrompt(dateHint),
          },
        ],
      },
    ],
    generationConfig: {
      mediaResolution: 'MEDIA_RESOLUTION_LOW',
      temperature: 0.2,
      responseMimeType: 'application/json',
      responseSchema: RESPONSE_SCHEMA,
    },
  };

  let lastError;
  for (let attempt = 1; attempt <= MAX_GEMINI_ATTEMPTS; attempt++) {
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errText = await response.text();
        const err = new Error(`Gemini API error (${response.status}): ${errText}`);
        if (isRetryableStatus(response.status) && attempt < MAX_GEMINI_ATTEMPTS) {
          const delayMs = BASE_RETRY_DELAY_MS * attempt;
          console.warn(
            `[Gemini] Attempt ${attempt}/${MAX_GEMINI_ATTEMPTS} failed (${response.status}). Retrying in ${delayMs / 1000}s...`
          );
          lastError = err;
          await sleep(delayMs);
          continue;
        }
        throw err;
      }

      const data = await response.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) {
        throw new Error(`Gemini returned no text content. Full response: ${JSON.stringify(data).slice(0, 500)}`);
      }

      const usage = data.usageMetadata;
      if (usage) {
        console.log(
          `[Gemini] Token usage — prompt: ${usage.promptTokenCount ?? '?'}, output: ${usage.candidatesTokenCount ?? '?'}, total: ${usage.totalTokenCount ?? '?'}`
        );
      }

      return JSON.parse(text);
    } catch (err) {
      lastError = err;
      const isNonRetryableApiError =
        err.message && /^Gemini API error \((4\d\d)\)/.test(err.message) && !/Gemini API error \((408|429)\)/.test(err.message);
      if (isNonRetryableApiError || attempt >= MAX_GEMINI_ATTEMPTS) {
        throw err;
      }
      const delayMs = BASE_RETRY_DELAY_MS * attempt;
      console.warn(
        `[Gemini] Attempt ${attempt}/${MAX_GEMINI_ATTEMPTS} failed (${err.message}). Retrying in ${delayMs / 1000}s...`
      );
      await sleep(delayMs);
    }
  }

  throw lastError;
}

function isYouTubeStillProcessingError(err) {
  const msg = String(err?.message || '');
  return (
    msg.includes('no supported video format is available') ||
    /Gemini API error \(400\).*YouTube video cannot be processed/s.test(msg)
  );
}

function toChurchLocalDate(isoTimestamp) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago' }).format(new Date(isoTimestamp));
}

function resolveSermonOutputPath(dateParts) {
  const defaultPath = path.join(SERMONS_DIR, `${dateParts.slug}.md`);
  if (!fs.existsSync(defaultPath)) {
    return { outputPath: defaultPath, alreadyExistsForSameDate: false };
  }
  const existingContent = fs.readFileSync(defaultPath, 'utf-8');
  const existingDateMatch = existingContent.match(/^date:\s*(\d{4}-\d{2}-\d{2})/m);
  if (existingDateMatch && existingDateMatch[1] === dateParts.isoDate) {
    return { outputPath: defaultPath, alreadyExistsForSameDate: true };
  }
  // Different year shares the same month/day — disambiguate with year
  const yearSlugPath = path.join(
    SERMONS_DIR,
    `${dateParts.monthName.toLowerCase()}-${dateParts.ordinal}-${dateParts.year}-sermon.md`
  );
  if (fs.existsSync(yearSlugPath)) {
    const yearContent = fs.readFileSync(yearSlugPath, 'utf-8');
    const yearDateMatch = yearContent.match(/^date:\s*(\d{4}-\d{2}-\d{2})/m);
    if (yearDateMatch && yearDateMatch[1] === dateParts.isoDate) {
      return { outputPath: yearSlugPath, alreadyExistsForSameDate: true };
    }
  }
  return { outputPath: yearSlugPath, alreadyExistsForSameDate: false };
}

async function main() {
  loadDotEnv();

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error('[Error] GEMINI_API_KEY environment variable is not set.');
    process.exit(1);
  }

  const args = parseArgs(process.argv.slice(2));
  const model = args.model || process.env.GEMINI_MODEL || DEFAULT_MODEL;

  let videoId = args.videoId ? extractVideoId(args.videoId) : '';
  let dateHint = args.date;

  if (!videoId) {
    if (!fs.existsSync(DATA_FILE)) {
      throw new Error(`No --video-id provided and ${DATA_FILE} does not exist.`);
    }
    const latest = JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8'));
    videoId = extractVideoId(latest.videoId);
    if (!dateHint && latest.publishedAt) {
      dateHint = toChurchLocalDate(latest.publishedAt);
    }
  }

  // If a date was already supplied and we're writing to the standard sermons folder,
  // skip early before spending API tokens if that exact sermon date already exists.
  if (dateHint && !args.output && !args.force) {
    const preliminary = formatSermonDateParts(dateHint);
    const { outputPath, alreadyExistsForSameDate } = resolveSermonOutputPath(preliminary);
    if (alreadyExistsForSameDate) {
      console.log(`[Sermon] ${outputPath} already exists for ${dateHint}. Use --force to overwrite or --output for a test file.`);
      return;
    }
  }

  let result;
  try {
    result = await callGemini({ apiKey, model, videoId, dateHint });
  } catch (err) {
    if (args.allowPending && isYouTubeStillProcessingError(err)) {
      console.log(
        `[Sermon] YouTube livestream replay (${videoId}) is still being transcoded into standard VOD formats by YouTube. Skipping for now; the next scheduled run will retry automatically.`
      );
      return;
    }
    throw err;
  }

  const resolvedDate = args.date || result.sermonDate || dateHint || toChurchLocalDate(new Date().toISOString());
  const dateParts = formatSermonDateParts(resolvedDate);
  const preacher = (result.preacher || 'Pastor Vernon Welkner').trim();
  const scripture = (result.primaryScripture || '').trim();
  const youtubeUrl = `https://www.youtube.com/watch?v=${videoId}`;

  let outputPath;
  if (args.output) {
    outputPath = path.resolve(ROOT_DIR, args.output);
  } else {
    const resolved = resolveSermonOutputPath(dateParts);
    if (resolved.alreadyExistsForSameDate && !args.force) {
      console.log(`[Sermon] Target file ${resolved.outputPath} already exists for ${resolvedDate}. Skipping write.`);
      return;
    }
    outputPath = resolved.outputPath;
  }

  const frontmatter = [
    '---',
    `title: "${escapeYaml(dateParts.postTitle)}"`,
    `date: ${dateParts.isoDate}`,
    `scripture: "${escapeYaml(scripture)}"`,
    `preacher: "${escapeYaml(preacher)}"`,
    `youtube: "${youtubeUrl}"`,
    '---',
    '',
    '',
  ].join('\n');

  const normalizedBody = result.bodyMarkdown.trim().replace(/^#+\s+/, '');
  const markdown = `${frontmatter}${normalizedBody}\n`;

  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, markdown, 'utf-8');

  const meta = {
    videoId,
    youtubeUrl,
    model,
    outputPath: path.relative(ROOT_DIR, outputPath).replace(/\\/g, '/'),
    postTitle: dateParts.postTitle,
    sermonTitle: result.sermonTitle,
    date: dateParts.isoDate,
    preacher,
    scripture,
    supportingScriptures: result.supportingScriptures || '',
    sections: result.sections,
  };

  if (args.metaOutput) {
    const metaPath = path.resolve(ROOT_DIR, args.metaOutput);
    fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2) + '\n', 'utf-8');
  }

  console.log(`[Sermon] Wrote draft sermon post to: ${meta.outputPath}`);
  console.log(`[Sermon] Detected sections:`, JSON.stringify(meta.sections));
}

main().catch((err) => {
  console.error('[Sermon] Failed:', err.message || err);
  process.exit(1);
});

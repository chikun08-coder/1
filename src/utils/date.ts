/**
 * Japan Standard Time (Asia/Tokyo) & Deterministic Deck Utilities
 * Ensures midnight rollover happens strictly at 00:00 JST (not 09:00 JST via UTC toISOString)
 */

const JST_OFFSET_MS = 9 * 60 * 60 * 1000;

export function getJSTDateString(date: Date = new Date()): string {
  const ms = date.getTime();
  const jstMs = (Number.isFinite(ms) ? ms : Date.now()) + JST_OFFSET_MS;
  const jstDate = new Date(jstMs);
  const y = jstDate.getUTCFullYear();
  const m = jstDate.getUTCMonth() + 1;
  const d = jstDate.getUTCDate();
  return `${y}-${m < 10 ? '0' : ''}${m}-${d < 10 ? '0' : ''}${d}`;
}

export function getJSTMonthKey(date: Date = new Date()): string {
  return getJSTDateString(date).slice(0, 7);
}

export function getJSTCalendarParts(date: Date = new Date()): {
  year: number;
  month: number;
  day: number;
  lastDayOfMonth: number;
} {
  const ms = date.getTime();
  const jstDate = new Date((Number.isFinite(ms) ? ms : Date.now()) + JST_OFFSET_MS);
  const year = jstDate.getUTCFullYear();
  const month = jstDate.getUTCMonth() + 1;
  const day = jstDate.getUTCDate();
  // Day 0 of next month in UTC gives exact days in current month
  const lastDayOfMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return { year, month, day, lastDayOfMonth };
}

export function addDaysJST(dateStr: string, days: number): string {
  try {
    const [y, m, d] = dateStr.split('-').map(Number);
    const utc = new Date(Date.UTC(y, m - 1, d + days));
    const nextY = utc.getUTCFullYear();
    const nextM = utc.getUTCMonth() + 1;
    const nextD = utc.getUTCDate();
    return `${nextY}-${nextM < 10 ? '0' : ''}${nextM}-${nextD < 10 ? '0' : ''}${nextD}`;
  } catch {
    return dateStr;
  }
}

export function diffDaysBetweenJST(fromDateStr: string, toDateStr: string): number {
  try {
    const [y1, m1, d1] = fromDateStr.split('-').map(Number);
    const [y2, m2, d2] = toDateStr.split('-').map(Number);
    const ms1 = Date.UTC(y1, m1 - 1, d1);
    const ms2 = Date.UTC(y2, m2 - 1, d2);
    return Math.round((ms2 - ms1) / (1000 * 60 * 60 * 24));
  } catch {
    return 0;
  }
}

const cleanPillarHeadingCache = new Map<string, string>();
const normalizePillarKeyCache = new Map<string, string>();
const PILLAR_KEY_REGEX = /[\s　]*[◎○❌×△⚪︎]+[\s　]*$/g;

/**
 * Strips trailing evaluation markers (◎, ○, ❌, ×, △, ⚪︎) from display headings
 * while preserving the underlying heading string used as a storage key.
 */
export function formatCleanPillarHeading(heading: string): string {
  if (!heading) return '';
  const cached = cleanPillarHeadingCache.get(heading);
  if (cached !== undefined) return cached;
  PILLAR_KEY_REGEX.lastIndex = 0;
  const cleaned = heading.replace(PILLAR_KEY_REGEX, '').trim() || heading;
  if (cleanPillarHeadingCache.size >= 512) {
    cleanPillarHeadingCache.clear();
  }
  cleanPillarHeadingCache.set(heading, cleaned);
  return cleaned;
}

/**
 * Normalizes a pillar key for vault storage lookup, eliminating mismatch between
 * legacy symbol-tagged headings and clean headings.
 */
export function normalizePillarKey(key: string): string {
  if (!key) return '';
  const cached = normalizePillarKeyCache.get(key);
  if (cached !== undefined) return cached;
  PILLAR_KEY_REGEX.lastIndex = 0;
  const normalized = key.replace(PILLAR_KEY_REGEX, '').trim();
  if (normalizePillarKeyCache.size >= 512) {
    normalizePillarKeyCache.clear();
  }
  normalizePillarKeyCache.set(key, normalized);
  return normalized;
}

/**
 * Deterministic PRNG (LCG) seeded from an arbitrary string
 */
export function createSeededRandom(seedStr: string): () => number {
  let seed = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i++) {
    seed ^= seedStr.charCodeAt(i);
    seed = Math.imul(seed, 16777619) >>> 0;
  }
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

/**
 * Deterministically shuffles an array given a seed string
 */
export function deterministicShuffle<T>(items: readonly T[], seedStr: string): T[] {
  const arr = [...items];
  const rand = createSeededRandom(seedStr);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

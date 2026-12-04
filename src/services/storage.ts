import {
  SubjectInfo,
  TheoryItem,
  TheoryPracticeLog,
  CalculationItem,
  CalculationLog,
  AnkiCard,
  AnkiMistakeLog,
  AnkiReviewLog,
  FsrsSettings,
  StudySession,
  TrainerMessage,
  MonthlyMilestone,
  TheorySRSData,
  SubjectId,
  MistakeCauseId,
  TheoryFiveStageProgress,
  ThreeDayRetentionSchedule,
  MistakeNoteRecord,
  MistakeSupplementRecord,
  CalcSpeedProgressionState,
  TheoryAiSupportResponse,
  TheoryAiSupportHistoryEntry,
  TheoryAiSupportRecord,
} from '../types';
import { auth } from '../firebase';
import { getDefaultFsrsSettings, normalizeFsrsSettings } from '../utils/fsrsEngine';

export interface AutoTrackerState {
  sessionRunId: string;
  elapsedSeconds: number;
  committedMinutes: number;
  subjectId: SubjectId;
  activityType: StudySession['type'];
  isRunning: boolean;
  isManualPaused?: boolean;
  keepRunningMode?: boolean;
  startedAt: number;
  lastActiveAt: number;
  lastTickAt: number;
  updatedAt: number;
  resetAt?: number;
}

const AUTO_TRACKER_STORAGE_KEY = 'tax_exam_auto_tracker_v2';
const LEGACY_AUTO_TRACKER_STORAGE_KEY = 'tax_exam_auto_tracker_v1';
let hasRunMistakeNoteBackfill = false;

export function pickNewerAutoTrackerState(
  local: AutoTrackerState | null,
  remote: AutoTrackerState | null
): AutoTrackerState | null {
  if (!local) return remote;
  if (!remote) return local;

  const localReset = local.resetAt || 0;
  const remoteReset = remote.resetAt || 0;
  const maxReset = Math.max(localReset, remoteReset);

  // If either side recorded an explicit finish/reset newer than the other's last tick, honor the reset
  if (localReset > (remote.updatedAt || 0) && local.elapsedSeconds === 0) return local;
  if (remoteReset > (local.updatedAt || 0) && remote.elapsedSeconds === 0) return remote;

  const localValid = local.elapsedSeconds > 0 && (local.updatedAt || 0) >= maxReset;
  const remoteValid = remote.elapsedSeconds > 0 && (remote.updatedAt || 0) >= maxReset;

  if (remoteValid && !localValid) return remote;
  if (localValid && !remoteValid) return local;

  if (remoteValid && localValid) {
    if (remote.elapsedSeconds !== local.elapsedSeconds) {
      return remote.elapsedSeconds > local.elapsedSeconds ? remote : local;
    }
    return (remote.updatedAt || 0) >= (local.updatedAt || 0) ? remote : local;
  }

  return (remote.updatedAt || 0) >= (local.updatedAt || 0) ? remote : local;
}
import {
  INITIAL_SUBJECTS,
  INITIAL_THEORIES,
  INITIAL_CALCULATIONS,
  INITIAL_ANKI_CARDS,
  INITIAL_STUDY_SESSIONS,
  INITIAL_MILESTONES,
} from '../data/initialData';
import { getJSTDateString, normalizePillarKey } from '../utils/date';
import { migrateLegacyDeckName } from '../utils/ankiEngine';

const STORAGE_KEYS = {
  SUBJECTS: 'tax_exam_subjects_v10',
  THEORY_DELTAS: 'tax_exam_theory_deltas_v11',
  CALCULATIONS: 'tax_exam_calculations_v10',
  ANKI_CARDS: 'tax_exam_anki_cards_v10',
  SESSIONS: 'tax_exam_sessions_v10',
  CHAT_MESSAGES: 'tax_exam_chat_messages_v10',
  MILESTONES: 'tax_exam_milestones_v10',
  LAST_RELOAD: 'tax_exam_last_active_v10',
};

const LEGACY_BLOATED_THEORY_KEYS = [
  'tax_exam_theories_v10',
  'tax_exam_theories_persistent',
  'tax_exam_theories_v9',
  'tax_exam_theories_v8',
  'tax_exam_theories',
];

const VAULT_KEY = 'tax_exam_pillar_vault_v2';
const LEGACY_VAULT_KEY = 'tax_exam_pillar_vault_v1';
const POISON_TEST_TS = 1794395356434;

export function isGenuineUserAction(p: any): boolean {
  if (!p || typeof p !== 'object') return false;
  if (p.updatedAt === POISON_TEST_TS) return false;
  if (p.isUserAction === true || p.isUserEvaluated === true) return true;
  if (p.isUserAction === false) return false;
  return Boolean(
    p.status === 'mastered' ||
      p.status === 'learning' ||
      (typeof p.lockCount === 'number' && p.lockCount > 0) ||
      (typeof p.updatedAt === 'number' && p.updatedAt > 0)
  );
}

export function isRealStudySession(s: any): boolean {
  if (!s || typeof s !== 'object') return false;
  if (s.id === 'ses-real-0') return false;
  return Boolean((typeof s.minutes === 'number' && s.minutes > 0) || (typeof s.notes === 'string' && s.notes.trim()));
}

export interface PillarVaultEntry {
  theoryId: string;
  pillarKey: string;
  status: 'mastered' | 'learning' | 'weak';
  lockCount: number;
  updatedAt: number;
  isUserAction: boolean;
}

export interface TheoryProgressDelta {
  id: string;
  theoryNumber: string;
  pillarStatuses: Record<
    string,
    { status: 'mastered' | 'learning' | 'weak'; lockCount: number; updatedAt?: number; isUserAction?: boolean }
  >;
  currentStage: number;
  bestScore: number;
  bestTimeSeconds: number;
  history: TheoryPracticeLog[];
  lastPracticed?: string;
  isCustomTheory?: boolean;
  fullCustomItem?: TheoryItem;
}

// ============================================================================
// Lightweight Zero-Dependency IndexedDB Mirror ("TaxExamImmortalDB")
// Protects progress even if mobile Safari/Chrome evicts localStorage overnight
// ============================================================================
const IDB_NAME = 'TaxExamImmortalDB';
const IDB_VERSION = 1;
const IDB_STORE = 'kv';

let idbPromise: Promise<IDBDatabase | null> | null = null;

function openImmortalDB(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  if (!idbPromise) {
    // Request persistent storage permission from browser (prevents OS cache eviction)
    try {
      if (navigator.storage && typeof navigator.storage.persist === 'function') {
        navigator.storage.persist().catch(() => {});
      }
    } catch {}

    idbPromise = new Promise((resolve) => {
      try {
        const req = window.indexedDB.open(IDB_NAME, IDB_VERSION);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(IDB_STORE)) {
            db.createObjectStore(IDB_STORE);
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  }
  return idbPromise;
}

async function idbSet(key: string, value: any): Promise<void> {
  const db = await openImmortalDB();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function idbGet<T = any>(key: string): Promise<T | null> {
  const db = await openImmortalDB();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(key);
      req.onsuccess = () => resolve(req.result ?? null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbGetAll(): Promise<Record<string, any>> {
  const db = await openImmortalDB();
  if (!db) return {};
  return new Promise((resolve) => {
    const out: Record<string, any> = {};
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).openCursor();
      req.onsuccess = () => {
        const cursor = req.result;
        if (cursor) {
          out[String(cursor.key)] = cursor.value;
          cursor.continue();
        } else {
          resolve(out);
        }
      };
      req.onerror = () => resolve(out);
    } catch {
      resolve(out);
    }
  });
}

// ============================================================================
// Theory Pillar & Stage Helpers (Strict Zero-Zombie Logic)
// ============================================================================
function getCanonicalPillarDefaults(
  theory: TheoryItem
): Map<string, { status: 'mastered' | 'learning' | 'weak'; lockCount: number }> {
  const map = new Map<string, { status: 'mastered' | 'learning' | 'weak'; lockCount: number }>();

  const registerPillar = (heading: string, defaultStatus?: 'mastered' | 'learning' | 'weak') => {
    if (!heading) return;
    const explicit = theory.pillarStatuses?.[heading];
    const st = explicit?.status || defaultStatus || 'weak';
    const lc = explicit?.lockCount ?? (st === 'mastered' ? 2 : st === 'learning' ? 1 : 0);
    map.set(heading, { status: st, lockCount: lc });
  };

  if (theory.parentSections && theory.parentSections.length > 0) {
    theory.parentSections.forEach((p) => {
      (p.subSections || []).forEach((s) => registerPillar(s.heading, s.status));
    });
  } else if (theory.structuredSubSections && theory.structuredSubSections.length > 0) {
    theory.structuredSubSections.forEach((s) => registerPillar(s.heading, s.status));
  } else if (theory.lv2Outline && theory.lv2Outline.length > 0) {
    theory.lv2Outline.forEach((line) => registerPillar(line, 'weak'));
  }

  if (theory.pillarStatuses) {
    Object.entries(theory.pillarStatuses).forEach(([k, v]) => {
      if (!map.has(k) && v) {
        map.set(k, { status: v.status, lockCount: v.lockCount });
      }
    });
  }

  return map;
}

function computeStageFromMergedPillars(
  theory: TheoryItem,
  mergedPillars: Record<string, { status: 'mastered' | 'learning' | 'weak'; lockCount: number }>,
  candidateStage: number
): number {
  const canonical = getCanonicalPillarDefaults(theory);
  const headings = Array.from(canonical.keys());
  if (headings.length === 0) {
    return Math.min(5, Math.max(1, candidateStage || 1));
  }

  let mastered = 0;
  let learning = 0;
  let weak = 0;

  headings.forEach((h) => {
    const normH = normalizePillarKey(h);
    const p = mergedPillars[h] || mergedPillars[normH] || canonical.get(h) || canonical.get(normH);
    if (p?.status === 'mastered') mastered++;
    else if (p?.status === 'learning') learning++;
    else weak++;
  });

  if (mastered === headings.length) {
    // All pillars mastered (◎): at least Lv.3, preserve Lv.4/Lv.5 if earned
    return Math.min(5, Math.max(3, candidateStage || 3));
  }
  if (weak === 0 && mastered + learning === headings.length) {
    // All pillars at least ○, but not all ◎ -> strictly Lv.2 (never resurrect ◎ via Lv.3+)
    return 2;
  }
  // At least one ❌ weak pillar -> Lv.1
  return 1;
}

function mergeTheoryHistoryLogs(...lists: Array<TheoryPracticeLog[] | undefined>): TheoryPracticeLog[] {
  const histMap = new Map<string, TheoryPracticeLog>();
  lists.forEach((list) => {
    (list || []).forEach((h) => {
      if (!h?.id) return;
      const existing = histMap.get(h.id);
      if (!existing) {
        histMap.set(h.id, h);
      } else {
        histMap.set(h.id, {
          ...existing,
          ...h,
          userAnswer: h.userAnswer || existing.userAnswer,
          feedback: h.feedback || existing.feedback,
          nextDrillAction: h.nextDrillAction || existing.nextDrillAction,
          missingItems: (h.missingItems && h.missingItems.length > 0 ? h.missingItems : existing.missingItems),
          expressionFlaws: (h.expressionFlaws && h.expressionFlaws.length > 0 ? h.expressionFlaws : existing.expressionFlaws),
          strengthsOverPrevious: (h.strengthsOverPrevious && h.strengthsOverPrevious.length > 0 ? h.strengthsOverPrevious : existing.strengthsOverPrevious),
          source: h.source || existing.source,
        });
      }
    });
  });
  return Array.from(histMap.values());
}

function safeSetLocalStorage(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch (e) {
    // Emergency quota cleanup: purge any leftover bloated keys or old snapshots and retry
    try {
      LEGACY_BLOATED_THEORY_KEYS.forEach((lk) => localStorage.removeItem(lk));
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const k = localStorage.key(i);
        if (k && k.startsWith('tax_exam_snapshot_') && k !== 'tax_exam_snapshot_latest') {
          localStorage.removeItem(k);
        }
      }
      localStorage.setItem(key, value);
    } catch (retryErr) {
      console.warn(`LocalStorage write failed for ${key}, relying on IndexedDB mirror:`, retryErr);
    }
  }
}

function getSyncUserId(): string {
  try {
    if (typeof window === 'undefined') return 'default_user';
    let uid = localStorage.getItem('tax_exam_sync_user_id');
    if (!uid) {
      uid = 'usr_' + Math.random().toString(36).substring(2, 10);
      localStorage.setItem('tax_exam_sync_user_id', uid);
    }
    return uid;
  } catch {
    return 'default_user';
  }
}

interface AnkiCompactEntry {
  id: string;
  intervalDays: number;
  repetitions: number;
  easeFactor: number;
  learningStep?: number;
  relearning?: boolean;
  dueAt?: number;
  lapses?: number;
  lastReviewedDate?: string;
  nextReviewDate: string;
  updatedAt?: number;
  fsrs?: AnkiCard['fsrs'];
  cardType?: AnkiCard['cardType'];
  theoryId?: string;
  isDeleted?: boolean;
  deckName?: string;
  deckMovedAt?: number;
  subjectId?: SubjectId;
  front?: string;
  back?: string;
  steps?: AnkiCard['steps'];
  estimatedMinutes?: number;
  commuteFront?: string;
  commuteBack?: string;
  keyPoint?: string;
  sourceExam?: string;
  tag?: string;
}

interface CompactAnkiEnvelope {
  __compactAnkiV1: true;
  items: Array<AnkiCompactEntry | AnkiCard>;
}

let cachedInitialAnkiMap: Map<string, AnkiCard> | null = null;
function getInitialAnkiMap(): Map<string, AnkiCard> {
  if (!cachedInitialAnkiMap) {
    cachedInitialAnkiMap = new Map<string, AnkiCard>();
    INITIAL_ANKI_CARDS.forEach((seed) => {
      cachedInitialAnkiMap!.set(seed.id, seed);
    });
  }
  return cachedInitialAnkiMap;
}

let cachedInitialTheoryIdSet: Set<string> | null = null;
function getInitialTheoryIdSet(): Set<string> {
  if (!cachedInitialTheoryIdSet) {
    cachedInitialTheoryIdSet = new Set(INITIAL_THEORIES.map((t) => t.id));
  }
  return cachedInitialTheoryIdSet;
}

function packCompactAnkiCards(cards: AnkiCard[]): CompactAnkiEnvelope {
  const seedMap = getInitialAnkiMap();
  const items: Array<AnkiCompactEntry | AnkiCard> = [];

  for (let i = 0; i < cards.length; i++) {
    const card = cards[i];
    if (!card?.id) continue;
    const seed = seedMap.get(card.id);
    if (!seed) {
      items.push(card);
      continue;
    }

    const entry: AnkiCompactEntry = {
      id: card.id,
      intervalDays: card.intervalDays,
      repetitions: card.repetitions,
      easeFactor: card.easeFactor,
      nextReviewDate: card.nextReviewDate,
    };
    if (card.learningStep !== undefined) entry.learningStep = card.learningStep;
    if (card.relearning !== undefined) entry.relearning = card.relearning;
    if (card.dueAt !== undefined) entry.dueAt = card.dueAt;
    if (card.lapses) entry.lapses = card.lapses;
    if (card.lastReviewedDate !== undefined) entry.lastReviewedDate = card.lastReviewedDate;
    if (card.updatedAt !== undefined) entry.updatedAt = card.updatedAt;
    if (card.fsrs !== undefined) entry.fsrs = card.fsrs;
    if (card.cardType !== undefined) entry.cardType = card.cardType;
    if (card.isDeleted) entry.isDeleted = true;
    if (card.theoryId !== undefined && card.theoryId !== seed.theoryId) entry.theoryId = card.theoryId;
    if (card.deckMovedAt) {
      entry.deckName = card.deckName;
      entry.deckMovedAt = card.deckMovedAt;
    } else if (card.deckName && card.deckName !== seed.deckName) {
      entry.deckName = card.deckName;
    }
    if (card.subjectId !== seed.subjectId) entry.subjectId = card.subjectId;
    if (card.front !== seed.front) entry.front = card.front;
    if (card.back !== seed.back) entry.back = card.back;
    if (card.commuteFront !== seed.commuteFront) entry.commuteFront = card.commuteFront;
    if (card.commuteBack !== seed.commuteBack) entry.commuteBack = card.commuteBack;
    if (card.keyPoint !== seed.keyPoint) entry.keyPoint = card.keyPoint;
    if (card.sourceExam !== seed.sourceExam) entry.sourceExam = card.sourceExam;
    if (card.tag !== seed.tag) entry.tag = card.tag;
    if (card.estimatedMinutes !== seed.estimatedMinutes) entry.estimatedMinutes = card.estimatedMinutes;
    if (card.steps !== seed.steps) {
      if (!card.steps || !seed.steps || card.steps.length !== seed.steps.length || JSON.stringify(card.steps) !== JSON.stringify(seed.steps)) {
        entry.steps = card.steps;
      }
    }

    items.push(entry);
  }

  return { __compactAnkiV1: true, items };
}

export function unpackStoredAnkiCards(raw: unknown): AnkiCard[] | null {
  if (Array.isArray(raw)) {
    return raw as AnkiCard[];
  }
  if (
    raw &&
    typeof raw === 'object' &&
    (raw as CompactAnkiEnvelope).__compactAnkiV1 === true &&
    Array.isArray((raw as CompactAnkiEnvelope).items)
  ) {
    const seedMap = getInitialAnkiMap();
    return (raw as CompactAnkiEnvelope).items.map((entry: any) => {
      if (!entry || !entry.id) return entry;
      const seed = seedMap.get(entry.id);
      if (!seed) return entry as AnkiCard;
      return {
        ...seed,
        ...entry,
      } as AnkiCard;
    });
  }
  return null;
}

export function ensureAnkiCardsMigratedAndSeeded(rawCards: AnkiCard[]): AnkiCard[] {
  const seedMap = getInitialAnkiMap();

  const outMap = new Map<string, AnkiCard>();
  (rawCards || []).forEach((card) => {
    if (!card?.id) return;
    // Remove deleted TACパターン別演習, obsolete legacy cards, and removed theory anki cards
    if (
      card.id.startsWith('anki-pat-') ||
      card.id.startsWith('anki-tac72-') ||
      card.id.startsWith('anki-tac73-') ||
      card.id.startsWith('anki-tac74-') ||
      card.id.startsWith('anki-tac75-') ||
      card.id.startsWith('anki-1-1-') ||
      card.id.startsWith('anki-1-2-') ||
      card.id.startsWith('anki-3-5-') ||
      card.id.startsWith('anki-liq-') ||
      card.deckName === '住民税::出題パターン別演習::TACパターン別演習' ||
      card.deckName === '住民税::計算過去問::本試験過去問（72〜75回）' ||
      card.sourceExam === 'TAC出題パターン別'
    ) {
      return;
    }

    const seed = seedMap.get(card.id);
    const migratedDeck = migrateLegacyDeckName(
      card.deckName || seed?.deckName || '住民税::TAC過去問集::第5回 本試験過去問（71〜76回）',
      card.deckMovedAt
    );

    const isTacSeedCard = Boolean(
      seed &&
        (seed.id.startsWith('tac1-') ||
          seed.id.startsWith('tac2-') ||
          seed.id.startsWith('tac3-') ||
          seed.id.startsWith('tac4-') ||
          seed.id.startsWith('tac5-') ||
          seed.id.startsWith('tac6-') ||
          seed.id.startsWith('anki-tac') ||
          seed.id.startsWith('liq-past-'))
    );

    outMap.set(card.id, {
      ...card,
      deckName: card.deckMovedAt ? migratedDeck : seed?.deckName || migratedDeck,
      ...(isTacSeedCard && seed
        ? {
            front: seed.front,
            back: seed.back,
            steps: seed.steps,
            estimatedMinutes: seed.estimatedMinutes,
            commuteFront: seed.commuteFront,
            commuteBack: seed.commuteBack,
            keyPoint: seed.keyPoint,
            sourceExam: seed.sourceExam,
            tag: seed.tag,
          }
        : {
            ...(card.steps ?? seed?.steps ? { steps: card.steps ?? seed?.steps } : {}),
            ...(card.estimatedMinutes ?? seed?.estimatedMinutes
              ? { estimatedMinutes: card.estimatedMinutes ?? seed?.estimatedMinutes }
              : {}),
            ...(card.commuteFront ?? seed?.commuteFront
              ? { commuteFront: card.commuteFront ?? seed?.commuteFront }
              : {}),
            ...(card.commuteBack ?? seed?.commuteBack
              ? { commuteBack: card.commuteBack ?? seed?.commuteBack }
              : {}),
            ...(card.keyPoint ?? seed?.keyPoint
              ? { keyPoint: card.keyPoint ?? seed?.keyPoint }
              : {}),
            ...(card.sourceExam ?? seed?.sourceExam
              ? { sourceExam: card.sourceExam ?? seed?.sourceExam }
              : {}),
          }),
      ...(card.theoryId || seed?.theoryId ? { theoryId: card.theoryId || seed?.theoryId } : {}),
      lapses: typeof card.lapses === 'number' ? card.lapses : seed?.lapses || 0,
    });
  });

  INITIAL_ANKI_CARDS.forEach((seed) => {
    if (!outMap.has(seed.id)) {
      outMap.set(seed.id, seed);
    }
  });

  return Array.from(outMap.values());
}

export function mergeAnkiCardEntries(localCards: AnkiCard[], incomingCards: AnkiCard[]): AnkiCard[] {
  const cardMap = new Map<string, AnkiCard>();
  (localCards || []).forEach((c) => {
    if (c?.id) cardMap.set(c.id, c);
  });

  (incomingCards || []).forEach((incCard) => {
    if (!incCard?.id) return;
    const locCard = cardMap.get(incCard.id);
    if (!locCard) {
      cardMap.set(incCard.id, incCard);
      return;
    }

    const locTs = locCard.updatedAt || 0;
    const incTs = incCard.updatedAt || 0;
    let chosen = locCard;
    let other = incCard;

    if (incTs > locTs) {
      chosen = incCard;
      other = locCard;
    } else if (locTs > incTs) {
      chosen = locCard;
      other = incCard;
    } else {
      // If timestamps are identical or missing, compare review dates (never compare repetitions!)
      const locRev = locCard.lastReviewedDate || '';
      const incRev = incCard.lastReviewedDate || '';
      if (incRev > locRev) {
        chosen = incCard;
        other = locCard;
      } else if (locRev > incRev) {
        chosen = locCard;
        other = incCard;
      } else {
        const locDue = locCard.nextReviewDate || '';
        const incDue = incCard.nextReviewDate || '';
        if (incDue >= locDue) {
          chosen = incCard;
          other = locCard;
        } else {
          chosen = locCard;
          other = incCard;
        }
      }
    }
    if (!chosen.fsrs && other.fsrs && (chosen.repetitions || 0) <= (other.repetitions || 0)) {
      chosen = { ...chosen, fsrs: other.fsrs };
    }
    if (!chosen.cardType && other.cardType) {
      chosen = { ...chosen, cardType: other.cardType };
    }
    cardMap.set(incCard.id, chosen);
  });

  return ensureAnkiCardsMigratedAndSeeded(Array.from(cardMap.values()));
}

export function mergeCalculationEntries(localCalcs: CalculationItem[], incomingCalcs: CalculationItem[]): CalculationItem[] {
  const catalogMap = new Map<string, CalculationItem>();
  INITIAL_CALCULATIONS.forEach((c) => catalogMap.set(c.id, c));

  const map = new Map<string, CalculationItem>();
  (localCalcs || []).forEach((c) => {
    if (c?.id) map.set(c.id, c);
  });

  (incomingCalcs || []).forEach((inc) => {
    if (!inc?.id) return;
    const loc = map.get(inc.id);
    if (!loc) {
      const cat = catalogMap.get(inc.id);
      map.set(
        inc.id,
        cat
          ? {
              ...inc,
              title: cat.title,
              category: cat.category,
              targetMinutes: cat.targetMinutes,
              subjectId: cat.subjectId,
            }
          : inc
      );
      return;
    }

    const logMap = new Map<string, CalculationLog>();
    (loc.logs || []).forEach((l) => { if (l?.id) logMap.set(l.id, l); });
    (inc.logs || []).forEach((l) => {
      if (!l?.id) return;
      const existingLog = logMap.get(l.id);
      if (!existingLog) {
        logMap.set(l.id, l);
      } else if (!existingLog.stageLaps && Array.isArray(l.stageLaps) && l.stageLaps.length > 0) {
        logMap.set(l.id, { ...existingLog, stageLaps: l.stageLaps });
      }
    });

    const bestTimes = [loc.bestTimeSeconds, inc.bestTimeSeconds].filter((t) => typeof t === 'number' && t > 0);
    const chosenBest = bestTimes.length > 0 ? Math.min(...bestTimes) : 0;
    const chosenCorrect = Math.max(loc.consecutiveCorrect || 0, inc.consecutiveCorrect || 0);
    const chosenTs = Math.max(loc.updatedAt || 0, inc.updatedAt || 0);
    const locSpeedTs = loc.speedState?.updatedAt || 0;
    const incSpeedTs = inc.speedState?.updatedAt || 0;
    const chosenSpeedState =
      incSpeedTs > locSpeedTs
        ? inc.speedState
        : loc.speedState || inc.speedState;

    const mergedPersonSpeedStates: Record<string, CalcSpeedProgressionState> = {};
    const addPersonSpeedEntry = (rawKey: string, state: CalcSpeedProgressionState | undefined) => {
      if (!rawKey || !state) return;
      const normKey = rawKey.replace(/^[（(]\d+[）)]\s*/, '').trim();
      if (!normKey) return;
      const prev = mergedPersonSpeedStates[normKey];
      if (!prev || (state.updatedAt || 0) >= (prev.updatedAt || 0)) {
        mergedPersonSpeedStates[normKey] = state;
      }
    };
    if (loc.personSpeedStates) {
      Object.entries(loc.personSpeedStates).forEach(([k, v]) => addPersonSpeedEntry(k, v));
    }
    if (inc.personSpeedStates) {
      Object.entries(inc.personSpeedStates).forEach(([k, v]) => addPersonSpeedEntry(k, v));
    }

    const cat = catalogMap.get(inc.id);

    map.set(inc.id, {
      ...loc,
      ...inc,
      title: cat ? cat.title : inc.title || loc.title,
      category: cat ? cat.category : inc.category || loc.category,
      targetMinutes: cat ? cat.targetMinutes : inc.targetMinutes || loc.targetMinutes,
      subjectId: cat ? cat.subjectId : inc.subjectId || loc.subjectId,
      bestTimeSeconds: chosenBest,
      consecutiveCorrect: chosenCorrect,
      logs: Array.from(logMap.values()),
      ...(chosenSpeedState ? { speedState: chosenSpeedState } : {}),
      ...(Object.keys(mergedPersonSpeedStates).length > 0
        ? { personSpeedStates: mergedPersonSpeedStates }
        : {}),
      updatedAt: chosenTs,
    });
  });

  // Preserve canonical catalog order first, then any custom user problems
  const ordered: CalculationItem[] = [];
  const usedIds = new Set<string>();
  INITIAL_CALCULATIONS.forEach((cat) => {
    const item = map.get(cat.id);
    if (item) {
      ordered.push(item);
      usedIds.add(cat.id);
    } else {
      ordered.push(cat);
      usedIds.add(cat.id);
    }
  });
  map.forEach((item, id) => {
    if (!usedIds.has(id)) ordered.push(item);
  });

  return ordered;
}

export function mergeMilestoneEntries(localMs: MonthlyMilestone[], incomingMs: MonthlyMilestone[]): MonthlyMilestone[] {
  const map = new Map<string, MonthlyMilestone>();
  (localMs || []).forEach((m) => {
    if (m?.monthKey) map.set(m.monthKey, m);
  });

  const initMap = new Map<string, MonthlyMilestone>();
  INITIAL_MILESTONES.forEach((m) => initMap.set(m.monthKey, m));

  (incomingMs || []).forEach((inc) => {
    if (!inc?.monthKey) return;
    const loc = map.get(inc.monthKey);
    if (!loc) {
      map.set(inc.monthKey, inc);
      return;
    }

    const locTs = loc.updatedAt || 0;
    const incTs = inc.updatedAt || 0;
    if (incTs > locTs) {
      map.set(inc.monthKey, inc);
    } else if (locTs > incTs) {
      map.set(inc.monthKey, loc);
    } else {
      // If timestamps match/absent, preserve user customized values over default
      const def = initMap.get(inc.monthKey);
      const locIsCustom = def && (
        loc.targetMasteredPillars !== def.targetMasteredPillars ||
        loc.targetTotalHours !== def.targetTotalHours ||
        loc.focusTheoriesNote !== def.focusTheoriesNote
      );
      const incIsCustom = def && (
        inc.targetMasteredPillars !== def.targetMasteredPillars ||
        inc.targetTotalHours !== def.targetTotalHours ||
        inc.focusTheoriesNote !== def.focusTheoriesNote
      );

      if (locIsCustom && !incIsCustom) {
        map.set(inc.monthKey, loc);
      } else {
        map.set(inc.monthKey, inc);
      }
    }
  });

  return Array.from(map.values());
}

export function mergeDailyMenuDictionaries(
  localDaily: Record<string, string>,
  incomingDaily: Record<string, string>
): Record<string, string> {
  const merged: Record<string, string> = { ...(localDaily || {}) };

  let locMeta: Record<string, number> = {};
  let incMeta: Record<string, number> = {};
  try {
    if (localDaily?.tax_exam_notion_meta_timestamps) {
      locMeta = JSON.parse(localDaily.tax_exam_notion_meta_timestamps);
    }
  } catch {}
  try {
    if (incomingDaily?.tax_exam_notion_meta_timestamps) {
      incMeta = JSON.parse(incomingDaily.tax_exam_notion_meta_timestamps);
    }
  } catch {}

  const mergedMeta: Record<string, number> = { ...locMeta };
  Object.entries(incMeta).forEach(([mk, ts]) => {
    if (typeof ts === 'number' && ts > (mergedMeta[mk] || 0)) {
      mergedMeta[mk] = ts;
    }
  });

  Object.entries(incomingDaily || {}).forEach(([key, inVal]) => {
    if (!key || typeof inVal !== 'string') return;
    if (key === 'tax_exam_notion_meta_timestamps') return;
    const locVal = merged[key];

    // Case 1: SRS dictionaries per theoryId -> merge per theory by updatedAt then lastReviewedDate
    if (key.startsWith('tax_exam_notion_srs_')) {
      try {
        const pLoc: Record<string, TheorySRSData> = locVal ? JSON.parse(locVal) : {};
        const pInc: Record<string, TheorySRSData> = JSON.parse(inVal);
        const mSrs: Record<string, TheorySRSData> = { ...pLoc };
        Object.entries(pInc).forEach(([tId, inSrs]) => {
          const exSrs = mSrs[tId];
          if (!exSrs) {
            mSrs[tId] = inSrs;
            return;
          }
          const inTs = inSrs.updatedAt || 0;
          const exTs = exSrs.updatedAt || 0;
          if (inTs > exTs) {
            mSrs[tId] = inSrs;
          } else if (exTs > inTs) {
            mSrs[tId] = exSrs;
          } else if ((inSrs.lastReviewedDate || '') >= (exSrs.lastReviewedDate || '')) {
            mSrs[tId] = inSrs;
          }
        });
        merged[key] = JSON.stringify(mSrs);
        return;
      } catch {}
    }

    // Case 2: completed_items & completed_theories -> Strict OR-merge so once true, NEVER false!
    if (key.includes('completed_items') || key.includes('completed_theories')) {
      try {
        const pLoc = locVal ? JSON.parse(locVal) : {};
        const pInc = JSON.parse(inVal);
        const mObj: Record<string, boolean> = { ...pLoc };
        Object.entries(pInc).forEach(([itemId, isDone]) => {
          if (isDone === true || mObj[itemId] === true) {
            mObj[itemId] = true;
          }
        });
        merged[key] = JSON.stringify(mObj);
        return;
      } catch {}
    }

    // Case 3: done flags -> Strict OR-merge: once 'true', never reverts to false!
    if (key.includes('_done_')) {
      if (locVal === 'true' || inVal === 'true') {
        merged[key] = 'true';
        return;
      }
    }

    // Case 3b: monthly Anki review count map -> Math.max per YYYY-MM-DD date
    if (key.startsWith('tax_exam_notion_anki_rev_')) {
      try {
        const pLoc: Record<string, number> = locVal ? JSON.parse(locVal) : {};
        const pInc: Record<string, number> = JSON.parse(inVal);
        const mCounts: Record<string, number> = {};
        const allDates = new Set([...Object.keys(pLoc || {}), ...Object.keys(pInc || {})]);
        allDates.forEach((dKey) => {
          if (!/^\d{4}-\d{2}-\d{2}$/.test(dKey)) return;
          const vLoc = Math.max(0, Math.round(Number(pLoc?.[dKey]) || 0));
          const vInc = Math.max(0, Math.round(Number(pInc?.[dKey]) || 0));
          const maxVal = Math.max(vLoc, vInc);
          if (maxVal > 0) mCounts[dKey] = maxVal;
        });
        merged[key] = JSON.stringify(mCounts);
        return;
      } catch {}
    }

    // Case 3c: FSRS append-only review logs per YYYY-MM -> strict union by log.id
    if (key.startsWith('tax_exam_notion_fsrs_logs_')) {
      try {
        const pLoc = locVal ? JSON.parse(locVal) : [];
        const pInc = JSON.parse(inVal);
        const logMap = new Map<string, AnkiReviewLog>();
        (Array.isArray(pLoc) ? pLoc : []).forEach((l: any) => {
          if (l?.id) logMap.set(String(l.id), l);
        });
        (Array.isArray(pInc) ? pInc : []).forEach((l: any) => {
          if (l?.id && !logMap.has(String(l.id))) logMap.set(String(l.id), l);
        });
        const sorted = Array.from(logMap.values()).sort((a, b) => (a.reviewedAtMs || 0) - (b.reviewedAtMs || 0));
        merged[key] = JSON.stringify(sorted);
        return;
      } catch {}
    }

    // Case 3d: FSRS settings -> newer updatedAt wins
    if (key === 'tax_exam_notion_fsrs_settings_v1') {
      try {
        const pLoc = locVal ? JSON.parse(locVal) : null;
        const pInc = JSON.parse(inVal);
        if (!pLoc) {
          merged[key] = JSON.stringify(normalizeFsrsSettings(pInc));
          return;
        }
        const chosen = (Number(pInc?.updatedAt) || 0) >= (Number(pLoc?.updatedAt) || 0) ? pInc : pLoc;
        merged[key] = JSON.stringify(normalizeFsrsSettings(chosen));
        return;
      } catch {}
    }

    // Case 3e: FSRS card state mirror -> per cardId newer updatedAt wins
    if (key === 'tax_exam_notion_fsrs_card_states_v1') {
      try {
        const pLoc: Record<string, any> = locVal ? JSON.parse(locVal) : {};
        const pInc: Record<string, any> = JSON.parse(inVal);
        const out: Record<string, any> = { ...pLoc };
        Object.entries(pInc || {}).forEach(([cid, incEntry]) => {
          if (!incEntry || typeof incEntry !== 'object') return;
          const locEntry = out[cid];
          if (!locEntry || (Number(incEntry.updatedAt) || 0) >= (Number(locEntry.updatedAt) || 0)) {
            out[cid] = incEntry;
          }
        });
        merged[key] = JSON.stringify(out);
        return;
      } catch {}
    }

    // Case 3f: zei-fit Learning OS dictionaries -> per recordId newer updatedAt wins
    if (key.startsWith('tax_exam_notion_os_')) {
      try {
        const pLoc: Record<string, any> = locVal ? JSON.parse(locVal) : {};
        const pInc: Record<string, any> = JSON.parse(inVal);
        const out: Record<string, any> = { ...pLoc };
        Object.entries(pInc || {}).forEach(([recId, incRec]) => {
          if (!incRec || typeof incRec !== 'object') return;
          const locRec = out[recId];
          if (!locRec) {
            out[recId] = incRec;
            return;
          }
          const inTs = Number(incRec.updatedAt) || 0;
          const locTs = Number(locRec.updatedAt) || 0;
          // Preserve union of AI support history entries if TheoryAiSupportRecord
          if (
            key === 'tax_exam_notion_os_theory_ai_support_v1' ||
            (Array.isArray(incRec.history) && Array.isArray(locRec.history))
          ) {
            const histMap = new Map<string, any>();
            (Array.isArray(locRec.history) ? locRec.history : []).forEach((h: any) => {
              if (h?.id) histMap.set(String(h.id), h);
            });
            (Array.isArray(incRec.history) ? incRec.history : []).forEach((h: any) => {
              if (!h?.id) return;
              const existing = histMap.get(String(h.id));
              if (!existing) {
                histMap.set(String(h.id), h);
              } else if (h.quizSubmitted && !existing.quizSubmitted) {
                histMap.set(String(h.id), { ...existing, ...h });
              } else if ((Number(h.savedAt) || 0) > (Number(existing.savedAt) || 0)) {
                histMap.set(String(h.id), h);
              }
            });
            const mergedHistory = Array.from(histMap.values())
              .sort((a, b) => (Number(b.savedAt) || 0) - (Number(a.savedAt) || 0))
              .slice(0, 15);
            const base = inTs >= locTs ? incRec : locRec;
            out[recId] = {
              ...base,
              theoryId: String(base.theoryId || recId),
              latestEntryId: String(base.latestEntryId || mergedHistory[0]?.id || ''),
              history: mergedHistory,
              updatedAt: Math.max(inTs, locTs),
            };
            return;
          }
          // Preserve union of retestHistory if mistake note
          if (Array.isArray(incRec.retestHistory) || Array.isArray(locRec.retestHistory)) {
            const histMap = new Map<string, any>();
            (Array.isArray(locRec.retestHistory) ? locRec.retestHistory : []).forEach((h: any) => {
              if (h?.id) histMap.set(String(h.id), h);
            });
            (Array.isArray(incRec.retestHistory) ? incRec.retestHistory : []).forEach((h: any) => {
              if (h?.id && !histMap.has(String(h.id))) histMap.set(String(h.id), h);
            });
            const base = inTs >= locTs ? incRec : locRec;
            out[recId] = {
              ...base,
              relapseCount: Math.max(Number(locRec.relapseCount) || 0, Number(incRec.relapseCount) || 0),
              retestHistory: Array.from(histMap.values()),
            };
            return;
          }
          if (inTs >= locTs) {
            out[recId] = incRec;
          }
        });
        merged[key] = JSON.stringify(out);
        return;
      } catch {}
    }

    // Case 4: Quota & daily menu selections -> compare updatedAt timestamps in meta_timestamps
    const inTs = incMeta[key] || 0;
    const locTs = locMeta[key] || 0;
    if (!locVal || inTs > locTs) {
      merged[key] = inVal;
    } else if (locTs > inTs) {
      merged[key] = locVal;
    }
  });

  if (Object.keys(mergedMeta).length > 0) {
    merged.tax_exam_notion_meta_timestamps = JSON.stringify(mergedMeta);
  }

  return merged;
}

export function mergeTheoryDeltaEntries(
  localDeltas: TheoryProgressDelta[],
  incomingDeltas: TheoryProgressDelta[]
): TheoryProgressDelta[] {
  const map = new Map<string, TheoryProgressDelta>();
  (localDeltas || []).forEach((d) => {
    if (d?.id) map.set(d.id, d);
    if (d?.theoryNumber) map.set(d.theoryNumber, d);
  });

  (incomingDeltas || []).forEach((inc) => {
    if (!inc?.id && !inc?.theoryNumber) return;
    const loc = (inc.id ? map.get(inc.id) : null) || (inc.theoryNumber ? map.get(inc.theoryNumber) : null);
    if (!loc) {
      if (inc.id) map.set(inc.id, inc);
      return;
    }

    const allPillars = new Set([
      ...Object.keys(loc.pillarStatuses || {}),
      ...Object.keys(inc.pillarStatuses || {}),
    ]);
    const mergedStatuses: Record<string, any> = {};
    allPillars.forEach((pk) => {
      const locP = loc.pillarStatuses?.[pk];
      const incP = inc.pillarStatuses?.[pk];
      if (locP && incP) {
        const locTs = locP.updatedAt || 0;
        const incTs = incP.updatedAt || 0;
        const locUser = Boolean(locP.isUserAction);
        const incUser = Boolean(incP.isUserAction);
        if (locUser && !incUser) {
          mergedStatuses[pk] = locP;
        } else if (!locUser && incUser) {
          mergedStatuses[pk] = incP;
        } else {
          mergedStatuses[pk] = incTs >= locTs ? incP : locP;
        }
      } else {
        mergedStatuses[pk] = incP || locP;
      }
    });

    const mergedHist = mergeTheoryHistoryLogs(loc.history, inc.history);

    const bestScore = Math.max(loc.bestScore || 0, inc.bestScore || 0);
    const bestTimes = [loc.bestTimeSeconds, inc.bestTimeSeconds].filter((t) => typeof t === 'number' && t > 0);
    const bestTimeSeconds = bestTimes.length > 0 ? Math.min(...bestTimes) : 0;
    const lastPracticed = (inc.lastPracticed || '') >= (loc.lastPracticed || '') ? inc.lastPracticed : loc.lastPracticed;

    const mergedDelta: TheoryProgressDelta = {
      ...loc,
      ...inc,
      pillarStatuses: mergedStatuses,
      history: mergedHist,
      bestScore,
      bestTimeSeconds,
      lastPracticed,
    };
    if (mergedDelta.id) map.set(mergedDelta.id, mergedDelta);
  });

  return Array.from(new Set(map.values()));
}

let hasRunStorageMigration = false;

function mergeVaultDictionaryIntoTarget(
  targetVault: Record<string, PillarVaultEntry>,
  sourceVault: any
): boolean {
  if (!sourceVault || typeof sourceVault !== 'object') return false;
  let changed = false;
  Object.entries(sourceVault).forEach(([k, val]: [string, any]) => {
    if (!val || typeof val !== 'object') return;
    if (val.updatedAt === POISON_TEST_TS) return;
    if (!isGenuineUserAction(val)) return;

    let tId = val.theoryId || '';
    let rawPKey = val.pillarKey || '';
    if (k.includes('::')) {
      const parts = k.split('::');
      if (!tId) tId = parts[0];
      if (!rawPKey) rawPKey = parts.slice(1).join('::');
    }
    if (!tId || !rawPKey) return;

    const cleanPKey = normalizePillarKey(rawPKey);
    const ts = typeof val.updatedAt === 'number' && val.updatedAt > 0 ? val.updatedAt : 1;
    const entry: PillarVaultEntry = {
      theoryId: tId,
      pillarKey: cleanPKey,
      status: val.status === 'mastered' ? 'mastered' : val.status === 'learning' ? 'learning' : 'weak',
      lockCount: val.lockCount ?? (val.status === 'mastered' ? 2 : val.status === 'learning' ? 1 : 0),
      updatedAt: ts,
      isUserAction: true,
    };

    const k1 = `${tId}::${rawPKey}`;
    const k2 = `${tId}::${cleanPKey}`;
    const ex1 = targetVault[k1];
    if (!ex1 || ts > (ex1.updatedAt || 0)) {
      targetVault[k1] = entry;
      changed = true;
    }
    const ex2 = targetVault[k2];
    if (!ex2 || ts > (ex2.updatedAt || 0)) {
      targetVault[k2] = entry;
      changed = true;
    }
  });
  return changed;
}

function rescueFromSnapshotObject(
  snap: any,
  targetVault: Record<string, PillarVaultEntry>
): { vaultChanged: boolean; rescuedSessions: StudySession[]; rescuedSubjects: SubjectInfo[] } {
  const result = {
    vaultChanged: false,
    rescuedSessions: [] as StudySession[],
    rescuedSubjects: [] as SubjectInfo[],
  };
  if (!snap || typeof snap !== 'object') return result;

  if (snap.vault && typeof snap.vault === 'object') {
    if (mergeVaultDictionaryIntoTarget(targetVault, snap.vault)) {
      result.vaultChanged = true;
    }
  }
  if (snap.pillarVault && typeof snap.pillarVault === 'object') {
    if (mergeVaultDictionaryIntoTarget(targetVault, snap.pillarVault)) {
      result.vaultChanged = true;
    }
  }
  if (Array.isArray(snap.sessions)) {
    result.rescuedSessions = snap.sessions.filter((s: any) => s && s.id);
  }
  if (Array.isArray(snap.subjects)) {
    result.rescuedSubjects = snap.subjects.filter((s: any) => s && s.id);
  }
  return result;
}

function rescueGraduatedSRSIntoVault(_targetVault: Record<string, PillarVaultEntry>): boolean {
  // Permanently disabled: Never synthesize mastered pillars automatically.
  // The user's explicit taps and canonical Notion defaults are the authoritative truth.
  return false;
}

function ensureStorageMigrated(): void {
  if (hasRunStorageMigration || typeof window === 'undefined') return;
  hasRunStorageMigration = true;

  try {
    // 1. Load & sanitize Vault v2 (strip poisoned test entry, preserve all genuine user actions)
    const existingV2Raw = localStorage.getItem(VAULT_KEY);
    const v2Vault: Record<string, PillarVaultEntry> = {};
    let vaultDirty = false;

    if (existingV2Raw) {
      try {
        const parsed = JSON.parse(existingV2Raw);
        Object.entries(parsed).forEach(([k, val]: [string, any]) => {
          if (val?.updatedAt === POISON_TEST_TS) {
            vaultDirty = true;
            return;
          }
          if (k.includes('::') && isGenuineUserAction(val)) {
            const [tId, rawPKey] = k.split('::');
            const cleanPKey = normalizePillarKey(val.pillarKey || rawPKey);
            const normalizedEntry: PillarVaultEntry = {
              theoryId: val.theoryId || tId,
              pillarKey: cleanPKey,
              status: val.status,
              lockCount: val.lockCount ?? (val.status === 'mastered' ? 2 : val.status === 'learning' ? 1 : 0),
              updatedAt: val.updatedAt || 1,
              isUserAction: true,
            };
            v2Vault[k] = normalizedEntry;
            v2Vault[`${normalizedEntry.theoryId}::${cleanPKey}`] = normalizedEntry;
          }
        });
      } catch {}
    }

    // 2. Migrate Vault v1 -> Vault v2 (accept v1 entries even if isUserAction was omitted!)
    const v1Raw = localStorage.getItem(LEGACY_VAULT_KEY);
    if (v1Raw) {
      try {
        const v1Parsed = JSON.parse(v1Raw);
        if (mergeVaultDictionaryIntoTarget(v2Vault, v1Parsed)) {
          vaultDirty = true;
        }
      } catch {}
      localStorage.removeItem(LEGACY_VAULT_KEY);
    }

    // 3. Rescue vault, sessions, and subject hours from ALL localStorage snapshots (snapshot_latest + dated snapshots)
    const snapshotSessionsPool: StudySession[] = [];
    const snapshotSubjectsPool: SubjectInfo[][] = [];

    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith('tax_exam_snapshot_')) {
        try {
          const snapRaw = localStorage.getItem(k);
          if (snapRaw) {
            const snap = JSON.parse(snapRaw);
            const rescued = rescueFromSnapshotObject(snap, v2Vault);
            if (rescued.vaultChanged) vaultDirty = true;
            if (rescued.rescuedSessions.length > 0) snapshotSessionsPool.push(...rescued.rescuedSessions);
            if (rescued.rescuedSubjects.length > 0) snapshotSubjectsPool.push(rescued.rescuedSubjects);
          }
        } catch {}
      }
    }

    // Merge rescued sessions if any real sessions were found in snapshots
    if (snapshotSessionsPool.length > 0) {
      try {
        const curSesRaw = localStorage.getItem(STORAGE_KEYS.SESSIONS);
        const curSes: StudySession[] = curSesRaw ? JSON.parse(curSesRaw) : INITIAL_STUDY_SESSIONS;
        const sesMap = new Map<string, StudySession>();
        curSes.forEach((s) => {
          if (s?.id) sesMap.set(s.id, s);
        });
        let addedSes = false;
        snapshotSessionsPool.forEach((s) => {
          if (s?.id && !sesMap.has(s.id)) {
            sesMap.set(s.id, s);
            addedSes = true;
          }
        });
        if (addedSes) {
          const mergedSes = Array.from(sesMap.values()).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
          safeSetLocalStorage(STORAGE_KEYS.SESSIONS, JSON.stringify(mergedSes));
          idbSet(STORAGE_KEYS.SESSIONS, mergedSes).catch(() => {});
        }
      } catch {}
    }

    // Merge rescued subject hours (Math.max) if snapshots had higher hours
    if (snapshotSubjectsPool.length > 0) {
      try {
        const curSubRaw = localStorage.getItem(STORAGE_KEYS.SUBJECTS);
        const curSubs: SubjectInfo[] = curSubRaw ? JSON.parse(curSubRaw) : INITIAL_SUBJECTS;
        let subUpdated = false;
        const nextSubs = curSubs.map((sub) => {
          let maxH = sub.currentHours || 0;
          snapshotSubjectsPool.forEach((pool) => {
            const match = pool.find((p) => p.id === sub.id);
            if (match && (match.currentHours || 0) > maxH) {
              maxH = match.currentHours;
            }
          });
          if (maxH > (sub.currentHours || 0)) {
            subUpdated = true;
            return { ...sub, currentHours: maxH };
          }
          return sub;
        });
        if (subUpdated) {
          safeSetLocalStorage(STORAGE_KEYS.SUBJECTS, JSON.stringify(nextSubs));
          idbSet(STORAGE_KEYS.SUBJECTS, nextSubs).catch(() => {});
        }
      } catch {}
    }

    // 4. Rescue graduated SRS theories into vault if their vault records were lost
    if (rescueGraduatedSRSIntoVault(v2Vault)) {
      vaultDirty = true;
    }

    // 5. Sanitize existing TheoryProgressDelta for poisoned test entry & rescue genuine user actions
    const existingDeltasRaw = localStorage.getItem(STORAGE_KEYS.THEORY_DELTAS);
    if (existingDeltasRaw) {
      try {
        const parsedDeltas = JSON.parse(existingDeltasRaw);
        if (Array.isArray(parsedDeltas)) {
          let deltasDirty = false;
          const initMap = new Map<string, TheoryItem>();
          INITIAL_THEORIES.forEach((it) => {
            initMap.set(it.id, it);
            initMap.set(it.theoryNumber, it);
          });

          parsedDeltas.forEach((d: TheoryProgressDelta) => {
            if (!d?.pillarStatuses) return;
            const initItem = initMap.get(d.id) || initMap.get(d.theoryNumber);
            const canonical = initItem ? getCanonicalPillarDefaults(initItem) : new Map();

            Object.entries(d.pillarStatuses).forEach(([pk, pv]: [string, any]) => {
              if (!pv) return;
              if (pv.updatedAt === POISON_TEST_TS) {
                delete d.pillarStatuses[pk];
                deltasDirty = true;
                return;
              }
              const cleanPk = normalizePillarKey(pk);
              const def = canonical.get(pk) || canonical.get(cleanPk);
              const isExplicitUser =
                pv.isUserAction === true ||
                (pv.isUserAction === undefined &&
                  ((pv.updatedAt && pv.updatedAt > 0) ||
                    ((pv.status === 'mastered' || pv.status === 'learning') &&
                      (!def || def.status !== pv.status))));

              if (isExplicitUser && d.id) {
                const ts = pv.updatedAt && pv.updatedAt > 0 ? pv.updatedAt : 1;
                const ex = v2Vault[`${d.id}::${cleanPk}`];
                if (!ex || ts > (ex.updatedAt || 0)) {
                  const vEntry: PillarVaultEntry = {
                    theoryId: d.id,
                    pillarKey: cleanPk,
                    status: pv.status,
                    lockCount: pv.lockCount ?? (pv.status === 'mastered' ? 2 : pv.status === 'learning' ? 1 : 0),
                    updatedAt: ts,
                    isUserAction: true,
                  };
                  v2Vault[`${d.id}::${pk}`] = vEntry;
                  v2Vault[`${d.id}::${cleanPk}`] = vEntry;
                  vaultDirty = true;
                }
              }
            });
          });

          if (deltasDirty) {
            safeSetLocalStorage(STORAGE_KEYS.THEORY_DELTAS, JSON.stringify(parsedDeltas));
            idbSet(STORAGE_KEYS.THEORY_DELTAS, parsedDeltas).catch(() => {});
          }
        }
      } catch {}
    }

    // 6. Migrate legacy bloated theory arrays -> compact TheoryProgressDelta
    let legacyItems: TheoryItem[] | null = null;
    for (const lk of LEGACY_BLOATED_THEORY_KEYS) {
      const raw = localStorage.getItem(lk);
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0 && !legacyItems) {
            legacyItems = parsed;
          }
        } catch {}
      }
    }

    if (legacyItems) {
      const initMap = new Map<string, TheoryItem>();
      INITIAL_THEORIES.forEach((it) => {
        initMap.set(it.id, it);
        initMap.set(it.theoryNumber, it);
      });

      const deltas: TheoryProgressDelta[] = legacyItems.map((item) => {
        const initItem = initMap.get(item.id) || initMap.get(item.theoryNumber);
        const canonicalDefaults = initItem ? getCanonicalPillarDefaults(initItem) : new Map();

        const cleanedStatuses: TheoryProgressDelta['pillarStatuses'] = {};
        if (item.pillarStatuses) {
          Object.entries(item.pillarStatuses).forEach(([pk, pv]) => {
            if (!pv || pv.updatedAt === POISON_TEST_TS) return;
            const cleanPk = normalizePillarKey(pk);
            const def = canonicalDefaults.get(pk) || canonicalDefaults.get(cleanPk);
            const isUser =
              pv.isUserAction === true ||
              (pv.isUserAction !== false &&
                ((pv.updatedAt && pv.updatedAt > 0) ||
                  ((pv.status === 'mastered' || pv.status === 'learning') &&
                    (!def || def.status !== pv.status))));

            const statEntry = {
              status: pv.status,
              lockCount: pv.lockCount ?? (pv.status === 'mastered' ? 2 : pv.status === 'learning' ? 1 : 0),
              updatedAt: isUser ? pv.updatedAt || 1 : 0,
              isUserAction: isUser,
            };
            cleanedStatuses[pk] = statEntry;
            cleanedStatuses[cleanPk] = statEntry;

            if (isUser && initItem) {
              const k1 = `${initItem.id}::${pk}`;
              const k2 = `${initItem.id}::${cleanPk}`;
              const ex1 = v2Vault[k1] || v2Vault[k2];
              const ts = statEntry.updatedAt || 1;
              if (!ex1 || ts > (ex1.updatedAt || 0)) {
                const vEntry: PillarVaultEntry = {
                  theoryId: initItem.id,
                  pillarKey: cleanPk,
                  status: pv.status,
                  lockCount: statEntry.lockCount,
                  updatedAt: ts,
                  isUserAction: true,
                };
                v2Vault[k1] = vEntry;
                v2Vault[k2] = vEntry;
                vaultDirty = true;
              }
            }
          });
        }

        const isCustom = !initItem;
        return {
          id: initItem ? initItem.id : item.id,
          theoryNumber: initItem ? initItem.theoryNumber : item.theoryNumber,
          pillarStatuses: cleanedStatuses,
          currentStage: item.currentStage || 1,
          bestScore: item.bestScore || 0,
          bestTimeSeconds: item.bestTimeSeconds || 0,
          history: item.history || [],
          lastPracticed: item.lastPracticed,
          ...(isCustom ? { isCustomTheory: true, fullCustomItem: item } : {}),
        };
      });

      if (!existingDeltasRaw || existingDeltasRaw === '[]') {
        safeSetLocalStorage(STORAGE_KEYS.THEORY_DELTAS, JSON.stringify(deltas));
        idbSet(STORAGE_KEYS.THEORY_DELTAS, deltas).catch(() => {});
      }
    }

    if (vaultDirty) {
      safeSetLocalStorage(VAULT_KEY, JSON.stringify(v2Vault));
      idbSet(VAULT_KEY, v2Vault).catch(() => {});
    }

    // Purge legacy bloated keys only after migration
    LEGACY_BLOATED_THEORY_KEYS.forEach((lk) => {
      try {
        localStorage.removeItem(lk);
      } catch {}
    });
  } catch (e) {
    console.warn('Storage migration warning:', e);
  }
}

let memVault: Record<string, PillarVaultEntry> | null = null;
let memVaultVersion = 0;
let memTheories: TheoryItem[] | null = null;
let memTheoryDeltas: TheoryProgressDelta[] | null = null;
let memAnkiCards: AnkiCard[] | null = null;
let memSessions: StudySession[] | null = null;
let memCalculations: CalculationItem[] | null = null;
let memSubjects: SubjectInfo[] | null = null;
let memDailyMirror: Record<string, string> | null = null;
let memDailyMeta: Record<string, number> | null = null;
let memFsrsSettings: FsrsSettings | null = null;
let memFsrsLogs: AnkiReviewLog[] | null = null;
let memAnkiMistakeLogs: Record<string, AnkiMistakeLog> | null = null;
let memTheoryFiveStageMap: Record<string, TheoryFiveStageProgress> | null = null;
let memThreeDayMap: Record<string, ThreeDayRetentionSchedule> | null = null;
let memMistakeNoteMap: Record<string, MistakeNoteRecord> | null = null;
let memMistakeSupplementsMap: Record<string, MistakeSupplementRecord> | null = null;
let memCalcSpeedStateMap: Record<string, CalcSpeedProgressionState> | null = null;
let memCalcPersonSpeedStateMap: Record<string, Record<string, CalcSpeedProgressionState>> | null = null;
let memTheoryAiSupportMap: Record<string, TheoryAiSupportRecord> | null = null;
const THEORY_AI_SUPPORT_STORAGE_KEY = 'tax_exam_notion_os_theory_ai_support_v1';
let memTheorySrsBySubject: Partial<Record<SubjectId, Record<string, TheorySRSData>>> = {};
let memAnkiMonthlyCounts: Record<string, Record<string, number>> = {};
let memCustomAnkiDecks: string[] | null = null;
let memCustomAnkiMistakeTags: string[] | null = null;
let lastFsrsCardMirrorHash = '';
let lastCalcSpeedMirrorHash = '';
let lastCalcPersonSpeedMirrorHash = '';

const pendingIdbTimers: Record<string, ReturnType<typeof setTimeout>> = {};
const pendingIdbPayloads: Record<string, any> = {};
let snapshotTimer: ReturnType<typeof setTimeout> | null = null;
let lastPrunedSnapshotDate = '';
let lastTrackerIdbWriteAt = 0;

let pendingTheoriesTimer: ReturnType<typeof setTimeout> | null = null;
let pendingTheoriesPayload: TheoryItem[] | null = null;
let pendingAnkiCardsTimer: ReturnType<typeof setTimeout> | null = null;
let pendingAnkiCardsPayload: AnkiCard[] | null = null;
let hasRegisteredFlushHooks = false;

function scheduleIdbSet(key: string, value: any, delayMs = 450): void {
  if (pendingIdbTimers[key]) {
    clearTimeout(pendingIdbTimers[key]);
  }
  pendingIdbPayloads[key] = value;
  pendingIdbTimers[key] = setTimeout(() => {
    delete pendingIdbTimers[key];
    const payload = pendingIdbPayloads[key];
    delete pendingIdbPayloads[key];
    idbSet(key, payload).catch(() => {});
  }, delayMs);
}

function flushPendingBulkWrites(): void {
  if (pendingTheoriesTimer) {
    clearTimeout(pendingTheoriesTimer);
    pendingTheoriesTimer = null;
  }
  if (pendingTheoriesPayload) {
    const payload = pendingTheoriesPayload;
    pendingTheoriesPayload = null;
    StorageService.saveTheories(payload, true);
  }
  if (pendingAnkiCardsTimer) {
    clearTimeout(pendingAnkiCardsTimer);
    pendingAnkiCardsTimer = null;
  }
  if (pendingAnkiCardsPayload) {
    const payload = pendingAnkiCardsPayload;
    pendingAnkiCardsPayload = null;
    StorageService.saveAnkiCards(payload, true);
  }
  Object.keys(pendingIdbTimers).forEach((key) => {
    clearTimeout(pendingIdbTimers[key]);
    delete pendingIdbTimers[key];
    const payload = pendingIdbPayloads[key];
    delete pendingIdbPayloads[key];
    if (payload !== undefined) {
      idbSet(key, payload).catch(() => {});
    }
  });
}

function ensureFlushLifecycleHooks(): void {
  if (hasRegisteredFlushHooks || typeof window === 'undefined') return;
  hasRegisteredFlushHooks = true;
  window.addEventListener('pagehide', flushPendingBulkWrites);
  window.addEventListener('beforeunload', flushPendingBulkWrites);
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        flushPendingBulkWrites();
      }
    });
  }
}

export const StorageService = {
  getPillarVaultVersion(): number {
    return memVaultVersion;
  },

  // Direct Pillar Vault Access (Indexed by both raw and normalized keys for 100% collision-free recall)
  getPillarVault(): Record<string, PillarVaultEntry> {
    if (memVault) return memVault;
    ensureStorageMigrated();
    try {
      const raw = localStorage.getItem(VAULT_KEY);
      if (!raw) {
        memVault = {};
        return memVault;
      }
      const parsed = JSON.parse(raw);
      const clean: Record<string, PillarVaultEntry> = {};
      Object.entries(parsed).forEach(([k, v]: [string, any]) => {
        if (!k.includes('::') || !v || v.updatedAt === POISON_TEST_TS) return;
        if (isGenuineUserAction(v)) {
          const [tId, pKey] = k.split('::');
          const normKey = normalizePillarKey(v.pillarKey || pKey);
          const normalized: PillarVaultEntry = {
            theoryId: v.theoryId || tId,
            pillarKey: normKey,
            status: v.status,
            lockCount: v.lockCount ?? (v.status === 'mastered' ? 2 : v.status === 'learning' ? 1 : 0),
            updatedAt: v.updatedAt || 1,
            isUserAction: true,
          };
          clean[k] = normalized;
          if (normKey && !clean[`${tId}::${normKey}`]) {
            clean[`${tId}::${normKey}`] = normalized;
          }
        }
      });
      memVault = clean;
      return clean;
    } catch {
      memVault = {};
      return {};
    }
  },

  // Record an explicit single pillar tap by user (◎, ○, or ❌)
  // Stamped with Date.now() + isUserAction: true so intentional downgrades (◎ -> ○ / ❌) stick 100%
  recordPillarTap(
    theoryId: string,
    pillarKey: string,
    status: 'mastered' | 'learning' | 'weak',
    lockCount: number
  ): void {
    try {
      const vault = this.getPillarVault();
      const now = Date.now();
      const normKey = normalizePillarKey(pillarKey);
      const entry: PillarVaultEntry = {
        theoryId,
        pillarKey: normKey,
        status,
        lockCount,
        updatedAt: now,
        isUserAction: true,
      };
      vault[`${theoryId}::${pillarKey}`] = entry;
      vault[`${theoryId}::${normKey}`] = entry;
      memVaultVersion++;
      safeSetLocalStorage(VAULT_KEY, JSON.stringify(vault));
      this.setLocalTimestamp(now);
      scheduleIdbSet(VAULT_KEY, vault, 400);
      this.saveDailySnapshot(false);
    } catch (e) {
      console.warn('Failed to record pillar tap in vault:', e);
    }
  },

  // Record batch pillar updates (e.g., Lv.1-Lv.5 stage toggle rollback or AI grading)
  recordBatchPillarTaps(
    theoryId: string,
    updates: Array<{ pillarKey: string; status: 'mastered' | 'learning' | 'weak'; lockCount: number }>
  ): void {
    try {
      const vault = this.getPillarVault();
      const now = Date.now();
      updates.forEach(({ pillarKey, status, lockCount }) => {
        const normKey = normalizePillarKey(pillarKey);
        const entry: PillarVaultEntry = {
          theoryId,
          pillarKey: normKey,
          status,
          lockCount,
          updatedAt: now,
          isUserAction: true,
        };
        vault[`${theoryId}::${pillarKey}`] = entry;
        vault[`${theoryId}::${normKey}`] = entry;
      });
      memVaultVersion++;
      safeSetLocalStorage(VAULT_KEY, JSON.stringify(vault));
      this.setLocalTimestamp(now);
      scheduleIdbSet(VAULT_KEY, vault, 400);
      this.saveDailySnapshot(false);
    } catch (e) {
      console.warn('Failed to batch record pillar taps in vault:', e);
    }
  },

  // Compact Daily Snapshot (< 15KB) in JST (coalesced by default to keep taps 0ms instant)
  saveDailySnapshot(immediate: boolean = false): void {
    const run = () => {
      try {
        const today = getJSTDateString();
        const snapshot = {
          date: today,
          timestamp: Date.now(),
          vault: this.getPillarVault(),
          sessions: this.getSessions(),
          subjects: this.getSubjects(),
        };
        const serialized = JSON.stringify(snapshot);
        safeSetLocalStorage('tax_exam_snapshot_latest', serialized);
        scheduleIdbSet('tax_exam_snapshot_latest', snapshot, 400);

        if (lastPrunedSnapshotDate !== today) {
          lastPrunedSnapshotDate = today;
          for (let i = localStorage.length - 1; i >= 0; i--) {
            const k = localStorage.key(i);
            if (k && k.startsWith('tax_exam_snapshot_') && k !== 'tax_exam_snapshot_latest' && k !== `tax_exam_snapshot_${today}`) {
              localStorage.removeItem(k);
            }
          }
        }
        safeSetLocalStorage(`tax_exam_snapshot_${today}`, serialized);
      } catch {}
    };

    if (immediate) {
      if (snapshotTimer) {
        clearTimeout(snapshotTimer);
        snapshotTimer = null;
      }
      run();
      return;
    }

    if (snapshotTimer) clearTimeout(snapshotTimer);
    snapshotTimer = setTimeout(() => {
      snapshotTimer = null;
      run();
    }, 1500);
  },

  // Sync User ID & Version Helpers
  getSyncUserId(): string {
    const uid = getSyncUserId();
    idbSet('tax_exam_sync_user_id', uid).catch(() => {});
    return uid;
  },

  setSyncUserId(newId: string): string {
    const cleaned = (newId || '').trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
    const finalId = cleaned || getSyncUserId();
    safeSetLocalStorage('tax_exam_sync_user_id', finalId);
    idbSet('tax_exam_sync_user_id', finalId).catch(() => {});
    return finalId;
  },

  getLocalSyncVersion(): number {
    try {
      const v = localStorage.getItem('tax_exam_sync_version');
      return v ? parseInt(v, 10) : 0;
    } catch {
      return 0;
    }
  },

  setLocalSyncVersion(ver: number) {
    try {
      safeSetLocalStorage('tax_exam_sync_version', String(ver));
      idbSet('tax_exam_sync_version', ver).catch(() => {});
    } catch {}
  },

  async getPreFixBackupJson(): Promise<string | null> {
    try {
      const idbAll = await idbGetAll();
      const snap = idbAll['tax_exam_pre_fix_backup_v2'];
      if (snap) return JSON.stringify(snap, null, 2);
    } catch {}
    return null;
  },

  // Hydrate from IndexedDB on app boot (First-boot emergency backup + full bidirectional merge of LocalStorage & IndexedDB)
  async hydrateFromIndexedDB(): Promise<boolean> {
    ensureStorageMigrated();
    let restoredAnything = false;

    try {
      const idbAll = await idbGetAll();

      // 0. MANDATORY FIRST-BOOT SAFETY BACKUP (raw localStorage + raw IndexedDB -> JSON in IDB & server)
      const backupDoneLocal = localStorage.getItem('tax_exam_auto_backup_v2_done');
      const backupDoneIdb = idbAll['tax_exam_auto_backup_v2_done'];
      if (!backupDoneLocal && !backupDoneIdb) {
        try {
          const rawLocalStorage: Record<string, string> = {};
          for (let i = 0; i < localStorage.length; i++) {
            const k = localStorage.key(i);
            if (k) {
              const v = localStorage.getItem(k);
              if (v !== null) rawLocalStorage[k] = v;
            }
          }
          const safetySnapshot = {
            createdAt: new Date().toISOString(),
            version: 'pre_merge_fix_v2',
            userId: getSyncUserId(),
            rawLocalStorage,
            rawIndexedDB: idbAll,
          };
          await idbSet('tax_exam_pre_fix_backup_v2', safetySnapshot);
          await idbSet('tax_exam_auto_backup_v2_done', true);
          safeSetLocalStorage('tax_exam_auto_backup_v2_done', 'true');
          // Non-blocking server backup archive
          fetch('/api/sync/backup', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId: getSyncUserId(), snapshot: safetySnapshot }),
          }).catch(() => {});
        } catch (backupErr) {
          console.warn('Pre-migration emergency backup warning:', backupErr);
        }
      }

      // Restore sync userId / version from IDB if localStorage was wiped
      if (!localStorage.getItem('tax_exam_sync_user_id') && typeof idbAll['tax_exam_sync_user_id'] === 'string') {
        safeSetLocalStorage('tax_exam_sync_user_id', idbAll['tax_exam_sync_user_id']);
      } else {
        const curSyncUid = getSyncUserId();
        if (idbAll['tax_exam_sync_user_id'] !== curSyncUid) {
          await idbSet('tax_exam_sync_user_id', curSyncUid);
        }
      }
      if (typeof idbAll['tax_exam_sync_version'] === 'number') {
        const curVer = this.getLocalSyncVersion();
        if (idbAll['tax_exam_sync_version'] > curVer) {
          this.setLocalSyncVersion(idbAll['tax_exam_sync_version']);
        }
      }

      const localVault = this.getPillarVault();
      let vaultChanged = false;

      // 1. Merge Vault from IDB (v2, v1, and all snapshots stored in IDB!)
      if (idbAll[VAULT_KEY] && mergeVaultDictionaryIntoTarget(localVault, idbAll[VAULT_KEY])) {
        vaultChanged = true;
      }
      if (idbAll[LEGACY_VAULT_KEY] && mergeVaultDictionaryIntoTarget(localVault, idbAll[LEGACY_VAULT_KEY])) {
        vaultChanged = true;
      }

      const idbSnapshotSessions: StudySession[] = [];
      const idbSnapshotSubjects: SubjectInfo[][] = [];

      Object.entries(idbAll).forEach(([idbKey, idbVal]) => {
        if (idbKey.startsWith('tax_exam_snapshot_') && idbVal && typeof idbVal === 'object') {
          const rescued = rescueFromSnapshotObject(idbVal, localVault);
          if (rescued.vaultChanged) vaultChanged = true;
          if (rescued.rescuedSessions.length > 0) idbSnapshotSessions.push(...rescued.rescuedSessions);
          if (rescued.rescuedSubjects.length > 0) idbSnapshotSubjects.push(rescued.rescuedSubjects);
        }
      });

      // 2. Bidirectional Merge DailyMenuState (LocalStorage + IDB using timestamps & OR-merge!)
      const idbDaily = idbAll['tax_exam_daily_menu_mirror'] as Record<string, string> | undefined;
      if (idbDaily && typeof idbDaily === 'object') {
        const currentDaily = this.getDailyMenuState();
        const mergedDaily = mergeDailyMenuDictionaries(currentDaily, idbDaily);
        let dailyRestored = false;
        Object.entries(mergedDaily).forEach(([dk, dv]) => {
          if (currentDaily[dk] !== dv && typeof dv === 'string') {
            safeSetLocalStorage(dk, dv);
            dailyRestored = true;
          }
        });
        const idbDailyKeys = Object.keys(idbDaily);
        const mergedDailyKeys = Object.keys(mergedDaily);
        const idbDailyChanged =
          dailyRestored ||
          idbDailyKeys.length !== mergedDailyKeys.length ||
          mergedDailyKeys.some((dk) => idbDaily[dk] !== mergedDaily[dk]);
        if (dailyRestored) {
          memDailyMirror = null;
          memDailyMeta = null;
          restoredAnything = true;
        }
        memDailyMirror = mergedDaily;
        if (idbDailyChanged) {
          await idbSet('tax_exam_daily_menu_mirror', mergedDaily);
        }
      }

      // 3. Rescue genuine user pillar evaluations AND always merge IDB + LocalStorage TheoryDeltas
      const idbDeltas = idbAll[STORAGE_KEYS.THEORY_DELTAS] as TheoryProgressDelta[] | undefined;
      if (Array.isArray(idbDeltas) && idbDeltas.length > 0) {
        const initMap = new Map<string, TheoryItem>();
        INITIAL_THEORIES.forEach((it) => {
          initMap.set(it.id, it);
          initMap.set(it.theoryNumber, it);
        });

        idbDeltas.forEach((d) => {
          if (!d?.pillarStatuses || !d.id) return;
          const initItem = initMap.get(d.id) || initMap.get(d.theoryNumber);
          const canonical = initItem ? getCanonicalPillarDefaults(initItem) : new Map();
          Object.entries(d.pillarStatuses).forEach(([pk, pv]: [string, any]) => {
            if (!pv || pv.updatedAt === POISON_TEST_TS) return;
            const cleanPk = normalizePillarKey(pk);
            const def = canonical.get(pk) || canonical.get(cleanPk);
            const isExplicitUser =
              pv.isUserAction === true ||
              (pv.isUserAction === undefined &&
                ((pv.updatedAt && pv.updatedAt > 0) ||
                  def?.status !== pv.status));
            if (isExplicitUser) {
              const ts = pv.updatedAt && pv.updatedAt > 0 ? pv.updatedAt : 1;
              const ex = localVault[`${d.id}::${cleanPk}`];
              if (!ex || ts > (ex.updatedAt || 0)) {
                const entry: PillarVaultEntry = {
                  theoryId: d.id,
                  pillarKey: cleanPk,
                  status: pv.status,
                  lockCount: pv.lockCount ?? (pv.status === 'mastered' ? 2 : pv.status === 'learning' ? 1 : 0),
                  updatedAt: ts,
                  isUserAction: true,
                };
                localVault[`${d.id}::${pk}`] = entry;
                localVault[`${d.id}::${cleanPk}`] = entry;
                vaultChanged = true;
              }
            }
          });
        });

        const localDeltas = this.getTheoryDeltas();
        const mergedDeltas = mergeTheoryDeltaEntries(localDeltas, idbDeltas);
        const mergedDeltasJson = JSON.stringify(mergedDeltas);
        const existingLocalDeltasJson = localStorage.getItem(STORAGE_KEYS.THEORY_DELTAS);
        if (existingLocalDeltasJson !== mergedDeltasJson) {
          safeSetLocalStorage(STORAGE_KEYS.THEORY_DELTAS, mergedDeltasJson);
          restoredAnything = true;
        }
        if (JSON.stringify(idbDeltas) !== mergedDeltasJson) {
          await idbSet(STORAGE_KEYS.THEORY_DELTAS, mergedDeltas);
        }
      }

      if (vaultChanged) {
        safeSetLocalStorage(VAULT_KEY, JSON.stringify(localVault));
        await idbSet(VAULT_KEY, localVault);
        restoredAnything = true;
      } else if (
        Object.keys(localVault).length > 0 &&
        JSON.stringify(idbAll[VAULT_KEY] || null) !== JSON.stringify(localVault)
      ) {
        await idbSet(VAULT_KEY, localVault);
      }

      // 4. Union-Merge Sessions from IDB + IDB Snapshots by ID (preserve larger minutes for live checkpoints)
      const idbSessions = Array.isArray(idbAll[STORAGE_KEYS.SESSIONS])
        ? (idbAll[STORAGE_KEYS.SESSIONS] as StudySession[])
        : [];
      const combinedCandidateSessions = [...idbSessions, ...idbSnapshotSessions];
      if (combinedCandidateSessions.length > 0) {
        const localSessions = this.getSessions();
        const sessionMap = new Map<string, StudySession>();
        localSessions.forEach((s) => {
          if (s?.id) sessionMap.set(s.id, s);
        });
        let addedOrUpdatedSession = false;
        combinedCandidateSessions.forEach((s) => {
          if (!s?.id) return;
          const existing = sessionMap.get(s.id);
          if (!existing) {
            sessionMap.set(s.id, s);
            addedOrUpdatedSession = true;
          } else if ((s.minutes || 0) > (existing.minutes || 0)) {
            sessionMap.set(s.id, { ...existing, ...s, minutes: Math.max(existing.minutes || 0, s.minutes || 0) });
            addedOrUpdatedSession = true;
          }
        });
        if (addedOrUpdatedSession) {
          const merged = Array.from(sessionMap.values()).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
          safeSetLocalStorage(STORAGE_KEYS.SESSIONS, JSON.stringify(merged));
          await idbSet(STORAGE_KEYS.SESSIONS, merged);
          restoredAnything = true;
        }
      }

      // 4b. Restore AutoStudyTracker state from IDB if localStorage was wiped on restart
      const idbTracker = idbAll[AUTO_TRACKER_STORAGE_KEY] as AutoTrackerState | undefined;
      if (idbTracker && typeof idbTracker === 'object') {
        const localTracker = this.getAutoTrackerStateSync();
        const bestTracker = pickNewerAutoTrackerState(localTracker, idbTracker);
        if (bestTracker) {
          const bestTrackerJson = JSON.stringify(bestTracker);
          if (localStorage.getItem(AUTO_TRACKER_STORAGE_KEY) !== bestTrackerJson) {
            safeSetLocalStorage(AUTO_TRACKER_STORAGE_KEY, bestTrackerJson);
          }
          if (JSON.stringify(idbTracker) !== bestTrackerJson) {
            await idbSet(AUTO_TRACKER_STORAGE_KEY, bestTracker);
          }
          if (!localTracker || bestTracker.elapsedSeconds > localTracker.elapsedSeconds) {
            restoredAnything = true;
          }
        }
      }

      // 5. Merge Subjects by Math.max of currentHours across localStorage, IDB, IDB snapshots, and sessions!
      const idbSubs = Array.isArray(idbAll[STORAGE_KEYS.SUBJECTS])
        ? (idbAll[STORAGE_KEYS.SUBJECTS] as SubjectInfo[])
        : [];
      const allSubPools: SubjectInfo[][] = [];
      if (idbSubs.length > 0) allSubPools.push(idbSubs);
      if (idbSnapshotSubjects.length > 0) allSubPools.push(...idbSnapshotSubjects);

      if (allSubPools.length > 0) {
        const localSubs = this.getSubjects();
        let subsChanged = false;
        const mergedSubs = localSubs.map((sub) => {
          let maxHours = sub.currentHours || 0;
          allSubPools.forEach((pool) => {
            const m = pool.find((p) => p?.id === sub.id);
            if (m && (m.currentHours || 0) > maxHours) {
              maxHours = m.currentHours;
            }
          });
          if (maxHours > (sub.currentHours || 0)) {
            subsChanged = true;
            return { ...sub, currentHours: maxHours };
          }
          return sub;
        });
        if (subsChanged) {
          safeSetLocalStorage(STORAGE_KEYS.SUBJECTS, JSON.stringify(mergedSubs));
          await idbSet(STORAGE_KEYS.SUBJECTS, mergedSubs);
          restoredAnything = true;
        }
      }

      // 6. MERGE Calculations, AnkiCards, Milestones, ChatMessages between LocalStorage & IDB ONLY writing when changed
      const idbCalcs = idbAll[STORAGE_KEYS.CALCULATIONS] as CalculationItem[] | undefined;
      if (Array.isArray(idbCalcs) && idbCalcs.length > 0) {
        const localCalcs = this.getCalculations();
        const mergedCalcs = mergeCalculationEntries(localCalcs, idbCalcs);
        const mergedCalcsJson = JSON.stringify(mergedCalcs);
        if (localStorage.getItem(STORAGE_KEYS.CALCULATIONS) !== mergedCalcsJson) {
          safeSetLocalStorage(STORAGE_KEYS.CALCULATIONS, mergedCalcsJson);
          restoredAnything = true;
        }
        if (JSON.stringify(idbCalcs) !== mergedCalcsJson) {
          await idbSet(STORAGE_KEYS.CALCULATIONS, mergedCalcs);
        }
      }

      const idbCardsRaw = idbAll[STORAGE_KEYS.ANKI_CARDS];
      const idbCards = unpackStoredAnkiCards(idbCardsRaw);
      if (Array.isArray(idbCards) && idbCards.length > 0) {
        const localCards = this.getAnkiCards();
        const mergedCards = mergeAnkiCardEntries(localCards, idbCards);
        const compactIdbCards = packCompactAnkiCards(mergedCards);
        const compactIdbCardsJson = JSON.stringify(compactIdbCards);
        if (localStorage.getItem(STORAGE_KEYS.ANKI_CARDS) !== compactIdbCardsJson) {
          safeSetLocalStorage(STORAGE_KEYS.ANKI_CARDS, compactIdbCardsJson);
          restoredAnything = true;
        }
        if (JSON.stringify(idbCardsRaw) !== compactIdbCardsJson) {
          await idbSet(STORAGE_KEYS.ANKI_CARDS, compactIdbCards);
        }
      }

      const idbMilestones = idbAll[STORAGE_KEYS.MILESTONES] as MonthlyMilestone[] | undefined;
      if (Array.isArray(idbMilestones) && idbMilestones.length > 0) {
        const localMs = this.getMilestones();
        const mergedMs = mergeMilestoneEntries(localMs, idbMilestones);
        const mergedMsJson = JSON.stringify(mergedMs);
        if (localStorage.getItem(STORAGE_KEYS.MILESTONES) !== mergedMsJson) {
          safeSetLocalStorage(STORAGE_KEYS.MILESTONES, mergedMsJson);
          restoredAnything = true;
        }
        if (JSON.stringify(idbMilestones) !== mergedMsJson) {
          await idbSet(STORAGE_KEYS.MILESTONES, mergedMs);
        }
      }

      const idbChats = idbAll[STORAGE_KEYS.CHAT_MESSAGES] as TrainerMessage[] | undefined;
      if (Array.isArray(idbChats) && idbChats.length > 0) {
        const locChats = this.getChatMessages();
        const chatMap = new Map<string, TrainerMessage>();
        locChats.forEach((m) => { if (m?.id) chatMap.set(m.id, m); });
        idbChats.forEach((m) => { if (m?.id && !chatMap.has(m.id)) chatMap.set(m.id, m); });
        const mergedChats = Array.from(chatMap.values());
        if (mergedChats.length > locChats.length) {
          safeSetLocalStorage(STORAGE_KEYS.CHAT_MESSAGES, JSON.stringify(mergedChats));
          await idbSet(STORAGE_KEYS.CHAT_MESSAGES, mergedChats);
          restoredAnything = true;
        }
      }
      if (restoredAnything) {
        memVault = null;
        memVaultVersion++;
        memTheories = null;
        memTheoryDeltas = null;
        memAnkiCards = null;
        memSessions = null;
        memCalculations = null;
        memSubjects = null;
        memFsrsSettings = null;
        memFsrsLogs = null;
        memAnkiMistakeLogs = null;
        memTheoryFiveStageMap = null;
        memThreeDayMap = null;
        memMistakeNoteMap = null;
        memMistakeSupplementsMap = null;
        memCalcSpeedStateMap = null;
        memCalcPersonSpeedStateMap = null;
        memTheoryAiSupportMap = null;
        memTheorySrsBySubject = {};
        memAnkiMonthlyCounts = {};
        memCustomAnkiDecks = null;
        memCustomAnkiMistakeTags = null;
        hasRunMistakeNoteBackfill = false;
      }
    } catch (e) {
      console.warn('IndexedDB hydration warning:', e);
    }

    return restoredAnything;
  },

  getSubjects(): SubjectInfo[] {
    if (memSubjects) return memSubjects;
    try {
      const data = localStorage.getItem(STORAGE_KEYS.SUBJECTS);
      const subjects: SubjectInfo[] = data ? JSON.parse(data) : INITIAL_SUBJECTS;
      const sessions = this.getSessions();
      memSubjects = subjects.map((sub) => {
        const mins = sessions
          .filter((s) => s.subjectId === sub.id && s.minutes > 0)
          .reduce((sum, s) => sum + s.minutes, 0);
        const sessionHours = Math.round((mins / 60) * 10) / 10;
        return {
          ...sub,
          currentHours: Math.max(sub.currentHours || 0, sessionHours),
        };
      });
      return memSubjects;
    } catch {
      return INITIAL_SUBJECTS;
    }
  },

  saveSubjects(subjects: SubjectInfo[]) {
    memSubjects = subjects;
    safeSetLocalStorage(STORAGE_KEYS.SUBJECTS, JSON.stringify(subjects));
    idbSet(STORAGE_KEYS.SUBJECTS, subjects).catch(() => {});
  },

  getTheoryDeltas(): TheoryProgressDelta[] {
    if (memTheoryDeltas) return memTheoryDeltas;
    ensureStorageMigrated();
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.THEORY_DELTAS);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          memTheoryDeltas = parsed;
          return memTheoryDeltas;
        }
      }
    } catch {}
    memTheoryDeltas = [];
    return memTheoryDeltas;
  },

  getTheories(): TheoryItem[] {
    if (memTheories) return memTheories;
    ensureStorageMigrated();
    try {
      const storedDeltas = this.getTheoryDeltas();
      const storedMap = new Map<string, TheoryProgressDelta>();
      const customTheories: TheoryItem[] = [];

      for (const delta of storedDeltas) {
        if (delta.id === 'res-th-6-1' || delta.theoryNumber === '6-1') continue;
        if (delta.id) storedMap.set(delta.id, delta);
        if (delta.theoryNumber) storedMap.set(delta.theoryNumber, delta);
        if (delta.isCustomTheory && delta.fullCustomItem) {
          customTheories.push(delta.fullCustomItem);
        }
      }

      // Automatic Migration: propagate any legacy 3-4 progress to 3-4A and 3-4B
      const old34 = storedMap.get('res-th-3-4') || storedMap.get('3-4');
      if (old34 && old34.pillarStatuses) {
        if (!storedMap.has('res-th-3-4a') && !storedMap.has('3-4A')) {
          storedMap.set('res-th-3-4a', {
            ...old34,
            id: 'res-th-3-4a',
            theoryNumber: '3-4A',
            pillarStatuses: { ...old34.pillarStatuses },
          });
        }
        if (!storedMap.has('res-th-3-4b') && !storedMap.has('3-4B')) {
          storedMap.set('res-th-3-4b', {
            ...old34,
            id: 'res-th-3-4b',
            theoryNumber: '3-4B',
            pillarStatuses: { ...old34.pillarStatuses },
          });
        }
      }

      const vault = this.getPillarVault();

      const mergedTheories: TheoryItem[] = INITIAL_THEORIES.map((initTheory) => {
        const stored = storedMap.get(initTheory.id) || storedMap.get(initTheory.theoryNumber);
        const canonicalDefaults = getCanonicalPillarDefaults(initTheory);

        const allPillarKeys = new Set<string>([
          ...Array.from(canonicalDefaults.keys()),
          ...(stored?.pillarStatuses ? Object.keys(stored.pillarStatuses) : []),
        ]);

        Object.keys(vault).forEach((vKey) => {
          if (vKey.startsWith(`${initTheory.id}::`)) {
            allPillarKeys.add(vKey.slice(`${initTheory.id}::`.length));
          }
        });

        const mergedPillars: Record<
          string,
          { status: 'mastered' | 'learning' | 'weak'; lockCount: number; updatedAt?: number; isUserAction?: boolean }
        > = {};

        allPillarKeys.forEach((key) => {
          const normKey = normalizePillarKey(key);
          const storedP = stored?.pillarStatuses?.[key] || stored?.pillarStatuses?.[normKey];
          const vEntry = vault[`${initTheory.id}::${key}`] || vault[`${initTheory.id}::${normKey}`];
          const def = canonicalDefaults.get(key) || canonicalDefaults.get(normKey) || { status: 'weak', lockCount: 0 };

          const storedIsUser = Boolean(
            storedP &&
              storedP.updatedAt !== POISON_TEST_TS &&
              (storedP.isUserAction === true ||
                (storedP.isUserAction !== false &&
                  ((storedP.updatedAt && storedP.updatedAt > 0) ||
                    def.status !== storedP.status)))
          );
          const vIsUser = Boolean(vEntry && vEntry.updatedAt !== POISON_TEST_TS && isGenuineUserAction(vEntry));

          let chosen: { status: 'mastered' | 'learning' | 'weak'; lockCount: number; updatedAt?: number; isUserAction?: boolean };

          if (vIsUser && storedIsUser && storedP) {
            const vTime = vEntry.updatedAt || 0;
            const sTime = storedP.updatedAt || 0;
            if (sTime > vTime) {
              chosen = {
                status: storedP.status,
                lockCount: storedP.lockCount ?? (storedP.status === 'mastered' ? 2 : storedP.status === 'learning' ? 1 : 0),
                updatedAt: sTime,
                isUserAction: true,
              };
            } else {
              chosen = {
                status: vEntry.status,
                lockCount: vEntry.lockCount,
                updatedAt: vTime,
                isUserAction: true,
              };
            }
          } else if (vIsUser) {
            chosen = {
              status: vEntry.status,
              lockCount: vEntry.lockCount,
              updatedAt: vEntry.updatedAt,
              isUserAction: true,
            };
          } else if (storedIsUser && storedP) {
            chosen = {
              status: storedP.status,
              lockCount: storedP.lockCount ?? (storedP.status === 'mastered' ? 2 : storedP.status === 'learning' ? 1 : 0),
              updatedAt: storedP.updatedAt || 1,
              isUserAction: true,
            };
          } else {
            chosen = {
              status: def.status,
              lockCount: def.lockCount,
              updatedAt: 0,
              isUserAction: false,
            };
          }

          mergedPillars[key] = chosen;
          mergedPillars[normKey] = chosen;

          if (chosen.isUserAction && (!vEntry || (chosen.updatedAt || 0) > (vEntry.updatedAt || 0))) {
            vault[`${initTheory.id}::${key}`] = {
              theoryId: initTheory.id,
              pillarKey: normKey,
              status: chosen.status,
              lockCount: chosen.lockCount,
              updatedAt: chosen.updatedAt || Date.now(),
              isUserAction: true,
            };
            vault[`${initTheory.id}::${normKey}`] = vault[`${initTheory.id}::${key}`];
          }
        });

        const rawStage = stored?.currentStage || initTheory.currentStage || 1;
        const currentStage = computeStageFromMergedPillars(initTheory, mergedPillars, rawStage);

        const bestScore =
          typeof stored?.bestScore === 'number'
            ? Math.max(stored.bestScore, initTheory.bestScore || 0)
            : initTheory.bestScore || 0;
        const bestTimeSeconds =
          typeof stored?.bestTimeSeconds === 'number' && stored.bestTimeSeconds > 0
            ? stored.bestTimeSeconds
            : initTheory.bestTimeSeconds || 0;
        const history = mergeTheoryHistoryLogs(initTheory.history, stored?.history);
        const lastPracticed = stored?.lastPracticed || initTheory.lastPracticed;

        return {
          ...initTheory,
          pillarStatuses: mergedPillars,
          currentStage,
          bestScore,
          bestTimeSeconds,
          history,
          lastPracticed,
        };
      });

      memTheories = [...customTheories, ...mergedTheories];
      return memTheories;
    } catch (e) {
      console.warn('Error reading theories from storage, falling back to initial:', e);
      return INITIAL_THEORIES;
    }
  },

  saveTheories(theories: TheoryItem[], immediate: boolean = false) {
    ensureStorageMigrated();
    ensureFlushLifecycleHooks();
    memTheories = theories;

    if (!immediate) {
      pendingTheoriesPayload = theories;
      if (pendingTheoriesTimer) clearTimeout(pendingTheoriesTimer);
      pendingTheoriesTimer = setTimeout(() => {
        pendingTheoriesTimer = null;
        const payload = pendingTheoriesPayload;
        pendingTheoriesPayload = null;
        if (payload) {
          this.saveTheories(payload, true);
        }
      }, 250);
      return;
    }

    if (pendingTheoriesTimer) {
      clearTimeout(pendingTheoriesTimer);
      pendingTheoriesTimer = null;
    }
    pendingTheoriesPayload = null;

    try {
      const initIds = getInitialTheoryIdSet();
      const deltas: TheoryProgressDelta[] = theories.map((t) => {
        const isCustom = !initIds.has(t.id);
        return {
          id: t.id,
          theoryNumber: t.theoryNumber,
          pillarStatuses: t.pillarStatuses || {},
          currentStage: t.currentStage || 1,
          bestScore: t.bestScore || 0,
          bestTimeSeconds: t.bestTimeSeconds || 0,
          history: t.history || [],
          lastPracticed: t.lastPracticed,
          ...(isCustom ? { isCustomTheory: true, fullCustomItem: t } : {}),
        };
      });

      memTheoryDeltas = deltas;
      safeSetLocalStorage(STORAGE_KEYS.THEORY_DELTAS, JSON.stringify(deltas));
      scheduleIdbSet(STORAGE_KEYS.THEORY_DELTAS, deltas, 900);

      // Sync ONLY genuine user actions (including intentional weak/❌ downgrades!) to Vault
      const vault = this.getPillarVault();
      let vaultChanged = false;
      theories.forEach((t) => {
        if (!t.pillarStatuses) return;
        Object.entries(t.pillarStatuses).forEach(([k, v]) => {
          if (v && v.isUserAction === true && v.updatedAt !== POISON_TEST_TS) {
            const normK = normalizePillarKey(k);
            const vaultKey = `${t.id}::${k}`;
            const existing = vault[vaultKey];
            const vTime = v.updatedAt || 0;
            const exTime = existing?.updatedAt || 0;
            if (!existing || vTime > exTime || (vTime === exTime && existing.status !== v.status)) {
              const entry: PillarVaultEntry = {
                theoryId: t.id,
                pillarKey: normK,
                status: v.status,
                lockCount: v.lockCount,
                updatedAt: vTime || Date.now(),
                isUserAction: true,
              };
              vault[vaultKey] = entry;
              vault[`${t.id}::${normK}`] = entry;
              vaultChanged = true;
            }
          }
        });
      });

      if (vaultChanged) {
        memVaultVersion++;
        safeSetLocalStorage(VAULT_KEY, JSON.stringify(vault));
        scheduleIdbSet(VAULT_KEY, vault, 900);
      }
    } catch (e) {
      console.error('Failed to save theory deltas:', e);
    }
  },

  getCalcSpeedStateMap(): Record<string, CalcSpeedProgressionState> {
    if (memCalcSpeedStateMap) return memCalcSpeedStateMap;
    try {
      const raw = localStorage.getItem('tax_exam_notion_os_calc_speed_v1');
      if (!raw) {
        const empty: Record<string, CalcSpeedProgressionState> = {};
        memCalcSpeedStateMap = empty;
        return empty;
      }
      const parsed = JSON.parse(raw);
      const clean: Record<string, CalcSpeedProgressionState> =
        parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
      memCalcSpeedStateMap = clean;
      return clean;
    } catch {
      const empty: Record<string, CalcSpeedProgressionState> = {};
      memCalcSpeedStateMap = empty;
      return empty;
    }
  },
  getCalcPersonSpeedStateMap(): Record<string, Record<string, CalcSpeedProgressionState>> {
    if (memCalcPersonSpeedStateMap) return memCalcPersonSpeedStateMap;
    try {
      const raw = localStorage.getItem('tax_exam_notion_os_calc_person_speed_v1');
      if (!raw) {
        const empty: Record<string, Record<string, CalcSpeedProgressionState>> = {};
        memCalcPersonSpeedStateMap = empty;
        return empty;
      }
      const parsed = JSON.parse(raw);
      const clean: Record<string, Record<string, CalcSpeedProgressionState>> =
        parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
      memCalcPersonSpeedStateMap = clean;
      return clean;
    } catch {
      const empty: Record<string, Record<string, CalcSpeedProgressionState>> = {};
      memCalcPersonSpeedStateMap = empty;
      return empty;
    }
  },
  syncCalcSpeedStatesMirror(calcs: CalculationItem[]): void {
    try {
      const mirrorMap: Record<string, CalcSpeedProgressionState> = {};
      const personMirrorMap: Record<string, Record<string, CalcSpeedProgressionState>> = {};
      calcs.forEach((c) => {
        if (c?.id && c.speedState) {
          mirrorMap[c.id] = c.speedState;
        }
        if (c?.id && c.personSpeedStates && Object.keys(c.personSpeedStates).length > 0) {
          personMirrorMap[c.id] = c.personSpeedStates;
        }
      });
      if (Object.keys(mirrorMap).length > 0) {
        const serialized = JSON.stringify(mirrorMap);
        if (serialized !== lastCalcSpeedMirrorHash) {
          lastCalcSpeedMirrorHash = serialized;
          memCalcSpeedStateMap = mirrorMap;
          this.setDailyMenuItem('tax_exam_notion_os_calc_speed_v1', serialized);
        }
      }
      if (Object.keys(personMirrorMap).length > 0) {
        const serializedPerson = JSON.stringify(personMirrorMap);
        if (serializedPerson !== lastCalcPersonSpeedMirrorHash) {
          lastCalcPersonSpeedMirrorHash = serializedPerson;
          memCalcPersonSpeedStateMap = personMirrorMap;
          this.setDailyMenuItem('tax_exam_notion_os_calc_person_speed_v1', serializedPerson);
        }
      }
    } catch {}
  },

  getCalculations(): CalculationItem[] {
    if (memCalculations) return memCalculations;
    try {
      const speedMirror = this.getCalcSpeedStateMap();
      const personSpeedMirror = this.getCalcPersonSpeedStateMap();
      const applyMirror = (items: CalculationItem[]): CalculationItem[] =>
        items.map((c) => {
          let nextItem = c;
          const mirrored = speedMirror[c.id];
          if (mirrored && (mirrored.updatedAt || 0) >= (c.speedState?.updatedAt || 0)) {
            nextItem = { ...nextItem, speedState: mirrored };
          }
          const mirroredPersons = personSpeedMirror[c.id];
          if (mirroredPersons && typeof mirroredPersons === 'object') {
            const mergedPersons: Record<string, CalcSpeedProgressionState> = {
              ...(nextItem.personSpeedStates || {}),
            };
            let changed = false;
            Object.entries(mirroredPersons).forEach(([pName, st]) => {
              if (!pName || !st) return;
              if ((st.updatedAt || 0) >= (mergedPersons[pName]?.updatedAt || 0)) {
                mergedPersons[pName] = st;
                changed = true;
              }
            });
            if (changed) {
              nextItem = { ...nextItem, personSpeedStates: mergedPersons };
            }
          }
          return nextItem;
        });

      const data = localStorage.getItem(STORAGE_KEYS.CALCULATIONS);
      if (!data) {
        memCalculations = applyMirror(INITIAL_CALCULATIONS);
        return memCalculations;
      }
      const parsed = JSON.parse(data);
      if (!Array.isArray(parsed)) {
        memCalculations = applyMirror(INITIAL_CALCULATIONS);
        return memCalculations;
      }
      memCalculations = applyMirror(
        mergeCalculationEntries(INITIAL_CALCULATIONS, parsed as CalculationItem[])
      );
      return memCalculations;
    } catch {
      return INITIAL_CALCULATIONS;
    }
  },
  saveCalculations(calcs: CalculationItem[]) {
    memCalculations = calcs;
    memMistakeNoteMap = null;
    hasRunMistakeNoteBackfill = false;
    safeSetLocalStorage(STORAGE_KEYS.CALCULATIONS, JSON.stringify(calcs));
    scheduleIdbSet(STORAGE_KEYS.CALCULATIONS, calcs, 700);
    this.syncCalcSpeedStatesMirror(calcs);
  },

  getAnkiCards(): AnkiCard[] {
    if (memAnkiCards) return memAnkiCards;
    try {
      const data = localStorage.getItem(STORAGE_KEYS.ANKI_CARDS);
      const parsed = data ? JSON.parse(data) : null;
      const unpacked = parsed ? unpackStoredAnkiCards(parsed) : null;
      memAnkiCards = ensureAnkiCardsMigratedAndSeeded(unpacked || INITIAL_ANKI_CARDS);
      return memAnkiCards;
    } catch {
      return INITIAL_ANKI_CARDS;
    }
  },
  saveAnkiCards(cards: AnkiCard[], immediate: boolean = false) {
    ensureFlushLifecycleHooks();
    memAnkiCards = cards;

    if (!immediate) {
      pendingAnkiCardsPayload = cards;
      if (pendingAnkiCardsTimer) clearTimeout(pendingAnkiCardsTimer);
      pendingAnkiCardsTimer = setTimeout(() => {
        pendingAnkiCardsTimer = null;
        const payload = pendingAnkiCardsPayload;
        pendingAnkiCardsPayload = null;
        if (payload) {
          this.saveAnkiCards(payload, true);
        }
      }, 250);
      return;
    }

    if (pendingAnkiCardsTimer) {
      clearTimeout(pendingAnkiCardsTimer);
      pendingAnkiCardsTimer = null;
    }
    pendingAnkiCardsPayload = null;

    const compactPayload = packCompactAnkiCards(cards);
    safeSetLocalStorage(STORAGE_KEYS.ANKI_CARDS, JSON.stringify(compactPayload));
    scheduleIdbSet(STORAGE_KEYS.ANKI_CARDS, compactPayload, 900);
    this.syncFsrsCardStatesMirror(cards);
  },

  syncFsrsCardStatesMirror(cards: AnkiCard[]): void {
    try {
      const mirrorMap: Record<string, { fsrs?: AnkiCard['fsrs']; cardType?: AnkiCard['cardType']; updatedAt: number }> = {};
      cards.forEach((c) => {
        if (!c || c.isDeleted) return;
        if (c.fsrs || c.cardType) {
          mirrorMap[c.id] = {
            ...(c.fsrs ? { fsrs: c.fsrs } : {}),
            ...(c.cardType ? { cardType: c.cardType } : {}),
            updatedAt: c.updatedAt || 0,
          };
        }
      });
      if (Object.keys(mirrorMap).length === 0) return;
      const serialized = JSON.stringify(mirrorMap);
      if (serialized === lastFsrsCardMirrorHash) return;
      lastFsrsCardMirrorHash = serialized;
      this.setDailyMenuItem('tax_exam_notion_fsrs_card_states_v1', serialized);
    } catch {}
  },

  getFsrsSettings(): FsrsSettings {
    if (memFsrsSettings) return memFsrsSettings;
    try {
      const raw = localStorage.getItem('tax_exam_notion_fsrs_settings_v1');
      if (!raw) {
        memFsrsSettings = getDefaultFsrsSettings();
        return memFsrsSettings;
      }
      memFsrsSettings = normalizeFsrsSettings(JSON.parse(raw));
      return memFsrsSettings;
    } catch {
      memFsrsSettings = getDefaultFsrsSettings();
      return memFsrsSettings;
    }
  },

  saveFsrsSettings(settings: FsrsSettings): FsrsSettings {
    const normalized = normalizeFsrsSettings({ ...settings, updatedAt: Date.now() });
    memFsrsSettings = normalized;
    this.setDailyMenuItem('tax_exam_notion_fsrs_settings_v1', JSON.stringify(normalized));
    window.dispatchEvent(new CustomEvent('tax_exam_fsrs_settings_updated', { detail: normalized }));
    return normalized;
  },

  getAnkiReviewLogs(): AnkiReviewLog[] {
    if (memFsrsLogs) return memFsrsLogs;
    const allLogs: AnkiReviewLog[] = [];
    const seen = new Set<string>();
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (!key || !key.startsWith('tax_exam_notion_fsrs_logs_')) continue;
        const raw = localStorage.getItem(key);
        if (!raw) continue;
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          parsed.forEach((l: any) => {
            if (l?.id && !seen.has(l.id)) {
              seen.add(l.id);
              allLogs.push(l as AnkiReviewLog);
            }
          });
        }
      }
      allLogs.sort((a, b) => (a.reviewedAtMs || 0) - (b.reviewedAtMs || 0));
    } catch {}
    memFsrsLogs = allLogs;
    return allLogs;
  },

  appendAnkiReviewLog(log: AnkiReviewLog): void {
    this.appendAnkiReviewLogs([log]);
  },

  appendAnkiReviewLogs(newLogs: AnkiReviewLog[]): void {
    const validLogs = (newLogs || []).filter((l) => l && l.id && !l.isCram);
    if (validLogs.length === 0) return;

    const current = this.getAnkiReviewLogs();
    const seen = new Set(current.map((l) => l.id));
    const additions = validLogs.filter((l) => !seen.has(l.id));
    if (additions.length === 0) return;

    const updatedAll = [...current, ...additions].sort(
      (a, b) => (a.reviewedAtMs || 0) - (b.reviewedAtMs || 0)
    );
    memFsrsLogs = updatedAll;

    const affectedMonths = new Set<string>();
    additions.forEach((l) => {
      affectedMonths.add((l.jstDate || getJSTDateString()).slice(0, 7));
    });

    affectedMonths.forEach((mKey) => {
      const storageKey = `tax_exam_notion_fsrs_logs_${mKey}`;
      const monthLogs = updatedAll.filter(
        (l) => (l.jstDate || '').slice(0, 7) === mKey
      );
      this.setDailyMenuItem(storageKey, JSON.stringify(monthLogs));
    });

    window.dispatchEvent(new CustomEvent('tax_exam_fsrs_logs_updated', { detail: memFsrsLogs }));
  },

  updateAnkiReviewLogMistakeCauses(logId: string, causes: MistakeCauseId[], jstDateHint?: string): void {
    if (!logId) return;
    const cleanCauses = Array.from(new Set(causes || []));
    const mKeyHint = (jstDateHint || getJSTDateString()).slice(0, 7);
    const candidateKeys: string[] = [];
    const primaryKey = `tax_exam_notion_fsrs_logs_${mKeyHint}`;
    candidateKeys.push(primaryKey);
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith('tax_exam_notion_fsrs_logs_') && k !== primaryKey) {
          candidateKeys.push(k);
        }
      }
    } catch {}

    let updatedAny = false;
    for (const storageKey of candidateKeys) {
      try {
        const raw = localStorage.getItem(storageKey);
        if (!raw) continue;
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) continue;
        let hit = false;
        const nextArr = parsed.map((l: AnkiReviewLog) => {
          if (l && l.id === logId) {
            hit = true;
            return { ...l, mistakeCauses: cleanCauses };
          }
          return l;
        });
        if (hit) {
          this.setDailyMenuItem(storageKey, JSON.stringify(nextArr));
          updatedAny = true;
          break;
        }
      } catch {}
    }

    if (updatedAny) {
      memFsrsLogs = this.getAnkiReviewLogs().map((l) =>
        l.id === logId ? { ...l, mistakeCauses: cleanCauses } : l
      );
      window.dispatchEvent(new CustomEvent('tax_exam_fsrs_logs_updated', { detail: memFsrsLogs }));
    }
  },

  createPreFsrsMigrationBackup(): { timestamp: string; json: string } {
    const timestamp = new Date().toISOString();
    const json = this.exportBackup();
    try {
      idbSet('tax_exam_pre_fsrs_backup_v1', { timestamp, json }).catch(() => {});
      const settings = this.getFsrsSettings();
      if (!settings.preMigrationBackupAt) {
        this.saveFsrsSettings({ ...settings, preMigrationBackupAt: timestamp });
      }
    } catch {}
    return { timestamp, json };
  },

  getAnkiMonthlyReviewCounts(monthKey: string): Record<string, number> {
    if (!/^\d{4}-\d{2}$/.test(monthKey)) return {};
    if (memAnkiMonthlyCounts[monthKey]) return memAnkiMonthlyCounts[monthKey];
    try {
      const raw = localStorage.getItem(`tax_exam_notion_anki_rev_${monthKey}`);
      if (!raw) {
        memAnkiMonthlyCounts[monthKey] = {};
        return memAnkiMonthlyCounts[monthKey];
      }
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') {
        memAnkiMonthlyCounts[monthKey] = {};
        return memAnkiMonthlyCounts[monthKey];
      }
      const clean: Record<string, number> = {};
      Object.entries(parsed).forEach(([k, v]) => {
        if (/^\d{4}-\d{2}-\d{2}$/.test(k)) {
          const n = Math.max(0, Math.round(Number(v) || 0));
          if (n > 0) clean[k] = n;
        }
      });
      memAnkiMonthlyCounts[monthKey] = clean;
      return clean;
    } catch {
      return {};
    }
  },

  recordAnkiReviewEvent(dateStr: string, cards?: AnkiCard[]): Record<string, number> {
    const cleanDate = /^\d{4}-\d{2}-\d{2}$/.test(dateStr) ? dateStr : getJSTDateString();
    const monthKey = cleanDate.slice(0, 7);
    const key = `tax_exam_notion_anki_rev_${monthKey}`;
    const currentMap = this.getAnkiMonthlyReviewCounts(monthKey);
    const sourceCards = Array.isArray(cards) ? cards : this.getAnkiCards();
    let baseline = 0;
    for (let i = 0; i < sourceCards.length; i++) {
      const c = sourceCards[i];
      if (!c.isDeleted && c.lastReviewedDate === cleanDate) {
        baseline++;
      }
    }
    const nextMap: Record<string, number> = {
      ...currentMap,
      [cleanDate]: Math.max(currentMap[cleanDate] || 0, baseline) + 1,
    };
    memAnkiMonthlyCounts[monthKey] = nextMap;
    this.setDailyMenuItem(key, JSON.stringify(nextMap));
    window.dispatchEvent(new CustomEvent('tax_exam_anki_review_logged', { detail: { dateStr: cleanDate, counts: nextMap } }));
    return nextMap;
  },

  getCustomAnkiDecks(): string[] {
    if (memCustomAnkiDecks) return memCustomAnkiDecks;
    try {
      const raw = localStorage.getItem('tax_exam_notion_daily_ids_anki_decks');
      if (!raw) {
        memCustomAnkiDecks = [];
        return memCustomAnkiDecks;
      }
      const parsed = JSON.parse(raw);
      memCustomAnkiDecks = Array.isArray(parsed)
        ? parsed.filter(
            (d): d is string =>
              typeof d === 'string' &&
              d.trim().length > 0 &&
              !d.includes('TACパターン別演習') &&
              !d.includes('出題パターン別演習')
          )
        : [];
      return memCustomAnkiDecks;
    } catch {
      return [];
    }
  },
  saveCustomAnkiDecks(decks: string[]) {
    const clean = Array.from(
      new Set(
        (decks || [])
          .map((d) => String(d || '').trim())
          .filter((d) => d.length > 0 && !d.includes('TACパターン別演習') && !d.includes('出題パターン別演習'))
      )
    ).slice(0, 100);
    memCustomAnkiDecks = clean;
    this.setDailyMenuItem('tax_exam_notion_daily_ids_anki_decks', JSON.stringify(clean));
  },

  getCustomAnkiMistakeTags(): string[] {
    if (memCustomAnkiMistakeTags) return memCustomAnkiMistakeTags;
    try {
      const raw = localStorage.getItem('tax_exam_notion_daily_ids_anki_mistake_tags');
      if (!raw) {
        memCustomAnkiMistakeTags = [];
        return memCustomAnkiMistakeTags;
      }
      const parsed = JSON.parse(raw);
      memCustomAnkiMistakeTags = Array.isArray(parsed)
        ? parsed.filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
        : [];
      return memCustomAnkiMistakeTags;
    } catch {
      return [];
    }
  },
  saveCustomAnkiMistakeTags(tags: string[]) {
    const clean = Array.from(
      new Set((tags || []).map((t) => String(t || '').trim()).filter((t) => t.length > 0))
    ).slice(0, 100);
    memCustomAnkiMistakeTags = clean;
    this.setDailyMenuItem('tax_exam_notion_daily_ids_anki_mistake_tags', JSON.stringify(clean));
  },

  getAnkiMistakeLogs(): Record<string, AnkiMistakeLog> {
    if (memAnkiMistakeLogs) return memAnkiMistakeLogs;
    try {
      const raw = localStorage.getItem('resident_anki_mistakes_v1');
      if (!raw) {
        const empty: Record<string, AnkiMistakeLog> = {};
        memAnkiMistakeLogs = empty;
        return empty;
      }
      const parsed = JSON.parse(raw);
      const valid: Record<string, AnkiMistakeLog> =
        parsed && typeof parsed === 'object' ? (parsed as Record<string, AnkiMistakeLog>) : {};
      memAnkiMistakeLogs = valid;
      return valid;
    } catch {
      const empty: Record<string, AnkiMistakeLog> = {};
      memAnkiMistakeLogs = empty;
      return empty;
    }
  },
  saveAnkiMistakeLog(
    cardId: string,
    category: AnkiMistakeLog['lastCategory'],
    tags: string[],
    causes?: MistakeCauseId[]
  ): Record<string, AnkiMistakeLog> {
    const logs = this.getAnkiMistakeLogs();
    const prev = logs[cardId];
    const cleanTags = Array.from(new Set((tags || []).map((t) => t.trim()).filter(Boolean)));
    const cleanCauses = Array.from(new Set(causes || []));
    const next: Record<string, AnkiMistakeLog> = {
      ...logs,
      [cardId]: {
        cardId,
        lastCategory: category,
        ...(cleanCauses.length > 0 ? { causes: cleanCauses } : {}),
        tags: cleanTags,
        updatedAt: Date.now(),
        count: (prev?.count || 0) + 1,
      },
    };
    memAnkiMistakeLogs = next;
    safeSetLocalStorage('resident_anki_mistakes_v1', JSON.stringify(next));
    scheduleIdbSet('resident_anki_mistakes_v1', next, 350);
    return next;
  },

  getSessions(): StudySession[] {
    if (memSessions) return memSessions;
    try {
      const data = localStorage.getItem(STORAGE_KEYS.SESSIONS);
      memSessions = data ? JSON.parse(data) : INITIAL_STUDY_SESSIONS;
      return memSessions || INITIAL_STUDY_SESSIONS;
    } catch {
      return INITIAL_STUDY_SESSIONS;
    }
  },
  saveSessions(sessions: StudySession[]) {
    memSessions = sessions;
    memSubjects = null;
    safeSetLocalStorage(STORAGE_KEYS.SESSIONS, JSON.stringify(sessions));
    idbSet(STORAGE_KEYS.SESSIONS, sessions).catch(() => {});
  },

  getAutoTrackerStateSync(): AutoTrackerState | null {
    try {
      const rawV2 = localStorage.getItem(AUTO_TRACKER_STORAGE_KEY);
      if (rawV2) {
        const parsed = JSON.parse(rawV2);
        if (parsed && typeof parsed === 'object') {
          return {
            sessionRunId: String(parsed.sessionRunId || `${Date.now()}`),
            elapsedSeconds: Math.max(0, Number(parsed.elapsedSeconds) || 0),
            committedMinutes: Math.max(0, Number(parsed.committedMinutes) || 0),
            subjectId: (parsed.subjectId as SubjectId) || 'resident',
            activityType: (parsed.activityType as StudySession['type']) || 'theory',
            isRunning: Boolean(parsed.isRunning),
            isManualPaused: Boolean(parsed.isManualPaused),
            keepRunningMode: Boolean(parsed.keepRunningMode),
            startedAt: Number(parsed.startedAt) || Date.now(),
            lastActiveAt: Number(parsed.lastActiveAt) || Date.now(),
            lastTickAt: Number(parsed.lastTickAt) || Number(parsed.lastActiveAt) || Date.now(),
            updatedAt: Number(parsed.updatedAt) || Number(parsed.lastTickAt) || 0,
            ...(typeof parsed.resetAt === 'number' ? { resetAt: parsed.resetAt } : {}),
          };
        }
      }
      const rawV1 = localStorage.getItem(LEGACY_AUTO_TRACKER_STORAGE_KEY);
      if (rawV1) {
        const p = JSON.parse(rawV1);
        const elapsed = Math.max(0, Number(p?.elapsedSeconds) || 0);
        if (elapsed > 0) {
          const lastAt = Number(p?.lastActiveAt) || Date.now();
          return {
            sessionRunId: `${lastAt}`,
            elapsedSeconds: elapsed,
            committedMinutes: 0,
            subjectId: (p?.subjectId as SubjectId) || 'resident',
            activityType: (p?.activityType as StudySession['type']) || 'theory',
            isRunning: false,
            isManualPaused: false,
            startedAt: lastAt - elapsed * 1000,
            lastActiveAt: lastAt,
            lastTickAt: lastAt,
            updatedAt: lastAt,
          };
        }
      }
    } catch {}
    return null;
  },

  saveAutoTrackerState(state: AutoTrackerState, forceIdb: boolean = false): void {
    try {
      safeSetLocalStorage(AUTO_TRACKER_STORAGE_KEY, JSON.stringify(state));
      const now = Date.now();
      if (forceIdb || now - lastTrackerIdbWriteAt >= 30000) {
        lastTrackerIdbWriteAt = now;
        idbSet(AUTO_TRACKER_STORAGE_KEY, state).catch(() => {});
      }
    } catch {}
  },

  async getBestAutoTrackerStateAsync(): Promise<AutoTrackerState | null> {
    const local = this.getAutoTrackerStateSync();
    try {
      const idbState = await idbGet<AutoTrackerState>(AUTO_TRACKER_STORAGE_KEY);
      return pickNewerAutoTrackerState(local, idbState);
    } catch {
      return local;
    }
  },

  getChatMessages(): TrainerMessage[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.CHAT_MESSAGES);
      if (data) return JSON.parse(data);
      return [
        {
          id: 'welcome',
          role: 'assistant',
          content: `お疲れ様！今日から2027年合格に向けた本格始動だ。
住民税2年分の悔しさは、今日からの「前回の自分を超える」トレーニングで必ず晴らす。
何から始める？
① 住民税の理論（第3章 課税標準・人的/税額控除メイン ＋ 第1章 維持復習）の5段階特訓
② 計算スピード測定（所得控除・税額控除のタイムアタック）
③ 自作Anki演習（机モード計算導出 ＆ 移動時間モード思考過程チェック）
何でも言ってくれ。甘えは一切許さないが、一歩でも前進したときは全力で称えるぞ！🔥`,
          timestamp: new Date().toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' }),
        },
      ];
    } catch {
      return [];
    }
  },
  saveChatMessages(messages: TrainerMessage[]) {
    safeSetLocalStorage(STORAGE_KEYS.CHAT_MESSAGES, JSON.stringify(messages));
    idbSet(STORAGE_KEYS.CHAT_MESSAGES, messages).catch(() => {});
  },

  getMilestones(): MonthlyMilestone[] {
    const legacyDefaults: Record<string, { pillars: number; hours: number }> = {
      '2026-11': { pillars: 15, hours: 40 },
      '2026-12': { pillars: 30, hours: 90 },
      '2027-01': { pillars: 45, hours: 160 },
      '2027-02': { pillars: 60, hours: 250 },
      '2027-03': { pillars: 75, hours: 360 },
      '2027-04': { pillars: 90, hours: 480 },
      '2027-05': { pillars: 105, hours: 620 },
      '2027-06': { pillars: 115, hours: 760 },
      '2027-07': { pillars: 120, hours: 860 },
      '2027-08': { pillars: 120, hours: 900 },
    };
    const priorDefaultFocusNotes: Record<string, string> = {
      '2026-11': '1-1(納税義務者), 1-2(条例減免), 3-4A/B(人的控除)の骨格・要件確立',
      '2026-12': '3-5(調整控除・配当控除・住宅ローン・寄附金・外国税額控除)のSランク制覇',
      '2027-01': '5-1(申告), 6-3(給与所得者に対する特別徴収) ＋ 計算の個別総合問題接続',
      '2027-02': '4-6(金融所得課税), 4-1(利子), 4-2(配当), 4-4(株式譲渡) Aランク単体網羅',
      '2027-03': '6-3(給与特徴・eLTAX電子化), 6-5(年金特徴) ＋ 全柱累積暗唱で完成圏へ突入',
    };
    const newByKey = new Map(INITIAL_MILESTONES.map((m) => [m.monthKey, m]));
    try {
      const data = localStorage.getItem(STORAGE_KEYS.MILESTONES);
      if (data) {
        const parsed = JSON.parse(data);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map((m: MonthlyMilestone) => {
            const leg = legacyDefaults[m?.monthKey];
            const nextDef = newByKey.get(m?.monthKey);
            const isUntouchedLegacy =
              Boolean(leg && nextDef) &&
              !m.updatedAt &&
              m.targetMasteredPillars === leg.pillars &&
              m.targetTotalHours === leg.hours;
            if (isUntouchedLegacy && nextDef) {
              return nextDef;
            }
            const priorNote = priorDefaultFocusNotes[m?.monthKey];
            const isPriorDefaultFocus =
              Boolean(nextDef && priorNote) &&
              !m.updatedAt &&
              (m.focusTheoriesNote === priorNote ||
                (m.monthKey === '2026-11' &&
                  typeof m.focusTheoriesNote === 'string' &&
                  m.focusTheoriesNote.includes('1-1(納税義務者), 1-2(条例減免)')));
            if (isPriorDefaultFocus && nextDef) {
              return {
                ...m,
                phaseName: nextDef.phaseName,
                focusTheoriesNote: nextDef.focusTheoriesNote,
              };
            }
            return typeof m?.focusTheoriesNote === 'string' && m.focusTheoriesNote.includes('6-1(普通徴収)')
              ? {
                  ...m,
                  focusTheoriesNote: m.focusTheoriesNote
                    .replace(/6-1\(普通徴収\)\s*,?\s*/g, '6-3(給与特徴・eLTAX電子化), '),
                }
              : m;
          });
        }
      }
      return INITIAL_MILESTONES;
    } catch {
      return INITIAL_MILESTONES;
    }
  },
  saveMilestones(milestones: MonthlyMilestone[]) {
    safeSetLocalStorage(STORAGE_KEYS.MILESTONES, JSON.stringify(milestones));
    idbSet(STORAGE_KEYS.MILESTONES, milestones).catch(() => {});
  },

  // ============================================================================
  // zei-fit Learning OS Persistence (5-Stage Theory / 3-Day AM-PM / Mistake Notes)
  // Stored under tax_exam_notion_os_* so all existing sync, backup & IDB layers work seamlessly
  // ============================================================================

  getTheoryFiveStageMap(): Record<string, TheoryFiveStageProgress> {
    if (memTheoryFiveStageMap) return memTheoryFiveStageMap;
    try {
      const raw = localStorage.getItem('tax_exam_notion_os_theory_stages_v1');
      if (!raw) {
        const empty: Record<string, TheoryFiveStageProgress> = {};
        memTheoryFiveStageMap = empty;
        return empty;
      }
      const parsed = JSON.parse(raw);
      const clean: Record<string, TheoryFiveStageProgress> =
        parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
      memTheoryFiveStageMap = clean;
      return clean;
    } catch {
      return {};
    }
  },
  saveTheoryFiveStageProgress(theoryId: string, progress: TheoryFiveStageProgress): void {
    const nextMap: Record<string, TheoryFiveStageProgress> = {
      ...this.getTheoryFiveStageMap(),
      [theoryId]: { ...progress, theoryId, updatedAt: progress.updatedAt || Date.now() },
    };
    memTheoryFiveStageMap = nextMap;
    this.setDailyMenuItem('tax_exam_notion_os_theory_stages_v1', JSON.stringify(nextMap));
    if (!auth.currentUser) {
      setTimeout(() => {
        StorageService.pushToServer().catch(() => {});
      }, 450);
    }
  },

  getThreeDayScheduleMap(): Record<string, ThreeDayRetentionSchedule> {
    if (memThreeDayMap) return memThreeDayMap;
    try {
      const raw = localStorage.getItem('tax_exam_notion_os_3day_v1');
      if (!raw) {
        const empty: Record<string, ThreeDayRetentionSchedule> = {};
        memThreeDayMap = empty;
        return empty;
      }
      const parsed = JSON.parse(raw);
      const clean: Record<string, ThreeDayRetentionSchedule> =
        parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
      memThreeDayMap = clean;
      return clean;
    } catch {
      return {};
    }
  },
  saveThreeDaySchedule(theoryId: string, schedule: ThreeDayRetentionSchedule): void {
    const nextMap: Record<string, ThreeDayRetentionSchedule> = {
      ...this.getThreeDayScheduleMap(),
      [theoryId]: { ...schedule, theoryId, updatedAt: schedule.updatedAt || Date.now() },
    };
    memThreeDayMap = nextMap;
    this.setDailyMenuItem('tax_exam_notion_os_3day_v1', JSON.stringify(nextMap));
    if (!auth.currentUser) {
      setTimeout(() => {
        StorageService.pushToServer().catch(() => {});
      }, 450);
    }
  },

  getTheoryAiSupportMap(): Record<string, TheoryAiSupportRecord> {
    if (memTheoryAiSupportMap) return memTheoryAiSupportMap;
    try {
      const raw = localStorage.getItem(THEORY_AI_SUPPORT_STORAGE_KEY);
      if (!raw) {
        const empty: Record<string, TheoryAiSupportRecord> = {};
        memTheoryAiSupportMap = empty;
        return empty;
      }
      const parsed = JSON.parse(raw);
      const clean: Record<string, TheoryAiSupportRecord> =
        parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
      memTheoryAiSupportMap = clean;
      return clean;
    } catch {
      return {};
    }
  },
  getTheoryAiSupport(theoryId: string): TheoryAiSupportRecord | null {
    if (!theoryId) return null;
    const map = this.getTheoryAiSupportMap();
    return map[theoryId] || null;
  },
  saveTheoryAiSupportResult(
    theoryId: string,
    response: TheoryAiSupportResponse,
    question?: string
  ): TheoryAiSupportRecord {
    const now = Date.now();
    const existingMap = this.getTheoryAiSupportMap();
    const existingRec = existingMap[theoryId];
    const cleanQuestion = question?.trim() ? question.trim() : undefined;
    const entry: TheoryAiSupportHistoryEntry = {
      id: `aisup-${now}-${Math.random().toString(36).slice(2, 6)}`,
      ...(cleanQuestion ? { question: cleanQuestion } : {}),
      savedAt: now,
      response,
      quizAnswers: {},
      quizSubmitted: false,
    };
    const prevHistory = Array.isArray(existingRec?.history) ? existingRec.history : [];
    const nextRecord: TheoryAiSupportRecord = {
      theoryId,
      latestEntryId: entry.id,
      history: [entry, ...prevHistory].slice(0, 15),
      updatedAt: now,
    };
    const nextMap: Record<string, TheoryAiSupportRecord> = {
      ...existingMap,
      [theoryId]: nextRecord,
    };
    memTheoryAiSupportMap = nextMap;
    this.setDailyMenuItem(THEORY_AI_SUPPORT_STORAGE_KEY, JSON.stringify(nextMap));
    if (!auth.currentUser) {
      setTimeout(() => {
        StorageService.pushToServer().catch(() => {});
      }, 450);
    }
    return nextRecord;
  },
  updateTheoryAiSupportQuiz(
    theoryId: string,
    entryId: string,
    quizAnswers: Record<number, number>,
    quizSubmitted: boolean,
    quizScorePercent?: number
  ): TheoryAiSupportRecord | null {
    const existingMap = this.getTheoryAiSupportMap();
    const existingRec = existingMap[theoryId];
    if (!existingRec || !Array.isArray(existingRec.history)) return null;
    const now = Date.now();
    let changed = false;
    const nextHistory = existingRec.history.map((entry) => {
      if (entry.id !== entryId) return entry;
      changed = true;
      return {
        ...entry,
        quizAnswers: { ...quizAnswers },
        quizSubmitted,
        ...(typeof quizScorePercent === 'number' ? { quizScorePercent } : {}),
      };
    });
    if (!changed) return existingRec;
    const nextRecord: TheoryAiSupportRecord = {
      ...existingRec,
      history: nextHistory,
      updatedAt: now,
    };
    const nextMap: Record<string, TheoryAiSupportRecord> = {
      ...existingMap,
      [theoryId]: nextRecord,
    };
    memTheoryAiSupportMap = nextMap;
    this.setDailyMenuItem(THEORY_AI_SUPPORT_STORAGE_KEY, JSON.stringify(nextMap));
    if (!auth.currentUser) {
      setTimeout(() => {
        StorageService.pushToServer().catch(() => {});
      }, 450);
    }
    return nextRecord;
  },

  getMistakeNoteMap(skipBackfill: boolean = false): Record<string, MistakeNoteRecord> {
    if (memMistakeNoteMap && (skipBackfill || hasRunMistakeNoteBackfill)) {
      return memMistakeNoteMap;
    }
    try {
      let parsed: Record<string, MistakeNoteRecord> = memMistakeNoteMap ? { ...memMistakeNoteMap } : {};
      if (!memMistakeNoteMap) {
        const raw = localStorage.getItem('tax_exam_notion_os_mistake_notes_v1');
        const loaded = raw ? JSON.parse(raw) : {};
        parsed = loaded && typeof loaded === 'object' ? loaded : {};
      }

      const nowMs = Date.now();
      const shouldRunBackfill =
        !skipBackfill &&
        (!hasRunMistakeNoteBackfill || Object.keys(parsed).length === 0);

      if (!shouldRunBackfill) {
        memMistakeNoteMap = parsed;
        return parsed;
      }
      hasRunMistakeNoteBackfill = true;

      const seedNotes: MistakeNoteRecord[] = [
        {
          id: 'seed-res-76re-1',
          subjectId: 'resident',
          sourceKind: 'calc',
          sourceId: 'res-past-76-re',
          topic: '第76回 住民税 本試験（再試験）（甲：株式譲渡）',
          wrongJudgment: '非上場株式の譲渡損を上場株式の譲渡益と損益通算してしまった',
          correctJudgment: '非上場株式の譲渡損は上場株式等の譲渡益と損益通算不可（切り捨て）。分離課税の株式等譲渡所得割5%のみ計算',
          cause: 'judgment_miss',
          nextCheckPoint: '譲渡所得の明細で「非上場」と「上場」の区分を確認し、非上場譲渡損の通算不可ルールを思い出す',
          relapseCount: 1,
          priorityScore: 95,
          status: 'active',
          retestHistory: [],
          createdAt: nowMs - 86400000 * 2,
          updatedAt: nowMs - 86400000 * 2,
        },
        {
          id: 'seed-res-76re-2',
          subjectId: 'resident',
          sourceKind: 'calc',
          sourceId: 'res-past-76-re',
          topic: '第76回 住民税 本試験（再試験）（甲の妻：一時所得・配偶者特別控除）',
          wrongJudgment: '一時所得の1/2計算やR9改正の配偶者特別控除下限（62万円超）の判定を見落とした',
          correctJudgment: '一時所得は（収入－経費－50万）×1/2。R9改正により配偶者特別控除の合計所得下限は62万円超に引上げ',
          cause: 'lack_of_knowledge',
          nextCheckPoint: 'クイズ賞金・懸賞等の一時所得は必ず1/2にしてから特別控除を引く。R9改正の62万円超ラインに注意',
          relapseCount: 1,
          priorityScore: 90,
          status: 'active',
          retestHistory: [],
          createdAt: nowMs - 86400000 * 2,
          updatedAt: nowMs - 86400000 * 2,
        },
        {
          id: 'seed-res-76re-3',
          subjectId: 'resident',
          sourceKind: 'calc',
          sourceId: 'res-past-76-re',
          topic: '第76回 住民税 本試験（再試験）（甲の長男：人間ドック費用）',
          wrongJudgment: '人間ドックの受診費用を医療費控除の対象に含めてしまった',
          correctJudgment: '疾病の治療等ではない人間ドック費用（異常なし）は医療費控除の対象外。助成金も無関係',
          cause: 'observation_miss',
          nextCheckPoint: '医療費の注記で「疾病の治療等」か「健康診断・人間ドック（異常なし）」かを厳しく選別する',
          relapseCount: 1,
          priorityScore: 85,
          status: 'active',
          retestHistory: [],
          createdAt: nowMs - 86400000 * 2,
          updatedAt: nowMs - 86400000 * 2,
        },
        {
          id: 'seed-res-76re-4',
          subjectId: 'resident',
          sourceKind: 'calc',
          sourceId: 'res-past-76-re',
          topic: '第76回 住民税 本試験（再試験）（甲の父：山林所得・概算経費）',
          wrongJudgment: '山林所得の概算経費（租特法30）の計算式を間違えた',
          correctJudgment: '租特法30の山林概算経費は（収入－経費）×50%＋経費。そこから山林特別控除50万を引く',
          cause: 'recall_failure',
          nextCheckPoint: '「租特法30」の記載があれば（収－経）×50%＋経費の算式を反射的に適用する',
          relapseCount: 1,
          priorityScore: 88,
          status: 'active',
          retestHistory: [],
          createdAt: nowMs - 86400000 * 2,
          updatedAt: nowMs - 86400000 * 2,
        },
      ];

      // Sync user's actual calculation logs and reflection history memos into mistake notes
      try {
        const calcs = memCalculations || (() => {
          const calcData = localStorage.getItem('tax_exam_notion_os_calculations_v1') || localStorage.getItem(STORAGE_KEYS.CALCULATIONS);
          return calcData ? JSON.parse(calcData) : null;
        })();
        if (Array.isArray(calcs)) {
          calcs.forEach((calc: any) => {
            const logs = calc.logs || [];
            logs.forEach((l: any, idx: number) => {
              const isWrong = l.isCorrect === false;
              const hasMemo = Boolean(l.memo && l.memo.trim().length > 0);
              const hasWrongPersons = Array.isArray(l.wrongPersons) && l.wrongPersons.length > 0;
              const hasTags = Array.isArray(l.mistakeTags) && l.mistakeTags.length > 0;
              if (!isWrong && !hasMemo && !hasWrongPersons && !hasTags) return;

              const noteId = `user-log-${calc.id}-${l.id || idx}`;
              if (!parsed[noteId]) {
                const wrongPersonsText = hasWrongPersons
                  ? `（相違: ${l.wrongPersons.map((wp: any) => `${wp.name}(県${wp.userPref}/市${wp.userMuni})`).join(', ')}）`
                  : '';
                const tagsText = hasTags ? `[${l.mistakeTags.join(' · ')}]` : '';
                const userMemoText = hasMemo ? l.memo : '計算演習ログで失点・相違を記録';
                const wrongText = `${tagsText} ${userMemoText} ${wrongPersonsText}`.trim();

                parsed[noteId] = {
                  id: noteId,
                  subjectId: calc.subjectId || 'resident',
                  sourceKind: 'calc',
                  sourceId: calc.id,
                  topic: l.solveScope === 'person' && l.personName ? `${calc.title}（個別:${l.personName}）` : calc.title,
                  wrongJudgment: wrongText || '計算演習での失点・数値相違',
                  correctJudgment: 'TAC標準解答・正答数値の算式と端数処理を確認',
                  cause: l.errorCategory && l.errorCategory !== 'none' ? l.errorCategory : 'execution_miss',
                  nextCheckPoint: 'ラップ履歴のミス箇所と振り返りメモを見返し、同じ計算手順ミスを繰り返さない',
                  relapseCount: 1,
                  priorityScore: isWrong ? 85 : 70,
                  status: 'active',
                  retestHistory: [],
                  createdAt: l.updatedAt || nowMs - 86400000,
                  updatedAt: l.updatedAt || nowMs - 86400000,
                };
              }
            });
          });
        }

        // Scan reflection storage keys
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && k.startsWith('resident_reflection_')) {
            const rawRef = localStorage.getItem(k);
            if (rawRef) {
              const ref = JSON.parse(rawRef);
              const examId = ref.examId;
              const history = ref.history || [];
              history.forEach((h: any, hIdx: number) => {
                const hasWrongP = Array.isArray(h.wrongPersons) && h.wrongPersons.length > 0;
                const hasRefMemo = Boolean(h.memo && h.memo.trim().length > 0);
                if (!hasWrongP && !hasRefMemo) return;

                const refNoteId = `user-ref-${examId}-${h.id || hIdx}`;
                if (!parsed[refNoteId]) {
                  const wrongNames = hasWrongP ? h.wrongPersons.map((w: any) => w.name).join('・') : '';
                  parsed[refNoteId] = {
                    id: refNoteId,
                    subjectId: 'resident',
                    sourceKind: 'calc',
                    sourceId: examId,
                    topic: `過去問振り返り（${examId}）${wrongNames ? ` - ${wrongNames}の数値相違` : ''}`,
                    wrongJudgment: hasRefMemo ? h.memo : `答え合わせで ${wrongNames || '一部の納税者'} の数値が不一致`,
                    correctJudgment: 'TAC解答の県民税・市民税の最終金額と算式プロセスを照合',
                    cause: 'judgment_miss',
                    nextCheckPoint: '答え合わせ履歴の相違納税者と振り返りメモを再確認',
                    relapseCount: 1,
                    priorityScore: 80,
                    status: 'active',
                    retestHistory: [],
                    createdAt: h.recordedAt || nowMs - 86400000,
                    updatedAt: h.recordedAt || nowMs - 86400000,
                  };
                }
              });
            }
          }
        }

        if (Object.keys(parsed).length === 0) {
          seedNotes.forEach((n) => {
            if (!parsed[n.id]) parsed[n.id] = n;
          });
        }
      } catch (err) {
        console.error('Failed to sync user logs to mistake notes:', err);
      }
      memMistakeNoteMap = parsed;
      return parsed;
    } catch {
      return {};
    }
  },
  getMistakeNotes(): MistakeNoteRecord[] {
    const map = this.getMistakeNoteMap();
    return Object.values(map)
      .filter((n): n is MistakeNoteRecord => Boolean(n && n.id))
      .sort((a, b) => (b.priorityScore || 0) - (a.priorityScore || 0) || (b.updatedAt || 0) - (a.updatedAt || 0));
  },
  saveMistakeNote(note: MistakeNoteRecord): void {
    const nextMap: Record<string, MistakeNoteRecord> = {
      ...this.getMistakeNoteMap(true),
      [note.id]: { ...note, updatedAt: note.updatedAt || Date.now() },
    };
    memMistakeNoteMap = nextMap;
    this.setDailyMenuItem('tax_exam_notion_os_mistake_notes_v1', JSON.stringify(nextMap));
    if (!auth.currentUser) {
      setTimeout(() => {
        StorageService.pushToServer().catch(() => {});
      }, 450);
    }
  },
  getMistakeSupplementsMap(): Record<string, MistakeSupplementRecord> {
    if (memMistakeSupplementsMap) return memMistakeSupplementsMap;
    try {
      const osRaw = localStorage.getItem('tax_exam_notion_os_mistake_supplements_v1');
      const legacyRaw = localStorage.getItem('tax_exam_mistake_supplements_v1');
      const osParsed = osRaw ? JSON.parse(osRaw) : {};
      const legacyParsed = legacyRaw ? JSON.parse(legacyRaw) : {};
      const merged: Record<string, MistakeSupplementRecord> = {
        ...(legacyParsed && typeof legacyParsed === 'object' ? legacyParsed : {}),
        ...(osParsed && typeof osParsed === 'object' ? osParsed : {}),
      };
      memMistakeSupplementsMap = merged;
      return merged;
    } catch {
      return {};
    }
  },
  saveMistakeSupplementsMap(map: Record<string, MistakeSupplementRecord>): void {
    memMistakeSupplementsMap = map;
    const serialized = JSON.stringify(map);
    this.setDailyMenuItem('tax_exam_notion_os_mistake_supplements_v1', serialized);
    try {
      localStorage.setItem('tax_exam_mistake_supplements_v1', serialized);
    } catch {}
    if (!auth.currentUser) {
      setTimeout(() => {
        StorageService.pushToServer().catch(() => {});
      }, 450);
    }
  },

  // Anki Spaced Repetition (SRS) data for mastered/graduated theories
  getTheorySRSData(subjectId: SubjectId): Record<string, TheorySRSData> {
    if (memTheorySrsBySubject[subjectId]) return memTheorySrsBySubject[subjectId]!;
    try {
      const key = `tax_exam_notion_srs_${subjectId}`;
      const raw = localStorage.getItem(key);
      const data: Record<string, TheorySRSData> = raw ? JSON.parse(raw) : {};

      if (subjectId === 'resident' && data['res-th-3-4']) {
        if (!data['res-th-3-4a']) {
          data['res-th-3-4a'] = { ...data['res-th-3-4'], theoryId: 'res-th-3-4a' };
        }
        if (!data['res-th-3-4b']) {
          data['res-th-3-4b'] = { ...data['res-th-3-4'], theoryId: 'res-th-3-4b' };
        }
      }

      if (subjectId === 'resident' && data['res-th-6-1']) {
        delete data['res-th-6-1'];
      }

      memTheorySrsBySubject[subjectId] = data;
      return data;
    } catch {
      return {};
    }
  },
  saveTheorySRSData(subjectId: SubjectId, data: Record<string, TheorySRSData>) {
    try {
      const key = `tax_exam_notion_srs_${subjectId}`;
      memTheorySrsBySubject[subjectId] = data;
      const serialized = JSON.stringify(data);
      safeSetLocalStorage(key, serialized);
      if (memDailyMirror) {
        memDailyMirror[key] = serialized;
      }
      this.setLocalTimestamp(Date.now());
      scheduleIdbSet('tax_exam_daily_menu_mirror', this.getDailyMenuState(), 1200);
      window.dispatchEvent(
        new CustomEvent('tax_exam_local_srs_mutation', { detail: { subjectId, data } })
      );
      if (!auth.currentUser) {
        setTimeout(() => {
          StorageService.pushToServer().catch(() => {});
        }, 400);
      }
    } catch {}
  },

  // Daily Menu State (PC ↔ Smartphone real-time sync for completed questions, SRS & quotas)
  getDailyMenuState(): Record<string, string> {
    if (memDailyMirror) return memDailyMirror;
    const dailyState: Record<string, string> = {};
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (
          key &&
          (key.startsWith('tax_exam_drill_') ||
            key.startsWith('tax_exam_notion_') ||
            key.startsWith('tax_exam_toggle_'))
        ) {
          const val = localStorage.getItem(key);
          if (val !== null) {
            dailyState[key] = val;
          }
        }
      }
    } catch (e) {
      console.warn('Could not read daily menu keys:', e);
    }
    memDailyMirror = dailyState;
    return dailyState;
  },

  setDailyMenuItem(key: string, value: string): void {
    try {
      const mirror = this.getDailyMenuState();
      if (mirror[key] === value) {
        return;
      }

      const now = Date.now();
      safeSetLocalStorage(key, value);
      if (!memDailyMeta) {
        let meta: Record<string, number> = {};
        try {
          const rawMeta = localStorage.getItem('tax_exam_notion_meta_timestamps');
          if (rawMeta) meta = JSON.parse(rawMeta);
        } catch {}
        memDailyMeta = meta;
      }
      memDailyMeta[key] = now;
      const serializedMeta = JSON.stringify(memDailyMeta);
      safeSetLocalStorage('tax_exam_notion_meta_timestamps', serializedMeta);

      mirror[key] = value;
      mirror['tax_exam_notion_meta_timestamps'] = serializedMeta;

      // Invalidate targeted in-memory caches when written directly via setDailyMenuItem
      if (key === 'tax_exam_notion_os_theory_stages_v1') memTheoryFiveStageMap = null;
      else if (key === 'tax_exam_notion_os_3day_v1') memThreeDayMap = null;
      else if (key === 'tax_exam_notion_os_mistake_notes_v1') memMistakeNoteMap = null;
      else if (key === 'tax_exam_notion_os_mistake_supplements_v1') memMistakeSupplementsMap = null;
      else if (key === 'tax_exam_notion_os_calc_speed_v1') memCalcSpeedStateMap = null;
      else if (key === 'tax_exam_notion_os_calc_person_speed_v1') memCalcPersonSpeedStateMap = null;
      else if (key === THEORY_AI_SUPPORT_STORAGE_KEY) memTheoryAiSupportMap = null;
      else if (key === 'tax_exam_notion_daily_ids_anki_decks') memCustomAnkiDecks = null;
      else if (key === 'tax_exam_notion_daily_ids_anki_mistake_tags') memCustomAnkiMistakeTags = null;
      else if (key.startsWith('tax_exam_notion_anki_rev_')) {
        delete memAnkiMonthlyCounts[key.slice('tax_exam_notion_anki_rev_'.length)];
      } else if (key.startsWith('tax_exam_notion_srs_')) {
        delete memTheorySrsBySubject[key.slice('tax_exam_notion_srs_'.length) as SubjectId];
      }

      this.setLocalTimestamp(now);
      scheduleIdbSet('tax_exam_daily_menu_mirror', mirror, 1200);
      window.dispatchEvent(
        new CustomEvent('tax_exam_local_daily_mutation', {
          detail: { key, value, updatedAt: now },
        })
      );
    } catch (e) {
      console.warn('Could not save daily menu item:', e);
    }
  },

  saveDailyMenuState(dailyState: Record<string, string>): boolean {
    try {
      if (!dailyState || typeof dailyState !== 'object') return false;
      const currentDaily = this.getDailyMenuState();
      const mergedDaily = mergeDailyMenuDictionaries(currentDaily, dailyState);
      let anyChanged = false;
      Object.entries(mergedDaily).forEach(([key, val]) => {
        if (key && typeof val === 'string' && currentDaily[key] !== val) {
          safeSetLocalStorage(key, val);
          anyChanged = true;
        }
      });
      if (!anyChanged) return false;
      memDailyMeta = null;
      memTheoryFiveStageMap = null;
      memThreeDayMap = null;
      memMistakeNoteMap = null;
      memMistakeSupplementsMap = null;
      memCalcSpeedStateMap = null;
      memCalcPersonSpeedStateMap = null;
      memTheoryAiSupportMap = null;
      memTheorySrsBySubject = {};
      memAnkiMonthlyCounts = {};
      memCustomAnkiDecks = null;
      memCustomAnkiMistakeTags = null;
      memDailyMirror = mergedDaily;
      scheduleIdbSet('tax_exam_daily_menu_mirror', mergedDaily, 900);
      return true;
    } catch (e) {
      console.warn('Could not save daily menu keys:', e);
      return false;
    }
  },

  // Export all application state as a JSON file
  exportBackup(): string {
    flushPendingBulkWrites();
    const backup = {
      timestamp: new Date().toISOString(),
      pillarVault: this.getPillarVault(),
      subjects: this.getSubjects(),
      theories: this.getTheories(),
      calculations: this.getCalculations(),
      ankiCards: this.getAnkiCards(),
      sessions: this.getSessions(),
      chatMessages: this.getChatMessages(),
      milestones: this.getMilestones(),
      dailyMenuState: this.getDailyMenuState(),
      fsrsSettings: this.getFsrsSettings(),
      ankiReviewLogs: this.getAnkiReviewLogs(),
    };
    return JSON.stringify(backup, null, 2);
  },

  // Restore / Union-Merge application state (Safe against ephemeral server container resets!)
  importBackup(jsonString: string): boolean {
    return this.importBackupWithDiff(jsonString).ok;
  },

  importBackupWithDiff(jsonString: string): { ok: boolean; changed: boolean } {
    try {
      const data = JSON.parse(jsonString);
      if (!data || typeof data !== 'object') return { ok: false, changed: false };
      let changed = false;

      const currentVault = { ...this.getPillarVault() };
      if (data.pillarVault && typeof data.pillarVault === 'object') {
        if (mergeVaultDictionaryIntoTarget(currentVault, data.pillarVault)) {
          memVault = currentVault;
          memVaultVersion++;
          safeSetLocalStorage(VAULT_KEY, JSON.stringify(currentVault));
          idbSet(VAULT_KEY, currentVault).catch(() => {});
          changed = true;
        }
      }

      // 2. Union-merge Sessions by ID (never wipe local study sessions!)
      let mergedSessions = this.getSessions();
      if (Array.isArray(data.sessions)) {
        const prevSessionsJson = JSON.stringify(mergedSessions);
        const sessionMap = new Map<string, StudySession>();
        mergedSessions.forEach((s) => {
          if (s?.id) sessionMap.set(s.id, s);
        });
        (data.sessions as StudySession[]).forEach((s) => {
          if (!s?.id) return;
          const existing = sessionMap.get(s.id);
          if (!existing) {
            sessionMap.set(s.id, s);
          } else if ((s.minutes || 0) > (existing.minutes || 0)) {
            sessionMap.set(s.id, { ...existing, ...s, minutes: Math.max(existing.minutes || 0, s.minutes || 0) });
          }
        });
        mergedSessions = Array.from(sessionMap.values()).sort((a, b) => b.date.localeCompare(a.date));
        if (JSON.stringify(mergedSessions) !== prevSessionsJson) {
          this.saveSessions(mergedSessions);
          changed = true;
        }
      }

      // 3. Merge Subjects & recompute hours from mergedSessions so hours never reset to 0
      if (Array.isArray(data.subjects)) {
        const localSubs = this.getSubjects();
        const prevSubsJson = JSON.stringify(localSubs);
        const incSubMap = new Map<string, SubjectInfo>();
        (data.subjects as SubjectInfo[]).forEach((s) => {
          if (s?.id) incSubMap.set(s.id, s);
        });
        const mergedSubs = localSubs.map((locSub) => {
          const incSub = incSubMap.get(locSub.id);
          const sessionMinutes = mergedSessions
            .filter((ses) => ses.subjectId === locSub.id && ses.minutes > 0)
            .reduce((acc, ses) => acc + ses.minutes, 0);
          const computedHours = Math.round((sessionMinutes / 60) * 10) / 10;
          return {
            ...locSub,
            ...(incSub || {}),
            targetHours: incSub?.targetHours || locSub.targetHours,
            currentHours: Math.max(locSub.currentHours || 0, incSub?.currentHours || 0, computedHours),
          };
        });
        if (JSON.stringify(mergedSubs) !== prevSubsJson) {
          this.saveSubjects(mergedSubs);
          changed = true;
        }
      }

      // 4. Merge Theories & Pillar Statuses (Timestamp + isUserAction strictly respected)
      if (Array.isArray(data.theories)) {
        const existingTheories = this.getTheories();
        const existingMap = new Map<string, TheoryItem>();
        for (const t of existingTheories) {
          if (t.id) existingMap.set(t.id, t);
          if (t.theoryNumber) existingMap.set(t.theoryNumber, t);
        }

        const incomingMap = new Map<string, any>();
        const customIncoming: TheoryItem[] = [];
        const initIds = new Set(INITIAL_THEORIES.map((t) => t.id));
        const initNums = new Set(INITIAL_THEORIES.map((t) => t.theoryNumber));

        for (const t of data.theories) {
          if (t.id) incomingMap.set(t.id, t);
          if (t.theoryNumber) incomingMap.set(t.theoryNumber, t);
          if (t.id && !initIds.has(t.id) && (!t.theoryNumber || !initNums.has(t.theoryNumber))) {
            if (t.fullCustomItem) customIncoming.push(t.fullCustomItem);
            else if (t.title && t.lv4FullText !== undefined) customIncoming.push(t as TheoryItem);
          }
        }

        const vault = this.getPillarVault();

        const mergedStandardTheories = INITIAL_THEORIES.map((initTheory) => {
          const local = existingMap.get(initTheory.id) || existingMap.get(initTheory.theoryNumber);
          const incoming = incomingMap.get(initTheory.id) || incomingMap.get(initTheory.theoryNumber);
          const canonicalDefaults = getCanonicalPillarDefaults(initTheory);

          const allPillars = new Set<string>([
            ...Array.from(canonicalDefaults.keys()),
            ...Object.keys(incoming?.pillarStatuses || {}),
            ...Object.keys(local?.pillarStatuses || {}),
          ]);

          Object.keys(vault).forEach((vKey) => {
            if (vKey.startsWith(`${initTheory.id}::`)) {
              allPillars.add(vKey.slice(`${initTheory.id}::`.length));
            }
          });

          const mergedStatuses: Record<
            string,
            { status: 'mastered' | 'learning' | 'weak'; lockCount: number; updatedAt?: number; isUserAction?: boolean }
          > = {};

          allPillars.forEach((key) => {
            const normKey = normalizePillarKey(key);
            const loc = local?.pillarStatuses?.[key] || local?.pillarStatuses?.[normKey];
            const inc = incoming?.pillarStatuses?.[key] || incoming?.pillarStatuses?.[normKey];
            const vEntry = vault[`${initTheory.id}::${key}`] || vault[`${initTheory.id}::${normKey}`];
            const def = canonicalDefaults.get(key) || canonicalDefaults.get(normKey) || { status: 'weak', lockCount: 0 };

            const locExplicitUser = Boolean(
              (vEntry && vEntry.updatedAt !== POISON_TEST_TS && isGenuineUserAction(vEntry)) ||
                (loc &&
                  loc.updatedAt !== POISON_TEST_TS &&
                  (loc.isUserAction === true ||
                    (loc.isUserAction !== false &&
                      ((loc.updatedAt && loc.updatedAt > 0) ||
                        def.status !== loc.status))))
            );
            const locCandidate =
              vEntry &&
              isGenuineUserAction(vEntry) &&
              (!loc?.isUserAction || (vEntry.updatedAt || 0) >= (loc?.updatedAt || 0))
                ? vEntry
                : loc;
            const locTime = locCandidate?.updatedAt || (locExplicitUser ? 1 : 0);

            const incExplicitUser = Boolean(
              inc &&
                inc.updatedAt !== POISON_TEST_TS &&
                (inc.isUserAction === true ||
                  (inc.isUserAction !== false &&
                    ((inc.updatedAt && inc.updatedAt > 0) ||
                      def.status !== inc.status)))
            );
            const incTime = inc?.updatedAt || (incExplicitUser ? 1 : 0);

            let chosen: any;
            let finalIsUser = false;

            if (locExplicitUser && incExplicitUser) {
              // Both have explicit user actions: strictly newer timestamp wins (even if status is 'weak' ❌!)
              chosen = locTime >= incTime ? locCandidate : inc;
              finalIsUser = true;
            } else if (locExplicitUser && !incExplicitUser) {
              chosen = locCandidate;
              finalIsUser = true;
            } else if (!locExplicitUser && incExplicitUser) {
              chosen = inc;
              finalIsUser = true;
            } else {
              // Neither side has explicit user action -> preserve canonical Notion baseline default (isUserAction: false)
              chosen = { status: def.status, lockCount: def.lockCount, updatedAt: 0, isUserAction: false };
              finalIsUser = false;
            }

            const entryResult = {
              status: chosen?.status || def.status || 'weak',
              lockCount:
                chosen?.lockCount ??
                (chosen?.status === 'mastered' ? 2 : chosen?.status === 'learning' ? 1 : 0),
              updatedAt: finalIsUser ? chosen?.updatedAt || Math.max(locTime, incTime, 1) : 0,
              isUserAction: finalIsUser,
            };
            mergedStatuses[key] = entryResult;
            mergedStatuses[normKey] = entryResult;

            if (finalIsUser) {
              vault[`${initTheory.id}::${key}`] = {
                theoryId: initTheory.id,
                pillarKey: normKey,
                status: entryResult.status,
                lockCount: entryResult.lockCount,
                updatedAt: entryResult.updatedAt,
                isUserAction: true,
              };
              vault[`${initTheory.id}::${normKey}`] = vault[`${initTheory.id}::${key}`];
            }
          });

          // Merge practice history logs by id
          const mergedHistory = mergeTheoryHistoryLogs(initTheory.history, local?.history, incoming?.history);

          const localTime = local?.bestTimeSeconds || 0;
          const incomingTime = incoming?.bestTimeSeconds || 0;

          // Candidate stage respects whichever side has newer user activity, then recomputed from pillars
          const candidateStage = Math.max(local?.currentStage || 1, incoming?.currentStage || 1);
          const accurateStage = computeStageFromMergedPillars(initTheory, mergedStatuses, candidateStage);

          return {
            ...initTheory,
            pillarStatuses: mergedStatuses,
            currentStage: accurateStage,
            bestScore: Math.max(initTheory.bestScore || 0, incoming?.bestScore || 0, local?.bestScore || 0),
            bestTimeSeconds:
              localTime > 0 && incomingTime > 0
                ? Math.min(incomingTime, localTime)
                : localTime || incomingTime || initTheory.bestTimeSeconds || 0,
            history: mergedHistory,
            lastPracticed:
              (incoming?.lastPracticed || '') >= (local?.lastPracticed || '')
                ? incoming?.lastPracticed || local?.lastPracticed || initTheory.lastPracticed
                : local?.lastPracticed || initTheory.lastPracticed,
          };
        });

        // Preserve and merge any custom theories from local + incoming
        const customMap = new Map<string, TheoryItem>();
        existingTheories
          .filter((t) => !initIds.has(t.id))
          .forEach((t) => customMap.set(t.id, t));
        customIncoming.forEach((incCustom) => {
          const exCustom = customMap.get(incCustom.id);
          if (!exCustom) {
            customMap.set(incCustom.id, incCustom);
          } else {
            const mergedCustomStatuses = { ...(exCustom.pillarStatuses || {}) };
            Object.entries(incCustom.pillarStatuses || {}).forEach(([pk, pv]) => {
              const cur = mergedCustomStatuses[pk];
              if (!cur || (pv?.updatedAt || 0) >= (cur.updatedAt || 0)) {
                mergedCustomStatuses[pk] = pv;
              }
            });
            const histMap = new Map<string, TheoryPracticeLog>();
            (exCustom.history || []).forEach((h) => { if (h?.id) histMap.set(h.id, h); });
            (incCustom.history || []).forEach((h) => { if (h?.id && !histMap.has(h.id)) histMap.set(h.id, h); });
            customMap.set(incCustom.id, {
              ...exCustom,
              pillarStatuses: mergedCustomStatuses,
              history: Array.from(histMap.values()),
              bestScore: Math.max(exCustom.bestScore || 0, incCustom.bestScore || 0),
              currentStage: Math.max(exCustom.currentStage || 1, incCustom.currentStage || 1),
            });
          }
        });

        const nextTheories = [...Array.from(customMap.values()), ...mergedStandardTheories];
        const prevTheoriesCompact = existingTheories.map((t) => ({
          id: t.id,
          st: t.pillarStatuses,
          cs: t.currentStage,
          bs: t.bestScore,
          bt: t.bestTimeSeconds,
          hi: t.history,
          lp: t.lastPracticed,
        }));
        const nextTheoriesCompact = nextTheories.map((t) => ({
          id: t.id,
          st: t.pillarStatuses,
          cs: t.currentStage,
          bs: t.bestScore,
          bt: t.bestTimeSeconds,
          hi: t.history,
          lp: t.lastPracticed,
        }));
        if (JSON.stringify(prevTheoriesCompact) !== JSON.stringify(nextTheoriesCompact)) {
          this.saveTheories(nextTheories);
          changed = true;
        }
      }

      // 5. Union-merge Calculations & their logs
      if (Array.isArray(data.calculations)) {
        const prevCalcs = this.getCalculations();
        const mergedCalcs = mergeCalculationEntries(prevCalcs, data.calculations as CalculationItem[]);
        if (JSON.stringify(mergedCalcs) !== JSON.stringify(prevCalcs)) {
          this.saveCalculations(mergedCalcs);
          changed = true;
        }
      }

      // 6. Timestamp-based merge for AnkiCards (never compare repetitions!)
      const unpackedImportCards = unpackStoredAnkiCards(data.ankiCards);
      if (Array.isArray(unpackedImportCards)) {
        const prevCards = this.getAnkiCards();
        const mergedCards = mergeAnkiCardEntries(prevCards, unpackedImportCards);
        if (JSON.stringify(packCompactAnkiCards(mergedCards)) !== JSON.stringify(packCompactAnkiCards(prevCards))) {
          this.saveAnkiCards(mergedCards);
          changed = true;
        }
      }

      if (Array.isArray(data.chatMessages) && data.chatMessages.length > this.getChatMessages().length) {
        this.saveChatMessages(data.chatMessages);
        changed = true;
      }
      if (Array.isArray(data.milestones) && data.milestones.length > 0) {
        const prevMs = this.getMilestones();
        const mergedMilestones = mergeMilestoneEntries(prevMs, data.milestones as MonthlyMilestone[]);
        if (JSON.stringify(mergedMilestones) !== JSON.stringify(prevMs)) {
          this.saveMilestones(mergedMilestones);
          changed = true;
        }
      }
      if (data.dailyMenuState) {
        if (this.saveDailyMenuState(data.dailyMenuState)) {
          memFsrsSettings = null;
          memFsrsLogs = null;
          changed = true;
        }
      }
      if (data.fsrsSettings && typeof data.fsrsSettings === 'object') {
        const cur = this.getFsrsSettings();
        const inc = normalizeFsrsSettings(data.fsrsSettings);
        if ((inc.updatedAt || 0) > (cur.updatedAt || 0)) {
          this.saveFsrsSettings(inc);
          changed = true;
        }
      }
      if (Array.isArray(data.ankiReviewLogs) && data.ankiReviewLogs.length > 0) {
        const prevLen = this.getAnkiReviewLogs().length;
        this.appendAnkiReviewLogs(data.ankiReviewLogs as AnkiReviewLog[]);
        if (this.getAnkiReviewLogs().length > prevLen) {
          changed = true;
        }
      }
      return { ok: true, changed };
    } catch (e) {
      console.error('Backup import error:', e);
      return { ok: false, changed: false };
    }
  },

  getLocalTimestamp(): number {
    try {
      const v = localStorage.getItem('tax_exam_last_updated_at');
      return v ? parseInt(v, 10) : 0;
    } catch {
      return 0;
    }
  },

  setLocalTimestamp(ts: number) {
    try {
      safeSetLocalStorage('tax_exam_last_updated_at', String(ts));
    } catch {}
  },

  // Push compact state to server (~10KB instead of 560KB for instant 0ms mobile sync)
  async pushToServer(): Promise<boolean> {
    try {
      flushPendingBulkWrites();
      const userId = getSyncUserId();
      const deltas = this.getTheoryDeltas();
      const theoriesPayload =
        deltas.length > 0
          ? deltas
          : this.getTheories().map((t) => ({
              id: t.id,
              theoryNumber: t.theoryNumber,
              pillarStatuses: t.pillarStatuses || {},
              currentStage: t.currentStage || 1,
              bestScore: t.bestScore || 0,
              bestTimeSeconds: t.bestTimeSeconds || 0,
              history: t.history || [],
              lastPracticed: t.lastPracticed,
            }));

      const backup = {
        timestamp: new Date().toISOString(),
        pillarVault: this.getPillarVault(),
        subjects: this.getSubjects(),
        theories: theoriesPayload,
        calculations: this.getCalculations(),
        ankiCards: this.getAnkiCards(),
        sessions: this.getSessions(),
        chatMessages: this.getChatMessages(),
        milestones: this.getMilestones(),
        dailyMenuState: this.getDailyMenuState(),
      };
      const now = Date.now();
      const localVersion = this.getLocalSyncVersion();
      const res = await fetch('/api/sync/push', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-sync-user-id': userId,
        },
        body: JSON.stringify({ data: backup, timestamp: now, version: localVersion, userId }),
      });
      if (res.ok) {
        const json = await res.json().catch(() => ({}));
        const serverTs = typeof json.timestamp === 'number' ? json.timestamp : now;
        const serverVer = typeof json.version === 'number' ? json.version : localVersion + 1;
        this.setLocalTimestamp(serverTs);
        this.setLocalSyncVersion(serverVer);
        window.dispatchEvent(new CustomEvent('tax_exam_sync_saved', { detail: { timestamp: serverTs, version: serverVer } }));
        return true;
      }
      return false;
    } catch (e) {
      console.warn('Failed to push sync to server:', e);
      return false;
    }
  },

  // Pull & Union-Merge state from server; detects if server reset so client can auto-heal server
  async pullFromServer(force: boolean = false): Promise<{ updated: boolean; needsPush?: boolean; data?: any }> {
    try {
      const userId = getSyncUserId();
      const res = await fetch(`/api/sync/pull?userId=${encodeURIComponent(userId)}`, {
        headers: { 'x-sync-user-id': userId },
      });
      if (!res.ok) return { updated: false };
      const { data, timestamp, version } = await res.json();

      const localVault = this.getPillarVault();
      const localVaultCount = Object.keys(localVault).length;
      const localRealSessionsCount = this.getSessions().filter(isRealStudySession).length;
      const localSubjectHours = this.getSubjects().reduce((sum, s) => sum + (s?.currentHours || 0), 0);
      const clientHasRealProgress =
        localVaultCount > 0 || localRealSessionsCount > 0 || localSubjectHours > 0;

      if (!data) {
        if (clientHasRealProgress) {
          await this.pushToServer();
        }
        return { updated: false, needsPush: false };
      }

      const localTs = this.getLocalTimestamp();
      const localVer = this.getLocalSyncVersion();
      const serverTs = typeof timestamp === 'number' ? timestamp : 0;
      const serverVer = typeof version === 'number' ? version : 0;

      const serverVaultCount =
        data.pillarVault && typeof data.pillarVault === 'object'
          ? Object.values(data.pillarVault).filter((v: any) => isGenuineUserAction(v)).length
          : 0;
      const serverRealSessionsCount = Array.isArray(data.sessions)
        ? data.sessions.filter(isRealStudySession).length
        : 0;
      const serverSubjectHours = Array.isArray(data.subjects)
        ? data.subjects.reduce((sum: number, s: any) => sum + (s?.currentHours || 0), 0)
        : 0;

      const serverHasRealProgress =
        serverTs > 0 && (serverVaultCount > 0 || serverRealSessionsCount > 0 || serverSubjectHours > 0);

      // SAFETY SHIELD: Never pull from an empty or cold-restarted server!
      if (!serverHasRealProgress) {
        if (clientHasRealProgress) {
          await this.pushToServer();
        }
        return { updated: false, needsPush: false };
      }

      const clientHasMore =
        localVaultCount > serverVaultCount ||
        localRealSessionsCount > serverRealSessionsCount ||
        localSubjectHours > serverSubjectHours ||
        localVer > serverVer;

      const isServerNewer = (serverTs > localTs || serverVer > localVer) && serverHasRealProgress;
      if (isServerNewer || (force && serverHasRealProgress)) {
        // importBackupWithDiff performs timestamp/OR union-merge (never destroys newer local changes)
        const importRes = this.importBackupWithDiff(JSON.stringify(data));
        if (importRes.changed) {
          this.saveDailySnapshot();
        }
        this.setLocalTimestamp(Math.max(serverTs, localTs, Date.now()));
        this.setLocalSyncVersion(Math.max(serverVer, localVer));
        if (clientHasMore) {
          await this.pushToServer();
        }
        return {
          updated: importRes.changed,
          needsPush: false,
          data,
        };
      }

      if (clientHasMore) {
        await this.pushToServer();
      }

      return {
        updated: false,
        needsPush: false,
      };
    } catch (e) {
      console.warn('Failed to pull sync from server:', e);
      return { updated: false };
    }
  },

  // Export Anki compatible CSV
  exportAnkiCSV(cards: AnkiCard[]): string {
    const lines = cards
      .filter((c) => !c.isDeleted)
      .map((c) => {
        const frontClean = c.front.replace(/"/g, '""').replace(/\n/g, '<br>');
        const backClean = c.back.replace(/"/g, '""').replace(/\n/g, '<br>');
        const tagsClean = c.tag || 'TaxExam';
        return `"${frontClean}"\t"${backClean}"\t"${tagsClean}"`;
      });
    return lines.join('\n');
  },
};

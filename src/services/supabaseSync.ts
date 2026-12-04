import { User } from 'firebase/auth';
import {
  SubjectInfo,
  SubjectId,
  TheoryItem,
  TheoryPracticeLog,
  CalculationItem,
  AnkiCard,
  StudySession,
  MonthlyMilestone,
  TheorySRSData,
} from '../types';
import {
  INITIAL_THEORIES,
  INITIAL_MILESTONES,
  INITIAL_CALCULATIONS,
  INITIAL_ANKI_CARDS,
} from '../data/initialData';
import {
  StorageService,
  isRealStudySession,
  isGenuineUserAction,
  mergeCalculationEntries,
  mergeAnkiCardEntries,
  mergeMilestoneEntries,
  PillarVaultEntry,
} from './storage';
import { getJSTDateString, normalizePillarKey } from '../utils/date';

const VALID_SUBJECTS: SubjectId[] = ['resident', 'liquor', 'bookkeeping', 'financial'];
const INIT_THEORY_IDS = new Set(INITIAL_THEORIES.map((t) => t.id));
const INIT_CALC_IDS = new Set(INITIAL_CALCULATIONS.map((c) => c.id));
const INIT_ANKI_MAP = new Map(INITIAL_ANKI_CARDS.map((c) => [c.id, c]));

let isApplyingSupabaseRemoteUpdate = false;

export function getIsApplyingSupabaseRemoteUpdate(): boolean {
  return isApplyingSupabaseRemoteUpdate;
}

export interface SupabaseStatusResponse {
  configured: boolean;
  tablesReady: boolean;
  missingTables: string[];
  error?: string;
}

export interface SupabaseMigrationResult {
  ok: boolean;
  counts?: Record<string, number>;
  hydratedVerifyCount?: number;
  error?: string;
  code?: string;
}

function sanitizeId(raw: string, fallback = 'item'): string {
  const cleaned = String(raw || '')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 128);
  return cleaned.length > 0 ? cleaned : fallback;
}

function validSubjectId(sub: any): SubjectId {
  return VALID_SUBJECTS.includes(sub) ? sub : 'resident';
}

function isPlainObject(val: unknown): val is Record<string, any> {
  if (typeof val !== 'object' || val === null) return false;
  const proto = Object.getPrototypeOf(val);
  return proto === Object.prototype || proto === null;
}

function getSafeUserEmail(user: User): string {
  const candidate = user.email || user.providerData?.[0]?.email || '';
  if (candidate.trim().length > 0) return candidate.trim().slice(0, 256);
  return `${sanitizeId(user.uid)}@google-user.local`;
}

function mapSessionTypeToCloud(type: StudySession['type']): 'theory' | 'calculation' | 'exam' | 'anki' {
  if (type === 'calc') return 'calculation';
  if (type === 'lecture') return 'exam';
  if (type === 'anki') return 'anki';
  return 'theory';
}

function mapSessionTypeFromCloud(type: string): StudySession['type'] {
  if (type === 'calculation') return 'calc';
  if (type === 'exam') return 'lecture';
  if (type === 'anki') return 'anki';
  return 'theory';
}

async function authorizedFetch(
  user: User,
  url: string,
  options: RequestInit = {}
): Promise<Response> {
  const token = await user.getIdToken();
  return fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...(options.headers || {}),
    },
  });
}

function serializeSubjects(subjects: SubjectInfo[]): Array<Record<string, any>> {
  return (subjects || []).slice(0, 10).map((s) => ({
    id: validSubjectId(s.id),
    name: String(s.name || '').slice(0, 64),
    shortName: String(s.shortName || '').slice(0, 32),
    badge: String(s.badge || '').slice(0, 64),
    targetHours: Math.max(0, Number(s.targetHours) || 0),
    currentHours: Math.max(0, Number(s.currentHours) || 0),
    role: String(s.role || '').slice(0, 200),
    has2027Reform: Boolean(s.has2027Reform),
    color: String(s.color || '#F59E0B').slice(0, 32),
  }));
}

function serializeTheory(theory: TheoryItem, srsItem?: TheorySRSData): Record<string, any> {
  const theoryId = sanitizeId(theory.id, 'theory');
  const isCustom = !INIT_THEORY_IDS.has(theory.id);

  const rawEntries = Object.entries(theory.pillarStatuses || {}).filter(
    ([, val]) => val && typeof val === 'object' && val.isUserAction === true
  );
  rawEntries.sort((a, b) => (b[1].updatedAt || 0) - (a[1].updatedAt || 0));
  const capped = rawEntries.slice(0, 100).sort((a, b) => a[0].localeCompare(b[0]));

  const cleanStatuses: Record<string, any> = {};
  for (const [k, v] of capped) {
    if (!k) continue;
    cleanStatuses[k] = {
      status: v.status === 'mastered' ? 'mastered' : v.status === 'learning' ? 'learning' : 'weak',
      lockCount: Math.max(0, Number(v.lockCount) || 0),
      updatedAt: Math.max(0, Number(v.updatedAt) || 0),
      isUserAction: true,
    };
  }

  const cleanHistory = (theory.history || []).slice(-100).map((h: TheoryPracticeLog) => ({
    id: String(h.id || ''),
    date: String(h.date || ''),
    level: Number(h.level) || 1,
    timeSeconds: Number(h.timeSeconds) || 0,
    score: Number(h.score) || 0,
    reproductionRate: Number(h.reproductionRate) || 0,
    isPersonalBest: Boolean(h.isPersonalBest),
    ...(Array.isArray(h.missingItems) ? { missingItems: h.missingItems.slice(0, 50) } : {}),
    ...(typeof h.feedback === 'string' ? { feedback: h.feedback.slice(0, 1500) } : {}),
    ...(typeof h.userAnswer === 'string' && h.userAnswer.length > 0
      ? { userAnswer: h.userAnswer.slice(0, 12000) }
      : {}),
    ...(typeof h.nextDrillAction === 'string' && h.nextDrillAction.length > 0
      ? { nextDrillAction: h.nextDrillAction.slice(0, 800) }
      : {}),
    ...(Array.isArray(h.expressionFlaws) && h.expressionFlaws.length > 0
      ? { expressionFlaws: h.expressionFlaws.slice(0, 20) }
      : {}),
    ...(Array.isArray(h.strengthsOverPrevious) && h.strengthsOverPrevious.length > 0
      ? { strengthsOverPrevious: h.strengthsOverPrevious.slice(0, 20) }
      : {}),
    ...(h.source === 'ai' || h.source === 'self' ? { source: h.source } : {}),
  }));

  return {
    theoryId,
    theoryNumber: String(theory.theoryNumber || theory.id).slice(0, 32) || '1-1',
    currentStage: Math.min(5, Math.max(1, Number(theory.currentStage) || 1)),
    bestScore: Math.min(100, Math.max(0, Number(theory.bestScore) || 0)),
    bestTimeSeconds: Math.max(0, Number(theory.bestTimeSeconds) || 0),
    ...(theory.lastPracticed ? { lastPracticed: String(theory.lastPracticed).slice(0, 32) } : {}),
    pillarStatuses: cleanStatuses,
    history: cleanHistory,
    ...(srsItem
      ? {
          srs: {
            theoryId: sanitizeId(srsItem.theoryId || theoryId),
            intervalDays: Math.max(1, Number(srsItem.intervalDays) || 3),
            level: Math.max(1, Number(srsItem.level) || 1),
            lastReviewedDate: String(srsItem.lastReviewedDate || getJSTDateString()).slice(0, 32),
            nextDueDate: String(srsItem.nextDueDate || getJSTDateString()).slice(0, 32),
            lapseCount: Math.max(0, Number(srsItem.lapseCount) || 0),
            ...(srsItem.cardType ? { cardType: srsItem.cardType } : {}),
            ...(srsItem.fsrs ? { fsrs: srsItem.fsrs } : {}),
            updatedAt: Math.max(0, Number(srsItem.updatedAt) || 0),
          },
        }
      : {}),
    ...(isCustom
      ? {
          isCustomTheory: true,
          customTitle: String(theory.title || '追加理論').slice(0, 200),
          customCategory: String(theory.category || '追加論点').slice(0, 100),
          customSubjectId: validSubjectId(theory.subjectId),
          customLv4FullText: String(theory.lv4FullText || '').slice(0, 30000),
          customLv2Outline: (theory.lv2Outline || []).slice(0, 50),
          customLv3KeyRequirements: (theory.lv3KeyRequirements || []).slice(0, 50),
        }
      : {}),
  };
}

function serializeSession(session: StudySession): Record<string, any> {
  return {
    sessionId: sanitizeId(session.id, `ses-${Date.now()}`),
    date: String(session.date || getJSTDateString()).slice(0, 32),
    subjectId: validSubjectId(session.subjectId),
    minutes: Math.min(1440, Math.max(0, Math.round(Number(session.minutes) || 0))),
    type: mapSessionTypeToCloud(session.type),
    notes: String(session.notes || '').slice(0, 500),
  };
}

function serializeCalculation(calc: CalculationItem): Record<string, any> {
  return {
    calcId: sanitizeId(calc.id, `calc-${Date.now()}`),
    subjectId: validSubjectId(calc.subjectId),
    title: String(calc.title || '計算問題').slice(0, 200),
    category: String(calc.category || '').slice(0, 100),
    targetTimeSeconds: Math.max(0, Math.round((Number(calc.targetMinutes) || 10) * 60)),
    bestTimeSeconds: Math.max(0, Math.round(Number(calc.bestTimeSeconds) || 0)),
    consecutiveCorrect: Math.max(0, Math.round(Number(calc.consecutiveCorrect) || 0)),
    logs: (calc.logs || []).slice(0, 100),
    clientUpdatedAt: Math.max(0, Number(calc.updatedAt) || 0),
  };
}

function serializeAnkiCard(card: AnkiCard): Record<string, any> {
  return {
    cardId: sanitizeId(card.id, `anki-${Date.now()}`),
    subjectId: validSubjectId(card.subjectId),
    ...(card.theoryId ? { theoryId: String(card.theoryId).slice(0, 128) } : {}),
    deckName: String(card.deckName || '住民税::計算過去問::TAC過去問').slice(0, 200),
    front: (String(card.front || '').trim() || '...').slice(0, 2000),
    back: (String(card.back || '').trim() || '...').slice(0, 4000),
    ...(card.commuteFront ? { commuteFront: String(card.commuteFront).slice(0, 2000) } : {}),
    ...(card.commuteBack ? { commuteBack: String(card.commuteBack).slice(0, 4000) } : {}),
    ...(card.keyPoint ? { keyPoint: String(card.keyPoint).slice(0, 500) } : {}),
    ...(card.sourceExam ? { sourceExam: String(card.sourceExam).slice(0, 100) } : {}),
    ...(card.tag ? { tag: String(card.tag).slice(0, 100) } : {}),
    intervalDays: Math.max(0, Number(card.intervalDays) || 0),
    repetitions: Math.max(0, Number(card.repetitions) || 0),
    easeFactor: Math.max(1.0, Number(card.easeFactor) || 2.5),
    ...(typeof card.learningStep === 'number' ? { learningStep: Math.round(card.learningStep) } : {}),
    ...(typeof card.relearning === 'boolean' ? { relearning: card.relearning } : {}),
    ...(typeof card.dueAt === 'number' && card.dueAt >= 0 ? { dueAt: Math.round(card.dueAt) } : {}),
    lapses: Math.max(0, Number(card.lapses) || 0),
    isDeleted: Boolean(card.isDeleted),
    ...(typeof card.deckMovedAt === 'number' && card.deckMovedAt > 0
      ? { deckMovedAt: Math.max(0, card.deckMovedAt) }
      : {}),
    nextReviewDate: String(card.nextReviewDate || getJSTDateString()).slice(0, 32),
    ...(card.lastReviewedDate ? { lastReviewedDate: String(card.lastReviewedDate).slice(0, 32) } : {}),
    clientUpdatedAt: Math.max(0, Number(card.updatedAt) || 0),
  };
}

function serializeMilestone(ms: MonthlyMilestone): Record<string, any> {
  const validPhase =
    ms.phase === 'applied' || ms.phase === 'pre_exam' || ms.phase === 'exam' ? ms.phase : 'basic';
  return {
    monthKey: sanitizeId(ms.monthKey, '2026-11'),
    label: String(ms.label || ms.monthKey).slice(0, 64),
    phase: validPhase,
    phaseName: String(ms.phaseName || '').slice(0, 64),
    targetMasteredPillars: Math.max(0, Number(ms.targetMasteredPillars) || 0),
    targetTotalHours: Math.max(0, Number(ms.targetTotalHours) || 0),
    focusTheoriesNote: String(ms.focusTheoriesNote || '').slice(0, 300),
    clientUpdatedAt: Math.max(0, Number(ms.updatedAt) || 0),
  };
}

function serializeDailyMenu(
  rawKey: string,
  rawValue: string,
  clientUpdatedAt: number
): Record<string, any> | null {
  if (!rawKey || typeof rawValue !== 'string') return null;
  if (rawKey === 'tax_exam_notion_meta_timestamps' || rawKey.startsWith('tax_exam_notion_srs_')) {
    return null;
  }

  const menuKey = sanitizeId(rawKey);
  const ts = Math.max(0, Number(clientUpdatedAt) || 0);

  if (rawKey.includes('completed_items') || rawKey.includes('completed_theories')) {
    try {
      const parsed = JSON.parse(rawValue);
      const completedIds: Record<string, boolean> = {};
      if (parsed && typeof parsed === 'object') {
        Object.entries(parsed)
          .filter(([, v]) => v === true)
          .sort((a, b) => a[0].localeCompare(b[0]))
          .slice(0, 200)
          .forEach(([k]) => {
            completedIds[k] = true;
          });
      }
      return { menuKey, kind: 'completed_items', completedIds, clientUpdatedAt: ts };
    } catch {
      return null;
    }
  }
  if (rawKey.includes('_done_')) {
    return { menuKey, kind: 'done_flag', doneFlag: rawValue === 'true', clientUpdatedAt: ts };
  }
  if (rawKey === 'tax_exam_drill_quota' || rawKey === 'tax_exam_toggle_quota') {
    const num = parseInt(rawValue, 10);
    if (Number.isNaN(num)) return null;
    return { menuKey, kind: 'quota', numValue: num, clientUpdatedAt: ts };
  }
  if (
    rawKey.startsWith('tax_exam_drill_daily_ids_') ||
    rawKey.startsWith('tax_exam_notion_daily_ids_')
  ) {
    try {
      const parsed = JSON.parse(rawValue);
      if (!Array.isArray(parsed)) return null;
      return {
        menuKey,
        kind: 'daily_ids',
        idList: parsed.slice(0, 100).map((x) => String(x)),
        clientUpdatedAt: ts,
      };
    } catch {
      return null;
    }
  }
  if (rawKey.startsWith('tax_exam_notion_anki_rev_')) {
    try {
      const parsed = JSON.parse(rawValue);
      const reviewCounts: Record<string, number> = {};
      if (parsed && typeof parsed === 'object') {
        Object.entries(parsed)
          .filter(([k]) => /^\d{4}-\d{2}-\d{2}$/.test(k))
          .sort((a, b) => a[0].localeCompare(b[0]))
          .slice(0, 62)
          .forEach(([k, v]) => {
            const count = Math.min(10000, Math.max(0, Math.round(Number(v) || 0)));
            if (count > 0) reviewCounts[k] = count;
          });
      }
      return { menuKey, kind: 'anki_review_log', reviewCounts, clientUpdatedAt: ts };
    } catch {
      return null;
    }
  }
  if (rawKey === 'tax_exam_notion_fsrs_settings_v1') {
    try {
      const parsed = JSON.parse(rawValue);
      if (!isPlainObject(parsed)) return null;
      return { menuKey, kind: 'fsrs_settings', completedIds: parsed, clientUpdatedAt: ts };
    } catch {
      return null;
    }
  }
  if (rawKey.startsWith('tax_exam_notion_fsrs_logs_')) {
    try {
      const parsed = JSON.parse(rawValue);
      if (!Array.isArray(parsed)) return null;
      return { menuKey, kind: 'fsrs_revlogs', completedIds: { logs: parsed }, clientUpdatedAt: ts };
    } catch {
      return null;
    }
  }
  if (rawKey === 'tax_exam_notion_fsrs_card_states_v1') {
    try {
      const parsed = JSON.parse(rawValue);
      if (!isPlainObject(parsed)) return null;
      return { menuKey, kind: 'fsrs_card_states', completedIds: parsed, clientUpdatedAt: ts };
    } catch {
      return null;
    }
  }
  if (rawKey.startsWith('tax_exam_notion_os_')) {
    try {
      const parsed = JSON.parse(rawValue);
      if (!isPlainObject(parsed)) return null;
      return { menuKey, kind: 'os_json_map', completedIds: parsed, clientUpdatedAt: ts };
    } catch {
      return null;
    }
  }
  return null;
}

function rowToDailyEntry(row: any): { key: string; value: string; updatedAt: number } | null {
  if (!row || !row.menu_key || !row.kind) return null;
  const key = String(row.menu_key);
  const updatedAt = Number(row.client_updated_at) || 0;

  if (row.kind === 'completed_items') {
    const obj = isPlainObject(row.completed_ids) ? row.completed_ids : {};
    return { key, value: JSON.stringify(obj), updatedAt };
  }
  if (row.kind === 'done_flag') {
    return { key, value: row.done_flag === true ? 'true' : 'false', updatedAt };
  }
  if (row.kind === 'quota') {
    const num = typeof row.num_value === 'number' ? row.num_value : 20;
    return { key, value: String(num), updatedAt };
  }
  if (row.kind === 'daily_ids') {
    const list = Array.isArray(row.id_list) ? row.id_list : [];
    return { key, value: JSON.stringify(list), updatedAt };
  }
  if (row.kind === 'anki_review_log') {
    const obj = isPlainObject(row.review_counts) ? row.review_counts : {};
    return { key, value: JSON.stringify(obj), updatedAt };
  }
  if (row.kind === 'fsrs_settings' || row.kind === 'fsrs_card_states' || row.kind === 'os_json_map') {
    const obj = isPlainObject(row.completed_ids) ? row.completed_ids : {};
    return { key, value: JSON.stringify(obj), updatedAt };
  }
  if (row.kind === 'fsrs_revlogs') {
    const logs = Array.isArray(row.completed_ids?.logs) ? row.completed_ids.logs : [];
    return { key, value: JSON.stringify(logs), updatedAt };
  }
  return null;
}

function rowToTheoryDelta(row: any): {
  delta: any;
  srs?: TheorySRSData;
  subjectId?: SubjectId;
} {
  const theoryId = String(row.theory_id || '');
  const initMatch = INITIAL_THEORIES.find(
    (t) => t.id === theoryId || t.theoryNumber === row.theory_number
  );

  const delta: any = {
    id: initMatch ? initMatch.id : theoryId,
    theoryNumber: String(row.theory_number || initMatch?.theoryNumber || theoryId),
    pillarStatuses: isPlainObject(row.pillar_statuses) ? row.pillar_statuses : {},
    currentStage: typeof row.current_stage === 'number' ? row.current_stage : 1,
    bestScore: typeof row.best_score === 'number' ? row.best_score : 0,
    bestTimeSeconds: typeof row.best_time_seconds === 'number' ? row.best_time_seconds : 0,
    history: Array.isArray(row.history) ? row.history : [],
    ...(typeof row.last_practiced === 'string' ? { lastPracticed: row.last_practiced } : {}),
  };

  if (row.is_custom_theory === true && !initMatch) {
    delta.isCustomTheory = true;
    delta.fullCustomItem = {
      id: theoryId,
      theoryNumber: delta.theoryNumber,
      subjectId: validSubjectId(row.custom_subject_id),
      title: String(row.custom_title || '追加論点'),
      category: String(row.custom_category || '追加論点'),
      isRevised2027: false,
      standardMinutes: 15,
      priorityRank: 'A',
      priorityOrder: 99,
      examRankNote: 'ユーザー追加論点',
      mnemonics: [],
      lv1Hint: '',
      lv2Outline: Array.isArray(row.custom_lv2_outline) ? row.custom_lv2_outline : [],
      lv3KeyRequirements: Array.isArray(row.custom_lv3_key_requirements)
        ? row.custom_lv3_key_requirements
        : [],
      lv4FullText: String(row.custom_lv4_full_text || ''),
      pillarStatuses: delta.pillarStatuses,
      bestScore: delta.bestScore,
      bestTimeSeconds: delta.bestTimeSeconds,
      currentStage: delta.currentStage,
      lastPracticed: delta.lastPracticed,
      history: delta.history,
    } as TheoryItem;
  }

  let srs: TheorySRSData | undefined;
  if (isPlainObject(row.srs) && row.srs.nextDueDate) {
    srs = {
      theoryId: delta.id,
      intervalDays: Number(row.srs.intervalDays) || 3,
      level: Number(row.srs.level) || 1,
      lastReviewedDate: String(row.srs.lastReviewedDate || ''),
      nextDueDate: String(row.srs.nextDueDate || ''),
      lapseCount: Number(row.srs.lapseCount) || 0,
      ...(typeof row.srs.cardType === 'string' ? { cardType: row.srs.cardType } : {}),
      ...(isPlainObject(row.srs.fsrs) ? { fsrs: row.srs.fsrs } : {}),
      updatedAt: Number(row.srs.updatedAt) || 0,
    };
  }

  const subjectId: SubjectId = initMatch
    ? initMatch.subjectId
    : validSubjectId(row.custom_subject_id);

  return { delta, srs, subjectId };
}

export async function checkSupabaseStatus(): Promise<SupabaseStatusResponse> {
  const res = await fetch('/api/supabase/status');
  return res.json();
}

export function buildLocalSnapshotForSupabase(user: User): Record<string, any> {
  const subjects = StorageService.getSubjects();
  const theories = StorageService.getTheories();
  const sessions = StorageService.getSessions().filter(isRealStudySession);
  const calculations = StorageService.getCalculations();
  const ankiCards = StorageService.getAnkiCards();
  const milestones = StorageService.getMilestones();
  const dailyState = StorageService.getDailyMenuState();

  const srsBySub: Record<string, Record<string, TheorySRSData>> = {};
  VALID_SUBJECTS.forEach((sub) => {
    srsBySub[sub] = StorageService.getTheorySRSData(sub);
  });

  const theoriesToPush = theories
    .filter((t) => {
      if (!INIT_THEORY_IDS.has(t.id)) return true;
      const hasUserPillar = Object.values(t.pillarStatuses || {}).some(
        (p) => p?.isUserAction === true
      );
      const hasSrs = Boolean(srsBySub[t.subjectId]?.[t.id]);
      const hasStats =
        (t.history && t.history.length > 0) ||
        (t.bestScore || 0) > 0 ||
        (t.bestTimeSeconds || 0) > 0 ||
        (t.currentStage || 1) > 1;
      return hasUserPillar || hasSrs || hasStats;
    })
    .map((t) => serializeTheory(t, srsBySub[t.subjectId]?.[t.id]));

  const calculationsToPush = calculations
    .filter((c) => {
      if (!INIT_CALC_IDS.has(c.id)) return true;
      return (
        (c.logs && c.logs.length > 0) ||
        (c.bestTimeSeconds || 0) > 0 ||
        (c.consecutiveCorrect || 0) > 0 ||
        (c.updatedAt || 0) > 0
      );
    })
    .map(serializeCalculation);

  const ankiToPush = ankiCards
    .filter((c) => {
      const seed = INIT_ANKI_MAP.get(c.id);
      if (!seed) return true;
      return (
        (c.repetitions || 0) > 0 ||
        (c.lapses || 0) > 0 ||
        Boolean(c.lastReviewedDate) ||
        Boolean(c.isDeleted) ||
        Boolean(c.deckMovedAt) ||
        (c.updatedAt || 0) > 0 ||
        (c.learningStep || 0) > 0 ||
        Boolean(c.relearning) ||
        c.deckName !== seed.deckName ||
        c.nextReviewDate !== seed.nextReviewDate
      );
    })
    .map(serializeAnkiCard);

  const initMsMap = new Map(INITIAL_MILESTONES.map((m) => [m.monthKey, m]));
  const milestonesToPush = milestones
    .filter((m) => {
      const def = initMsMap.get(m.monthKey);
      if (!def) return true;
      return (
        (m.updatedAt || 0) > 0 ||
        m.targetMasteredPillars !== def.targetMasteredPillars ||
        m.targetTotalHours !== def.targetTotalHours ||
        m.focusTheoriesNote !== def.focusTheoriesNote
      );
    })
    .map(serializeMilestone);

  let metaTs: Record<string, number> = {};
  try {
    if (dailyState.tax_exam_notion_meta_timestamps) {
      metaTs = JSON.parse(dailyState.tax_exam_notion_meta_timestamps);
    }
  } catch {}

  const dailyMenusToPush = Object.entries(dailyState)
    .map(([k, v]) => serializeDailyMenu(k, v, metaTs[k] || 0))
    .filter((item): item is Record<string, any> => item !== null);

  return {
    email: getSafeUserEmail(user),
    displayName: user.displayName ? user.displayName.slice(0, 128) : undefined,
    subjects: serializeSubjects(subjects),
    syncVersion: Math.max(1, StorageService.getLocalSyncVersion()),
    theories: theoriesToPush,
    sessions: sessions.map(serializeSession),
    calculations: calculationsToPush,
    ankiCards: ankiToPush,
    milestones: milestonesToPush,
    dailyMenus: dailyMenusToPush,
  };
}

export async function migrateLocalStateToSupabase(
  user: User,
  options?: { verify?: boolean }
): Promise<SupabaseMigrationResult> {
  const payload = buildLocalSnapshotForSupabase(user);
  const res = await authorizedFetch(user, '/api/supabase/migrate-bulk', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    return {
      ok: false,
      error: data?.error || `HTTP ${res.status}`,
      code: data?.code,
    };
  }

  try {
    localStorage.setItem(`tax_exam_supabase_migrated_v1_${user.uid}`, 'true');
    localStorage.removeItem('tax_exam_supabase_dirty');
  } catch {}

  if (!options?.verify) {
    return { ok: true, counts: data.counts };
  }

  // Optional round-trip verification read from Supabase (used on explicit manual sync/migration)
  const verifyRes = await authorizedFetch(user, '/api/supabase/hydrate');
  if (!verifyRes.ok) {
    return { ok: true, counts: data.counts };
  }
  const verifyData = await verifyRes.json().catch(() => ({}));
  const hydratedVerifyCount =
    (Array.isArray(verifyData.theoryProgress) ? verifyData.theoryProgress.length : 0) +
    (Array.isArray(verifyData.studySessions) ? verifyData.studySessions.length : 0) +
    (Array.isArray(verifyData.calculations) ? verifyData.calculations.length : 0) +
    (Array.isArray(verifyData.ankiCards) ? verifyData.ankiCards.length : 0) +
    (Array.isArray(verifyData.milestones) ? verifyData.milestones.length : 0) +
    (Array.isArray(verifyData.dailyMenus) ? verifyData.dailyMenus.length : 0);

  return {
    ok: true,
    counts: data.counts,
    hydratedVerifyCount,
  };
}

export async function hydrateAndMergeFromSupabase(user: User): Promise<boolean> {
  if (!user) return false;
  const res = await authorizedFetch(user, '/api/supabase/hydrate');
  if (!res.ok) return false;
  const data = await res.json();

  const localSubjects = StorageService.getSubjects();
  const localSyncVersion = StorageService.getLocalSyncVersion();
  const cloudSubs: SubjectInfo[] = Array.isArray(data?.profile?.subjects)
    ? data.profile.subjects
    : [];
  const cloudVer = typeof data?.profile?.sync_version === 'number' ? data.profile.sync_version : 0;

  const mergedSubs = localSubjects.map((loc) => {
    const match = cloudSubs.find((c: any) => c?.id === loc.id);
    const maxHours = Math.max(loc.currentHours || 0, Number(match?.currentHours) || 0);
    return { ...loc, currentHours: maxHours };
  });

  isApplyingSupabaseRemoteUpdate = true;
  try {
    const cloudTheoriesForImport: any[] = [];
    const cloudVault: Record<string, PillarVaultEntry> = {};
    const cloudSrsBySubject: Record<string, Record<string, TheorySRSData>> = {};

    (Array.isArray(data.theoryProgress) ? data.theoryProgress : []).forEach((row: any) => {
      const { delta, srs, subjectId } = rowToTheoryDelta(row);
      cloudTheoriesForImport.push(delta);

      if (isPlainObject(delta.pillarStatuses)) {
        Object.entries(delta.pillarStatuses).forEach(([pk, pv]: [string, any]) => {
          if (pv && isGenuineUserAction(pv)) {
            const normPk = normalizePillarKey(pk);
            const entry: PillarVaultEntry = {
              theoryId: delta.id,
              pillarKey: normPk,
              status: pv.status,
              lockCount: pv.lockCount ?? (pv.status === 'mastered' ? 2 : pv.status === 'learning' ? 1 : 0),
              updatedAt: pv.updatedAt || 1,
              isUserAction: true,
            };
            cloudVault[`${delta.id}::${pk}`] = entry;
            cloudVault[`${delta.id}::${normPk}`] = entry;
          }
        });
      }

      if (srs && subjectId) {
        if (!cloudSrsBySubject[subjectId]) cloudSrsBySubject[subjectId] = {};
        cloudSrsBySubject[subjectId][srs.theoryId] = srs;
      }
    });

    const cloudSessions: StudySession[] = (Array.isArray(data.studySessions) ? data.studySessions : []).map(
      (r: any) => ({
        id: String(r.session_id || ''),
        date: String(r.date || ''),
        subjectId: validSubjectId(r.subject_id),
        minutes: Number(r.minutes) || 0,
        type: mapSessionTypeFromCloud(String(r.type || 'theory')),
        notes: String(r.notes || ''),
      })
    );

    const cloudCalcs: CalculationItem[] = (Array.isArray(data.calculations) ? data.calculations : []).map(
      (r: any) => ({
        id: String(r.calc_id || ''),
        subjectId: validSubjectId(r.subject_id),
        title: String(r.title || ''),
        category: String(r.category || ''),
        targetMinutes: Math.max(1, Math.round((Number(r.target_time_seconds) || 600) / 60)),
        bestTimeSeconds: Number(r.best_time_seconds) || 0,
        consecutiveCorrect: Number(r.consecutive_correct) || 0,
        logs: Array.isArray(r.logs) ? r.logs : [],
        updatedAt: Number(r.client_updated_at) || 0,
      })
    );

    const cloudAnkiCards: AnkiCard[] = (Array.isArray(data.ankiCards) ? data.ankiCards : []).map(
      (r: any) => ({
        id: String(r.card_id || ''),
        subjectId: validSubjectId(r.subject_id),
        ...(typeof r.theory_id === 'string' && r.theory_id ? { theoryId: r.theory_id } : {}),
        deckName: String(r.deck_name || ''),
        front: String(r.front || ''),
        back: String(r.back || ''),
        ...(typeof r.commute_front === 'string' ? { commuteFront: r.commute_front } : {}),
        ...(typeof r.commute_back === 'string' ? { commuteBack: r.commute_back } : {}),
        ...(typeof r.key_point === 'string' ? { keyPoint: r.key_point } : {}),
        ...(typeof r.source_exam === 'string' ? { sourceExam: r.source_exam } : {}),
        tag: String(r.tag || 'TaxExam'),
        intervalDays: Number(r.interval_days) || 0,
        repetitions: Number(r.repetitions) || 0,
        easeFactor: Number(r.ease_factor) || 2.5,
        ...(typeof r.learning_step === 'number' ? { learningStep: r.learning_step } : {}),
        ...(typeof r.relearning === 'boolean' ? { relearning: r.relearning } : {}),
        ...(typeof r.due_at === 'number' ? { dueAt: r.due_at } : {}),
        lapses: Number(r.lapses) || 0,
        ...(r.is_deleted === true ? { isDeleted: true } : {}),
        ...(typeof r.deck_moved_at === 'number' && r.deck_moved_at > 0
          ? { deckMovedAt: r.deck_moved_at }
          : {}),
        nextReviewDate: String(r.next_review_date || ''),
        ...(typeof r.last_reviewed_date === 'string' ? { lastReviewedDate: r.last_reviewed_date } : {}),
        updatedAt: Number(r.client_updated_at) || 0,
      })
    );

    const cloudMilestones: MonthlyMilestone[] = (Array.isArray(data.milestones) ? data.milestones : []).map(
      (r: any) => ({
        monthKey: String(r.month_key || ''),
        label: String(r.label || ''),
        phase: r.phase || 'basic',
        phaseName: String(r.phase_name || ''),
        targetMasteredPillars: Number(r.target_mastered_pillars) || 0,
        targetTotalHours: Number(r.target_total_hours) || 0,
        focusTheoriesNote: String(r.focus_theories_note || ''),
        updatedAt: Number(r.client_updated_at) || 0,
      })
    );

    const cloudDailyState: Record<string, string> = {};
    const cloudMetaTs: Record<string, number> = {};
    (Array.isArray(data.dailyMenus) ? data.dailyMenus : []).forEach((row: any) => {
      const converted = rowToDailyEntry(row);
      if (converted) {
        cloudDailyState[converted.key] = converted.value;
        if (converted.updatedAt > 0) cloudMetaTs[converted.key] = converted.updatedAt;
      }
    });
    Object.entries(cloudSrsBySubject).forEach(([subId, srsObj]) => {
      cloudDailyState[`tax_exam_notion_srs_${subId}`] = JSON.stringify(srsObj);
    });
    if (Object.keys(cloudMetaTs).length > 0) {
      cloudDailyState.tax_exam_notion_meta_timestamps = JSON.stringify(cloudMetaTs);
    }

    // Re-attach synced FSRS-7 snapshots onto cloud Anki cards
    let cloudCardFsrsMap: Record<string, { fsrs?: any; cardType?: any; updatedAt?: number }> = {};
    try {
      if (cloudDailyState.tax_exam_notion_fsrs_card_states_v1) {
        cloudCardFsrsMap = JSON.parse(cloudDailyState.tax_exam_notion_fsrs_card_states_v1) || {};
      }
    } catch {}
    const enrichedCloudAnkiCards = cloudAnkiCards.map((c) => {
      const m = cloudCardFsrsMap[c.id];
      if (!m) return c;
      return {
        ...c,
        ...(m.fsrs ? { fsrs: m.fsrs } : {}),
        ...(m.cardType ? { cardType: m.cardType } : {}),
      };
    });

    const importPayload: Record<string, any> = {
      pillarVault: cloudVault,
      subjects: mergedSubs,
      theories: cloudTheoriesForImport,
      sessions: cloudSessions,
      calculations: mergeCalculationEntries(StorageService.getCalculations(), cloudCalcs),
      ankiCards: mergeAnkiCardEntries(StorageService.getAnkiCards(), enrichedCloudAnkiCards),
      milestones: mergeMilestoneEntries(StorageService.getMilestones(), cloudMilestones),
      dailyMenuState: cloudDailyState,
    };

    const importRes = StorageService.importBackupWithDiff(JSON.stringify(importPayload));
    if (cloudVer > localSyncVersion) {
      StorageService.setLocalSyncVersion(cloudVer);
    }
    if (importRes.changed) {
      StorageService.saveDailySnapshot();
    }

    // Seed hash cache so immediately subsequent saves do not re-upload unchanged rows
    const postTheories = StorageService.getTheories();
    (Array.isArray(data.theoryProgress) ? data.theoryProgress : []).forEach((row: any) => {
      const matched = postTheories.find((t) => t.id === row.theory_id || t.theoryNumber === row.theory_number);
      if (matched) {
        const srsMap = StorageService.getTheorySRSData(matched.subjectId);
        const serialized = serializeTheory(matched, srsMap[matched.id]);
        lastSentHashes.set(`theory:${serialized.theoryId}`, JSON.stringify(serialized));
      }
    });
    (Array.isArray(data.dailyMenus) ? data.dailyMenus : []).forEach((row: any) => {
      const converted = rowToDailyEntry(row);
      if (converted) {
        const serialized = serializeDailyMenu(converted.key, converted.value, converted.updatedAt);
        if (serialized) lastSentHashes.set(`daily:${serialized.menuKey}`, JSON.stringify(serialized));
      }
    });
    return importRes.changed;
  } finally {
    isApplyingSupabaseRemoteUpdate = false;
  }
}

// ============================================================================
// Coalesced Batch Writers via Express /api/supabase/*
// ============================================================================

const lastSentHashes = new Map<string, string>();
const queuedTheories = new Map<string, Record<string, any>>();
const queuedSessions = new Map<string, Record<string, any>>();
const queuedCalcs = new Map<string, Record<string, any>>();
const queuedAnki = new Map<string, Record<string, any>>();
const queuedMilestones = new Map<string, Record<string, any>>();
const queuedDailyMenus = new Map<string, Record<string, any>>();
let queuedProfile: { subjects: SubjectInfo[]; syncVersion?: number } | null = null;
let flushTimer: ReturnType<typeof setTimeout> | null = null;
let activeBatchUser: User | null = null;

export function resetSupabaseSyncCache(): void {
  if (flushTimer) {
    clearTimeout(flushTimer);
    flushTimer = null;
  }
  activeBatchUser = null;
  lastSentHashes.clear();
  queuedTheories.clear();
  queuedSessions.clear();
  queuedCalcs.clear();
  queuedAnki.clear();
  queuedMilestones.clear();
  queuedDailyMenus.clear();
  queuedProfile = null;
}

function markSupabaseDirty(): void {
  try {
    localStorage.setItem('tax_exam_supabase_dirty', 'true');
  } catch {}
}

function scheduleBatchFlush(user: User, delayMs = 3000): void {
  activeBatchUser = user;
  markSupabaseDirty();
  if (flushTimer) clearTimeout(flushTimer);
  flushTimer = setTimeout(() => {
    flushTimer = null;
    if (activeBatchUser) {
      flushPendingSupabaseWrites(activeBatchUser).catch(() => {});
    }
  }, delayMs);
}

export async function flushPendingSupabaseWrites(user?: User): Promise<void> {
  const targetUser = user || activeBatchUser;
  if (flushTimer) {
    clearTimeout(flushTimer);
    flushTimer = null;
  }
  if (!targetUser) return;

  const theories = Array.from(queuedTheories.values());
  const sessions = Array.from(queuedSessions.values());
  const calcs = Array.from(queuedCalcs.values());
  const anki = Array.from(queuedAnki.values());
  const milestones = Array.from(queuedMilestones.values());
  const dailyMenus = Array.from(queuedDailyMenus.values());
  const profile = queuedProfile;

  queuedTheories.clear();
  queuedSessions.clear();
  queuedCalcs.clear();
  queuedAnki.clear();
  queuedMilestones.clear();
  queuedDailyMenus.clear();
  queuedProfile = null;

  const jobs: Array<Promise<Response>> = [];
  if (profile) {
    const cleanSubs = serializeSubjects(profile.subjects);
    jobs.push(
      authorizedFetch(targetUser, '/api/supabase/profile', {
        method: 'POST',
        body: JSON.stringify({
          email: getSafeUserEmail(targetUser),
          displayName: targetUser.displayName ? targetUser.displayName.slice(0, 128) : undefined,
          subjects: cleanSubs,
          syncVersion: profile.syncVersion ?? Math.max(1, StorageService.getLocalSyncVersion()),
        }),
      })
    );
  }
  if (theories.length > 0) {
    jobs.push(
      authorizedFetch(targetUser, '/api/supabase/theories/batch', {
        method: 'POST',
        body: JSON.stringify({ items: theories }),
      })
    );
  }
  if (sessions.length > 0) {
    jobs.push(
      authorizedFetch(targetUser, '/api/supabase/sessions/batch', {
        method: 'POST',
        body: JSON.stringify({ items: sessions }),
      })
    );
  }
  if (calcs.length > 0) {
    jobs.push(
      authorizedFetch(targetUser, '/api/supabase/calculations/batch', {
        method: 'POST',
        body: JSON.stringify({ items: calcs }),
      })
    );
  }
  if (anki.length > 0) {
    jobs.push(
      authorizedFetch(targetUser, '/api/supabase/anki/batch', {
        method: 'POST',
        body: JSON.stringify({ items: anki }),
      })
    );
  }
  if (milestones.length > 0) {
    jobs.push(
      authorizedFetch(targetUser, '/api/supabase/milestones/batch', {
        method: 'POST',
        body: JSON.stringify({ items: milestones }),
      })
    );
  }
  if (dailyMenus.length > 0) {
    jobs.push(
      authorizedFetch(targetUser, '/api/supabase/daily-menus/batch', {
        method: 'POST',
        body: JSON.stringify({ items: dailyMenus }),
      })
    );
  }

  if (jobs.length > 0) {
    const results = await Promise.allSettled(jobs);
    const allOk = results.every((r) => r.status === 'fulfilled' && r.value.ok);
    if (allOk) {
      try {
        localStorage.removeItem('tax_exam_supabase_dirty');
      } catch {}
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('tax_exam_sync_saved'));
      }
    }
  }
}

export async function syncSupabaseSessionAndProfileNow(
  user: User,
  session: StudySession,
  subjects: SubjectInfo[]
): Promise<void> {
  if (!user || isApplyingSupabaseRemoteUpdate || !isRealStudySession(session)) return;
  const sesRow = serializeSession(session);
  const cleanSubs = serializeSubjects(subjects);
  const jobs = [
    authorizedFetch(user, '/api/supabase/sessions/batch', {
      method: 'POST',
      body: JSON.stringify({ items: [sesRow] }),
    }),
    authorizedFetch(user, '/api/supabase/profile', {
      method: 'POST',
      body: JSON.stringify({
        email: getSafeUserEmail(user),
        displayName: user.displayName ? user.displayName.slice(0, 128) : undefined,
        subjects: cleanSubs,
        syncVersion: Math.max(1, StorageService.getLocalSyncVersion()),
      }),
    }),
  ];
  const results = await Promise.allSettled(jobs);
  if (results.every((r) => r.status === 'fulfilled' && r.value.ok) && typeof window !== 'undefined') {
    window.dispatchEvent(new Event('tax_exam_sync_saved'));
  }
}

export function scheduleSupabaseProfileSync(
  user: User,
  subjects: SubjectInfo[],
  syncVersion?: number,
  delayMs = 3000
): void {
  if (!user || isApplyingSupabaseRemoteUpdate) return;
  queuedProfile = { subjects, syncVersion };
  scheduleBatchFlush(user, delayMs);
}

export function scheduleSupabaseTheorySync(
  user: User,
  theory: TheoryItem,
  srsOverride?: TheorySRSData,
  delayMs = 3000
): void {
  if (!user || isApplyingSupabaseRemoteUpdate) return;
  const srsMap = StorageService.getTheorySRSData(theory.subjectId);
  const row = serializeTheory(theory, srsOverride || srsMap[theory.id]);
  const key = `theory:${row.theoryId}`;
  const hash = JSON.stringify(row);
  if (lastSentHashes.get(key) === hash && !queuedTheories.has(row.theoryId)) return;
  lastSentHashes.set(key, hash);
  queuedTheories.set(row.theoryId, row);
  scheduleBatchFlush(user, delayMs);
}

export function scheduleSupabaseSessionSync(
  user: User,
  session: StudySession,
  delayMs = 3000
): void {
  if (!user || isApplyingSupabaseRemoteUpdate || !isRealStudySession(session)) return;
  const row = serializeSession(session);
  const key = `session:${row.sessionId}`;
  const hash = JSON.stringify(row);
  if (lastSentHashes.get(key) === hash && !queuedSessions.has(row.sessionId)) return;
  lastSentHashes.set(key, hash);
  queuedSessions.set(row.sessionId, row);
  scheduleBatchFlush(user, delayMs);
}

export function scheduleSupabaseCalculationSync(
  user: User,
  calc: CalculationItem,
  delayMs = 3000
): void {
  if (!user || isApplyingSupabaseRemoteUpdate) return;
  const row = serializeCalculation(calc);
  const key = `calc:${row.calcId}`;
  const hash = JSON.stringify(row);
  if (lastSentHashes.get(key) === hash && !queuedCalcs.has(row.calcId)) return;
  lastSentHashes.set(key, hash);
  queuedCalcs.set(row.calcId, row);
  scheduleBatchFlush(user, delayMs);
}

export function scheduleSupabaseAnkiCardSync(
  user: User,
  card: AnkiCard,
  delayMs = 3000
): void {
  if (!user || isApplyingSupabaseRemoteUpdate) return;
  const row = serializeAnkiCard(card);
  const key = `anki:${row.cardId}`;
  const hash = JSON.stringify(row);
  if (lastSentHashes.get(key) === hash && !queuedAnki.has(row.cardId)) return;
  lastSentHashes.set(key, hash);
  queuedAnki.set(row.cardId, row);
  scheduleBatchFlush(user, delayMs);
}

export function scheduleSupabaseMilestoneSync(
  user: User,
  ms: MonthlyMilestone,
  delayMs = 3000
): void {
  if (!user || isApplyingSupabaseRemoteUpdate) return;
  const row = serializeMilestone(ms);
  const key = `ms:${row.monthKey}`;
  const hash = JSON.stringify(row);
  if (lastSentHashes.get(key) === hash && !queuedMilestones.has(row.monthKey)) return;
  lastSentHashes.set(key, hash);
  queuedMilestones.set(row.monthKey, row);
  scheduleBatchFlush(user, delayMs);
}

export function scheduleSupabaseDailyMenuSync(
  user: User,
  rawKey: string,
  rawValue: string,
  clientUpdatedAt = 0,
  delayMs = 3000
): void {
  if (!user || isApplyingSupabaseRemoteUpdate) return;
  const row = serializeDailyMenu(rawKey, rawValue, clientUpdatedAt);
  if (!row) return;
  const key = `daily:${row.menuKey}`;
  const hash = JSON.stringify(row);
  if (lastSentHashes.get(key) === hash && !queuedDailyMenus.has(row.menuKey)) return;
  lastSentHashes.set(key, hash);
  queuedDailyMenus.set(row.menuKey, row);
  scheduleBatchFlush(user, delayMs);
}


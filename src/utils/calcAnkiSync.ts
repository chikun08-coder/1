import {
  AnkiCard,
  AnkiRating,
  AnkiReviewLog,
  CalculationItem,
  CalculationLog,
  FsrsSettings,
  MistakeCauseId,
  ResidentPastExamDetail,
  UserExamReflection,
  UserExamReflectionHistoryEntry,
  UserExamReflectionWrongPerson,
} from '../types';
import {
  RESIDENT_PAST_EXAM_DETAILS,
  RESIDENT_SIM_EXAM_DETAILS,
  getPersonTimeBudgetMinutes,
  normalizeTaxpayerName,
} from '../data/residentPastExams';
import { StorageService } from '../services/storage';
import { getJSTDateString } from './date';
import {
  classifyFsrsCardState,
  rateAnkiCardWithFsrs,
} from './fsrsEngine';

export interface ResidentExamCardTarget {
  examId: string;
  cardId: string;
  personName: string;
  normPersonName: string;
  budgetMinutes: number;
}

let cachedTargetsByExamId: Map<string, ResidentExamCardTarget[]> | null = null;

function buildExamCardTargetsIndex(): Map<string, ResidentExamCardTarget[]> {
  if (cachedTargetsByExamId) return cachedTargetsByExamId;
  const map = new Map<string, ResidentExamCardTarget[]>();

  const registerExams = (exams: ResidentPastExamDetail[], idPrefix: 'tac5' | 'tac6') => {
    exams.forEach((exam) => {
      const examSlug = exam.id.replace(/^res-(?:past|sim)-/, '');
      const blocks = exam.processBlocks || [];
      const targets: ResidentExamCardTarget[] = blocks.map((block, idx) => ({
        examId: exam.id,
        cardId: `${idPrefix}-${examSlug}-${String(idx + 1).padStart(2, '0')}`,
        personName: block.personName,
        normPersonName: normalizeTaxpayerName(block.personName),
        budgetMinutes: getPersonTimeBudgetMinutes(exam, block.personName),
      }));
      map.set(exam.id, targets);
    });
  };

  registerExams(RESIDENT_PAST_EXAM_DETAILS, 'tac5');
  registerExams(RESIDENT_SIM_EXAM_DETAILS, 'tac6');
  cachedTargetsByExamId = map;
  return map;
}

export function getResidentExamCardTargets(examId: string): ResidentExamCardTarget[] {
  if (!examId) return [];
  return buildExamCardTargetsIndex().get(examId) || [];
}

export function buildCalcSyncReviewLogId(sourceEventId: string, cardId: string): string {
  return `rev-calc::${sourceEventId}::${cardId}`;
}

export function resolveTargetsForScope(
  examId: string,
  solveScope: 'all' | 'person' | string,
  personName?: string
): ResidentExamCardTarget[] {
  const allTargets = getResidentExamCardTargets(examId);
  if (allTargets.length === 0) return [];
  if (solveScope === 'all') return allTargets;

  const normTarget = normalizeTaxpayerName(
    personName || (solveScope === 'person' ? '' : solveScope)
  );
  if (!normTarget) return [];

  const exact = allTargets.filter((t) => t.normPersonName === normTarget);
  if (exact.length > 0) return exact;

  const prefixMatches = allTargets.filter(
    (t) =>
      t.normPersonName.startsWith(normTarget) || normTarget.startsWith(t.normPersonName)
  );
  return prefixMatches.length === 1 ? prefixMatches : [];
}

function parseTimestampFromEventId(eventId: string): number | null {
  const match = /(\d{13})$/.exec(eventId || '');
  if (!match) return null;
  const ms = Number(match[1]);
  if (!Number.isFinite(ms) || ms < 1_577_836_800_000 || ms > 4_102_444_800_000) {
    return null;
  }
  return ms;
}

function resolveEventTimestampMs(
  eventId: string,
  dateStr: string,
  explicitMs?: number,
  nowMs: number = Date.now(),
  tieBreakOffsetMs: number = 0
): number {
  const todayStr = getJSTDateString(new Date(nowMs));
  if (
    typeof explicitMs === 'number' &&
    Number.isFinite(explicitMs) &&
    explicitMs > 0 &&
    getJSTDateString(new Date(explicitMs)) === dateStr
  ) {
    return Math.min(nowMs, explicitMs);
  }

  const parsedFromId = parseTimestampFromEventId(eventId);
  if (parsedFromId && getJSTDateString(new Date(parsedFromId)) === dateStr) {
    return Math.min(nowMs, parsedFromId);
  }

  if (dateStr === todayStr) {
    return Math.max(0, nowMs - 1000 + tieBreakOffsetMs);
  }

  const jstNoonMs = Date.parse(`${dateStr}T12:00:00+09:00`);
  if (Number.isFinite(jstNoonMs)) {
    return Math.min(nowMs, jstNoonMs + tieBreakOffsetMs);
  }
  return nowMs;
}

function determineRatingForTarget(params: {
  target: ResidentExamCardTarget;
  solveScope: 'all' | 'person';
  isCorrect: boolean;
  isCompletedInTime?: boolean;
  wrongPersons?: UserExamReflectionWrongPerson[];
}): AnkiRating {
  const { target, solveScope, isCorrect, isCompletedInTime, wrongPersons } = params;
  const wrongSet = new Set(
    (wrongPersons || [])
      .map((w) => normalizeTaxpayerName(w?.name || ''))
      .filter(Boolean)
  );

  let personCorrect = isCorrect;
  if (solveScope === 'all') {
    if (wrongSet.size > 0) {
      personCorrect = !wrongSet.has(target.normPersonName);
    } else {
      personCorrect = isCorrect;
    }
  } else if (wrongSet.has(target.normPersonName)) {
    personCorrect = false;
  }

  if (!personCorrect) return 'again';
  if (isCompletedInTime === false) return 'hard';
  return 'good';
}

function getCardLastReviewMeta(card: AnkiCard): { dateStr: string; ms: number } {
  const iso = card.fsrs?.lastReviewIso || '';
  const ms = iso ? Date.parse(iso) : 0;
  const dateStr =
    card.lastReviewedDate || (iso && Number.isFinite(ms) ? getJSTDateString(new Date(ms)) : '');
  return {
    dateStr,
    ms: Number.isFinite(ms) ? ms : 0,
  };
}

function applySyncEventToCards(params: {
  examId: string;
  eventId: string;
  dateStr: string;
  timestampMs: number;
  solveScope: 'all' | 'person';
  personName?: string;
  isCorrect: boolean;
  isCompletedInTime?: boolean;
  durationMs: number;
  wrongPersons?: UserExamReflectionWrongPerson[];
  mistakeCauses?: MistakeCauseId[];
  allowedNormPersons?: Set<string>;
  cardMap: Map<string, AnkiCard>;
  syncedLogIdSet: Set<string>;
  settings: FsrsSettings;
  onlyIfNewOrNewer: boolean;
}): { updatedCards: AnkiCard[]; newReviewLogs: AnkiReviewLog[] } {
  const {
    examId,
    eventId,
    dateStr,
    timestampMs,
    solveScope,
    personName,
    isCorrect,
    isCompletedInTime,
    durationMs,
    wrongPersons,
    mistakeCauses,
    allowedNormPersons,
    cardMap,
    syncedLogIdSet,
    settings,
    onlyIfNewOrNewer,
  } = params;

  const targets = resolveTargetsForScope(examId, solveScope, personName);
  if (targets.length === 0) return { updatedCards: [], newReviewLogs: [] };

  const updatedCards: AnkiCard[] = [];
  const newReviewLogs: AnkiReviewLog[] = [];
  const perCardDurationMs =
    solveScope === 'all'
      ? Math.max(1000, Math.round(durationMs / Math.max(1, targets.length)))
      : Math.max(1000, durationMs);

  targets.forEach((target) => {
    if (allowedNormPersons && !allowedNormPersons.has(target.normPersonName)) {
      return;
    }
    const card = cardMap.get(target.cardId);
    if (!card || card.isDeleted) return;

    const revLogId = buildCalcSyncReviewLogId(eventId, card.id);
    if (syncedLogIdSet.has(revLogId)) return;

    if (onlyIfNewOrNewer && classifyFsrsCardState(card) !== 'new') {
      const { dateStr: lastDate, ms: lastMs } = getCardLastReviewMeta(card);
      const isStrictlyNewerDay = Boolean(dateStr && (!lastDate || dateStr > lastDate));
      const isSameDayLater = Boolean(
        dateStr && lastDate === dateStr && lastMs > 0 && timestampMs > lastMs + 60_000
      );
      if (!isStrictlyNewerDay && !isSameDayLater) {
        return;
      }
    }

    const rating = determineRatingForTarget({
      target,
      solveScope,
      isCorrect,
      isCompletedInTime,
      wrongPersons,
    });

    const res = rateAnkiCardWithFsrs(
      card,
      rating,
      settings,
      new Date(timestampMs),
      perCardDurationMs
    );

    const reviewLog: AnkiReviewLog = {
      ...res.reviewLog,
      id: revLogId,
      ...(mistakeCauses && mistakeCauses.length > 0 && (rating === 'again' || rating === 'hard')
        ? { mistakeCauses }
        : {}),
    };

    cardMap.set(card.id, res.updatedCard);
    syncedLogIdSet.add(revLogId);
    updatedCards.push(res.updatedCard);
    newReviewLogs.push(reviewLog);
  });

  return { updatedCards, newReviewLogs };
}

export function syncCalcLogToAnkiCards(params: {
  calcId: string;
  log: CalculationLog;
  ankiCards: AnkiCard[];
  existingReviewLogs?: AnkiReviewLog[];
  fsrsSettings?: FsrsSettings;
  now?: Date;
}): { updatedCards: AnkiCard[]; newReviewLogs: AnkiReviewLog[] } {
  const {
    calcId,
    log,
    ankiCards,
    existingReviewLogs = StorageService.getAnkiReviewLogs(),
    fsrsSettings = StorageService.getFsrsSettings(),
    now = new Date(),
  } = params;

  const targets = getResidentExamCardTargets(calcId);
  if (targets.length === 0) return { updatedCards: [], newReviewLogs: [] };

  const cardMap = new Map<string, AnkiCard>();
  ankiCards.forEach((c) => {
    if (!c.isDeleted) cardMap.set(c.id, c);
  });
  const syncedLogIdSet = new Set(existingReviewLogs.map((l) => l.id));

  const solveScope: 'all' | 'person' = log.solveScope === 'person' ? 'person' : 'all';
  const durationMs = Math.max(1000, (log.timeSeconds || 60) * 1000);
  const dateStr = log.date || getJSTDateString(now);

  return applySyncEventToCards({
    examId: calcId,
    eventId: log.id,
    dateStr,
    timestampMs: now.getTime(),
    solveScope,
    personName: log.personName,
    isCorrect: log.isCorrect,
    isCompletedInTime: log.isCompletedInTime,
    durationMs,
    wrongPersons: log.wrongPersons,
    mistakeCauses: log.mistakeCauses,
    cardMap,
    syncedLogIdSet,
    settings: fsrsSettings,
    onlyIfNewOrNewer: false,
  });
}

export function syncReflectionEntryToAnkiCards(params: {
  examId: string;
  entry: UserExamReflectionHistoryEntry;
  checkedPersonNames: string[];
  ankiCards: AnkiCard[];
  existingReviewLogs?: AnkiReviewLog[];
  fsrsSettings?: FsrsSettings;
  now?: Date;
}): { updatedCards: AnkiCard[]; newReviewLogs: AnkiReviewLog[] } {
  const {
    examId,
    entry,
    checkedPersonNames,
    ankiCards,
    existingReviewLogs = StorageService.getAnkiReviewLogs(),
    fsrsSettings = StorageService.getFsrsSettings(),
    now = new Date(),
  } = params;

  const targets = getResidentExamCardTargets(examId);
  if (targets.length === 0 || checkedPersonNames.length === 0) {
    return { updatedCards: [], newReviewLogs: [] };
  }

  const allowedNormPersons = new Set(
    checkedPersonNames.map((n) => normalizeTaxpayerName(n)).filter(Boolean)
  );
  if (allowedNormPersons.size === 0) {
    return { updatedCards: [], newReviewLogs: [] };
  }

  const cardMap = new Map<string, AnkiCard>();
  ankiCards.forEach((c) => {
    if (!c.isDeleted) cardMap.set(c.id, c);
  });
  const syncedLogIdSet = new Set(existingReviewLogs.map((l) => l.id));

  return applySyncEventToCards({
    examId,
    eventId: entry.id,
    dateStr: entry.date || getJSTDateString(now),
    timestampMs: now.getTime(),
    solveScope: entry.solveScope,
    personName: entry.personName,
    isCorrect: (entry.wrongPersons || []).length === 0,
    isCompletedInTime: true,
    durationMs: Math.max(15_000, (entry.timeSeconds || 30) * 1000),
    wrongPersons: entry.wrongPersons,
    allowedNormPersons,
    cardMap,
    syncedLogIdSet,
    settings: fsrsSettings,
    onlyIfNewOrNewer: false,
  });
}

function loadSavedReflectionSafe(examId: string): UserExamReflection | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(`resident_reflection_${examId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    return parsed as UserExamReflection;
  } catch {
    return null;
  }
}

interface PendingHistoricalSyncEvent {
  examId: string;
  eventId: string;
  dateStr: string;
  timestampMs: number;
  solveScope: 'all' | 'person';
  personName?: string;
  isCorrect: boolean;
  isCompletedInTime?: boolean;
  durationMs: number;
  wrongPersons?: UserExamReflectionWrongPerson[];
  mistakeCauses?: MistakeCauseId[];
  allowedNormPersons?: Set<string>;
}

export function backfillCalcHistoryToAnkiCards(params: {
  calculations: CalculationItem[];
  ankiCards: AnkiCard[];
  existingReviewLogs?: AnkiReviewLog[];
  fsrsSettings?: FsrsSettings;
  now?: Date;
}): { updatedCards: AnkiCard[]; newReviewLogs: AnkiReviewLog[] } {
  const {
    calculations,
    ankiCards,
    existingReviewLogs = StorageService.getAnkiReviewLogs(),
    fsrsSettings = StorageService.getFsrsSettings(),
    now = new Date(),
  } = params;

  const nowMs = now.getTime();
  const cardMap = new Map<string, AnkiCard>();
  ankiCards.forEach((c) => {
    if (!c.isDeleted) cardMap.set(c.id, c);
  });
  const syncedLogIdSet = new Set(existingReviewLogs.map((l) => l.id));

  const events: PendingHistoricalSyncEvent[] = [];

  calculations.forEach((calc) => {
    const examTargets = getResidentExamCardTargets(calc.id);
    if (examTargets.length === 0) return;

    const logs = Array.isArray(calc.logs) ? calc.logs : [];
    const logMatchSignatures: Array<{
      date: string;
      scope: 'all' | 'person';
      person: string;
      ts: number;
    }> = [];

    // Oldest-first ordering fallback when timestamps share a day
    const reversedLogs = [...logs].reverse();
    reversedLogs.forEach((log, idx) => {
      if (!log || !log.id) return;
      const dateStr = log.date || getJSTDateString(now);
      const solveScope: 'all' | 'person' = log.solveScope === 'person' ? 'person' : 'all';
      const ts = resolveEventTimestampMs(log.id, dateStr, undefined, nowMs, idx * 10);

      logMatchSignatures.push({
        date: dateStr,
        scope: solveScope,
        person: normalizeTaxpayerName(log.personName || ''),
        ts,
      });

      events.push({
        examId: calc.id,
        eventId: log.id,
        dateStr,
        timestampMs: ts,
        solveScope,
        personName: log.personName,
        isCorrect: Boolean(log.isCorrect),
        isCompletedInTime: log.isCompletedInTime,
        durationMs: Math.max(1000, (log.timeSeconds || 60) * 1000),
        wrongPersons: log.wrongPersons,
        mistakeCauses: log.mistakeCauses,
      });
    });

    // Also inspect standalone reflection saves not backed by a CalculationLog
    const reflection = loadSavedReflectionSafe(calc.id);
    const refHistory = Array.isArray(reflection?.history) ? [...reflection!.history].reverse() : [];
    refHistory.forEach((entry, idx) => {
      if (!entry || !entry.id || (entry.totalCheckedCount || 0) <= 0) return;
      const dateStr = entry.date || getJSTDateString(now);
      const scope: 'all' | 'person' = entry.solveScope === 'person' ? 'person' : 'all';
      const normPerson = normalizeTaxpayerName(entry.personName || '');
      const ts = resolveEventTimestampMs(
        entry.id,
        dateStr,
        entry.recordedAt,
        nowMs,
        1000 + idx * 10
      );

      // Deduplicate against CalculationLog auto-saved reflections
      const hasMatchingCalcLog = logMatchSignatures.some(
        (sig) =>
          (Math.abs(sig.ts - ts) <= 15_000 && sig.scope === scope) ||
          (sig.date === dateStr && sig.scope === scope && sig.person === normPerson)
      );
      if (hasMatchingCalcLog) return;

      let allowedNormPersons: Set<string> | undefined;
      if (scope === 'all' && entry.totalCheckedCount < examTargets.length) {
        // Partial reflection check in full-exam view: only sync explicitly identified wrong taxpayers
        const wrongOnly = new Set(
          (entry.wrongPersons || [])
            .map((w) => normalizeTaxpayerName(w?.name || ''))
            .filter(Boolean)
        );
        if (wrongOnly.size === 0) return;
        allowedNormPersons = wrongOnly;
      }

      events.push({
        examId: calc.id,
        eventId: entry.id,
        dateStr,
        timestampMs: ts,
        solveScope: scope,
        personName: entry.personName,
        isCorrect: (entry.wrongPersons || []).length === 0,
        isCompletedInTime: true,
        durationMs: Math.max(15_000, (entry.timeSeconds || 30) * 1000),
        wrongPersons: entry.wrongPersons,
        allowedNormPersons,
      });
    });
  });

  if (events.length === 0) {
    return { updatedCards: [], newReviewLogs: [] };
  }

  events.sort((a, b) => a.timestampMs - b.timestampMs);

  const dirtyCardsMap = new Map<string, AnkiCard>();
  const allNewReviewLogs: AnkiReviewLog[] = [];

  events.forEach((ev) => {
    const res = applySyncEventToCards({
      ...ev,
      cardMap,
      syncedLogIdSet,
      settings: fsrsSettings,
      onlyIfNewOrNewer: true,
    });
    res.updatedCards.forEach((c) => dirtyCardsMap.set(c.id, c));
    if (res.newReviewLogs.length > 0) {
      allNewReviewLogs.push(...res.newReviewLogs);
    }
  });

  return {
    updatedCards: Array.from(dirtyCardsMap.values()),
    newReviewLogs: allNewReviewLogs,
  };
}

import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  serverTimestamp,
  DocumentReference,
  Unsubscribe,
  getFirestore,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import { app, OperationType, handleFirestoreError, isQuotaExceededError } from '../firebase';

const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
import {
  SubjectInfo,
  SubjectId,
  TheoryItem,
  TheoryPracticeLog,
  CalculationItem,
  AnkiCard,
  StudySession,
  TrainerMessage,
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

const knownCloudDocPaths = new Set<string>();
const lastWrittenHashes = new Map<string, string>();
let loadedCacheUid: string | null = null;
let cachePersistTimer: ReturnType<typeof setTimeout> | null = null;
let isApplyingRemoteUpdate = false;

const QUOTA_PAUSED_UNTIL_KEY = 'tax_exam_fs_quota_paused_until_v1';
const QUOTA_PAUSE_DURATION_MS = 15 * 60 * 1000;
const SYNC_CACHE_PREFIX = 'tax_exam_fs_sync_cache_v1_';

function readPersistedQuotaPaused(): boolean {
  try {
    if (typeof localStorage === 'undefined') return false;
    const raw = localStorage.getItem(QUOTA_PAUSED_UNTIL_KEY);
    if (!raw) return false;
    const until = Number(raw) || 0;
    if (until > Date.now()) return true;
    localStorage.removeItem(QUOTA_PAUSED_UNTIL_KEY);
    return false;
  } catch {
    return false;
  }
}

function writePersistedQuotaPaused(paused: boolean): void {
  try {
    if (typeof localStorage === 'undefined') return;
    if (paused) {
      localStorage.setItem(QUOTA_PAUSED_UNTIL_KEY, String(Date.now() + QUOTA_PAUSE_DURATION_MS));
    } else {
      localStorage.removeItem(QUOTA_PAUSED_UNTIL_KEY);
    }
  } catch {}
}

let isQuotaExhausted = readPersistedQuotaPaused();

const pendingCloudWrites = new Map<
  string,
  { timer: ReturnType<typeof setTimeout>; run: () => Promise<void> }
>();

function clearPendingCloudWrites(): void {
  pendingCloudWrites.forEach((entry) => clearTimeout(entry.timer));
  pendingCloudWrites.clear();
}

function ensureSyncCacheLoaded(uid: string): void {
  if (!uid || loadedCacheUid === uid) return;
  loadedCacheUid = uid;
  try {
    if (typeof localStorage === 'undefined') return;
    const raw = localStorage.getItem(`${SYNC_CACHE_PREFIX}${uid}`);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed?.knownPaths)) {
      parsed.knownPaths.forEach((p: any) => {
        if (typeof p === 'string' && p) knownCloudDocPaths.add(p);
      });
    }
    if (parsed?.hashes && typeof parsed.hashes === 'object') {
      Object.entries(parsed.hashes).forEach(([k, v]) => {
        if (typeof k === 'string' && typeof v === 'string' && !lastWrittenHashes.has(k)) {
          lastWrittenHashes.set(k, v);
        }
      });
    }
  } catch {}
}

function schedulePersistSyncCache(uid: string): void {
  if (!uid || typeof localStorage === 'undefined') return;
  if (cachePersistTimer) return;
  cachePersistTimer = setTimeout(() => {
    cachePersistTimer = null;
    try {
      const knownPaths = Array.from(knownCloudDocPaths).slice(-1500);
      const hashEntries = Array.from(lastWrittenHashes.entries()).slice(-1000);
      const hashes: Record<string, string> = {};
      for (const [k, v] of hashEntries) {
        hashes[k] = v;
      }
      localStorage.setItem(
        `${SYNC_CACHE_PREFIX}${uid}`,
        JSON.stringify({ knownPaths, hashes })
      );
    } catch {}
  }, 1000);
}

export function getIsQuotaExhausted(): boolean {
  if (isQuotaExhausted) {
    // Re-check persisted timestamp in case the 15-minute cooldown naturally expired
    try {
      if (typeof localStorage !== 'undefined') {
        const raw = localStorage.getItem(QUOTA_PAUSED_UNTIL_KEY);
        if (raw && Number(raw) <= Date.now()) {
          localStorage.removeItem(QUOTA_PAUSED_UNTIL_KEY);
          isQuotaExhausted = false;
        }
      }
    } catch {}
  }
  return isQuotaExhausted;
}

export function resetQuotaExhausted(): void {
  isQuotaExhausted = false;
  writePersistedQuotaPaused(false);
}

function markQuotaExhaustedIfMatched(error: unknown): boolean {
  if (!isQuotaExceededError(error)) return false;
  clearPendingCloudWrites();
  writePersistedQuotaPaused(true);
  if (!isQuotaExhausted) {
    isQuotaExhausted = true;
    console.warn(
      'Firestore daily write quota exceeded. Cloud sync paused for 15 minutes; local storage remains active.'
    );
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('tax_exam_firestore_quota_exceeded', {
          detail: {
            message:
              'Firestoreの1日あたり無料書き込み上限に達しました。学習データは端末内（LocalStorage + IndexedDB）に安全に保存されています。',
          },
        })
      );
    }
  }
  return true;
}

export function getIsApplyingRemoteUpdate(): boolean {
  return isApplyingRemoteUpdate;
}

export function sanitizeId(raw: string, fallback: string = 'item'): string {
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

function stripUndefined<T>(val: T): T {
  if (Array.isArray(val)) {
    return val.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (isPlainObject(val)) {
    const out: Record<string, any> = {};
    for (const [k, v] of Object.entries(val)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return val;
}

function stableHash(obj: any): string {
  try {
    return JSON.stringify(obj);
  } catch {
    return String(Date.now());
  }
}

async function upsertDoc(
  ref: DocumentReference,
  path: string,
  createFields: Record<string, any>,
  updateFields: Record<string, any>,
  forceWrite: boolean = false
): Promise<boolean> {
  if (getIsQuotaExhausted()) return false;

  const uidFromPath = path.split('/')[1] || '';
  if (uidFromPath) ensureSyncCacheLoaded(uidFromPath);

  const cleanCreate = stripUndefined(createFields);
  const cleanUpdate = stripUndefined(updateFields);
  const hash = stableHash(cleanUpdate);

  if (!forceWrite && lastWrittenHashes.get(path) === hash) {
    return false;
  }

  let existsInCloud = knownCloudDocPaths.has(path);
  if (!existsInCloud) {
    try {
      const snap = await getDoc(ref);
      existsInCloud = snap.exists();
      if (existsInCloud) {
        knownCloudDocPaths.add(path);
        if (uidFromPath) schedulePersistSyncCache(uidFromPath);
      }
    } catch (error) {
      if (markQuotaExhaustedIfMatched(error)) return false;
      handleFirestoreError(error, OperationType.GET, path);
    }
  }

  if (getIsQuotaExhausted()) return false;

  if (existsInCloud) {
    try {
      await updateDoc(ref, {
        ...cleanUpdate,
        updatedAt: serverTimestamp(),
      });
      knownCloudDocPaths.add(path);
      lastWrittenHashes.set(path, hash);
      if (uidFromPath) schedulePersistSyncCache(uidFromPath);
      return true;
    } catch (error) {
      if (markQuotaExhaustedIfMatched(error)) return false;
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  } else {
    try {
      await setDoc(ref, {
        ...cleanCreate,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      knownCloudDocPaths.add(path);
      lastWrittenHashes.set(path, hash);
      if (uidFromPath) schedulePersistSyncCache(uidFromPath);
      return true;
    } catch (error) {
      if (markQuotaExhaustedIfMatched(error)) return false;
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }
}

function sanitizeSubjectsForCloud(subjects: SubjectInfo[]): Array<Record<string, any>> {
  return (subjects || []).slice(0, 10).map((s) =>
    stripUndefined({
      id: validSubjectId(s.id),
      name: String(s.name || '').slice(0, 64),
      shortName: String(s.shortName || '').slice(0, 32),
      badge: String(s.badge || '').slice(0, 64),
      targetHours: Math.max(0, Number(s.targetHours) || 0),
      currentHours: Math.max(0, Number(s.currentHours) || 0),
      role: String(s.role || '').slice(0, 200),
      has2027Reform: Boolean(s.has2027Reform),
      color: String(s.color || '#F59E0B').slice(0, 32),
    })
  );
}

function getSafeUserEmail(user: User): string {
  const candidate = user.email || user.providerData?.[0]?.email || '';
  if (candidate.trim().length > 0) return candidate.trim().slice(0, 256);
  return `${sanitizeId(user.uid)}@google-user.local`;
}

export async function ensureUserProfile(
  user: User,
  subjects: SubjectInfo[],
  syncVersion?: number
): Promise<{ cloudSubjects?: SubjectInfo[]; cloudSyncVersion?: number }> {
  if (getIsQuotaExhausted()) return {};
  const uid = sanitizeId(user.uid);
  ensureSyncCacheLoaded(uid);
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  const email = getSafeUserEmail(user);
  const displayName = user.displayName ? user.displayName.slice(0, 128) : undefined;

  let snapData: any = null;
  let exists = false;
  try {
    const snap = await getDoc(ref);
    exists = snap.exists();
    if (exists) {
      snapData = snap.data();
      knownCloudDocPaths.add(path);
    }
  } catch (error) {
    if (markQuotaExhaustedIfMatched(error)) return {};
    handleFirestoreError(error, OperationType.GET, path);
  }

  const sanitizedLocal = sanitizeSubjectsForCloud(subjects);
  if (!exists) {
    if (isQuotaExhausted) return {};
    const createPayload = stripUndefined({
      ownerId: uid,
      email,
      ...(displayName ? { displayName } : {}),
      subjects: sanitizedLocal,
      syncVersion: Math.max(1, syncVersion || 1),
    });
    try {
      await setDoc(ref, {
        ...createPayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      knownCloudDocPaths.add(path);
      lastWrittenHashes.set(
        path,
        stableHash({
          email,
          ...(displayName ? { displayName } : {}),
          subjects: sanitizedLocal,
          syncVersion: Math.max(1, syncVersion || 1),
        })
      );
    } catch (error) {
      if (markQuotaExhaustedIfMatched(error)) return {};
      handleFirestoreError(error, OperationType.CREATE, path);
    }
    return {};
  }

  const cloudSubs: SubjectInfo[] = Array.isArray(snapData?.subjects) ? snapData.subjects : [];
  const cloudVer = typeof snapData?.syncVersion === 'number' ? snapData.syncVersion : 0;

  // Merge subjects with Math.max(currentHours)
  const mergedSubs = subjects.map((loc) => {
    const match = cloudSubs.find((c: any) => c?.id === loc.id);
    const maxHours = Math.max(loc.currentHours || 0, Number(match?.currentHours) || 0);
    return { ...loc, currentHours: maxHours };
  });
  const sanitizedMerged = sanitizeSubjectsForCloud(mergedSubs);
  const nextVer = Math.max(syncVersion || 0, cloudVer);

  const cloudHash = stableHash({
    email: snapData?.email || email,
    ...(snapData?.displayName ? { displayName: snapData.displayName } : {}),
    subjects: sanitizeSubjectsForCloud(cloudSubs),
    syncVersion: cloudVer,
  });
  const targetUpdate = stripUndefined({
    email,
    ...(displayName ? { displayName } : {}),
    subjects: sanitizedMerged,
    syncVersion: nextVer,
  });
  const targetHash = stableHash(targetUpdate);
  lastWrittenHashes.set(path, cloudHash);

  if (cloudHash !== targetHash && !isQuotaExhausted) {
    try {
      await updateDoc(ref, {
        ...targetUpdate,
        updatedAt: serverTimestamp(),
      });
      lastWrittenHashes.set(path, targetHash);
    } catch (error) {
      if (!markQuotaExhaustedIfMatched(error)) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    }
  }

  return {
    cloudSubjects: mergedSubs,
    cloudSyncVersion: nextVer,
  };
}

function buildTheoryProgressPayload(
  uid: string,
  theory: TheoryItem,
  srsItem?: TheorySRSData
): {
  theoryId: string;
  mutableFields: Record<string, any>;
  createFields: Record<string, any>;
} {
  const theoryId = sanitizeId(theory.id, 'theory');
  const isCustom = !INIT_THEORY_IDS.has(theory.id);

  // Only store explicit user actions (<= 100 entries) sorted deterministically by key.
  // Canonical baseline defaults (isUserAction: false) are reconstructed cleanly on importBackup.
  const rawEntries = Object.entries(theory.pillarStatuses || {}).filter(
    ([, val]) => val && typeof val === 'object' && val.isUserAction === true
  );
  rawEntries.sort((a, b) => (b[1].updatedAt || 0) - (a[1].updatedAt || 0));
  const cappedEntries = rawEntries.slice(0, 100).sort((a, b) => a[0].localeCompare(b[0]));

  const cleanStatuses: Record<string, any> = {};
  for (const [k, v] of cappedEntries) {
    if (!k) continue;
    cleanStatuses[k] = {
      status: v.status === 'mastered' ? 'mastered' : v.status === 'learning' ? 'learning' : 'weak',
      lockCount: Math.max(0, Number(v.lockCount) || 0),
      updatedAt: Math.max(0, Number(v.updatedAt) || 0),
      isUserAction: true,
    };
  }

  const cleanHistory = (theory.history || []).slice(-100).map((h: TheoryPracticeLog) =>
    stripUndefined({
      id: String(h.id || ''),
      date: String(h.date || ''),
      level: Number(h.level) || 1,
      timeSeconds: Number(h.timeSeconds) || 0,
      score: Number(h.score) || 0,
      reproductionRate: Number(h.reproductionRate) || 0,
      isPersonalBest: Boolean(h.isPersonalBest),
      ...(Array.isArray(h.missingItems) ? { missingItems: h.missingItems.slice(0, 50).map((s) => String(s).slice(0, 500)) } : {}),
      ...(typeof h.feedback === 'string' ? { feedback: h.feedback.slice(0, 1500) } : {}),
      ...(typeof h.userAnswer === 'string' && h.userAnswer.length > 0 ? { userAnswer: h.userAnswer.slice(0, 12000) } : {}),
      ...(typeof h.nextDrillAction === 'string' && h.nextDrillAction.length > 0 ? { nextDrillAction: h.nextDrillAction.slice(0, 800) } : {}),
      ...(Array.isArray(h.expressionFlaws) && h.expressionFlaws.length > 0
        ? { expressionFlaws: h.expressionFlaws.slice(0, 20).map((s) => String(s).slice(0, 400)) }
        : {}),
      ...(Array.isArray(h.strengthsOverPrevious) && h.strengthsOverPrevious.length > 0
        ? { strengthsOverPrevious: h.strengthsOverPrevious.slice(0, 20).map((s) => String(s).slice(0, 400)) }
        : {}),
      ...(h.source === 'ai' || h.source === 'self' ? { source: h.source } : {}),
    })
  );

  const cleanSrs = srsItem
    ? stripUndefined({
        theoryId: sanitizeId(srsItem.theoryId || theoryId),
        intervalDays: Math.max(1, Number(srsItem.intervalDays) || 3),
        level: Math.max(1, Number(srsItem.level) || 1),
        lastReviewedDate: String(srsItem.lastReviewedDate || getJSTDateString()).slice(0, 32),
        nextDueDate: String(srsItem.nextDueDate || getJSTDateString()).slice(0, 32),
        lapseCount: Math.max(0, Number(srsItem.lapseCount) || 0),
        updatedAt: Math.max(0, Number(srsItem.updatedAt) || 0),
      })
    : undefined;

  const mutableFields: Record<string, any> = stripUndefined({
    theoryNumber: String(theory.theoryNumber || theory.id).slice(0, 32) || '1-1',
    currentStage: Math.min(5, Math.max(1, Number(theory.currentStage) || 1)),
    bestScore: Math.min(100, Math.max(0, Number(theory.bestScore) || 0)),
    bestTimeSeconds: Math.max(0, Number(theory.bestTimeSeconds) || 0),
    ...(theory.lastPracticed ? { lastPracticed: String(theory.lastPracticed).slice(0, 32) } : {}),
    pillarStatuses: cleanStatuses,
    history: cleanHistory,
    ...(cleanSrs ? { srs: cleanSrs } : {}),
    ...(isCustom
      ? {
          isCustomTheory: true,
          customTitle: String(theory.title || '追加理論').slice(0, 200),
          customCategory: String(theory.category || '追加論点').slice(0, 100),
          customSubjectId: validSubjectId(theory.subjectId),
          customLv4FullText: String(theory.lv4FullText || '').slice(0, 30000),
          customLv2Outline: (theory.lv2Outline || []).slice(0, 50).map((s) => String(s).slice(0, 500)),
          customLv3KeyRequirements: (theory.lv3KeyRequirements || [])
            .slice(0, 50)
            .map((s) => String(s).slice(0, 500)),
        }
      : {}),
  });

  const createFields: Record<string, any> = {
    ownerId: uid,
    theoryId,
    ...mutableFields,
  };

  return { theoryId, mutableFields, createFields };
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

function buildDailyMenuRecordPayload(
  uid: string,
  rawKey: string,
  rawValue: string,
  clientUpdatedAt: number
): { menuKey: string; mutableFields: Record<string, any>; createFields: Record<string, any> } | null {
  if (!rawKey || typeof rawValue !== 'string') return null;
  if (rawKey === 'tax_exam_notion_meta_timestamps' || rawKey.startsWith('tax_exam_notion_srs_')) {
    return null;
  }

  const menuKey = sanitizeId(rawKey);
  const ts = Math.max(0, Number(clientUpdatedAt) || 0);
  let mutableFields: Record<string, any> | null = null;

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
      mutableFields = {
        kind: 'completed_items',
        completedIds,
        clientUpdatedAt: ts,
      };
    } catch {
      return null;
    }
  } else if (rawKey.includes('_done_')) {
    mutableFields = {
      kind: 'done_flag',
      doneFlag: rawValue === 'true',
      clientUpdatedAt: ts,
    };
  } else if (rawKey === 'tax_exam_drill_quota' || rawKey === 'tax_exam_toggle_quota') {
    const num = parseInt(rawValue, 10);
    if (Number.isNaN(num)) return null;
    mutableFields = {
      kind: 'quota',
      numValue: num,
      clientUpdatedAt: ts,
    };
  } else if (
    rawKey.startsWith('tax_exam_drill_daily_ids_') ||
    rawKey.startsWith('tax_exam_notion_daily_ids_')
  ) {
    try {
      const parsed = JSON.parse(rawValue);
      if (!Array.isArray(parsed)) return null;
      mutableFields = {
        kind: 'daily_ids',
        idList: parsed.slice(0, 100).map((x) => String(x)),
        clientUpdatedAt: ts,
      };
    } catch {
      return null;
    }
  } else if (rawKey.startsWith('tax_exam_notion_anki_rev_')) {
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
      mutableFields = {
        kind: 'anki_review_log',
        reviewCounts,
        clientUpdatedAt: ts,
      };
    } catch {
      return null;
    }
  }

  if (!mutableFields) return null;

  return {
    menuKey,
    mutableFields,
    createFields: {
      ownerId: uid,
      menuKey,
      ...mutableFields,
    },
  };
}

function dailyMenuRecordToLocalEntry(data: any): { key: string; value: string; updatedAt: number } | null {
  if (!data || !data.menuKey || !data.kind) return null;
  const key = String(data.menuKey);
  const updatedAt = typeof data.clientUpdatedAt === 'number' ? data.clientUpdatedAt : 0;

  if (data.kind === 'completed_items') {
    const obj = isPlainObject(data.completedIds) ? data.completedIds : {};
    return { key, value: JSON.stringify(obj), updatedAt };
  }
  if (data.kind === 'done_flag') {
    return { key, value: data.doneFlag === true ? 'true' : 'false', updatedAt };
  }
  if (data.kind === 'quota') {
    const num = typeof data.numValue === 'number' ? data.numValue : 20;
    return { key, value: String(num), updatedAt };
  }
  if (data.kind === 'daily_ids') {
    const list = Array.isArray(data.idList) ? data.idList : [];
    return { key, value: JSON.stringify(list), updatedAt };
  }
  if (data.kind === 'anki_review_log') {
    const obj = isPlainObject(data.reviewCounts) ? data.reviewCounts : {};
    return { key, value: JSON.stringify(obj), updatedAt };
  }
  return null;
}

function cloudDocToTheoryDelta(data: any): {
  delta: any;
  srs?: TheorySRSData;
  subjectId?: SubjectId;
} {
  const theoryId = String(data.theoryId || '');
  const initMatch = INITIAL_THEORIES.find(
    (t) => t.id === theoryId || t.theoryNumber === data.theoryNumber
  );

  const delta: any = {
    id: initMatch ? initMatch.id : theoryId,
    theoryNumber: String(data.theoryNumber || initMatch?.theoryNumber || theoryId),
    pillarStatuses: isPlainObject(data.pillarStatuses) ? data.pillarStatuses : {},
    currentStage: typeof data.currentStage === 'number' ? data.currentStage : 1,
    bestScore: typeof data.bestScore === 'number' ? data.bestScore : 0,
    bestTimeSeconds: typeof data.bestTimeSeconds === 'number' ? data.bestTimeSeconds : 0,
    history: Array.isArray(data.history) ? data.history : [],
    ...(typeof data.lastPracticed === 'string' ? { lastPracticed: data.lastPracticed } : {}),
  };

  if (data.isCustomTheory === true && !initMatch) {
    delta.isCustomTheory = true;
    const customItem: TheoryItem = {
      id: theoryId,
      theoryNumber: delta.theoryNumber,
      subjectId: validSubjectId(data.customSubjectId),
      title: String(data.customTitle || '追加論点'),
      category: String(data.customCategory || '追加論点'),
      isRevised2027: false,
      standardMinutes: 15,
      priorityRank: 'A',
      priorityOrder: 99,
      examRankNote: 'ユーザー追加論点',
      mnemonics: [],
      lv1Hint: '',
      lv2Outline: Array.isArray(data.customLv2Outline) ? data.customLv2Outline : [],
      lv3KeyRequirements: Array.isArray(data.customLv3KeyRequirements)
        ? data.customLv3KeyRequirements
        : [],
      lv4FullText: String(data.customLv4FullText || ''),
      pillarStatuses: delta.pillarStatuses,
      bestScore: delta.bestScore,
      bestTimeSeconds: delta.bestTimeSeconds,
      currentStage: delta.currentStage,
      lastPracticed: delta.lastPracticed,
      history: delta.history,
    };
    delta.fullCustomItem = customItem;
  }

  let srs: TheorySRSData | undefined;
  if (isPlainObject(data.srs) && data.srs.nextDueDate) {
    srs = {
      theoryId: delta.id,
      intervalDays: Number(data.srs.intervalDays) || 3,
      level: Number(data.srs.level) || 1,
      lastReviewedDate: String(data.srs.lastReviewedDate || ''),
      nextDueDate: String(data.srs.nextDueDate || ''),
      lapseCount: Number(data.srs.lapseCount) || 0,
      updatedAt: Number(data.srs.updatedAt) || 0,
    };
  }

  const subjectId: SubjectId = initMatch
    ? initMatch.subjectId
    : validSubjectId(data.customSubjectId);

  return { delta, srs, subjectId };
}

// ============================================================================
// Granular Per-Document Writers
// ============================================================================

export async function syncSubjectsProfile(
  user: User,
  subjects: SubjectInfo[],
  syncVersion?: number
): Promise<void> {
  if (!user || isApplyingRemoteUpdate) return;
  const uid = sanitizeId(user.uid);
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  const ver = syncVersion ?? Math.max(1, StorageService.getLocalSyncVersion());
  const email = getSafeUserEmail(user);
  const displayName = user.displayName ? user.displayName.slice(0, 128) : undefined;
  const cleanSubs = sanitizeSubjectsForCloud(subjects);

  const mutable = stripUndefined({
    email,
    ...(displayName ? { displayName } : {}),
    subjects: cleanSubs,
    syncVersion: ver,
  });

  await upsertDoc(
    ref,
    path,
    { ownerId: uid, ...mutable },
    mutable
  );
}

export async function syncTheoryProgressDoc(
  user: User,
  theory: TheoryItem,
  srsOverride?: TheorySRSData
): Promise<void> {
  if (!user || isApplyingRemoteUpdate) return;
  const uid = sanitizeId(user.uid);
  const srsMap = StorageService.getTheorySRSData(theory.subjectId);
  const srsItem = srsOverride || srsMap[theory.id];
  const { theoryId, mutableFields, createFields } = buildTheoryProgressPayload(uid, theory, srsItem);
  const path = `users/${uid}/theoryProgress/${theoryId}`;
  const ref = doc(db, 'users', uid, 'theoryProgress', theoryId);
  await upsertDoc(ref, path, createFields, mutableFields);
}

function buildStudySessionMutable(session: StudySession): Record<string, any> {
  return {
    date: String(session.date || getJSTDateString()).slice(0, 32),
    subjectId: validSubjectId(session.subjectId),
    minutes: Math.min(1440, Math.max(0, Math.round(Number(session.minutes) || 0))),
    type: mapSessionTypeToCloud(session.type),
    notes: String(session.notes || '').slice(0, 500),
  };
}

export async function syncStudySessionDoc(user: User, session: StudySession): Promise<void> {
  if (!user || isApplyingRemoteUpdate || isQuotaExhausted || !isRealStudySession(session)) return;
  const uid = sanitizeId(user.uid);
  const sessionId = sanitizeId(session.id, `ses-${Date.now()}`);
  const path = `users/${uid}/studySessions/${sessionId}`;
  const ref = doc(db, 'users', uid, 'studySessions', sessionId);

  const mutable = buildStudySessionMutable(session);

  await upsertDoc(
    ref,
    path,
    { ownerId: uid, sessionId, ...mutable },
    mutable
  );
}

function buildCalculationMutable(calc: CalculationItem): Record<string, any> {
  const cleanLogs = (calc.logs || []).slice(0, 100).map((l) =>
    stripUndefined({
      id: String(l.id || ''),
      date: String(l.date || ''),
      timeSeconds: Number(l.timeSeconds) || 0,
      ...(typeof l.previousBestSeconds === 'number'
        ? { previousBestSeconds: l.previousBestSeconds }
        : {}),
      isCorrect: Boolean(l.isCorrect),
      errorCategory: String(l.errorCategory || 'none'),
      memo: String(l.memo || '').slice(0, 500),
      isPersonalBest: Boolean(l.isPersonalBest),
      ...(l.solveScope === 'all' || l.solveScope === 'person'
        ? { solveScope: l.solveScope }
        : {}),
      ...(typeof l.personName === 'string' && l.personName.length > 0
        ? { personName: l.personName.slice(0, 64) }
        : {}),
      ...(typeof l.targetMinutesUsed === 'number'
        ? { targetMinutesUsed: Math.max(1, Math.round(l.targetMinutesUsed)) }
        : {}),
      ...(Array.isArray(l.mistakeTags) && l.mistakeTags.length > 0
        ? { mistakeTags: l.mistakeTags.slice(0, 20).map((t) => String(t).slice(0, 80)) }
        : {}),
      ...(Array.isArray(l.wrongPersons) && l.wrongPersons.length > 0
        ? {
            wrongPersons: l.wrongPersons.slice(0, 12).map((w) => ({
              name: String(w.name || '').slice(0, 64),
              userPref: Number(w.userPref) || 0,
              correctPref: Number(w.correctPref) || 0,
              userMuni: Number(w.userMuni) || 0,
              correctMuni: Number(w.correctMuni) || 0,
            })),
          }
        : {}),
      ...(Array.isArray(l.stageLaps) && l.stageLaps.length > 0
        ? {
            stageLaps: l.stageLaps.slice(0, 10).map((s) => ({
              stageId: String(s.stageId || 'read').slice(0, 32),
              label: String(s.label || '').slice(0, 64),
              targetSeconds: Math.max(0, Math.round(Number(s.targetSeconds) || 0)),
              actualSeconds: Math.max(0, Math.round(Number(s.actualSeconds) || 0)),
            })),
          }
        : {}),
    })
  );

  return {
    subjectId: validSubjectId(calc.subjectId),
    title: String(calc.title || '計算問題').slice(0, 200),
    category: String(calc.category || '').slice(0, 100),
    targetTimeSeconds: Math.max(0, Math.round((Number(calc.targetMinutes) || 10) * 60)),
    bestTimeSeconds: Math.max(0, Math.round(Number(calc.bestTimeSeconds) || 0)),
    consecutiveCorrect: Math.max(0, Math.round(Number(calc.consecutiveCorrect) || 0)),
    logs: cleanLogs,
    clientUpdatedAt: Math.max(0, Number(calc.updatedAt) || 0),
  };
}

export async function syncCalculationDoc(user: User, calc: CalculationItem): Promise<void> {
  if (!user || isApplyingRemoteUpdate || isQuotaExhausted) return;
  const uid = sanitizeId(user.uid);
  const calcId = sanitizeId(calc.id, `calc-${Date.now()}`);
  const path = `users/${uid}/calculations/${calcId}`;
  const ref = doc(db, 'users', uid, 'calculations', calcId);

  const mutable = buildCalculationMutable(calc);

  await upsertDoc(
    ref,
    path,
    { ownerId: uid, calcId, ...mutable },
    mutable
  );
}

function buildAnkiCardMutable(card: AnkiCard): Record<string, any> {
  return stripUndefined({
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
    ...(typeof card.learningStep === 'number'
      ? { learningStep: Math.min(10, Math.max(0, Math.round(card.learningStep))) }
      : {}),
    ...(typeof card.relearning === 'boolean' ? { relearning: card.relearning } : {}),
    ...(typeof card.dueAt === 'number' && card.dueAt >= 0 ? { dueAt: Math.round(card.dueAt) } : {}),
    lapses: Math.max(0, Number(card.lapses) || 0),
    isDeleted: Boolean(card.isDeleted),
    ...(typeof card.deckMovedAt === 'number' && card.deckMovedAt > 0
      ? { deckMovedAt: Math.max(0, card.deckMovedAt) }
      : {}),
    nextReviewDate: String(card.nextReviewDate || getJSTDateString()).slice(0, 32),
    ...(card.lastReviewedDate
      ? { lastReviewedDate: String(card.lastReviewedDate).slice(0, 32) }
      : {}),
    clientUpdatedAt: Math.max(0, Number(card.updatedAt) || 0),
  });
}

export async function syncAnkiCardDoc(user: User, card: AnkiCard): Promise<void> {
  if (!user || isApplyingRemoteUpdate || isQuotaExhausted) return;
  const uid = sanitizeId(user.uid);
  const cardId = sanitizeId(card.id, `anki-${Date.now()}`);
  const path = `users/${uid}/ankiCards/${cardId}`;
  const ref = doc(db, 'users', uid, 'ankiCards', cardId);

  const mutable = buildAnkiCardMutable(card);

  await upsertDoc(
    ref,
    path,
    { ownerId: uid, cardId, ...mutable },
    mutable
  );
}

function buildMilestoneMutable(ms: MonthlyMilestone): Record<string, any> {
  const validPhase =
    ms.phase === 'applied' || ms.phase === 'pre_exam' || ms.phase === 'exam' ? ms.phase : 'basic';

  return {
    label: String(ms.label || ms.monthKey).slice(0, 64),
    phase: validPhase,
    phaseName: String(ms.phaseName || '').slice(0, 64),
    targetMasteredPillars: Math.max(0, Number(ms.targetMasteredPillars) || 0),
    targetTotalHours: Math.max(0, Number(ms.targetTotalHours) || 0),
    focusTheoriesNote: String(ms.focusTheoriesNote || '').slice(0, 300),
    clientUpdatedAt: Math.max(0, Number(ms.updatedAt) || 0),
  };
}

export async function syncMilestoneDoc(user: User, ms: MonthlyMilestone): Promise<void> {
  if (!user || isApplyingRemoteUpdate || isQuotaExhausted) return;
  const uid = sanitizeId(user.uid);
  const monthKey = sanitizeId(ms.monthKey, '2026-11');
  const path = `users/${uid}/milestones/${monthKey}`;
  const ref = doc(db, 'users', uid, 'milestones', monthKey);

  const mutable = buildMilestoneMutable(ms);

  await upsertDoc(
    ref,
    path,
    { ownerId: uid, monthKey, ...mutable },
    mutable
  );
}

export async function syncDailyMenuDoc(
  user: User,
  rawKey: string,
  rawValue: string,
  clientUpdatedAt: number = 0
): Promise<void> {
  if (!user || isApplyingRemoteUpdate || getIsQuotaExhausted()) return;
  const uid = sanitizeId(user.uid);
  const built = buildDailyMenuRecordPayload(uid, rawKey, rawValue, clientUpdatedAt);
  if (!built) return;
  const path = `users/${uid}/dailyMenus/${built.menuKey}`;
  const ref = doc(db, 'users', uid, 'dailyMenus', built.menuKey);
  await upsertDoc(ref, path, built.createFields, built.mutableFields);
}

// ============================================================================
// Coalesced Debounced Cloud Write Queue (Prevents Quota Spikes on Rapid Taps)
// ============================================================================

function queueCloudTask(
  docPath: string,
  mutablePayloadForPrecheck: Record<string, any> | null,
  run: () => Promise<void>,
  delayMs: number = 10000
): void {
  if (isApplyingRemoteUpdate || getIsQuotaExhausted()) return;
  const uidFromPath = docPath.split('/')[1] || '';
  if (uidFromPath) ensureSyncCacheLoaded(uidFromPath);

  if (mutablePayloadForPrecheck) {
    const hash = stableHash(stripUndefined(mutablePayloadForPrecheck));
    if (lastWrittenHashes.get(docPath) === hash && !pendingCloudWrites.has(docPath)) {
      return;
    }
  }

  const prev = pendingCloudWrites.get(docPath);
  if (prev) clearTimeout(prev.timer);

  const timer = setTimeout(() => {
    const entry = pendingCloudWrites.get(docPath);
    if (!entry) return;
    pendingCloudWrites.delete(docPath);
    entry.run().catch(() => {});
  }, delayMs);

  pendingCloudWrites.set(docPath, { timer, run });
}

export async function flushPendingCloudWrites(): Promise<void> {
  if (pendingCloudWrites.size === 0) return;
  const entries = Array.from(pendingCloudWrites.entries());
  clearPendingCloudWrites();
  if (getIsQuotaExhausted()) return;
  await Promise.allSettled(entries.map(([, entry]) => entry.run()));
}

export function scheduleSubjectsProfileSync(
  user: User,
  subjects: SubjectInfo[],
  syncVersion?: number,
  delayMs: number = 8000
): void {
  if (!user || isApplyingRemoteUpdate || getIsQuotaExhausted()) return;
  const uid = sanitizeId(user.uid);
  const path = `users/${uid}`;
  queueCloudTask(
    path,
    null,
    () => syncSubjectsProfile(user, subjects, syncVersion),
    delayMs
  );
}

export function scheduleTheoryProgressSync(
  user: User,
  theory: TheoryItem,
  srsOverride?: TheorySRSData,
  delayMs: number = 10000
): void {
  if (!user || isApplyingRemoteUpdate || getIsQuotaExhausted()) return;
  const uid = sanitizeId(user.uid);
  const srsMap = StorageService.getTheorySRSData(theory.subjectId);
  const srsItem = srsOverride || srsMap[theory.id];
  const { theoryId, mutableFields } = buildTheoryProgressPayload(uid, theory, srsItem);
  const path = `users/${uid}/theoryProgress/${theoryId}`;
  queueCloudTask(
    path,
    mutableFields,
    () => syncTheoryProgressDoc(user, theory, srsItem),
    delayMs
  );
}

export function scheduleCalculationSync(
  user: User,
  calc: CalculationItem,
  delayMs: number = 8000
): void {
  if (!user || isApplyingRemoteUpdate || getIsQuotaExhausted()) return;
  const uid = sanitizeId(user.uid);
  const calcId = sanitizeId(calc.id, `calc-${Date.now()}`);
  const path = `users/${uid}/calculations/${calcId}`;
  const mutable = buildCalculationMutable(calc);
  queueCloudTask(
    path,
    mutable,
    () => syncCalculationDoc(user, calc),
    delayMs
  );
}

export function scheduleAnkiCardSync(
  user: User,
  card: AnkiCard,
  delayMs: number = 8000
): void {
  if (!user || isApplyingRemoteUpdate || getIsQuotaExhausted()) return;
  const uid = sanitizeId(user.uid);
  const cardId = sanitizeId(card.id, `anki-${Date.now()}`);
  const path = `users/${uid}/ankiCards/${cardId}`;
  const mutable = buildAnkiCardMutable(card);
  queueCloudTask(
    path,
    mutable,
    () => syncAnkiCardDoc(user, card),
    delayMs
  );
}

export function scheduleMilestoneSync(
  user: User,
  ms: MonthlyMilestone,
  delayMs: number = 8000
): void {
  if (!user || isApplyingRemoteUpdate || getIsQuotaExhausted()) return;
  const uid = sanitizeId(user.uid);
  const monthKey = sanitizeId(ms.monthKey, '2026-11');
  const path = `users/${uid}/milestones/${monthKey}`;
  const mutable = buildMilestoneMutable(ms);
  queueCloudTask(
    path,
    mutable,
    () => syncMilestoneDoc(user, ms),
    delayMs
  );
}

export function scheduleDailyMenuSync(
  user: User,
  rawKey: string,
  rawValue: string,
  clientUpdatedAt: number = 0,
  delayMs: number = 12000
): void {
  if (!user || isApplyingRemoteUpdate || getIsQuotaExhausted()) return;
  const uid = sanitizeId(user.uid);
  const built = buildDailyMenuRecordPayload(uid, rawKey, rawValue, clientUpdatedAt);
  if (!built) return;
  const path = `users/${uid}/dailyMenus/${built.menuKey}`;
  queueCloudTask(
    path,
    built.mutableFields,
    () => syncDailyMenuDoc(user, rawKey, rawValue, clientUpdatedAt),
    delayMs
  );
}

export async function syncChatMessageDoc(user: User, msg: TrainerMessage): Promise<void> {
  if (!user || isApplyingRemoteUpdate || !msg?.id || msg.id === 'welcome') return;
  const uid = sanitizeId(user.uid);
  const messageId = sanitizeId(msg.id, `msg-${Date.now()}`);
  const path = `users/${uid}/chatMessages/${messageId}`;
  const ref = doc(db, 'users', uid, 'chatMessages', messageId);

  const mutable = {
    role: msg.role === 'user' ? 'user' : 'assistant',
    content: String(msg.content || '').slice(0, 15000),
    timestampLabel: String(msg.timestamp || '').slice(0, 32),
  };

  await upsertDoc(
    ref,
    path,
    { ownerId: uid, messageId, ...mutable },
    mutable
  );
}

export async function clearCloudChatMessages(user: User): Promise<void> {
  if (!user) return;
  const uid = sanitizeId(user.uid);
  const colPath = `users/${uid}/chatMessages`;
  try {
    const q = query(collection(db, 'users', uid, 'chatMessages'), where('ownerId', '==', uid));
    const snap = await getDocs(q);
    await Promise.all(
      snap.docs.map(async (d) => {
        const docPath = `${colPath}/${d.id}`;
        await deleteDoc(d.ref);
        knownCloudDocPaths.delete(docPath);
        lastWrittenHashes.delete(docPath);
      })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, colPath);
  }
}

async function runInBatches<T>(items: T[], batchSize: number, fn: (item: T) => Promise<any>): Promise<void> {
  for (let i = 0; i < items.length; i += batchSize) {
    if (isQuotaExhausted) break;
    const chunk = items.slice(i, i + batchSize);
    await Promise.all(chunk.map((item) => fn(item)));
  }
}

// ============================================================================
// Bidirectional Hydration & Cloud-Local Merge on Login / Boot
// ============================================================================

export async function hydrateAndMergeFromFirestore(user: User): Promise<boolean> {
  if (!user || getIsQuotaExhausted()) return false;
  const uid = sanitizeId(user.uid);
  ensureSyncCacheLoaded(uid);

  const localSubjects = StorageService.getSubjects();
  const localSyncVersion = StorageService.getLocalSyncVersion();

  // 1. Ensure /users/{uid} exists BEFORE any subcollection reads/writes
  const { cloudSubjects, cloudSyncVersion } = await ensureUserProfile(
    user,
    localSubjects,
    localSyncVersion
  );
  if (getIsQuotaExhausted()) return false;

  // 2. Fetch active subcollections with strict ownerId == uid queries
  const fetchCollection = async (subName: string): Promise<Array<Record<string, any>>> => {
    const path = `users/${uid}/${subName}`;
    try {
      const q = query(collection(db, 'users', uid, subName), where('ownerId', '==', uid));
      const snap = await getDocs(q);
      snap.docs.forEach((d) => {
        knownCloudDocPaths.add(`${path}/${d.id}`);
      });
      return snap.docs.map((d) => ({ docId: d.id, ...(d.data() as Record<string, any>) }));
    } catch (error) {
      if (markQuotaExhaustedIfMatched(error)) return [];
      handleFirestoreError(error, OperationType.LIST, path);
    }
  };

  const [
    cloudTheoryDocs,
    cloudSessionDocs,
    cloudCalcDocs,
    cloudAnkiDocs,
    cloudMilestoneDocs,
    cloudDailyDocs,
  ] = await Promise.all([
    fetchCollection('theoryProgress'),
    fetchCollection('studySessions'),
    fetchCollection('calculations'),
    fetchCollection('ankiCards'),
    fetchCollection('milestones'),
    fetchCollection('dailyMenus'),
  ]);

  isApplyingRemoteUpdate = true;
  try {
    // 3. Convert cloud docs to local-compatible merge format AND pre-seed lastWrittenHashes
    const cloudTheoriesForImport: any[] = [];
    const cloudVault: Record<string, PillarVaultEntry> = {};
    const cloudSrsBySubject: Record<string, Record<string, TheorySRSData>> = {};

    cloudTheoryDocs.forEach((docData) => {
      const { delta, srs, subjectId } = cloudDocToTheoryDelta(docData);
      cloudTheoriesForImport.push(delta);

      const baseInit = INITIAL_THEORIES.find(
        (t) => t.id === delta.id || t.theoryNumber === delta.theoryNumber
      );
      const pseudoTheory: TheoryItem = {
        ...(baseInit || delta.fullCustomItem || {}),
        ...delta,
      } as TheoryItem;
      const { theoryId, mutableFields } = buildTheoryProgressPayload(uid, pseudoTheory, srs);
      lastWrittenHashes.set(
        `users/${uid}/theoryProgress/${docData.docId || theoryId}`,
        stableHash(mutableFields)
      );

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

    const cloudSessions: StudySession[] = cloudSessionDocs.map((d) => {
      const ses: StudySession = {
        id: String(d.sessionId || ''),
        date: String(d.date || ''),
        subjectId: validSubjectId(d.subjectId),
        minutes: Number(d.minutes) || 0,
        type: mapSessionTypeFromCloud(String(d.type || 'theory')),
        notes: String(d.notes || ''),
      };
      if (ses.id) {
        const sId = sanitizeId(ses.id);
        lastWrittenHashes.set(
          `users/${uid}/studySessions/${d.docId || sId}`,
          stableHash(buildStudySessionMutable(ses))
        );
      }
      return ses;
    });

    const cloudCalcs: CalculationItem[] = cloudCalcDocs.map((d) => {
      const calc: CalculationItem = {
        id: String(d.calcId || ''),
        subjectId: validSubjectId(d.subjectId),
        title: String(d.title || ''),
        category: String(d.category || ''),
        targetMinutes: Math.max(1, Math.round((Number(d.targetTimeSeconds) || 600) / 60)),
        bestTimeSeconds: Number(d.bestTimeSeconds) || 0,
        consecutiveCorrect: Number(d.consecutiveCorrect) || 0,
        logs: Array.isArray(d.logs) ? d.logs : [],
        updatedAt: Number(d.clientUpdatedAt) || 0,
      };
      if (calc.id) {
        const cId = sanitizeId(calc.id);
        lastWrittenHashes.set(
          `users/${uid}/calculations/${d.docId || cId}`,
          stableHash(buildCalculationMutable(calc))
        );
      }
      return calc;
    });

    const cloudAnkiCards: AnkiCard[] = cloudAnkiDocs.map((d) => {
      const card: AnkiCard = {
        id: String(d.cardId || ''),
        subjectId: validSubjectId(d.subjectId),
        ...(typeof d.theoryId === 'string' && d.theoryId ? { theoryId: d.theoryId } : {}),
        deckName: String(d.deckName || ''),
        front: String(d.front || ''),
        back: String(d.back || ''),
        ...(typeof d.commuteFront === 'string' ? { commuteFront: d.commuteFront } : {}),
        ...(typeof d.commuteBack === 'string' ? { commuteBack: d.commuteBack } : {}),
        ...(typeof d.keyPoint === 'string' ? { keyPoint: d.keyPoint } : {}),
        ...(typeof d.sourceExam === 'string' ? { sourceExam: d.sourceExam } : {}),
        tag: String(d.tag || 'TaxExam'),
        intervalDays: Number(d.intervalDays) || 0,
        repetitions: Number(d.repetitions) || 0,
        easeFactor: Number(d.easeFactor) || 2.5,
        ...(typeof d.learningStep === 'number' ? { learningStep: d.learningStep } : {}),
        ...(typeof d.relearning === 'boolean' ? { relearning: d.relearning } : {}),
        ...(typeof d.dueAt === 'number' ? { dueAt: d.dueAt } : {}),
        lapses: Number(d.lapses) || 0,
        ...(d.isDeleted === true ? { isDeleted: true } : {}),
        ...(typeof d.deckMovedAt === 'number' && d.deckMovedAt > 0
          ? { deckMovedAt: d.deckMovedAt }
          : {}),
        nextReviewDate: String(d.nextReviewDate || ''),
        ...(typeof d.lastReviewedDate === 'string' ? { lastReviewedDate: d.lastReviewedDate } : {}),
        updatedAt: Number(d.clientUpdatedAt) || 0,
      };
      if (card.id) {
        const cardId = sanitizeId(card.id);
        lastWrittenHashes.set(
          `users/${uid}/ankiCards/${d.docId || cardId}`,
          stableHash(buildAnkiCardMutable(card))
        );
      }
      return card;
    });

    const cloudMilestones: MonthlyMilestone[] = cloudMilestoneDocs.map((d) => {
      const ms: MonthlyMilestone = {
        monthKey: String(d.monthKey || ''),
        label: String(d.label || ''),
        phase: d.phase || 'basic',
        phaseName: String(d.phaseName || ''),
        targetMasteredPillars: Number(d.targetMasteredPillars) || 0,
        targetTotalHours: Number(d.targetTotalHours) || 0,
        focusTheoriesNote: String(d.focusTheoriesNote || ''),
        updatedAt: Number(d.clientUpdatedAt) || 0,
      };
      if (ms.monthKey) {
        const mk = sanitizeId(ms.monthKey);
        lastWrittenHashes.set(
          `users/${uid}/milestones/${d.docId || mk}`,
          stableHash(buildMilestoneMutable(ms))
        );
      }
      return ms;
    });

    // DailyMenu + SRS dict reconstruction
    const cloudDailyState: Record<string, string> = {};
    const cloudMetaTs: Record<string, number> = {};
    cloudDailyDocs.forEach((d) => {
      const converted = dailyMenuRecordToLocalEntry(d);
      if (converted) {
        cloudDailyState[converted.key] = converted.value;
        if (converted.updatedAt > 0) {
          cloudMetaTs[converted.key] = converted.updatedAt;
        }
        const built = buildDailyMenuRecordPayload(
          uid,
          converted.key,
          converted.value,
          converted.updatedAt
        );
        if (built) {
          lastWrittenHashes.set(
            `users/${uid}/dailyMenus/${d.docId || built.menuKey}`,
            stableHash(built.mutableFields)
          );
        }
      }
    });
    Object.entries(cloudSrsBySubject).forEach(([subId, srsObj]) => {
      cloudDailyState[`tax_exam_notion_srs_${subId}`] = JSON.stringify(srsObj);
    });
    if (Object.keys(cloudMetaTs).length > 0) {
      cloudDailyState.tax_exam_notion_meta_timestamps = JSON.stringify(cloudMetaTs);
    }

    // Apply all merges into StorageService (without triggering write-back loops)
    const importPayload: Record<string, any> = {
      pillarVault: cloudVault,
      subjects: cloudSubjects || localSubjects,
      theories: cloudTheoriesForImport,
      sessions: cloudSessions,
      calculations: cloudCalcs,
      ankiCards: cloudAnkiCards,
      milestones: cloudMilestones,
      dailyMenuState: cloudDailyState,
    };

    StorageService.importBackup(JSON.stringify(importPayload));
    if (cloudSyncVersion && cloudSyncVersion > localSyncVersion) {
      StorageService.setLocalSyncVersion(cloudSyncVersion);
    }
    StorageService.saveDailySnapshot();
  } finally {
    isApplyingRemoteUpdate = false;
  }

  // 4. Push ONLY dirty / local-only / modified items back to Firestore
  await pushAllMergedToFirestore(user);
  schedulePersistSyncCache(uid);
  return true;
}

export async function pushAllMergedToFirestore(user: User): Promise<void> {
  if (!user || getIsQuotaExhausted()) return;
  const uid = sanitizeId(user.uid);
  ensureSyncCacheLoaded(uid);

  const subjects = StorageService.getSubjects();
  const theories = StorageService.getTheories();
  const sessions = StorageService.getSessions().filter(isRealStudySession);
  const calculations = StorageService.getCalculations();
  const ankiCards = StorageService.getAnkiCards();
  const milestones = StorageService.getMilestones();
  const dailyState = StorageService.getDailyMenuState();

  await ensureUserProfile(user, subjects, Math.max(1, StorageService.getLocalSyncVersion()));
  if (isQuotaExhausted) return;

  // 1. Only push theories with user progress, SRS, history, best scores, or custom data
  const srsBySub: Record<string, Record<string, TheorySRSData>> = {};
  VALID_SUBJECTS.forEach((sub) => {
    srsBySub[sub] = StorageService.getTheorySRSData(sub);
  });

  const theoriesToPush = theories.filter((t) => {
    const theoryId = sanitizeId(t.id, 'theory');
    const path = `users/${uid}/theoryProgress/${theoryId}`;
    if (knownCloudDocPaths.has(path)) return true;
    if (!INIT_THEORY_IDS.has(t.id)) return true;
    const hasUserPillar = Object.values(t.pillarStatuses || {}).some((p) => p?.isUserAction === true);
    const hasSrs = Boolean(srsBySub[t.subjectId]?.[t.id]);
    const hasStats =
      (t.history && t.history.length > 0) ||
      (t.bestScore || 0) > 0 ||
      (t.bestTimeSeconds || 0) > 0 ||
      (t.currentStage || 1) > 1;
    return hasUserPillar || hasSrs || hasStats;
  });

  await runInBatches(theoriesToPush, 10, (t) =>
    syncTheoryProgressDoc(user, t, srsBySub[t.subjectId]?.[t.id])
  );
  await runInBatches(sessions, 10, (s) => syncStudySessionDoc(user, s));

  // 2. Skip untouched seed calculations to save reads/writes
  const calculationsToPush = calculations.filter((c) => {
    const calcId = sanitizeId(c.id, `calc-${c.id}`);
    const path = `users/${uid}/calculations/${calcId}`;
    if (knownCloudDocPaths.has(path)) return true;
    if (!INIT_CALC_IDS.has(c.id)) return true;
    return (
      (c.logs && c.logs.length > 0) ||
      (c.bestTimeSeconds || 0) > 0 ||
      (c.consecutiveCorrect || 0) > 0 ||
      (c.updatedAt || 0) > 0
    );
  });
  await runInBatches(calculationsToPush, 10, (c) => syncCalculationDoc(user, c));

  // 3. Skip untouched seed Anki cards to prevent blowing daily quota
  const ankiToPush = ankiCards.filter((c) => {
    const cardId = sanitizeId(c.id, `anki-${c.id}`);
    const path = `users/${uid}/ankiCards/${cardId}`;
    if (knownCloudDocPaths.has(path)) return true;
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
  });
  await runInBatches(ankiToPush, 15, (c) => syncAnkiCardDoc(user, c));

  // 4. Only push milestones that were customized or already in cloud
  const initMsMap = new Map(INITIAL_MILESTONES.map((m) => [m.monthKey, m]));
  const msToPush = milestones.filter((m) => {
    const path = `users/${uid}/milestones/${sanitizeId(m.monthKey)}`;
    if (knownCloudDocPaths.has(path)) return true;
    const def = initMsMap.get(m.monthKey);
    if (!def) return true;
    return (
      (m.updatedAt || 0) > 0 ||
      m.targetMasteredPillars !== def.targetMasteredPillars ||
      m.targetTotalHours !== def.targetTotalHours ||
      m.focusTheoriesNote !== def.focusTheoriesNote
    );
  });
  await runInBatches(msToPush, 10, (m) => syncMilestoneDoc(user, m));

  // 5. DailyMenus with deterministic timestamp fallback (0, not Date.now())
  let metaTs: Record<string, number> = {};
  try {
    if (dailyState.tax_exam_notion_meta_timestamps) {
      metaTs = JSON.parse(dailyState.tax_exam_notion_meta_timestamps);
    }
  } catch {}

  const dailyEntries = Object.entries(dailyState).filter(
    ([k]) => k !== 'tax_exam_notion_meta_timestamps' && !k.startsWith('tax_exam_notion_srs_')
  );
  await runInBatches(dailyEntries, 10, ([k, v]) =>
    syncDailyMenuDoc(user, k, v, metaTs[k] || 0)
  );
}

// ============================================================================
// Real-time Cross-Device Listeners (PC <-> Smartphone Live Sync)
// ============================================================================

export function attachFirestoreListeners(
  user: User,
  onRemoteApplied: () => void
): () => void {
  const uid = sanitizeId(user.uid);
  const unsubs: Unsubscribe[] = [];

  const applySafely = (fn: () => boolean) => {
    if (isApplyingRemoteUpdate) return;
    isApplyingRemoteUpdate = true;
    let changed = false;
    try {
      changed = fn();
      if (changed) {
        StorageService.saveDailySnapshot();
      }
    } finally {
      isApplyingRemoteUpdate = false;
    }
    if (changed) {
      onRemoteApplied();
    }
  };

  // 1. User Profile (Subjects)
  unsubs.push(
    onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (!snap.exists() || snap.metadata.hasPendingWrites) return;
        const data = snap.data();
        const cloudSubs: SubjectInfo[] = Array.isArray(data?.subjects) ? data.subjects : [];
        if (cloudSubs.length === 0) return;

        applySafely(() => {
          const localSubs = StorageService.getSubjects();
          let changed = false;
          const nextSubs = localSubs.map((loc) => {
            const match = cloudSubs.find((c: any) => c?.id === loc.id);
            if (match && Number(match.currentHours) > (loc.currentHours || 0)) {
              changed = true;
              return { ...loc, currentHours: Number(match.currentHours) };
            }
            return loc;
          });
          if (changed) {
            StorageService.saveSubjects(nextSubs);
          }
          return changed;
        });
      },
      (error) => {
        if (markQuotaExhaustedIfMatched(error)) return;
        handleFirestoreError(error, OperationType.GET, `users/${uid}`);
      }
    )
  );

  // 2. TheoryProgress + SRS
  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'theoryProgress'), where('ownerId', '==', uid)),
      (snap) => {
        if (snap.metadata.hasPendingWrites || snap.docChanges().length === 0) return;
        applySafely(() => {
          const cloudTheories: any[] = [];
          const cloudVault: Record<string, PillarVaultEntry> = {};
          const cloudSrsBySub: Record<string, Record<string, TheorySRSData>> = {};

          snap.docChanges().forEach((change) => {
            if (change.type === 'removed') return;
            const path = `users/${uid}/theoryProgress/${change.doc.id}`;
            knownCloudDocPaths.add(path);
            const { delta, srs, subjectId } = cloudDocToTheoryDelta(change.doc.data());
            cloudTheories.push(delta);

            const baseInit = INITIAL_THEORIES.find(
              (t) => t.id === delta.id || t.theoryNumber === delta.theoryNumber
            );
            const pseudoTheory: TheoryItem = {
              ...(baseInit || delta.fullCustomItem || {}),
              ...delta,
            } as TheoryItem;
            const { mutableFields } = buildTheoryProgressPayload(uid, pseudoTheory, srs);
            lastWrittenHashes.set(path, stableHash(mutableFields));

            if (isPlainObject(delta.pillarStatuses)) {
              Object.entries(delta.pillarStatuses).forEach(([pk, pv]: [string, any]) => {
                if (pv && isGenuineUserAction(pv)) {
                  const normPk = normalizePillarKey(pk);
                  const entry: PillarVaultEntry = {
                    theoryId: delta.id,
                    pillarKey: normPk,
                    status: pv.status,
                    lockCount: pv.lockCount ?? 0,
                    updatedAt: pv.updatedAt || 1,
                    isUserAction: true,
                  };
                  cloudVault[`${delta.id}::${pk}`] = entry;
                  cloudVault[`${delta.id}::${normPk}`] = entry;
                }
              });
            }
            if (srs && subjectId) {
              if (!cloudSrsBySub[subjectId]) cloudSrsBySub[subjectId] = {};
              cloudSrsBySub[subjectId][srs.theoryId] = srs;
            }
          });

          if (cloudTheories.length === 0) return false;

          const dailyPatch: Record<string, string> = {};
          Object.entries(cloudSrsBySub).forEach(([sub, map]) => {
            dailyPatch[`tax_exam_notion_srs_${sub}`] = JSON.stringify(map);
          });

          StorageService.importBackup(
            JSON.stringify({
              pillarVault: cloudVault,
              theories: cloudTheories,
              ...(Object.keys(dailyPatch).length > 0 ? { dailyMenuState: dailyPatch } : {}),
            })
          );
          schedulePersistSyncCache(uid);
          return true;
        });
      },
      (error) => {
        if (markQuotaExhaustedIfMatched(error)) return;
        handleFirestoreError(error, OperationType.LIST, `users/${uid}/theoryProgress`);
      }
    )
  );

  // 3. StudySessions
  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'studySessions'), where('ownerId', '==', uid)),
      (snap) => {
        if (snap.metadata.hasPendingWrites || snap.docChanges().length === 0) return;
        applySafely(() => {
          const localSessions = StorageService.getSessions();
          const sesMap = new Map(localSessions.map((s) => [s.id, s]));
          let added = false;
          snap.docChanges().forEach((change) => {
            if (change.type === 'removed') return;
            const path = `users/${uid}/studySessions/${change.doc.id}`;
            knownCloudDocPaths.add(path);
            const d = change.doc.data();
            const id = String(d.sessionId || '');
            if (!id) return;
            const incomingMins = Number(d.minutes) || 0;
            const sesObj: StudySession = {
              id,
              date: String(d.date || ''),
              subjectId: validSubjectId(d.subjectId),
              minutes: incomingMins,
              type: mapSessionTypeFromCloud(String(d.type || 'theory')),
              notes: String(d.notes || ''),
            };
            lastWrittenHashes.set(path, stableHash(buildStudySessionMutable(sesObj)));
            const existing = sesMap.get(id);
            if (!existing) {
              sesMap.set(id, sesObj);
              added = true;
            } else if (incomingMins > (existing.minutes || 0)) {
              sesMap.set(id, {
                ...existing,
                minutes: incomingMins,
                notes: String(d.notes || existing.notes || ''),
              });
              added = true;
            }
          });
          if (added) {
            const merged = Array.from(sesMap.values()).sort((a, b) =>
              (b.date || '').localeCompare(a.date || '')
            );
            StorageService.saveSessions(merged);
            // Also recompute subject hours via getSubjects
            StorageService.saveSubjects(StorageService.getSubjects());
          }
          schedulePersistSyncCache(uid);
          return added;
        });
      },
      (error) => {
        if (markQuotaExhaustedIfMatched(error)) return;
        handleFirestoreError(error, OperationType.LIST, `users/${uid}/studySessions`);
      }
    )
  );

  // 4. Calculations
  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'calculations'), where('ownerId', '==', uid)),
      (snap) => {
        if (snap.metadata.hasPendingWrites || snap.docChanges().length === 0) return;
        applySafely(() => {
          const incoming: CalculationItem[] = [];
          snap.docChanges().forEach((change) => {
            if (change.type === 'removed') return;
            const path = `users/${uid}/calculations/${change.doc.id}`;
            knownCloudDocPaths.add(path);
            const d = change.doc.data();
            const calcObj: CalculationItem = {
              id: String(d.calcId || ''),
              subjectId: validSubjectId(d.subjectId),
              title: String(d.title || ''),
              category: String(d.category || ''),
              targetMinutes: Math.max(1, Math.round((Number(d.targetTimeSeconds) || 600) / 60)),
              bestTimeSeconds: Number(d.bestTimeSeconds) || 0,
              consecutiveCorrect: Number(d.consecutiveCorrect) || 0,
              logs: Array.isArray(d.logs) ? d.logs : [],
              updatedAt: Number(d.clientUpdatedAt) || 0,
            };
            lastWrittenHashes.set(path, stableHash(buildCalculationMutable(calcObj)));
            incoming.push(calcObj);
          });
          if (incoming.length === 0) return false;
          const merged = mergeCalculationEntries(StorageService.getCalculations(), incoming);
          StorageService.saveCalculations(merged);
          schedulePersistSyncCache(uid);
          return true;
        });
      },
      (error) => {
        if (markQuotaExhaustedIfMatched(error)) return;
        handleFirestoreError(error, OperationType.LIST, `users/${uid}/calculations`);
      }
    )
  );

  // 5. AnkiCards
  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'ankiCards'), where('ownerId', '==', uid)),
      (snap) => {
        if (snap.metadata.hasPendingWrites || snap.docChanges().length === 0) return;
        applySafely(() => {
          const incoming: AnkiCard[] = [];
          snap.docChanges().forEach((change) => {
            if (change.type === 'removed') return;
            const path = `users/${uid}/ankiCards/${change.doc.id}`;
            knownCloudDocPaths.add(path);
            const d = change.doc.data();
            const cardObj: AnkiCard = {
              id: String(d.cardId || ''),
              subjectId: validSubjectId(d.subjectId),
              ...(typeof d.theoryId === 'string' && d.theoryId ? { theoryId: d.theoryId } : {}),
              deckName: String(d.deckName || ''),
              front: String(d.front || ''),
              back: String(d.back || ''),
              ...(typeof d.commuteFront === 'string' ? { commuteFront: d.commuteFront } : {}),
              ...(typeof d.commuteBack === 'string' ? { commuteBack: d.commuteBack } : {}),
              ...(typeof d.keyPoint === 'string' ? { keyPoint: d.keyPoint } : {}),
              ...(typeof d.sourceExam === 'string' ? { sourceExam: d.sourceExam } : {}),
              tag: String(d.tag || 'TaxExam'),
              intervalDays: Number(d.intervalDays) || 0,
              repetitions: Number(d.repetitions) || 0,
              easeFactor: Number(d.easeFactor) || 2.5,
              ...(typeof d.learningStep === 'number' ? { learningStep: d.learningStep } : {}),
              ...(typeof d.relearning === 'boolean' ? { relearning: d.relearning } : {}),
              ...(typeof d.dueAt === 'number' ? { dueAt: d.dueAt } : {}),
              lapses: Number(d.lapses) || 0,
              ...(d.isDeleted === true ? { isDeleted: true } : {}),
              ...(typeof d.deckMovedAt === 'number' && d.deckMovedAt > 0
                ? { deckMovedAt: d.deckMovedAt }
                : {}),
              nextReviewDate: String(d.nextReviewDate || ''),
              ...(typeof d.lastReviewedDate === 'string'
                ? { lastReviewedDate: d.lastReviewedDate }
                : {}),
              updatedAt: Number(d.clientUpdatedAt) || 0,
            };
            lastWrittenHashes.set(path, stableHash(buildAnkiCardMutable(cardObj)));
            incoming.push(cardObj);
          });
          if (incoming.length === 0) return false;
          const merged = mergeAnkiCardEntries(StorageService.getAnkiCards(), incoming);
          StorageService.saveAnkiCards(merged);
          schedulePersistSyncCache(uid);
          return true;
        });
      },
      (error) => {
        if (markQuotaExhaustedIfMatched(error)) return;
        handleFirestoreError(error, OperationType.LIST, `users/${uid}/ankiCards`);
      }
    )
  );

  // 6. Milestones
  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'milestones'), where('ownerId', '==', uid)),
      (snap) => {
        if (snap.metadata.hasPendingWrites || snap.docChanges().length === 0) return;
        applySafely(() => {
          const incoming: MonthlyMilestone[] = [];
          snap.docChanges().forEach((change) => {
            if (change.type === 'removed') return;
            const path = `users/${uid}/milestones/${change.doc.id}`;
            knownCloudDocPaths.add(path);
            const d = change.doc.data();
            const msObj: MonthlyMilestone = {
              monthKey: String(d.monthKey || ''),
              label: String(d.label || ''),
              phase: d.phase || 'basic',
              phaseName: String(d.phaseName || ''),
              targetMasteredPillars: Number(d.targetMasteredPillars) || 0,
              targetTotalHours: Number(d.targetTotalHours) || 0,
              focusTheoriesNote: String(d.focusTheoriesNote || ''),
              updatedAt: Number(d.clientUpdatedAt) || 0,
            };
            lastWrittenHashes.set(path, stableHash(buildMilestoneMutable(msObj)));
            incoming.push(msObj);
          });
          if (incoming.length === 0) return false;
          const merged = mergeMilestoneEntries(StorageService.getMilestones(), incoming);
          StorageService.saveMilestones(merged);
          schedulePersistSyncCache(uid);
          return true;
        });
      },
      (error) => {
        if (markQuotaExhaustedIfMatched(error)) return;
        handleFirestoreError(error, OperationType.LIST, `users/${uid}/milestones`);
      }
    )
  );

  // 7. DailyMenus
  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'dailyMenus'), where('ownerId', '==', uid)),
      (snap) => {
        if (snap.metadata.hasPendingWrites || snap.docChanges().length === 0) return;
        applySafely(() => {
          const patch: Record<string, string> = {};
          const metaPatch: Record<string, number> = {};
          snap.docChanges().forEach((change) => {
            if (change.type === 'removed') return;
            const path = `users/${uid}/dailyMenus/${change.doc.id}`;
            knownCloudDocPaths.add(path);
            const entry = dailyMenuRecordToLocalEntry(change.doc.data());
            if (entry) {
              patch[entry.key] = entry.value;
              if (entry.updatedAt > 0) metaPatch[entry.key] = entry.updatedAt;
              const built = buildDailyMenuRecordPayload(
                uid,
                entry.key,
                entry.value,
                entry.updatedAt
              );
              if (built) {
                lastWrittenHashes.set(path, stableHash(built.mutableFields));
              }
            }
          });
          if (Object.keys(patch).length === 0) return false;
          if (Object.keys(metaPatch).length > 0) {
            patch.tax_exam_notion_meta_timestamps = JSON.stringify(metaPatch);
          }
          const before = JSON.stringify(StorageService.getDailyMenuState());
          StorageService.saveDailyMenuState(patch);
          const after = JSON.stringify(StorageService.getDailyMenuState());
          schedulePersistSyncCache(uid);
          return before !== after;
        });
      },
      (error) => {
        if (markQuotaExhaustedIfMatched(error)) return;
        handleFirestoreError(error, OperationType.LIST, `users/${uid}/dailyMenus`);
      }
    )
  );

  return () => {
    unsubs.forEach((u) => {
      try {
        u();
      } catch {}
    });
  };
}

export function resetFirestoreSyncCache(): void {
  clearPendingCloudWrites();
  if (cachePersistTimer) {
    clearTimeout(cachePersistTimer);
    cachePersistTimer = null;
  }
  loadedCacheUid = null;
  knownCloudDocPaths.clear();
  lastWrittenHashes.clear();
  resetQuotaExhausted();
}

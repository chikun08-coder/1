import {
  AnkiCard,
  AnkiMistakeLog,
  CalculationItem,
  FsrsSettings,
  TheoryItem,
  UserExamReflection,
} from '../types';
import {
  AnkiCandidateSeed,
  CheatSheetTopic,
  MASTER_FLOW_STAGES,
  MasterFlowStage,
  MUSCLE_CHEAT_TOPICS,
  PROCESS_VISUAL_DIAGRAMS,
  ProcessVisualDiagram,
} from '../data/residentCalcCheatSheet';
import { cardMatchesDeckPrefix } from './ankiEngine';
import {
  classifyFsrsCardState,
  computeCardRetrievability,
  getCardDueJstDate,
  getDefaultSubjectFsrsConfig,
} from './fsrsEngine';
import { getJSTDateString } from './date';

export function normalizeForSimilarity(s: string): string {
  return String(s || '')
    .toLowerCase()
    .replace(/[\s　・、。,.!！?？「」『』（）()【】\[\]：:／/]/g, '')
    .trim();
}

export function diceSimilarity(a: string, b: string): number {
  const na = normalizeForSimilarity(a);
  const nb = normalizeForSimilarity(b);
  if (!na || !nb) return 0;
  if (na === nb) return 1;
  if (na.length < 2 || nb.length < 2) return 0;
  const bigramsA = new Map<string, number>();
  for (let i = 0; i < na.length - 1; i++) {
    const bg = na.slice(i, i + 2);
    bigramsA.set(bg, (bigramsA.get(bg) || 0) + 1);
  }
  let intersection = 0;
  for (let i = 0; i < nb.length - 1; i++) {
    const bg = nb.slice(i, i + 2);
    const cnt = bigramsA.get(bg) || 0;
    if (cnt > 0) {
      intersection += 1;
      bigramsA.set(bg, cnt - 1);
    }
  }
  return (2 * intersection) / (na.length - 1 + (nb.length - 1));
}

export interface CandidateCoverageState {
  candidate: AnkiCandidateSeed;
  isDuplicateOrCovered: boolean;
  matchedCardFront?: string;
  similarityPercent?: number;
}

export interface TopicLinkageMetrics {
  topicId: string;
  matchedAnkiCards: AnkiCard[];
  matchedAnkiCount: number;
  dueAnkiCount: number;
  learnedAnkiCount: number;
  avgRetrievabilityPercent: number | null;
  totalLapses: number;
  ankiMistakeCount: number;
  calcMistakeCount: number;
  totalMistakeCount: number;
  needsReview: boolean;
  statusLabel: '要復習・弱点' | '定着途中' | '安定習得' | '未着手';
  bestJumpCalcId?: string;
  bestJumpCalcTitle?: string;
  matchedCalcItems: Array<{
    id: string;
    title: string;
    accuracyPercent: number | null;
    attempts: number;
  }>;
  candidateStates: CandidateCoverageState[];
}

export function loadResidentReflections(calcIds: string[]): Record<string, UserExamReflection> {
  const out: Record<string, UserExamReflection> = {};
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') return out;
  const uniqueIds = Array.from(new Set(calcIds));
  uniqueIds.forEach((id) => {
    try {
      const raw = localStorage.getItem(`resident_reflection_${id}`);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        out[id] = parsed as UserExamReflection;
      }
    } catch {
      // Ignore malformed localStorage reflection entry
    }
  });
  return out;
}

export function cardMatchesTopic(card: AnkiCard, topic: CheatSheetTopic): boolean {
  if (card.isDeleted || card.subjectId !== 'resident') return false;
  const haystack = `${card.front || ''} ${card.back || ''} ${card.keyPoint || ''} ${card.tag || ''} ${card.sourceExam || ''}`.toLowerCase();

  // Direct match if card came from this topic's curated deck or carries topic id tag
  if (card.tag && card.tag.includes(topic.id)) return true;

  const keywords = topic.linkage.keywords.map((k) => k.toLowerCase()).filter(Boolean);
  let kwHits = 0;
  for (const kw of keywords) {
    if (haystack.includes(kw)) kwHits += 1;
  }

  if (topic.linkage.sourceExamFilter && card.sourceExam === topic.linkage.sourceExamFilter) {
    return true;
  }

  if (topic.linkage.deckPath && cardMatchesDeckPrefix(card.deckName, topic.linkage.deckPath)) {
    if (kwHits >= 1) return true;
  }

  return kwHits >= 2;
}

export interface CardCheatSheetMatchResult {
  topics: CheatSheetTopic[];
  diagrams: ProcessVisualDiagram[];
  stage: MasterFlowStage | null;
  relatedTheory: TheoryItem | null;
}

export function findCheatSheetMatchForCard(
  card: AnkiCard | null | undefined,
  theories: TheoryItem[] = []
): CardCheatSheetMatchResult {
  if (!card) {
    return { topics: [], diagrams: [], stage: null, relatedTheory: null };
  }

  const haystack = `${card.deckName || ''} ${card.sourceExam || ''} ${card.tag || ''} ${card.front || ''} ${card.back || ''} ${card.keyPoint || ''}`.toLowerCase();

  // 1. Score CheatSheetTopics (resident calculation & past exam cards)
  const scoredTopics: Array<{ topic: CheatSheetTopic; score: number }> = [];
  if (card.subjectId === 'resident') {
    MUSCLE_CHEAT_TOPICS.forEach((topic: CheatSheetTopic) => {
      let score = 0;
      if (card.tag && card.tag.includes(topic.id)) score += 100;
      if (topic.linkage.sourceExamFilter && card.sourceExam === topic.linkage.sourceExamFilter) {
        score += 45;
      }
      if (topic.linkage.deckPath && cardMatchesDeckPrefix(card.deckName, topic.linkage.deckPath)) {
        score += 20;
      }
      const kws = topic.linkage.keywords.map((k: string) => k.toLowerCase()).filter(Boolean);
      let kwHits = 0;
      kws.forEach((kw: string) => {
        if (haystack.includes(kw)) kwHits += 1;
      });
      if (topic.title && haystack.includes(topic.title.split('（')[0].toLowerCase())) {
        score += 35;
      }
      score += kwHits * 14;
      if (kwHits >= 2 || (kwHits >= 1 && score >= 34) || score >= 45) {
        scoredTopics.push({ topic, score });
      }
    });
  }

  scoredTopics.sort((a, b) => b.score - a.score);
  const topics = scoredTopics.map((s) => s.topic).slice(0, 4);

  // 2. Match ProcessVisualDiagrams directly
  const stageIds = new Set(topics.map((t) => t.stageId));
  const diagrams = PROCESS_VISUAL_DIAGRAMS.filter((diag) => {
    if (stageIds.has(diag.stageId)) return true;
    const titleWords = diag.title.split(/[・（）\s]+/).filter((w) => w.length >= 2);
    return titleWords.some((w) => haystack.includes(w.toLowerCase()));
  }).slice(0, 3);

  // 3. Stage fallback
  const primaryStageId = topics[0]?.stageId || diagrams[0]?.stageId;
  const stage = primaryStageId
    ? MASTER_FLOW_STAGES.find((st) => st.id === primaryStageId) || null
    : null;

  // 4. Related theory fallback (useful for liquor/theory/unmatched cards)
  let relatedTheory: TheoryItem | null = null;
  if (card.theoryId) {
    relatedTheory = theories.find((t) => t.id === card.theoryId) || null;
  }
  if (!relatedTheory && theories.length > 0) {
    relatedTheory =
      theories.find(
        (t) =>
          t.subjectId === card.subjectId &&
          (haystack.includes(t.title.toLowerCase()) ||
            (t.theoryNumber && haystack.includes(t.theoryNumber.toLowerCase())))
      ) || null;
  }

  return { topics, diagrams, stage, relatedTheory };
}

export function checkCandidateCoverage(
  candidate: AnkiCandidateSeed,
  activeResidentCards: AnkiCard[]
): CandidateCoverageState {
  const normCandFront = normalizeForSimilarity(candidate.front);
  let bestSim = 0;
  let bestCard: AnkiCard | null = null;

  for (const card of activeResidentCards) {
    if (card.isDeleted) continue;
    const normCardFront = normalizeForSimilarity(card.front);
    if (normCandFront && normCardFront && (normCandFront === normCardFront || normCardFront.includes(normCandFront) || normCandFront.includes(normCardFront))) {
      return {
        candidate,
        isDuplicateOrCovered: true,
        matchedCardFront: card.front,
        similarityPercent: 100,
      };
    }

    const frontSim = diceSimilarity(candidate.front, card.front);
    const combinedSim = diceSimilarity(
      `${candidate.front} ${candidate.back}`,
      `${card.front} ${card.back}`
    );
    const maxSim = Math.max(frontSim, combinedSim * 0.96);
    if (maxSim > bestSim) {
      bestSim = maxSim;
      bestCard = card;
    }
  }

  const isDup = bestSim >= 0.58;
  return {
    candidate,
    isDuplicateOrCovered: isDup,
    ...(isDup && bestCard
      ? {
          matchedCardFront: bestCard.front,
          similarityPercent: Math.round(bestSim * 100),
        }
      : {}),
  };
}

export function computeTopicLinkageMetrics(params: {
  topic: CheatSheetTopic;
  calculations: CalculationItem[];
  ankiCards: AnkiCard[];
  mistakeLogs: Record<string, AnkiMistakeLog>;
  reflections: Record<string, UserExamReflection>;
  fsrsSettings: FsrsSettings;
  now?: Date;
}): TopicLinkageMetrics {
  const {
    topic,
    calculations,
    ankiCards,
    mistakeLogs,
    reflections,
    fsrsSettings,
    now = new Date(),
  } = params;
  const todayStr = getJSTDateString(now);

  const activeResidentCards = ankiCards.filter((c) => !c.isDeleted && c.subjectId === 'resident');
  const matchedAnkiCards = activeResidentCards.filter((c) => cardMatchesTopic(c, topic));
  const matchedCardIdSet = new Set(matchedAnkiCards.map((c) => c.id));

  const subCfg = fsrsSettings.perSubject.resident || getDefaultSubjectFsrsConfig('resident');

  let dueAnkiCount = 0;
  let learnedAnkiCount = 0;
  let totalLapses = 0;
  const rValues: number[] = [];

  matchedAnkiCards.forEach((card) => {
    const cls = classifyFsrsCardState(card);
    totalLapses += card.lapses || 0;
    if (cls !== 'new') {
      learnedAnkiCount += 1;
      const r = computeCardRetrievability(card, subCfg, now);
      if (r !== null) rValues.push(r);
      const dueDate = getCardDueJstDate(card);
      if (dueDate <= todayStr) {
        dueAnkiCount += 1;
      }
    }
  });

  const avgRetrievabilityPercent =
    rValues.length > 0
      ? Math.round((rValues.reduce((s, v) => s + v, 0) / rValues.length) * 100)
      : null;

  // Match Anki mistake logs by card match OR tag overlap
  const tagPatternSet = new Set(topic.linkage.mistakeTagPatterns);
  const lowerKeywords = topic.linkage.keywords.map((k) => k.toLowerCase());
  let ankiMistakeCount = 0;

  Object.values(mistakeLogs || {}).forEach((log) => {
    if (!log) return;
    const byCard = matchedCardIdSet.has(log.cardId);
    const byTag = (log.tags || []).some(
      (t) => tagPatternSet.has(t) || lowerKeywords.some((kw) => t.toLowerCase().includes(kw))
    );
    if (byCard || byTag) {
      ankiMistakeCount += Math.max(1, log.count || 1);
    }
  });

  // Match Calculation items & Past-Exam Reflection mistakes
  const calcMap = new Map<string, CalculationItem>();
  calculations.forEach((c) => {
    if (c.subjectId === 'resident') calcMap.set(c.id, c);
  });

  let calcMistakeCount = 0;
  const matchedCalcItems: TopicLinkageMetrics['matchedCalcItems'] = [];

  topic.linkage.calcIds.forEach((cid) => {
    const item = calcMap.get(cid);
    if (!item) return;
    const logs = item.logs || [];
    const attempts = logs.length;
    const correctCount = logs.filter((l) => l.isCorrect).length;
    const accuracyPercent = attempts > 0 ? Math.round((correctCount / attempts) * 100) : null;

    // Count logs that specifically tagged this topic's mistake reasons (or failed drills)
    logs.forEach((l) => {
      if (l.isCorrect) return;
      const logTags = l.mistakeTags || [];
      if (logTags.length > 0) {
        const hit = logTags.some((lt) =>
          Array.from(tagPatternSet).some((pat) => lt.includes(pat)) ||
          lowerKeywords.some((kw) => lt.toLowerCase().includes(kw))
        );
        if (hit) calcMistakeCount += 1;
      } else if (!cid.startsWith('res-past-') || lowerKeywords.some((kw) => (l.memo || '').toLowerCase().includes(kw))) {
        calcMistakeCount += 1;
      }
    });

    // Also count current reflection tags saved in localStorage for this exam
    const refl = reflections[cid];
    if (refl?.mistakeTags) {
      Object.values(refl.mistakeTags).forEach((personTags) => {
        (personTags || []).forEach((t) => {
          if (tagPatternSet.has(t) || lowerKeywords.some((kw) => t.toLowerCase().includes(kw))) {
            calcMistakeCount += 1;
          }
        });
      });
    }

    matchedCalcItems.push({
      id: item.id,
      title: item.title,
      accuracyPercent,
      attempts,
    });
  });

  // Choose best target calculation: prefer one with attempts & lower accuracy, else first available
  const sortedJumpTargets = [...matchedCalcItems].sort((a, b) => {
    const aWeak = a.accuracyPercent !== null ? a.accuracyPercent : 999;
    const bWeak = b.accuracyPercent !== null ? b.accuracyPercent : 999;
    if (aWeak !== bWeak) return aWeak - bWeak;
    return b.attempts - a.attempts;
  });

  const bestJumpCalc = sortedJumpTargets[0];
  const totalMistakeCount = ankiMistakeCount + calcMistakeCount;

  const needsReview =
    totalMistakeCount > 0 ||
    dueAnkiCount > 0 ||
    (avgRetrievabilityPercent !== null && avgRetrievabilityPercent < 82) ||
    totalLapses >= 2;

  let statusLabel: TopicLinkageMetrics['statusLabel'] = '未着手';
  if (
    totalMistakeCount > 0 ||
    (avgRetrievabilityPercent !== null && avgRetrievabilityPercent < 78) ||
    totalLapses >= 2
  ) {
    statusLabel = '要復習・弱点';
  } else if (
    dueAnkiCount > 0 ||
    (avgRetrievabilityPercent !== null && avgRetrievabilityPercent < 90) ||
    learnedAnkiCount > 0
  ) {
    statusLabel = '定着途中';
  } else if (avgRetrievabilityPercent !== null && avgRetrievabilityPercent >= 90) {
    statusLabel = '安定習得';
  }

  const candidateStates = topic.ankiCandidates.map((cand) =>
    checkCandidateCoverage(cand, activeResidentCards)
  );

  return {
    topicId: topic.id,
    matchedAnkiCards,
    matchedAnkiCount: matchedAnkiCards.length,
    dueAnkiCount,
    learnedAnkiCount,
    avgRetrievabilityPercent,
    totalLapses,
    ankiMistakeCount,
    calcMistakeCount,
    totalMistakeCount,
    needsReview,
    statusLabel,
    bestJumpCalcId: bestJumpCalc?.id,
    bestJumpCalcTitle: bestJumpCalc?.title,
    matchedCalcItems,
    candidateStates,
  };
}

export function buildAnkiCardFromCandidate(
  cand: AnkiCandidateSeed,
  todayStr: string
): AnkiCard {
  const now = Date.now();
  return {
    id: `card-cheat-${cand.id}-${now.toString(36)}`,
    subjectId: 'resident',
    cardType: cand.cardType,
    deckName: cand.deckName,
    sourceExam: '直前暗記シート厳選',
    tag: cand.tag,
    front: cand.front,
    back: cand.back,
    keyPoint: cand.keyPoint,
    intervalDays: 0,
    repetitions: 0,
    easeFactor: 2.5,
    learningStep: 0,
    relearning: false,
    dueAt: 0,
    lapses: 0,
    nextReviewDate: todayStr,
    updatedAt: now,
  };
}

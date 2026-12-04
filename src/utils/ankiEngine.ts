import { AnkiCard, AnkiRating, AnkiCalcStep, AnkiStepTone } from '../types';
import { addDaysJST, getJSTDateString } from './date';

const JA_COLLATOR = new Intl.Collator('ja');

export const TAC_STAGE_ORDER = [
  'Ⅰ 各種所得の金額',
  'Ⅱ 課税標準',
  'Ⅲ 所得控除',
  'Ⅳ 課税総所得金額',
  'Ⅴ 納付税額',
  'Ⅰ 品目判定・判定理由',
  'Ⅱ 課税標準数量',
  'Ⅲ 適用税率・本則税額',
  'Ⅳ 特例税額・戻入移入控除',
  'Ⅴ 納付すべき酒税額',
] as const;

export const TAC_STAGE_STYLES: Record<string, { header: string; border: string; badge: string }> = {
  'Ⅰ 各種所得の金額': {
    header: 'bg-cyan-950/50 text-cyan-200 border-cyan-500/35',
    border: 'border-cyan-800/50',
    badge: 'bg-cyan-500/20 text-cyan-300 border-cyan-400/40',
  },
  'Ⅱ 課税標準': {
    header: 'bg-emerald-950/50 text-emerald-200 border-emerald-500/35',
    border: 'border-emerald-800/50',
    badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40',
  },
  'Ⅲ 所得控除': {
    header: 'bg-amber-950/50 text-amber-200 border-amber-500/35',
    border: 'border-amber-800/50',
    badge: 'bg-amber-500/20 text-amber-300 border-amber-400/40',
  },
  'Ⅳ 課税総所得金額': {
    header: 'bg-purple-950/50 text-purple-200 border-purple-500/35',
    border: 'border-purple-800/50',
    badge: 'bg-purple-500/20 text-purple-300 border-purple-400/40',
  },
  'Ⅴ 納付税額': {
    header: 'bg-rose-950/50 text-rose-200 border-rose-500/35',
    border: 'border-rose-800/50',
    badge: 'bg-rose-500/20 text-rose-300 border-rose-400/40',
  },
  'Ⅰ 品目判定・判定理由': {
    header: 'bg-cyan-950/50 text-cyan-200 border-cyan-500/35',
    border: 'border-cyan-800/50',
    badge: 'bg-cyan-500/20 text-cyan-300 border-cyan-400/40',
  },
  'Ⅱ 課税標準数量': {
    header: 'bg-emerald-950/50 text-emerald-200 border-emerald-500/35',
    border: 'border-emerald-800/50',
    badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40',
  },
  'Ⅲ 適用税率・本則税額': {
    header: 'bg-amber-950/50 text-amber-200 border-amber-500/35',
    border: 'border-amber-800/50',
    badge: 'bg-amber-500/20 text-amber-300 border-amber-400/40',
  },
  'Ⅳ 特例税額・戻入移入控除': {
    header: 'bg-purple-950/50 text-purple-200 border-purple-500/35',
    border: 'border-purple-800/50',
    badge: 'bg-purple-500/20 text-purple-300 border-purple-400/40',
  },
  'Ⅴ 納付すべき酒税額': {
    header: 'bg-rose-950/50 text-rose-200 border-rose-500/35',
    border: 'border-rose-800/50',
    badge: 'bg-rose-500/20 text-rose-300 border-rose-400/40',
  },
};

export const STEP_TONE_STYLES: Record<AnkiStepTone, { box: string; badge: string; label: string }> = {
  reason: {
    box: 'border-cyan-500/40 bg-cyan-950/35 text-cyan-100',
    badge: 'bg-cyan-500/20 text-cyan-300 border-cyan-400/40',
    label: '💡 思考の筋道',
  },
  rule: {
    box: 'border-emerald-500/40 bg-emerald-950/35 text-emerald-100',
    badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40',
    label: '📘 規定・計算ルール',
  },
  reform: {
    box: 'border-amber-500/45 bg-amber-950/35 text-amber-100',
    badge: 'bg-amber-500/20 text-amber-300 border-amber-400/45',
    label: '✨ R9改正ポイント',
  },
  trap: {
    box: 'border-rose-500/45 bg-rose-950/35 text-rose-100',
    badge: 'bg-rose-500/20 text-rose-300 border-rose-400/45',
    label: '⚠️ ひっかけ注意',
  },
  result: {
    box: 'border-purple-500/40 bg-purple-950/35 text-purple-100',
    badge: 'bg-purple-500/20 text-purple-300 border-purple-400/40',
    label: '🎯 結論ポイント',
  },
};

export function normalizeTacStageName(rawHeading: string): string {
  const s = rawHeading.trim();
  if (/品目判定/.test(s)) return 'Ⅰ 品目判定・判定理由';
  if (/課税標準数量/.test(s)) return 'Ⅱ 課税標準数量';
  if (/適用税率|本則税額/.test(s)) return 'Ⅲ 適用税率・本則税額';
  if (/特例税額|戻入移入控除/.test(s)) return 'Ⅳ 特例税額・戻入移入控除';
  if (/納付すべき酒税額/.test(s)) return 'Ⅴ 納付すべき酒税額';
  if (/^Ⅰ|各種所得|退職所得の金額|山林所得の金額|譲渡所得の金額|配当所得の金額/.test(s)) {
    return 'Ⅰ 各種所得の金額';
  }
  if (/^Ⅱ|課税標準|損益通算|非課税判定/.test(s)) {
    return 'Ⅱ 課税標準';
  }
  if (/^Ⅲ|所得控除/.test(s) && !/課税所得/.test(s)) {
    return 'Ⅲ 所得控除';
  }
  if (/^Ⅳ|課税総所得|課税所得/.test(s)) {
    return 'Ⅳ 課税総所得金額';
  }
  if (/^Ⅴ|納付|税額|配当割|株式等譲渡所得割|特徴|特別徴収|調整控除|住宅|寄附/.test(s)) {
    return 'Ⅴ 納付税額';
  }
  return 'Ⅰ 各種所得の金額';
}

export function buildStepsFromCard(card: AnkiCard): AnkiCalcStep[] {
  if (card.steps && card.steps.length > 0) {
    return card.steps;
  }

  const lines = (card.back || '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) return [];

  const steps: AnkiCalcStep[] = [];
  let currentStage = 'Ⅰ 各種所得の金額';

  for (const line of lines) {
    if (/^(?:Ⅰ|Ⅱ|Ⅲ|Ⅳ|Ⅴ)\s+/.test(line) || /^【.+】/.test(line)) {
      currentStage = normalizeTacStageName(line.replace(/^【|】.*$/g, ''));
      const afterColon = line.replace(/^【[^】]+】\s*/, '').trim();
      if (afterColon && !/^(?:Ⅰ|Ⅱ|Ⅲ|Ⅳ|Ⅴ)/.test(afterColon) && afterColon !== '（単位：円）') {
        const colonIdx = afterColon.indexOf('：');
        steps.push({
          stage: currentStage,
          label: colonIdx > 0 ? afterColon.slice(0, colonIdx) : 'ポイント',
          formula: colonIdx > 0 ? afterColon.slice(colonIdx + 1).trim() : afterColon,
        });
      }
      continue;
    }

    const cleaned = line.replace(/^[・①②③④⑤⑥⑦⑧]\s*/, '');
    const colonIdx = cleaned.indexOf('：');
    if (colonIdx > 0 && colonIdx <= 28) {
      const label = cleaned.slice(0, colonIdx).trim();
      const rest = cleaned.slice(colonIdx + 1).trim();
      const inferredStage =
        /納付税額|県民税|市民税|特徴|配当割|株式等譲渡所得割|調整控除|住宅|寄附|配当控除|普通徴収|所得割額/.test(label)
          ? 'Ⅴ 納付税額'
          : /課税総所得|課税退職|課税山林|課税所得/.test(label)
          ? 'Ⅳ 課税総所得金額'
          : /控除（|基礎控除|扶養|配偶者|障害|寡婦|ひとり親|医療費|雑損|生命|地震|社会保険/.test(label) &&
            !/退職所得控除|給与所得控除|特別控除|配当割額控除|株式等譲渡/.test(label)
          ? 'Ⅲ 所得控除'
          : /課税標準|総所得|合計所得|損益通算|非課税/.test(label)
          ? 'Ⅱ 課税標準'
          : currentStage;

      steps.push({
        stage: inferredStage,
        label,
        formula: rest,
      });
    } else {
      steps.push({
        stage: currentStage,
        label: `手順 ${steps.length + 1}`,
        formula: cleaned,
      });
    }
  }

  return steps;
}

export const LEGACY_DECK_MIGRATION_MAP: Record<string, string> = {
  '住民税::1-1納税義務者': '住民税::理論暗記::1-1納税義務者',
  '住民税::1-2非課税': '住民税::理論暗記::1-2非課税',
  '住民税::3-5税額控除': '住民税::理論暗記::3-5税額控除',
  '酒税法::定義と分類': '酒税法::理論暗記::定義と分類',
  '酒税法::未納税移出': '酒税法::理論暗記::未納税移出',
};

export interface ParsedDeckPath {
  major: string;
  medium: string;
  minor: string;
  parts: string[];
  normalized: string;
}

const parsedDeckPathCache = new Map<string, ParsedDeckPath>();
const EMPTY_DECK_PATH: ParsedDeckPath = {
  major: '未分類',
  medium: '一般',
  minor: '基本',
  parts: ['未分類', '一般', '基本'],
  normalized: '未分類::一般::基本',
};

export function parseDeckPath(deckName: string): ParsedDeckPath {
  const raw = String(deckName || '');
  if (!raw) return EMPTY_DECK_PATH;
  const cached = parsedDeckPathCache.get(raw);
  if (cached) return cached;

  const parts = raw
    .split('::')
    .map((s) => s.trim())
    .filter(Boolean);

  const result: ParsedDeckPath =
    parts.length === 0
      ? EMPTY_DECK_PATH
      : {
          major: parts[0] || '未分類',
          medium: parts[1] || '',
          minor: parts.slice(2).join('::'),
          parts,
          normalized: parts.join('::'),
        };

  if (parsedDeckPathCache.size >= 512) {
    parsedDeckPathCache.clear();
  }
  parsedDeckPathCache.set(raw, result);
  return result;
}

export function buildDeckPath(major: string, medium?: string, minor?: string): string {
  const clean = [major, medium, minor]
    .map((s) => (s || '').trim().replace(/::/g, '／'))
    .filter(Boolean);
  return clean.length > 0 ? clean.join('::') : '未分類';
}

export function migrateLegacyDeckName(deckName: string, deckMovedAt?: number): string {
  if (deckMovedAt && deckMovedAt > 0) return parseDeckPath(deckName).normalized;
  const trimmed = String(deckName || '').trim();
  if (LEGACY_DECK_MIGRATION_MAP[trimmed]) {
    return LEGACY_DECK_MIGRATION_MAP[trimmed];
  }
  return parseDeckPath(trimmed).normalized;
}

export interface DeckTreeNode {
  fullPath: string;
  name: string;
  level: 1 | 2 | 3;
  parentPath: string | null;
  totalCount: number;
  dueCount: number;
  waitingCount: number;
  newCount: number;
  children: DeckTreeNode[];
}

export function isCardDueToday(
  card: AnkiCard,
  todayStr: string = getJSTDateString(),
  nowMs: number = Date.now()
): boolean {
  if (card.isDeleted) return false;
  if (card.fsrs && card.fsrs.model === 'FSRS-7') {
    if (card.fsrs.state === 0) return true; // New
    const dueJst = card.fsrs.dueJstDate || getJSTDateString(new Date(card.fsrs.dueIso));
    if (dueJst < todayStr) return true;
    if (dueJst > todayStr) return false;
    // dueJst === todayStr: if in Learning/Relearning intraday wait (e.g. 6m / 10m later), only count as due once dueMs <= nowMs
    if (card.fsrs.state === 1 || card.fsrs.state === 3) {
      const dueMs =
        typeof card.dueAt === 'number' && card.dueAt > 0
          ? card.dueAt
          : card.fsrs.dueIso
          ? Date.parse(card.fsrs.dueIso)
          : 0;
      if (Number.isFinite(dueMs) && dueMs > nowMs) return false;
    }
    return true;
  }
  if (!card.lastReviewedDate) return true;
  if (!card.nextReviewDate) return true;
  if (card.relearning || (typeof card.learningStep === 'number' && card.learningStep < 2)) {
    if (card.nextReviewDate === todayStr && typeof card.dueAt === 'number' && card.dueAt > nowMs) {
      return false;
    }
    return card.nextReviewDate <= todayStr;
  }
  return card.nextReviewDate <= todayStr;
}

export function isCardLearningWaiting(
  card: AnkiCard,
  todayStr: string = getJSTDateString(),
  nowMs: number = Date.now()
): boolean {
  if (card.isDeleted) return false;
  if (card.fsrs && card.fsrs.model === 'FSRS-7') {
    if (card.fsrs.state !== 1 && card.fsrs.state !== 3) return false;
    const dueJst = card.fsrs.dueJstDate || getJSTDateString(new Date(card.fsrs.dueIso));
    if (dueJst !== todayStr) return false;
    const dueMs =
      typeof card.dueAt === 'number' && card.dueAt > 0
        ? card.dueAt
        : card.fsrs.dueIso
        ? Date.parse(card.fsrs.dueIso)
        : 0;
    return Number.isFinite(dueMs) && dueMs > nowMs;
  }
  return (
    (Boolean(card.relearning) || (typeof card.learningStep === 'number' && card.learningStep < 2)) &&
    card.nextReviewDate === todayStr &&
    typeof card.dueAt === 'number' &&
    card.dueAt > nowMs
  );
}

export function isCardNew(card: AnkiCard): boolean {
  if (card.isDeleted) return false;
  if (card.fsrs && card.fsrs.model === 'FSRS-7') {
    return card.fsrs.state === 0;
  }
  return (
    !card.lastReviewedDate &&
    (card.repetitions || 0) === 0 &&
    !card.learningStep &&
    !card.relearning
  );
}

export function resolveCardLearningStage(card: AnkiCard): {
  inLearning: boolean;
  relearning: boolean;
  learningStep: number;
} {
  if (card.fsrs && card.fsrs.model === 'FSRS-7') {
    if (card.fsrs.state === 0) return { inLearning: true, relearning: false, learningStep: 0 };
    if (card.fsrs.state === 1) return { inLearning: true, relearning: false, learningStep: Math.max(0, card.fsrs.learningStep || 0) };
    if (card.fsrs.state === 3) return { inLearning: true, relearning: true, learningStep: Math.max(0, card.fsrs.learningStep || 0) };
    return { inLearning: false, relearning: false, learningStep: 2 };
  }

  const reps = Math.max(0, Number(card.repetitions) || 0);
  const interval = Math.max(0, Number(card.intervalDays) || 0);
  const relearning = Boolean(card.relearning);

  if (relearning) {
    return { inLearning: true, relearning: true, learningStep: 1 };
  }

  if (typeof card.learningStep === 'number') {
    if (card.learningStep < 2) {
      return { inLearning: true, relearning: false, learningStep: Math.max(0, card.learningStep) };
    }
    return { inLearning: false, relearning: false, learningStep: 2 };
  }

  if (!card.lastReviewedDate && reps === 0) {
    return { inLearning: true, relearning: false, learningStep: 0 };
  }
  if (interval <= 0) {
    return { inLearning: true, relearning: false, learningStep: 1 };
  }
  return { inLearning: false, relearning: false, learningStep: 2 };
}

export function getAnkiStageBadge(card: AnkiCard): {
  label: string;
  toneClass: string;
} {
  if (card.fsrs && card.fsrs.model === 'FSRS-7') {
    if (card.fsrs.state === 0) {
      return { label: 'New (未学習)', toneClass: 'bg-cyan-950 text-cyan-300 border-cyan-700/60' };
    }
    if (card.fsrs.state === 3) {
      return { label: 'Relearning (再学習)', toneClass: 'bg-rose-950 text-rose-300 border-rose-700/60' };
    }
    if (card.fsrs.state === 1) {
      return { label: 'Learning (学習中)', toneClass: 'bg-amber-950 text-amber-300 border-amber-700/60' };
    }
    const interval = Math.max(1, Math.round(card.fsrs.scheduledDays || card.intervalDays || 1));
    return {
      label: `Review ${card.fsrs.reps}回 (${interval}日)`,
      toneClass: 'bg-emerald-950 text-emerald-300 border-emerald-700/60',
    };
  }

  const { inLearning, relearning, learningStep } = resolveCardLearningStage(card);
  if (relearning) {
    return {
      label: '再学習 (<10分)',
      toneClass: 'bg-rose-950 text-rose-300 border-rose-700/60',
    };
  }
  if (inLearning && learningStep === 0) {
    return {
      label: '1回目 (新規)',
      toneClass: 'bg-cyan-950 text-cyan-300 border-cyan-700/60',
    };
  }
  if (inLearning && learningStep === 1) {
    return {
      label: '2回目 (10分後)',
      toneClass: 'bg-amber-950 text-amber-300 border-amber-700/60',
    };
  }
  const interval = Math.max(1, Number(card.intervalDays) || 1);
  if (interval === 1) {
    return {
      label: '3回目 (翌日)',
      toneClass: 'bg-emerald-950 text-emerald-300 border-emerald-700/60',
    };
  }
  if (interval <= 3) {
    return {
      label: `4回目 (${interval}日後)`,
      toneClass: 'bg-indigo-950 text-indigo-300 border-indigo-700/60',
    };
  }
  return {
    label: `復習${Math.max(1, card.repetitions || 1)}回 (${interval}日)`,
    toneClass: 'bg-slate-900 text-slate-300 border-slate-700',
  };
}

export function buildDeckTree(
  cards: AnkiCard[],
  customDecks: string[] = [],
  todayStr: string = getJSTDateString(),
  nowMs: number = Date.now()
): DeckTreeNode[] {
  const activeCards = cards.filter((c) => !c.isDeleted);
  const nodeMap = new Map<string, DeckTreeNode>();

  const ensureNode = (parts: string[], level: 1 | 2 | 3) => {
    const slice = parts.slice(0, level);
    const fullPath = slice.join('::');
    if (!nodeMap.has(fullPath)) {
      const parentPath = level > 1 ? parts.slice(0, level - 1).join('::') : null;
      nodeMap.set(fullPath, {
        fullPath,
        name: slice[level - 1],
        level,
        parentPath,
        totalCount: 0,
        dueCount: 0,
        waitingCount: 0,
        newCount: 0,
        children: [],
      });
    }
    return nodeMap.get(fullPath)!;
  };

  const ensurePartsNodes = (parts: string[]) => {
    const n1 = parts.length >= 1 ? ensureNode(parts, 1) : null;
    const n2 = parts.length >= 2 ? ensureNode(parts, 2) : null;
    const n3 =
      parts.length >= 3
        ? ensureNode([parts[0], parts[1], parts.slice(2).join('::')], 3)
        : null;
    return [n1, n2, n3];
  };

  customDecks.forEach((d) => {
    if (d && d.trim()) {
      ensurePartsNodes(parseDeckPath(d).parts);
    }
  });

  activeCards.forEach((card) => {
    const { parts } = parseDeckPath(card.deckName);
    const [n1, n2, n3] = ensurePartsNodes(parts);
    const due = isCardDueToday(card, todayStr, nowMs);
    const waiting = !due && isCardLearningWaiting(card, todayStr, nowMs);
    const isNewCard = isCardNew(card);

    if (n1) {
      n1.totalCount += 1;
      if (due) n1.dueCount += 1;
      if (waiting) n1.waitingCount += 1;
      if (isNewCard) n1.newCount += 1;
    }
    if (n2) {
      n2.totalCount += 1;
      if (due) n2.dueCount += 1;
      if (waiting) n2.waitingCount += 1;
      if (isNewCard) n2.newCount += 1;
    }
    if (n3) {
      n3.totalCount += 1;
      if (due) n3.dueCount += 1;
      if (waiting) n3.waitingCount += 1;
      if (isNewCard) n3.newCount += 1;
    }
  });

  const roots: DeckTreeNode[] = [];
  nodeMap.forEach((node) => {
    if (node.parentPath && nodeMap.has(node.parentPath)) {
      nodeMap.get(node.parentPath)!.children.push(node);
    } else if (node.level === 1) {
      roots.push(node);
    }
  });

  const sortPriority = ['住民税', '酒税法', '簿記論', '財務諸表論'];
  const sortNodes = (list: DeckTreeNode[]) => {
    list.sort((a, b) => {
      const idxA = sortPriority.indexOf(a.name);
      const idxB = sortPriority.indexOf(b.name);
      if (idxA !== -1 || idxB !== -1) {
        if (idxA === -1) return 1;
        if (idxB === -1) return -1;
        return idxA - idxB;
      }
      return JA_COLLATOR.compare(a.name, b.name);
    });
    list.forEach((n) => sortNodes(n.children));
  };

  sortNodes(roots);
  return roots;
}

export function cardMatchesDeckPrefix(cardDeckName: string, selectedPrefix: string): boolean {
  if (!selectedPrefix || selectedPrefix === 'all') return true;
  if (cardDeckName === selectedPrefix || cardDeckName.startsWith(`${selectedPrefix}::`)) {
    return true;
  }
  const normCard = parseDeckPath(cardDeckName).normalized;
  const normSel = parseDeckPath(selectedPrefix).normalized;
  return normCard === normSel || normCard.startsWith(`${normSel}::`);
}

export function collectAllDeckPaths(cards: AnkiCard[], customDecks: string[] = []): string[] {
  const set = new Set<string>();
  customDecks.forEach((d) => {
    if (d && d.trim()) set.add(parseDeckPath(d).normalized);
  });
  cards
    .filter((c) => !c.isDeleted)
    .forEach((c) => {
      if (c.deckName) set.add(parseDeckPath(c.deckName).normalized);
    });
  return Array.from(set).sort((a, b) => JA_COLLATOR.compare(a, b));
}

export interface Sm2Outcome {
  intervalDays: number;
  dueInMinutes?: number;
  isGraduated: boolean;
  learningStep: number;
  relearning: boolean;
  repetitions: number;
  easeFactor: number;
  lapses: number;
  dueAt: number;
  nextReviewDate: string;
}

/**
 * Standard Anki / FSRS Learning + Review Schedule:
 * - 1回目（新規カード）   : もう一度=<1分 | 難しい=<6分  | 正解=<10分 | 簡単=4日
 * - 2回目（10分後）       : もう一度=<1分 | 難しい=<10分 | 正解=1日   | 簡単=4日
 * - 3回目（翌日, 1日後）  : もう一度=<10分| 難しい=2日   | 正解=3日   | 簡単=4日
 * - 4回目（3日後）        : もう一度=<10分| 難しい=5日   | 正解=8日   | 簡単=11日
 * - 5回目以降（4日+）     : もう一度=<10分| FSRS/SM-2漸増
 */
export function computeSm2Outcome(
  card: AnkiCard,
  rating: AnkiRating,
  todayStr: string = getJSTDateString(),
  nowMs: number = Date.now()
): Sm2Outcome {
  const currentReps = Math.max(0, Number(card.repetitions) || 0);
  const currentInterval = Math.max(1, Number(card.intervalDays) || 1);
  const currentEase = Math.max(1.3, Number(card.easeFactor) || 2.5);
  const currentLapses = Math.max(0, Number(card.lapses) || 0);
  const stage = resolveCardLearningStage(card);

  // Case 1: 1回目（新規カード）
  if (!stage.relearning && stage.inLearning && stage.learningStep === 0) {
    if (rating === 'again') {
      return {
        intervalDays: 0,
        dueInMinutes: 1,
        isGraduated: false,
        learningStep: 0,
        relearning: false,
        repetitions: 0,
        easeFactor: currentEase,
        lapses: currentLapses,
        dueAt: nowMs + 60_000,
        nextReviewDate: todayStr,
      };
    }
    if (rating === 'hard') {
      return {
        intervalDays: 0,
        dueInMinutes: 6,
        isGraduated: false,
        learningStep: 0,
        relearning: false,
        repetitions: 0,
        easeFactor: currentEase,
        lapses: currentLapses,
        dueAt: nowMs + 6 * 60_000,
        nextReviewDate: todayStr,
      };
    }
    if (rating === 'good') {
      return {
        intervalDays: 0,
        dueInMinutes: 10,
        isGraduated: false,
        learningStep: 1,
        relearning: false,
        repetitions: 0,
        easeFactor: currentEase,
        lapses: currentLapses,
        dueAt: nowMs + 10 * 60_000,
        nextReviewDate: todayStr,
      };
    }
    // easy -> 4日
    return {
      intervalDays: 4,
      isGraduated: true,
      learningStep: 2,
      relearning: false,
      repetitions: 1,
      easeFactor: Math.min(3.5, Number((currentEase + 0.15).toFixed(2))),
      lapses: currentLapses,
      dueAt: 0,
      nextReviewDate: addDaysJST(todayStr, 4),
    };
  }

  // Case 2: 2回目（10分後）
  if (!stage.relearning && stage.inLearning && stage.learningStep === 1) {
    if (rating === 'again') {
      return {
        intervalDays: 0,
        dueInMinutes: 1,
        isGraduated: false,
        learningStep: 0,
        relearning: false,
        repetitions: 0,
        easeFactor: currentEase,
        lapses: currentLapses,
        dueAt: nowMs + 60_000,
        nextReviewDate: todayStr,
      };
    }
    if (rating === 'hard') {
      return {
        intervalDays: 0,
        dueInMinutes: 10,
        isGraduated: false,
        learningStep: 1,
        relearning: false,
        repetitions: 0,
        easeFactor: currentEase,
        lapses: currentLapses,
        dueAt: nowMs + 10 * 60_000,
        nextReviewDate: todayStr,
      };
    }
    if (rating === 'good') {
      return {
        intervalDays: 1,
        isGraduated: true,
        learningStep: 2,
        relearning: false,
        repetitions: 1,
        easeFactor: currentEase,
        lapses: currentLapses,
        dueAt: 0,
        nextReviewDate: addDaysJST(todayStr, 1),
      };
    }
    // easy -> 4日
    return {
      intervalDays: 4,
      isGraduated: true,
      learningStep: 2,
      relearning: false,
      repetitions: 1,
      easeFactor: Math.min(3.5, Number((currentEase + 0.15).toFixed(2))),
      lapses: currentLapses,
      dueAt: 0,
      nextReviewDate: addDaysJST(todayStr, 4),
    };
  }

  // Case 3: 再学習中（忘却カードが<10分で戻ってきた状態）
  if (stage.relearning) {
    if (rating === 'again') {
      return {
        intervalDays: 0,
        dueInMinutes: 1,
        isGraduated: false,
        learningStep: 0,
        relearning: true,
        repetitions: 0,
        easeFactor: currentEase,
        lapses: currentLapses,
        dueAt: nowMs + 60_000,
        nextReviewDate: todayStr,
      };
    }
    if (rating === 'hard') {
      return {
        intervalDays: 0,
        dueInMinutes: 10,
        isGraduated: false,
        learningStep: 1,
        relearning: true,
        repetitions: 0,
        easeFactor: currentEase,
        lapses: currentLapses,
        dueAt: nowMs + 10 * 60_000,
        nextReviewDate: todayStr,
      };
    }
    if (rating === 'good') {
      return {
        intervalDays: 1,
        isGraduated: true,
        learningStep: 2,
        relearning: false,
        repetitions: 1,
        easeFactor: currentEase,
        lapses: currentLapses,
        dueAt: 0,
        nextReviewDate: addDaysJST(todayStr, 1),
      };
    }
    return {
      intervalDays: 4,
      isGraduated: true,
      learningStep: 2,
      relearning: false,
      repetitions: 1,
      easeFactor: Math.min(3.5, Number((currentEase + 0.1).toFixed(2))),
      lapses: currentLapses,
      dueAt: 0,
      nextReviewDate: addDaysJST(todayStr, 4),
    };
  }

  // Case 4+: 復習カード（3回目 翌日以降）
  if (rating === 'again') {
    return {
      intervalDays: 0,
      dueInMinutes: 10,
      isGraduated: false,
      learningStep: 1,
      relearning: true,
      repetitions: 0,
      easeFactor: Math.max(1.3, Number((currentEase - 0.2).toFixed(2))),
      lapses: currentLapses + 1,
      dueAt: nowMs + 10 * 60_000,
      nextReviewDate: todayStr,
    };
  }

  let nextInterval = 1;
  let nextEase = currentEase;

  if (currentInterval <= 1) {
    // 3回目（翌日）: 難しい=2日 / 正解=3日 / 簡単=4日
    if (rating === 'hard') {
      nextInterval = 2;
      nextEase = Math.max(1.3, Number((currentEase - 0.15).toFixed(2)));
    } else if (rating === 'good') {
      nextInterval = 3;
    } else {
      nextInterval = 4;
      nextEase = Math.min(3.5, Number((currentEase + 0.15).toFixed(2)));
    }
  } else if (currentInterval === 2) {
    // 3回目で難しい(2日)後の4回目: 難しい=3日 / 正解=5日 / 簡単=7日
    if (rating === 'hard') {
      nextInterval = 3;
      nextEase = Math.max(1.3, Number((currentEase - 0.15).toFixed(2)));
    } else if (rating === 'good') {
      nextInterval = 5;
    } else {
      nextInterval = 7;
      nextEase = Math.min(3.5, Number((currentEase + 0.15).toFixed(2)));
    }
  } else if (currentInterval === 3) {
    // 4回目（3日後）: 難しい=5日 / 正解=8日 / 簡単=11日
    if (rating === 'hard') {
      nextInterval = 5;
      nextEase = Math.max(1.3, Number((currentEase - 0.15).toFixed(2)));
    } else if (rating === 'good') {
      nextInterval = 8;
    } else {
      nextInterval = 11;
      nextEase = Math.min(3.5, Number((currentEase + 0.15).toFixed(2)));
    }
  } else {
    // 5回目以降（4日以上）
    if (rating === 'hard') {
      nextInterval = Math.max(currentInterval + 1, Math.round(currentInterval * 1.35));
      nextEase = Math.max(1.3, Number((currentEase - 0.15).toFixed(2)));
    } else if (rating === 'good') {
      nextInterval = Math.max(currentInterval + 2, Math.round(currentInterval * currentEase));
    } else {
      nextInterval = Math.max(currentInterval + 3, Math.round(currentInterval * currentEase * 1.3));
      nextEase = Math.min(3.5, Number((currentEase + 0.15).toFixed(2)));
    }
  }

  return {
    intervalDays: nextInterval,
    isGraduated: true,
    learningStep: 2,
    relearning: false,
    repetitions: Math.max(1, currentReps + 1),
    easeFactor: nextEase,
    lapses: currentLapses,
    dueAt: 0,
    nextReviewDate: addDaysJST(todayStr, nextInterval),
  };
}

export function applySm2Rating(
  card: AnkiCard,
  rating: AnkiRating,
  todayStr: string = getJSTDateString(),
  nowMs: number = Date.now()
): AnkiCard {
  const outcome = computeSm2Outcome(card, rating, todayStr, nowMs);
  return {
    ...card,
    intervalDays: outcome.intervalDays,
    repetitions: outcome.repetitions,
    easeFactor: outcome.easeFactor,
    lapses: outcome.lapses,
    learningStep: outcome.learningStep,
    relearning: outcome.relearning,
    dueAt: outcome.dueAt,
    nextReviewDate: outcome.nextReviewDate,
    lastReviewedDate: todayStr,
    updatedAt: nowMs,
  };
}

export function previewSm2Intervals(
  card: AnkiCard,
  todayStr: string = getJSTDateString()
): Record<AnkiRating, string> {
  const ratings: AnkiRating[] = ['again', 'hard', 'good', 'easy'];
  const result = {} as Record<AnkiRating, string>;
  ratings.forEach((r) => {
    const outcome = computeSm2Outcome(card, r, todayStr);
    if (outcome.dueInMinutes !== undefined) {
      result[r] = `< ${outcome.dueInMinutes}分`;
    } else if (outcome.intervalDays >= 30) {
      const months = Math.round((outcome.intervalDays / 30) * 10) / 10;
      result[r] = `${outcome.intervalDays}日 (約${months}ヶ月)`;
    } else {
      result[r] = `${outcome.intervalDays}日`;
    }
  });
  return result;
}

export function sortQueueCards(cards: AnkiCard[], todayStr: string = getJSTDateString()): AnkiCard[] {
  if (cards.length <= 1) return [...cards];
  const meta = cards.map((card) => {
    const stage = resolveCardLearningStage(card);
    const isNew = isCardNew(card) ? 1 : 0;
    const isOverdue = card.lastReviewedDate && !stage.inLearning && card.nextReviewDate < todayStr ? 0 : 1;
    return {
      card,
      inLearning: stage.inLearning,
      isNew,
      isOverdue,
      dueAt: card.dueAt || 0,
      nextReviewDate: card.nextReviewDate || '',
      lapses: card.lapses || 0,
      id: card.id || '',
    };
  });

  meta.sort((a, b) => {
    if (a.isOverdue !== b.isOverdue) return a.isOverdue - b.isOverdue;
    if (a.isNew !== b.isNew) return a.isNew - b.isNew;
    if (a.inLearning && b.inLearning && a.dueAt !== b.dueAt) {
      return a.dueAt - b.dueAt;
    }
    if (a.nextReviewDate !== b.nextReviewDate) {
      return a.nextReviewDate < b.nextReviewDate ? -1 : 1;
    }
    const lapseDiff = b.lapses - a.lapses;
    if (lapseDiff !== 0) return lapseDiff;
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });

  return meta.map((m) => m.card);
}

export function inferSubjectFromDeckPath(deckName: string): AnkiCard['subjectId'] {
  const major = parseDeckPath(deckName).major;
  if (major.includes('酒税')) return 'liquor';
  if (major.includes('簿記')) return 'bookkeeping';
  if (major.includes('財') || major.includes('財表')) return 'financial';
  return 'resident';
}

export function replaceDeckPrefixInPath(fullPath: string, oldPrefix: string, newPrefix: string): string | null {
  const normFull = parseDeckPath(fullPath).normalized;
  const normOld = parseDeckPath(oldPrefix).normalized;
  const normNew = parseDeckPath(newPrefix).normalized;

  if (normFull === normOld) return normNew;
  if (normFull.startsWith(`${normOld}::`)) {
    const suffix = normFull.slice(normOld.length + 2);
    return normNew ? `${normNew}::${suffix}` : suffix;
  }
  return null;
}

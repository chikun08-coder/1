import {
  CalculationItem,
  MistakeLinkedTarget,
  SubjectId,
  TheoryItem,
} from '../types';
import { MUSCLE_CHEAT_TOPICS } from '../data/residentCalcCheatSheet';
import { SUBJECT_NAMES } from './analytics';

export function dedupeMistakeLinkedTargets(targets: MistakeLinkedTarget[]): MistakeLinkedTarget[] {
  const seen = new Set<string>();
  const out: MistakeLinkedTarget[] = [];
  targets.forEach((t) => {
    if (!t || !t.id || !t.kind) return;
    const key = `${t.kind}:${t.id}`;
    if (!seen.has(key)) {
      seen.add(key);
      out.push(t);
    }
  });
  return out;
}

const CHEAT_KEYWORD_HINTS: Array<{ keywordsLower: string[]; topicIds: string[] }> = [
  {
    keywordsLower: ['利子', '特定公社債', '配当', '配当控除', '配当割', '事業', '家内', '青色', '白色', '専従'],
    topicIds: ['topic-step1-interest-div-biz'],
  },
  {
    keywordsLower: ['給与', '所得金額調整', '69万', '190万', '特別徴収'],
    topicIds: ['topic-step1-salary', 'topic-step2-income-adjustment'],
  },
  {
    keywordsLower: ['年金', '公的年金', '雑所得', '速算表', '65歳'],
    topicIds: ['topic-step1-pension-misc'],
  },
  {
    keywordsLower: ['譲渡', '株式', '株式など', '非上場', '上場', '山林', '概算', '租特法30', '一時所得', '50万', '1/2'],
    topicIds: ['topic-step1-transfer-forest-temp', 'topic-step2-loss-offset'],
  },
  {
    keywordsLower: ['退職', '勤続', '障害退職', '特定役員', '短期退職'],
    topicIds: ['topic-step1-retirement'],
  },
  {
    keywordsLower: ['損益通算', '純損失', '繰越', '通算'],
    topicIds: ['topic-step2-loss-offset'],
  },
  {
    keywordsLower: ['非課税', '均等割', '35万', '135万', '生活保護', '障がい', '障害', '未成年', '寡婦', 'ひとり親'],
    topicIds: ['topic-step2-tax-exemption'],
  },
  {
    keywordsLower: ['医療費', '人間ドック', '雑損', '社会保険', '小規模', '寄附', 'ふるさと', '物控除', '物的控除'],
    topicIds: ['topic-step3-physical-general'],
  },
  {
    keywordsLower: ['生命保険', '地震保険', '介護医療', '個人年金'],
    topicIds: ['topic-step3-insurance-table'],
  },
  {
    keywordsLower: ['扶養', '特定親族', 'ひとり親', '寡婦', '勤労学生', '障害者控除', '人的控除', '62万', '123万', '188万'],
    topicIds: ['topic-step3-personal-r9'],
  },
  {
    keywordsLower: ['配偶者', '配偶者特別控除', '配偶者控除', '160万'],
    topicIds: ['topic-step3-spouse-tokutei'],
  },
  {
    keywordsLower: ['基礎控除', '43万', '58万'],
    topicIds: ['topic-step3-basic'],
  },
  {
    keywordsLower: ['調整控除', '住宅', '住宅ローン', '配当控除', '配当割額', '譲渡所得割額', '税額控除', '寄附金税額', '端数', '百円未満', '千円未満', '納付税額', '充当', '還付'],
    topicIds: ['topic-step4-order-rounding'],
  },
  {
    keywordsLower: ['税率', '分離', '総合', '課総', '課税標準', '均等割', '10%', '5%', '4%', '6%', '15%', '30%'],
    topicIds: ['topic-step5-rates'],
  },
];

const PRECOMPUTED_CHEAT_TOPICS = MUSCLE_CHEAT_TOPICS.map((topic) => ({
  topic,
  titleLower: topic.title.toLowerCase(),
  keywordsLower: topic.linkage.keywords.map((kw) => kw.toLowerCase()).filter(Boolean),
  calcIdSet: new Set(topic.linkage.calcIds),
  target: {
    kind: 'cheat_sheet' as const,
    id: topic.id,
    label: topic.title,
    subLabel: `直前暗記 ${topic.stageLabel}`,
  },
}));

const CHEAT_TOPIC_BY_ID = new Map(PRECOMPUTED_CHEAT_TOPICS.map((item) => [item.topic.id, item]));

const THEORY_INDEX_CACHE = new WeakMap<
  TheoryItem,
  {
    titleLower: string;
    numLower: string;
    tokensLower: string[];
    target: MistakeLinkedTarget;
  }
>();

const CALC_INDEX_CACHE = new WeakMap<
  CalculationItem,
  {
    titleLower: string;
    tokensLower: string[];
    target: MistakeLinkedTarget;
  }
>();

const STOP_TOKENS = new Set(['住民税', '所得', '控除', '規定']);

function getTheoryIndex(t: TheoryItem) {
  let cached = THEORY_INDEX_CACHE.get(t);
  if (cached) return cached;

  const rawTokens = [
    ...t.title.split(/[・\s（）()／/、,]+/),
    ...(t.lv3KeyRequirements || []).slice(0, 4),
  ];
  const seen = new Set<string>();
  const tokensLower: string[] = [];
  for (let i = 0; i < rawTokens.length; i++) {
    const tok = rawTokens[i];
    if (!tok || tok.length < 2 || STOP_TOKENS.has(tok)) continue;
    const low = tok.toLowerCase();
    if (!seen.has(low)) {
      seen.add(low);
      tokensLower.push(low);
    }
  }

  cached = {
    titleLower: t.title.toLowerCase(),
    numLower: t.theoryNumber.toLowerCase(),
    tokensLower,
    target: {
      kind: 'theory',
      id: t.id,
      label: `${t.theoryNumber} ${t.title}`,
      subLabel: `理論 · ${SUBJECT_NAMES[t.subjectId]}`,
    },
  };
  THEORY_INDEX_CACHE.set(t, cached);
  return cached;
}

function getCalcIndex(c: CalculationItem) {
  let cached = CALC_INDEX_CACHE.get(c);
  if (cached) return cached;

  const tokensLower = c.title
    .split(/[・\s（）()／/【】「」]+/)
    .filter((tok) => tok && tok.length >= 2)
    .map((tok) => tok.toLowerCase());

  cached = {
    titleLower: c.title.toLowerCase(),
    tokensLower,
    target: {
      kind: 'calc',
      id: c.id,
      label: c.title,
      subLabel: `計算 · ${c.category}`,
    },
  };
  CALC_INDEX_CACHE.set(c, cached);
  return cached;
}

export function suggestRelatedTargetsForMistake(params: {
  text: string;
  subjectId?: SubjectId;
  sourceId?: string;
  theories?: TheoryItem[];
  calculations?: CalculationItem[];
  maxPerKind?: number;
}): MistakeLinkedTarget[] {
  const {
    text,
    subjectId,
    sourceId,
    theories = [],
    calculations = [],
    maxPerKind = 3,
  } = params;

  const haystack = text.toLowerCase();
  if (!haystack.trim() && !sourceId) return [];

  const results: MistakeLinkedTarget[] = [];

  // 1. Cheat Sheet Topics (Resident tax calculation cheat sheet)
  const cheatScores = new Map<string, number>();
  for (let i = 0; i < PRECOMPUTED_CHEAT_TOPICS.length; i++) {
    const entry = PRECOMPUTED_CHEAT_TOPICS[i];
    let score = 0;
    if (sourceId && entry.calcIdSet.has(sourceId)) {
      score += 3;
    }
    for (let j = 0; j < entry.keywordsLower.length; j++) {
      if (haystack.includes(entry.keywordsLower[j])) {
        score += 4;
      }
    }
    if (haystack.includes(entry.titleLower)) {
      score += 6;
    }
    if (score > 0) cheatScores.set(entry.topic.id, score);
  }

  for (let i = 0; i < CHEAT_KEYWORD_HINTS.length; i++) {
    const hint = CHEAT_KEYWORD_HINTS[i];
    let hits = 0;
    for (let j = 0; j < hint.keywordsLower.length; j++) {
      if (haystack.includes(hint.keywordsLower[j])) hits++;
    }
    if (hits > 0) {
      for (let k = 0; k < hint.topicIds.length; k++) {
        const tid = hint.topicIds[k];
        cheatScores.set(tid, (cheatScores.get(tid) || 0) + hits * 5);
      }
    }
  }

  Array.from(cheatScores.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, maxPerKind)
    .forEach(([id]) => {
      const found = CHEAT_TOPIC_BY_ID.get(id);
      if (found) results.push(found.target);
    });

  if (haystack.includes('退職') || haystack.includes('勤続')) {
    results.push({
      kind: 'retirement_studio',
      id: 'retirement_muscle',
      label: '退職所得 完全攻略Muscle+',
      subLabel: '退職所得専用スタジオ',
    });
  }

  // 2. Theory Cards (pre-indexed WeakMap)
  const theoryMatches: Array<{ target: MistakeLinkedTarget; score: number; order: number }> = [];
  for (let i = 0; i < theories.length; i++) {
    const t = theories[i];
    if (subjectId && t.subjectId !== subjectId) continue;
    const idx = getTheoryIndex(t);
    let score = 0;
    if (idx.numLower.length >= 2 && haystack.includes(idx.numLower)) score += 12;
    if (haystack.includes(idx.titleLower)) score += 10;
    for (let j = 0; j < idx.tokensLower.length; j++) {
      if (haystack.includes(idx.tokensLower[j])) {
        score += 3;
      }
    }
    if (score >= 3) {
      theoryMatches.push({ target: idx.target, score, order: t.priorityOrder });
    }
  }

  theoryMatches
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .slice(0, maxPerKind)
    .forEach((m) => results.push(m.target));

  // 3. Calculation Cards (pre-indexed WeakMap)
  const calcMatches: Array<{ target: MistakeLinkedTarget; score: number }> = [];
  for (let i = 0; i < calculations.length; i++) {
    const c = calculations[i];
    if (subjectId && c.subjectId !== subjectId) continue;
    const idx = getCalcIndex(c);
    let score = 0;
    if (sourceId && c.id === sourceId) score += 10;
    if (haystack.includes(idx.titleLower)) score += 8;
    for (let j = 0; j < idx.tokensLower.length; j++) {
      if (haystack.includes(idx.tokensLower[j])) {
        score += 2;
      }
    }
    if (score >= 4) {
      calcMatches.push({ target: idx.target, score });
    }
  }

  calcMatches
    .sort((a, b) => b.score - a.score)
    .slice(0, maxPerKind)
    .forEach((m) => results.push(m.target));

  return dedupeMistakeLinkedTargets(results);
}

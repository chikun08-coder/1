import React, { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  BookOpen,
  Check,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Clock,
  Download,
  Edit3,
  Eye,
  EyeOff,
  Folder,
  FolderPlus,
  Monitor,
  Plus,
  RotateCcw,
  Search,
  Sliders,
  Sparkles,
  Square,
  Tag,
  Train,
  Trash2,
  X,
  Flame,
  Zap,
} from 'lucide-react';
import {
  AnkiCalcStep,
  AnkiCard,
  AnkiCardType,
  AnkiMistakeLog,
  AnkiRating,
  AnkiReviewLog,
  AnkiStepTone,
  AnkiStudyMode,
  FsrsSettings,
  MistakeCauseId,
  StudySession,
  SubjectId,
  TheoryItem,
} from '../../types';
import { StorageService } from '../../services/storage';
import { getJSTDateString } from '../../utils/date';
import {
  buildDeckPath,
  buildDeckTree,
  cardMatchesDeckPrefix,
  DeckTreeNode,
  getAnkiStageBadge,
  isCardDueToday,
  isCardNew,
  parseDeckPath,
  sortQueueCards,
} from '../../utils/ankiEngine';
import {
  analyzeCardQuality,
  buildFsrsStudyQueue,
  CARD_TYPE_META,
  classifyFsrsCardState,
  computeCardRetrievability,
  computeFsrsDashboardMetrics,
  getCardDueEpochMs,
  getDefaultSubjectFsrsConfig,
  inferCardType,
  previewAnkiCardFsrs,
  rateAnkiCardWithFsrs,
  RATING_GUIDE_ITEMS,
  SUBJECT_LABELS_JA,
} from '../../utils/fsrsEngine';
import {
  MISTAKE_CAUSE_LIST,
  MISTAKE_CAUSE_META,
  normalizeMistakeCause,
} from '../../utils/adventureOs';
import { findCheatSheetMatchForCard } from '../../utils/calcCheatSheetLinkage';
import { CheatSheetTopicModal } from '../calc/CheatSheetTopicModal';
import { FsrsDashboardPanel, FsrsSettingsPanel } from './FsrsControlPanels';
import { CheatSheetAnkiJumpTarget } from '../calc/ResidentCalcCheatSheet';
import { isRetirementAnkiCard } from '../../data/retirementTaxGuide';
import {
  RetirementStepFlowBanner,
  RetirementStepLocationBadge,
} from '../calc/RetirementStepFlowBanner';

interface CustomAnkiStudioProps {
  ankiCards: AnkiCard[];
  theories?: TheoryItem[];
  initialJumpTarget?: (CheatSheetAnkiJumpTarget & { ts: number }) | null;
  onAddAnkiCards: (cards: AnkiCard[]) => void;
  onUpdateAnkiCard: (card: AnkiCard) => void;
  onBatchUpsertAnkiCards: (cards: AnkiCard[]) => void;
  onJumpToCalcCheatSheet?: () => void;
  onJumpToRetirementMuscle?: () => void;
  onRecordStudyTime?: (
    subjectId: SubjectId,
    minutes: number,
    notes: string,
    type?: StudySession['type']
  ) => void;
}

// Dynamic filter options are derived per selected deck from `sourceExam`.

const ERROR_LABELS: Record<MistakeCauseId, { label: string; desc: string }> = MISTAKE_CAUSE_LIST.reduce(
  (acc, item) => {
    acc[item.id] = { label: item.label, desc: item.desc };
    return acc;
  },
  {} as Record<MistakeCauseId, { label: string; desc: string }>
);

const DEFAULT_ANKI_MISTAKE_TAGS = [
  'R9改正ライン（62万/89万/123万）',
  '家内労働者（R9 69万）',
  '非課税判定（35万加算・均等割）',
  '給与・年金・事業所得',
  '配当・譲渡（分離/総合/損益通算）',
  '分離譲渡・特別控除（5,000万限度）',
  '軽減税率（居住用/優良/国等）',
  '人的控除（配偶者/扶養/特定親族）',
  '物的控除（医療費/保険/小規模）',
  '調整控除',
  '配当控除・配当株割控除',
  '住宅借入金等特別税額控除',
  '寄附金税額控除（R8 IT基礎考慮）',
  '端数処理（百円/千円未満）',
  '資料見落とし・転記ミス',
];

const MUSCLE_COACH_MESSAGES = [
  'ナイスレップ！脳の筋肉が確実に肥大しているぞ！',
  'その調子だ！令和9年度改正のトラップを完全に撃破したな！',
  '素晴らしい集中力だ。本試験で1点をもぎ取る計算力がついている！',
  '前回の自分を1秒でも、1点でも超え続けろ！',
];

const FRONT_FONT_SIZE_STORAGE_KEY = 'resident_anki_front_font_level_v1';

const FRONT_FONT_LEVELS: Array<{
  level: 1 | 2 | 3 | 4 | 5;
  label: string;
  textClass: string;
  rowClass: string;
  iconClass: string;
}> = [
  {
    level: 1,
    label: '極小',
    textClass: 'text-[11px] leading-snug font-medium',
    rowClass: 'gap-2 px-2 py-0.5',
    iconClass: 'w-3.5 h-3.5 mt-0.5',
  },
  {
    level: 2,
    label: '小',
    textClass: 'text-xs leading-normal font-medium',
    rowClass: 'gap-2 px-2 py-1',
    iconClass: 'w-3.5 h-3.5 mt-0.5',
  },
  {
    level: 3,
    label: '中',
    textClass: 'text-[13px] sm:text-sm leading-normal font-semibold',
    rowClass: 'gap-2.5 px-2.5 py-1',
    iconClass: 'w-4 h-4 mt-0.5',
  },
  {
    level: 4,
    label: '大',
    textClass: 'text-sm sm:text-[15px] leading-relaxed font-semibold',
    rowClass: 'gap-2.5 px-2.5 py-1.5',
    iconClass: 'w-4 h-4 mt-1',
  },
  {
    level: 5,
    label: '特大',
    textClass: 'text-base sm:text-lg leading-relaxed font-bold',
    rowClass: 'gap-2.5 px-3 py-1.5',
    iconClass: 'w-4 h-4 mt-1',
  },
];

const TAC_STAGE_ORDER = [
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

const TAC_STAGE_STYLES: Record<string, { header: string; border: string; badge: string }> = {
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

const STEP_TONE_STYLES: Record<AnkiStepTone, { box: string; badge: string; label: string }> = {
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

function normalizeTacStageName(rawHeading: string): string {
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

function buildStepsFromCard(card: AnkiCard): AnkiCalcStep[] {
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

interface OrganizeCardItemProps {
  card: AnkiCard;
  isAnswerVisible: boolean;
  subjectFsrsConfig: ReturnType<typeof getDefaultSubjectFsrsConfig>;
  nowTick: number;
  onToggleAnswer: (cardId: string, nextVisible: boolean) => void;
  onPracticeCard: (card: AnkiCard) => void;
  onEditCard: (card: AnkiCard) => void;
}

const OrganizeCardItem = React.memo<OrganizeCardItemProps>(
  ({ card, isAnswerVisible, subjectFsrsConfig, nowTick, onToggleAnswer, onPracticeCard, onEditCard }) => {
    const stageBadge = useMemo(() => getAnkiStageBadge(card), [card]);
    const cType = useMemo(() => CARD_TYPE_META[inferCardType(card)], [card]);
    const retrievability = useMemo(
      () => (card.fsrs ? computeCardRetrievability(card, subjectFsrsConfig, new Date(nowTick)) : null),
      [card, subjectFsrsConfig, nowTick]
    );
    const steps = useMemo(() => (isAnswerVisible ? buildStepsFromCard(card) : []), [isAnswerVisible, card]);

    return (
      <div className="cv-auto rounded-xl bg-[#0B1120] border border-slate-800 p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-semibold text-amber-300">{card.deckName.replace(/::/g, ' › ')}</span>
            <span className={`px-1.5 py-0.5 rounded border text-[10px] font-bold ${stageBadge.toneClass}`}>
              {stageBadge.label}
            </span>
            <span className={`px-1.5 py-0.5 rounded border text-[10px] font-bold ${cType.badgeClass}`}>
              {cType.shortLabel}
            </span>
            {card.sourceExam && <span className="text-cyan-300 font-medium">· {card.sourceExam}</span>}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-mono text-slate-400 mr-1">
              {card.fsrs
                ? `D:${card.fsrs.difficulty.toFixed(1)} S:${card.fsrs.stability.toFixed(1)}d${
                    retrievability !== null ? ` R:${Math.round(retrievability * 100)}%` : ''
                  }`
                : `期日:${card.nextReviewDate || '未設定'}`}
            </span>
            {card.estimatedMinutes && (
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-[10px] font-semibold">
                <Clock className="w-2.5 h-2.5" />
                <span>{card.estimatedMinutes}分</span>
              </span>
            )}
            <button
              type="button"
              onClick={() => onToggleAnswer(card.id, !isAnswerVisible)}
              className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-emerald-300 text-[11px] font-semibold cursor-pointer whitespace-nowrap"
            >
              {isAnswerVisible ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
              <span>{isAnswerVisible ? '回答を隠す' : '回答を見る'}</span>
            </button>
            <button
              type="button"
              onClick={() => onPracticeCard(card)}
              className="px-2 py-1 rounded bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-200 text-[11px] font-semibold cursor-pointer whitespace-nowrap"
            >
              この問題で演習
            </button>
            <button
              type="button"
              onClick={() => onEditCard(card)}
              className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] cursor-pointer whitespace-nowrap"
            >
              編集
            </button>
          </div>
        </div>

        {/* Full Question (Front) */}
        <div className="space-y-1">
          <div className="text-[10px] font-bold tracking-wide text-slate-400">問題</div>
          <div className="text-xs sm:text-[13px] font-medium text-slate-100 whitespace-pre-wrap leading-relaxed bg-slate-950/75 border border-slate-800/80 rounded-lg p-3">
            {card.front}
          </div>
        </div>

        {/* Full Answer (Back + KeyPoint + Steps) */}
        {isAnswerVisible && (
          <div className="space-y-2.5 pt-1">
            <div className="text-[10px] font-bold tracking-wide text-emerald-400">回答・計算過程</div>

            {card.keyPoint && (
              <div className="border-l-2 border-amber-400 pl-3 py-1 bg-amber-950/20 rounded-r-lg text-xs text-amber-200 leading-relaxed">
                <strong className="text-amber-300">重要ポイント：</strong>
                {card.keyPoint}
              </div>
            )}

            {card.back && (
              <div className="border-l-2 border-emerald-500/80 bg-emerald-950/15 rounded-r-lg p-3 text-xs text-emerald-100 whitespace-pre-wrap leading-relaxed font-mono">
                {card.back}
              </div>
            )}

            {steps.length > 0 && (
              <div className="rounded-lg border border-slate-800 bg-slate-950/60 divide-y divide-slate-800/70">
                {steps.map((st, idx) => {
                  const stStyle = TAC_STAGE_STYLES[st.stage] || TAC_STAGE_STYLES['Ⅰ 各種所得の金額'];
                  return (
                    <div key={idx} className="p-2.5 sm:p-3 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`px-1.5 py-0.5 rounded border text-[10px] font-bold ${stStyle.badge}`}>
                            {st.stage}
                          </span>
                          <span className="font-bold text-slate-100">{st.label}</span>
                        </div>
                        {st.amountText && (
                          <span className="font-mono tabular-nums font-extrabold text-amber-300">
                            {st.amountText}
                          </span>
                        )}
                      </div>
                      {st.formula && (
                        <div className="text-[11px] font-mono text-slate-200 whitespace-pre-wrap leading-relaxed pl-1">
                          {st.formula}
                        </div>
                      )}
                      {st.note && (
                        <div className="text-[11px] text-slate-300 leading-relaxed border-l-2 border-cyan-500/40 pl-2.5">
                          {st.note}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {card.commuteBack && card.commuteBack.trim() !== card.back.trim() && (
              <div className="text-[11px] text-slate-400 leading-relaxed pl-1">
                <strong className="text-slate-300">思考要約：</strong>
                {card.commuteBack}
              </div>
            )}
          </div>
        )}
      </div>
    );
  }
);

export const CustomAnkiStudio: React.FC<CustomAnkiStudioProps> = React.memo(({
  ankiCards,
  theories: propTheories,
  initialJumpTarget,
  onAddAnkiCards,
  onUpdateAnkiCard,
  onBatchUpsertAnkiCards,
  onJumpToCalcCheatSheet,
  onJumpToRetirementMuscle,
  onRecordStudyTime,
}) => {
  const [nowTick, setNowTick] = useState<number>(() => Date.now());
  const todayStr = getJSTDateString(new Date(nowTick));

  // Active study & browse controls
  const [workspaceTab, setWorkspaceTab] = useState<'study' | 'organize' | 'stats' | 'settings'>('study');
  const [studyMode, setStudyMode] = useState<AnkiStudyMode>('desk');
  const [queueScope, setQueueScope] = useState<'due' | 'all'>('due');
  const [learnAheadWaiting, setLearnAheadWaiting] = useState<boolean>(false);
  const [selectedDeckPath, setSelectedDeckPath] = useState<string>('住民税::TAC過去問集::第1回 各種所得の金額');
  const [selectedExamFilter, setSelectedExamFilter] = useState<string>('all');
  const [customDecks, setCustomDecks] = useState<string[]>(() => StorageService.getCustomAnkiDecks());
  const [fsrsSettings, setFsrsSettings] = useState<FsrsSettings>(() => StorageService.getFsrsSettings());
  const [reviewLogs, setReviewLogs] = useState<AnkiReviewLog[]>(() => StorageService.getAnkiReviewLogs());
  const [theories, setTheories] = useState<TheoryItem[]>(() =>
    propTheories && propTheories.length > 0 ? propTheories : StorageService.getTheories()
  );
  const [isCheatSheetModalOpen, setIsCheatSheetModalOpen] = useState<boolean>(false);
  const [lastAgainCapture, setLastAgainCapture] = useState<{
    cardId: string;
    logId: string;
    jstDate: string;
    title: string;
    causes: MistakeCauseId[];
    tags: string[];
  } | null>(null);
  const [expandedNodes, setExpandedNodes] = useState<Record<string, boolean>>({
    住民税: true,
    '住民税::TAC過去問集': true,
    '住民税::計算過去問': true,
    '住民税::理論暗記': true,
    酒税法: true,
    '酒税法::本試験過去問': true,
    '酒税法::理論暗記': true,
  });
  const [isMobileDeckOpen, setIsMobileDeckOpen] = useState<boolean>(false);

  // Active flashcard review state
  const [isAnswerShown, setIsAnswerShown] = useState<boolean>(false);
  const [revealedStepCount, setRevealedStepCount] = useState<number>(0);
  const [userNumericInput, setUserNumericInput] = useState<string>('');
  const [checkedFrontLines, setCheckedFrontLines] = useState<Record<string, Record<number, boolean>>>({});
  const [showErrorTagModalForCardId, setShowErrorTagModalForCardId] = useState<string | null>(null);
  const [customMistakeTags, setCustomMistakeTags] = useState<string[]>(() =>
    StorageService.getCustomAnkiMistakeTags()
  );
  const [mistakeLogs, setMistakeLogs] = useState<Record<string, AnkiMistakeLog>>(() =>
    StorageService.getAnkiMistakeLogs()
  );
  const [selectedMistakeTags, setSelectedMistakeTags] = useState<string[]>([]);
  const [newMistakeTagInput, setNewMistakeTagInput] = useState<string>('');
  const [frontFontLevel, setFrontFontLevel] = useState<1 | 2 | 3 | 4 | 5>(() => {
    try {
      const saved = Number(localStorage.getItem(FRONT_FONT_SIZE_STORAGE_KEY));
      if (saved >= 1 && saved <= 5) return saved as 1 | 2 | 3 | 4 | 5;
    } catch {}
    return 2;
  });
  const [coachMsgIndex, setCoachMsgIndex] = useState<number>(0);
  const [sessionReviewedCount, setSessionReviewedCount] = useState<number>(0);
  const [sessionAgainCount, setSessionAgainCount] = useState<number>(0);
  const [allPracticeCursorId, setAllPracticeCursorId] = useState<string | null>(null);
  const [cramSessionCheckedCount, setCramSessionCheckedCount] = useState<number>(0);
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);
  const [loggedSessionSaved, setLoggedSessionSaved] = useState<boolean>(false);

  // Elapsed answer duration & duplicate-click lock
  const cardShownAtRef = useRef<number>(Date.now());
  const isRatingLockRef = useRef<boolean>(false);

  // Organize / Search / Batch selection state
  const [searchQuery, setSearchQuery] = useState<string>('');
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [organizeVisibleCount, setOrganizeVisibleCount] = useState<number>(15);
  const [organizeShowAnswers, setOrganizeShowAnswers] = useState<boolean>(true);
  const [organizeIndividualAnswerOverride, setOrganizeIndividualAnswerOverride] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setOrganizeVisibleCount(15);
  }, [deferredSearchQuery, selectedDeckPath, selectedExamFilter]);

  useEffect(() => {
    if (!initialJumpTarget) return;
    if (initialJumpTarget.deckPath) {
      setSelectedDeckPath(initialJumpTarget.deckPath);
      const segments = initialJumpTarget.deckPath.split('::');
      setExpandedNodes((prev) => {
        const next = { ...prev };
        let cur = '';
        segments.forEach((seg, idx) => {
          cur = idx === 0 ? seg : `${cur}::${seg}`;
          next[cur] = true;
        });
        return next;
      });
    }
    if (initialJumpTarget.sourceExamFilter) {
      setSelectedExamFilter(initialJumpTarget.sourceExamFilter);
    } else {
      setSelectedExamFilter('all');
    }
    if (initialJumpTarget.queueScope) {
      setQueueScope(initialJumpTarget.queueScope);
    }
    if (initialJumpTarget.workspaceTab) {
      setWorkspaceTab(initialJumpTarget.workspaceTab);
    }
    if (typeof initialJumpTarget.searchQuery === 'string') {
      setSearchQuery(initialJumpTarget.searchQuery);
    }
    setIsAnswerShown(false);
    setRevealedStepCount(0);
    setAllPracticeCursorId(null);
    setIsMobileDeckOpen(false);
  }, [initialJumpTarget?.ts]);

  // Modals
  const [isCreateDeckOpen, setIsCreateDeckOpen] = useState<boolean>(false);
  const [newDeckMajor, setNewDeckMajor] = useState<string>('住民税');
  const [newDeckMedium, setNewDeckMedium] = useState<string>('計算過去問');
  const [newDeckMinor, setNewDeckMinor] = useState<string>('');

  const [editingCard, setEditingCard] = useState<AnkiCard | null>(null);
  const [isCardModalOpen, setIsCardModalOpen] = useState<boolean>(false);
  const [cardSubjectId, setCardSubjectId] = useState<SubjectId>('resident');
  const [cardType, setCardType] = useState<AnkiCardType>('general');
  const [cardTheoryId, setCardTheoryId] = useState<string>('');
  const [cardMajor, setCardMajor] = useState<string>('住民税');
  const [cardMedium, setCardMedium] = useState<string>('計算過去問');
  const [cardMinor, setCardMinor] = useState<string>('TAC過去問');
  const [cardSourceExam, setCardSourceExam] = useState<string>('');
  const [cardTag, setCardTag] = useState<string>('');
  const [cardEstimatedMinutes, setCardEstimatedMinutes] = useState<string>('');
  const [cardFront, setCardFront] = useState<string>('');
  const [cardBack, setCardBack] = useState<string>('');
  const [cardCommuteFront, setCardCommuteFront] = useState<string>('');
  const [cardCommuteBack, setCardCommuteBack] = useState<string>('');
  const [cardKeyPoint, setCardKeyPoint] = useState<string>('');

  useEffect(() => {
    const syncCustomDecks = () => {
      setCustomDecks(StorageService.getCustomAnkiDecks());
      setCustomMistakeTags(StorageService.getCustomAnkiMistakeTags());
      setMistakeLogs(StorageService.getAnkiMistakeLogs());
      setFsrsSettings(StorageService.getFsrsSettings());
      setReviewLogs(StorageService.getAnkiReviewLogs());
      setTheories(StorageService.getTheories());
    };
    const syncFsrsSettings = () => setFsrsSettings(StorageService.getFsrsSettings());
    const syncFsrsLogs = () => setReviewLogs(StorageService.getAnkiReviewLogs());
    window.addEventListener('tax_exam_sync_updated', syncCustomDecks);
    window.addEventListener('tax_exam_fsrs_settings_updated', syncFsrsSettings);
    window.addEventListener('tax_exam_fsrs_logs_updated', syncFsrsLogs);
    return () => {
      window.removeEventListener('tax_exam_sync_updated', syncCustomDecks);
      window.removeEventListener('tax_exam_fsrs_settings_updated', syncFsrsSettings);
      window.removeEventListener('tax_exam_fsrs_logs_updated', syncFsrsLogs);
    };
  }, []);

  useEffect(() => {
    if (!feedbackBanner) return;
    const t = setTimeout(() => setFeedbackBanner(null), 4000);
    return () => clearTimeout(t);
  }, [feedbackBanner]);

  const activeCards = useMemo(() => ankiCards.filter((c) => !c.isDeleted), [ankiCards]);

  const staticTheoriesMapRef = useRef<{ sig: string; map: Map<string, TheoryItem> }>({
    sig: '',
    map: new Map(),
  });
  const theoriesById = useMemo(() => {
    let sig = `${theories.length}:`;
    for (let i = 0; i < theories.length; i++) {
      const t = theories[i];
      sig += `${t.id}|${t.priorityRank}|${t.category || ''}|${t.theoryNumber};`;
    }
    if (staticTheoriesMapRef.current.sig === sig) {
      return staticTheoriesMapRef.current.map;
    }
    const map = new Map<string, TheoryItem>();
    theories.forEach((t) => map.set(t.id, t));
    staticTheoriesMapRef.current = { sig, map };
    return map;
  }, [theories]);

  const deckTree = useMemo(
    () => buildDeckTree(activeCards, customDecks, todayStr, nowTick),
    [activeCards, customDecks, todayStr, nowTick]
  );

  const globalStats = useMemo(() => {
    let total = 0;
    let due = 0;
    let brandNew = 0;
    for (let i = 0; i < deckTree.length; i++) {
      total += deckTree[i].totalCount;
      due += deckTree[i].dueCount;
      brandNew += deckTree[i].newCount;
    }
    return { total, due, brandNew };
  }, [deckTree]);

  const globalFsrsQueue = useMemo(() => {
    return buildFsrsStudyQueue({
      cards: activeCards,
      settings: fsrsSettings,
      reviewLogs,
      now: new Date(nowTick),
      theoriesById,
    });
  }, [activeCards, fsrsSettings, reviewLogs, nowTick, theoriesById]);

  const deckScopedCards = useMemo(() => {
    return activeCards.filter((c) => cardMatchesDeckPrefix(c.deckName, selectedDeckPath));
  }, [activeCards, selectedDeckPath]);

  const examFilterMeta = useMemo(() => {
    const seen = new Set<string>();
    const ordered: string[] = [];
    const counts = new Map<string, number>();
    deckScopedCards.forEach((c) => {
      const src = (c.sourceExam || '').trim();
      if (src) {
        if (!seen.has(src)) {
          seen.add(src);
          ordered.push(src);
        }
        counts.set(src, (counts.get(src) || 0) + 1);
      }
    });
    return {
      options: ['all', ...ordered],
      counts,
    };
  }, [deckScopedCards]);

  const examFilterOptions = examFilterMeta.options;
  const examFilterCounts = examFilterMeta.counts;
  const hasExamSourcesInDeck = examFilterOptions.length > 1;

  const filteredDeckCards = useMemo(() => {
    if (selectedExamFilter === 'all' || !hasExamSourcesInDeck) return deckScopedCards;
    return deckScopedCards.filter((c) => c.sourceExam === selectedExamFilter);
  }, [deckScopedCards, selectedExamFilter, hasExamSourcesInDeck]);

  // Strict FSRS-7 queue (Overdue -> Due today -> Learning/Relearning due -> Daily New within quota)
  // Pre-due Review cards are NEVER included in `dueQueue`.
  const isUnfilteredDeck =
    selectedDeckPath === 'all' && (selectedExamFilter === 'all' || !hasExamSourcesInDeck);

  const fsrsQueueBreakdown = useMemo(() => {
    if (isUnfilteredDeck) return globalFsrsQueue;
    return buildFsrsStudyQueue({
      cards: filteredDeckCards,
      settings: fsrsSettings,
      reviewLogs,
      now: new Date(nowTick),
      theoriesById,
    });
  }, [isUnfilteredDeck, globalFsrsQueue, filteredDeckCards, fsrsSettings, reviewLogs, nowTick, theoriesById]);

  // Targeted single timeout ONLY for the earliest waiting intra-day Learning/Relearning card
  useEffect(() => {
    const waiting = fsrsQueueBreakdown.learningWaitingCards;
    if (waiting.length === 0) {
      setLearnAheadWaiting(false);
      return;
    }
    const earliestDueMs = getCardDueEpochMs(waiting[0]);
    const delayMs = Math.max(500, Math.min(300_000, earliestDueMs - Date.now() + 120));
    const timer = setTimeout(() => setNowTick(Date.now()), delayMs);
    return () => clearTimeout(timer);
  }, [fsrsQueueBreakdown.learningWaitingCards]);

  const dueQueue = useMemo(() => {
    if (fsrsQueueBreakdown.queue.length > 0) return fsrsQueueBreakdown.queue;
    if (learnAheadWaiting && fsrsQueueBreakdown.learningWaitingCards.length > 0) {
      return fsrsQueueBreakdown.learningWaitingCards;
    }
    return [];
  }, [fsrsQueueBreakdown, learnAheadWaiting]);

  const allSortedQueue = useMemo(() => {
    if (queueScope !== 'all') return [];
    return sortQueueCards(filteredDeckCards, todayStr);
  }, [queueScope, filteredDeckCards, todayStr]);

  const currentStudyCard = useMemo(() => {
    if (queueScope === 'due') {
      return dueQueue[0] || null;
    }
    if (allSortedQueue.length === 0) return null;
    if (allPracticeCursorId) {
      const idx = allSortedQueue.findIndex((c) => c.id === allPracticeCursorId);
      if (idx !== -1) return allSortedQueue[idx];
    }
    return allSortedQueue[0];
  }, [queueScope, dueQueue, allSortedQueue, allPracticeCursorId]);

  const fsrsPreviews = useMemo(() => {
    if (!currentStudyCard) return null;
    return previewAnkiCardFsrs(currentStudyCard, fsrsSettings, new Date(nowTick));
  }, [currentStudyCard, fsrsSettings, nowTick]);

  const currentCardFsrsMeta = useMemo(() => {
    if (!currentStudyCard) return null;
    const subCfg =
      fsrsSettings.perSubject[currentStudyCard.subjectId] ||
      getDefaultSubjectFsrsConfig(currentStudyCard.subjectId);
    const state = classifyFsrsCardState(currentStudyCard);
    const retrievability = computeCardRetrievability(currentStudyCard, subCfg, new Date(nowTick));
    const cardTypeValue = inferCardType(currentStudyCard);
    return {
      state,
      retrievability,
      difficulty: currentStudyCard.fsrs?.difficulty,
      stability: currentStudyCard.fsrs?.stability,
      cardTypeValue,
      typeMeta: CARD_TYPE_META[cardTypeValue],
    };
  }, [currentStudyCard, fsrsSettings, nowTick]);

  const dashboardMetrics = useMemo(() => {
    if (workspaceTab !== 'stats') return null;
    return computeFsrsDashboardMetrics({
      cards: activeCards,
      reviewLogs,
      settings: fsrsSettings,
      queueBreakdown: globalFsrsQueue,
      now: new Date(nowTick),
    });
  }, [workspaceTab, activeCards, reviewLogs, fsrsSettings, globalFsrsQueue, nowTick]);

  const cardQualityReport = useMemo(() => {
    if (!isCardModalOpen) return null;
    return analyzeCardQuality({
      front: cardFront,
      back: cardBack,
      existingCards: activeCards,
      editingCardId: editingCard?.id,
    });
  }, [isCardModalOpen, cardFront, cardBack, activeCards, editingCard?.id]);

  const organizeSubjectCounts = useMemo(() => {
    let resident = 0;
    let liquor = 0;
    activeCards.forEach((c) => {
      if (c.subjectId === 'resident' || c.deckName.startsWith('住民税')) resident++;
      else if (c.subjectId === 'liquor' || c.deckName.startsWith('酒税法')) liquor++;
    });
    return { all: activeCards.length, resident, liquor };
  }, [activeCards]);

  const organizeSearchQuery = deferredSearchQuery.trim().toLowerCase();

  const organizeSearchIndexMap = useMemo(() => {
    const map = new Map<string, string>();
    if (workspaceTab !== 'organize' || !organizeSearchQuery) return map;
    activeCards.forEach((c) => {
      const stepsText = (c.steps || [])
        .map((s) => `${s.label || ''} ${s.formula || ''} ${s.note || ''} ${s.amountText || ''}`)
        .join(' ');
      map.set(
        c.id,
        `${c.front} ${c.back} ${c.keyPoint || ''} ${c.commuteFront || ''} ${c.commuteBack || ''} ${c.tag || ''} ${c.sourceExam || ''} ${stepsText}`.toLowerCase()
      );
    });
    return map;
  }, [activeCards, workspaceTab, organizeSearchQuery]);

  const organizeListCards = useMemo(() => {
    if (!organizeSearchQuery) return filteredDeckCards;
    return filteredDeckCards.filter((c) => (organizeSearchIndexMap.get(c.id) || '').includes(organizeSearchQuery));
  }, [filteredDeckCards, organizeSearchQuery, organizeSearchIndexMap]);

  const organizeVisibleCards = useMemo(
    () => organizeListCards.slice(0, organizeVisibleCount),
    [organizeListCards, organizeVisibleCount]
  );

  const cardSteps = useMemo(() => {
    if (!currentStudyCard) return [];
    return buildStepsFromCard(currentStudyCard);
  }, [currentStudyCard]);

  const cardStagesPresent = useMemo(() => {
    const present = new Set(cardSteps.map((s) => s.stage));
    const ordered = TAC_STAGE_ORDER.filter((st) => present.has(st));
    const extras = cardSteps.map((s) => s.stage).filter((st) => !TAC_STAGE_ORDER.includes(st as typeof TAC_STAGE_ORDER[number]));
    return Array.from(new Set([...ordered, ...extras]));
  }, [cardSteps]);

  const cheatSheetMatch = useMemo(() => {
    if (!currentStudyCard) return null;
    return findCheatSheetMatchForCard(currentStudyCard, theories);
  }, [currentStudyCard, theories]);

  useEffect(() => {
    cardShownAtRef.current = Date.now();
    isRatingLockRef.current = false;
    setRevealedStepCount(0);
    setIsAnswerShown(false);
    setShowErrorTagModalForCardId(null);
    setSelectedMistakeTags([]);
    setNewMistakeTagInput('');
    setIsCheatSheetModalOpen(false);
  }, [currentStudyCard?.id]);

  // 移動時間（思考過程）も机モードと完全に同一の問題文を表示する
  const renderedFront = useMemo(() => {
    if (!currentStudyCard) return '';
    return currentStudyCard.front;
  }, [currentStudyCard]);

  const renderedFrontLines = useMemo(() => {
    if (!renderedFront) return [];
    return renderedFront.split('\n');
  }, [renderedFront]);

  const allAvailableMistakeTags = useMemo(() => {
    return Array.from(new Set([...DEFAULT_ANKI_MISTAKE_TAGS, ...customMistakeTags]));
  }, [customMistakeTags]);

  const currentCheckedMap = currentStudyCard ? checkedFrontLines[currentStudyCard.id] || {} : {};
  const checkedLineCount = Object.values(currentCheckedMap).filter(Boolean).length;

  const toggleFrontLineCheck = (cardId: string, lineIdx: number) => {
    setCheckedFrontLines((prev) => {
      const cardChecks = prev[cardId] || {};
      return {
        ...prev,
        [cardId]: {
          ...cardChecks,
          [lineIdx]: !cardChecks[lineIdx],
        },
      };
    });
  };

  const resetCardLineChecks = (cardId: string) => {
    setCheckedFrontLines((prev) => {
      if (!prev[cardId]) return prev;
      const next = { ...prev };
      delete next[cardId];
      return next;
    });
  };

  const activeFontPreset =
    FRONT_FONT_LEVELS.find((preset) => preset.level === frontFontLevel) || FRONT_FONT_LEVELS[1];

  const handleChangeFrontFontLevel = (lvl: 1 | 2 | 3 | 4 | 5) => {
    setFrontFontLevel(lvl);
    try {
      localStorage.setItem(FRONT_FONT_SIZE_STORAGE_KEY, String(lvl));
    } catch {}
  };

  const toggleSelectedMistakeTag = (tagLabel: string) => {
    setSelectedMistakeTags((prev) =>
      prev.includes(tagLabel) ? prev.filter((t) => t !== tagLabel) : [...prev, tagLabel]
    );
  };

  const handleAddCustomMistakeTag = () => {
    const trimmed = newMistakeTagInput.trim();
    if (!trimmed) return;
    if (!allAvailableMistakeTags.includes(trimmed)) {
      const nextCustom = [...customMistakeTags, trimmed];
      setCustomMistakeTags(nextCustom);
      StorageService.saveCustomAnkiMistakeTags(nextCustom);
    }
    setSelectedMistakeTags((prev) => (prev.includes(trimmed) ? prev : [...prev, trimmed]));
    setNewMistakeTagInput('');
  };

  const handleDeleteCustomMistakeTag = (tagToRemove: string) => {
    const nextCustom = customMistakeTags.filter((t) => t !== tagToRemove);
    setCustomMistakeTags(nextCustom);
    StorageService.saveCustomAnkiMistakeTags(nextCustom);
    setSelectedMistakeTags((prev) => prev.filter((t) => t !== tagToRemove));
  };

  const handleRevealNextStep = () => {
    if (cardSteps.length === 0) {
      setIsAnswerShown(true);
      return;
    }
    if (!isAnswerShown) {
      setIsAnswerShown(true);
      setRevealedStepCount(1);
      return;
    }
    setRevealedStepCount((prev) => Math.min(cardSteps.length, prev + 1));
  };

  const handleStepBack = () => {
    if (!isAnswerShown) return;
    if (revealedStepCount <= 1) {
      setRevealedStepCount(0);
      setIsAnswerShown(false);
      return;
    }
    setRevealedStepCount((prev) => Math.max(0, prev - 1));
  };

  const handleRevealAllSteps = () => {
    setIsAnswerShown(true);
    setRevealedStepCount(cardSteps.length);
  };

  const handleResetSteps = () => {
    if (cardSteps.length > 0) {
      setIsAnswerShown(true);
      setRevealedStepCount(1);
    } else {
      setIsAnswerShown(false);
      setRevealedStepCount(0);
    }
  };

  const visibleStepGroups = useMemo(() => {
    const count = isAnswerShown ? Math.min(cardSteps.length, Math.max(0, revealedStepCount)) : 0;
    const sliced = cardSteps.slice(0, count);
    const groups: Array<{ stage: string; items: Array<{ step: AnkiCalcStep; index: number }> }> = [];
    const indexMap = new Map<string, number>();

    sliced.forEach((step, idx) => {
      const st = step.stage || 'Ⅰ 各種所得の金額';
      const existingIdx = indexMap.get(st);
      if (existingIdx !== undefined) {
        groups[existingIdx].items.push({ step, index: idx });
      } else {
        indexMap.set(st, groups.length);
        groups.push({ stage: st, items: [{ step, index: idx }] });
      }
    });

    return groups;
  }, [cardSteps, isAnswerShown, revealedStepCount]);

  const handleRateCard = (rating: AnkiRating, errorCat?: string, explicitCauses?: MistakeCauseId[]) => {
    if (!currentStudyCard || isRatingLockRef.current) return;
    isRatingLockRef.current = true;

    try {
      // Explicit Cram mode: never mutate FSRS schedule or append review logs
      if (queueScope === 'all') {
        setIsAnswerShown(false);
        setRevealedStepCount(0);
        setUserNumericInput('');
        setShowErrorTagModalForCardId(null);
        setCoachMsgIndex((prev) => (prev + 1) % MUSCLE_COACH_MESSAGES.length);
        const curIdx = allSortedQueue.findIndex((c) => c.id === currentStudyCard.id);
        if (curIdx !== -1 && curIdx + 1 < allSortedQueue.length) {
          setCramSessionCheckedCount((prev) => prev + 1);
          setAllPracticeCursorId(allSortedQueue[curIdx + 1].id);
        } else if (allSortedQueue.length > 0) {
          setCramSessionCheckedCount(0);
          setAllPracticeCursorId(allSortedQueue[0].id);
          setFeedbackBanner('全範囲Cram確認を1周しました（FSRSの期日・履歴には影響しません）。');
        }
        return;
      }

      const now = new Date();
      const elapsedMs = Math.max(200, now.getTime() - cardShownAtRef.current);
      const { updatedCard, reviewLog } = rateAnkiCardWithFsrs(
        currentStudyCard,
        rating,
        fsrsSettings,
        now,
        elapsedMs
      );

      const normalizedCause =
        errorCat && errorCat !== 'none' ? normalizeMistakeCause(errorCat) : null;
      const resolvedCauses: MistakeCauseId[] =
        explicitCauses && explicitCauses.length > 0
          ? explicitCauses
          : normalizedCause
          ? [normalizedCause]
          : [];

      if (resolvedCauses.length > 0) {
        reviewLog.mistakeCauses = resolvedCauses;
      }
      if (currentStudyCard.estimatedMinutes && currentStudyCard.estimatedMinutes > 0) {
        reviewLog.estimatedSeconds = currentStudyCard.estimatedMinutes * 60;
      }

      if (errorCat && errorCat !== 'none' && rating !== 'again') {
        // Guardrail: error tags only pair with Again
        updatedCard.lapses = (updatedCard.lapses || 0) + 1;
      }

      StorageService.recordAnkiReviewEvent(getJSTDateString(now), activeCards);
      StorageService.appendAnkiReviewLog(reviewLog);
      setReviewLogs(StorageService.getAnkiReviewLogs());
      onUpdateCard(updatedCard);
      setNowTick(now.getTime());

      if (rating === 'again') {
        setSessionAgainCount((prev) => prev + 1);
        const cardTitle =
          currentStudyCard.sourceExam ||
          currentStudyCard.front.split('\n').map((l) => l.trim()).find(Boolean) ||
          '演習カード';
        setLastAgainCapture({
          cardId: currentStudyCard.id,
          logId: reviewLog.id,
          jstDate: reviewLog.jstDate,
          title: cardTitle.slice(0, 42),
          causes: resolvedCauses,
          tags: mistakeLogs[currentStudyCard.id]?.tags || [],
        });
      } else {
        setLastAgainCapture(null);
      }

      setSessionReviewedCount((prev) => prev + 1);
      setIsAnswerShown(false);
      setRevealedStepCount(0);
      setUserNumericInput('');
      setShowErrorTagModalForCardId(null);
      setCoachMsgIndex((prev) => (prev + 1) % MUSCLE_COACH_MESSAGES.length);
      cardShownAtRef.current = Date.now();
    } finally {
      setTimeout(() => {
        isRatingLockRef.current = false;
      }, 150);
    }
  };

  const handleToggleQuickAgainCause = (causeId: MistakeCauseId) => {
    if (!lastAgainCapture) return;
    const exists = lastAgainCapture.causes.includes(causeId);
    const nextCauses = exists
      ? lastAgainCapture.causes.filter((c) => c !== causeId)
      : [...lastAgainCapture.causes, causeId];

    setLastAgainCapture({ ...lastAgainCapture, causes: nextCauses });
    StorageService.updateAnkiReviewLogMistakeCauses(
      lastAgainCapture.logId,
      nextCauses,
      lastAgainCapture.jstDate
    );
    const primaryCat = (nextCauses[0] || 'lack_of_knowledge') as AnkiMistakeLog['lastCategory'];
    const nextLogs = StorageService.saveAnkiMistakeLog(
      lastAgainCapture.cardId,
      primaryCat,
      lastAgainCapture.tags,
      nextCauses
    );
    setMistakeLogs(nextLogs);
    setReviewLogs(StorageService.getAnkiReviewLogs());
  };

  const onUpdateCard = (card: AnkiCard) => {
    onUpdateAnkiCard(card);
  };

  const handleSelectDeck = (fullPath: string) => {
    setSelectedDeckPath(fullPath);
    setSelectedExamFilter('all');
    setIsAnswerShown(false);
    setRevealedStepCount(0);
    setAllPracticeCursorId(null);
    setCramSessionCheckedCount(0);
    setLearnAheadWaiting(false);
    setIsMobileDeckOpen(false);
  };

  const toggleExpandNode = (fullPath: string) => {
    setExpandedNodes((prev) => ({ ...prev, [fullPath]: !(prev[fullPath] ?? true) }));
  };

  const handleDeleteEmptyDeck = (fullPath: string) => {
    const hasCards = activeCards.some((c) => cardMatchesDeckPrefix(c.deckName, fullPath));
    if (hasCards) {
      setFeedbackBanner('カードが存在するため空デッキのみ削除できます。');
      return;
    }
    const filtered = customDecks.filter((p) => p !== fullPath);
    setCustomDecks(filtered);
    StorageService.saveCustomAnkiDecks(filtered);
    setFeedbackBanner('空デッキを削除しました。');
  };

  const openNewCardModal = () => {
    setEditingCard(null);
    setCardSubjectId('resident');
    setCardType('general');
    setCardTheoryId('');
    setCardMajor('住民税');
    setCardMedium('TAC過去問集');
    setCardMinor('第1回 各種所得の金額');
    setCardSourceExam('1. 配当所得 (6問)');
    setCardTag('新着論点');
    setCardEstimatedMinutes('3');
    setCardFront('');
    setCardBack('');
    setCardCommuteFront('');
    setCardCommuteBack('');
    setCardKeyPoint('');
    setIsCardModalOpen(true);
  };

  const openEditCardModal = useCallback((card: AnkiCard) => {
    setEditingCard(card);
    setCardSubjectId(card.subjectId || 'resident');
    setCardType(inferCardType(card));
    setCardTheoryId(card.theoryId || '');
    const parsed = parseDeckPath(card.deckName);
    setCardMajor(parsed.major || '住民税');
    setCardMedium(parsed.medium || '計算過去問');
    setCardMinor(parsed.minor || 'TAC過去問');
    setCardSourceExam(card.sourceExam || '');
    setCardTag(card.tag || '');
    setCardEstimatedMinutes(card.estimatedMinutes ? String(card.estimatedMinutes) : '');
    setCardFront(card.front || '');
    setCardBack(card.back || '');
    setCardCommuteFront(card.commuteFront || '');
    setCardCommuteBack(card.commuteBack || '');
    setCardKeyPoint(card.keyPoint || '');
    setIsCardModalOpen(true);
  }, []);

  const handleToggleOrganizeCardAnswer = useCallback((cardId: string, nextVisible: boolean) => {
    setOrganizeIndividualAnswerOverride((prev) => ({
      ...prev,
      [cardId]: nextVisible,
    }));
  }, []);

  const handlePracticeCardFromOrganize = useCallback((card: AnkiCard) => {
    setSelectedDeckPath(card.deckName);
    setSelectedExamFilter('all');
    setQueueScope('all');
    setAllPracticeCursorId(card.id);
    setIsAnswerShown(false);
    setRevealedStepCount(0);
    setWorkspaceTab('study');
  }, []);

  const handleSaveCardModal = (e: React.FormEvent) => {
    e.preventDefault();
    const deckName = buildDeckPath(cardMajor, cardMedium, cardMinor);
    if (!deckName || !cardFront.trim() || !cardBack.trim()) {
      setFeedbackBanner('デッキ名・表面・裏面は必須です。');
      return;
    }

    const parsedMins = Number(cardEstimatedMinutes);
    const estimatedMinutes =
      Number.isFinite(parsedMins) && parsedMins > 0 ? Math.round(parsedMins) : undefined;

    if (editingCard) {
      const updated: AnkiCard = {
        ...editingCard,
        subjectId: cardSubjectId,
        cardType,
        theoryId: cardTheoryId || undefined,
        deckName,
        sourceExam: cardSourceExam.trim(),
        tag: cardTag.trim(),
        ...(estimatedMinutes ? { estimatedMinutes } : {}),
        front: cardFront.trim(),
        back: cardBack.trim(),
        commuteFront: cardCommuteFront.trim(),
        commuteBack: cardCommuteBack.trim(),
        keyPoint: cardKeyPoint.trim(),
        updatedAt: Date.now(),
      };
      onUpdateCard(updated);
      setFeedbackBanner('カードを更新しました。');
    } else {
      const newCard: AnkiCard = {
        id: `card-custom-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        subjectId: cardSubjectId,
        cardType,
        theoryId: cardTheoryId || undefined,
        deckName,
        sourceExam: cardSourceExam.trim(),
        tag: cardTag.trim(),
        ...(estimatedMinutes ? { estimatedMinutes } : {}),
        front: cardFront.trim(),
        back: cardBack.trim(),
        commuteFront: cardCommuteFront.trim(),
        commuteBack: cardCommuteBack.trim(),
        keyPoint: cardKeyPoint.trim(),
        intervalDays: 0,
        repetitions: 0,
        easeFactor: 2.5,
        learningStep: 0,
        relearning: false,
        dueAt: 0,
        lapses: 0,
        nextReviewDate: todayStr,
        updatedAt: Date.now(),
      };
      onAddAnkiCards([newCard]);
      setFeedbackBanner('新しい演習カードを追加しました！');
    }

    if (!customDecks.includes(deckName)) {
      const next = [...customDecks, deckName];
      setCustomDecks(next);
      StorageService.saveCustomAnkiDecks(next);
    }

    setIsCardModalOpen(false);
  };

  const handleCreateSplitDraftCards = () => {
    if (!cardQualityReport || cardQualityReport.splitSuggestions.length === 0) return;
    const deckName = buildDeckPath(cardMajor, cardMedium, cardMinor) || '住民税::カスタム';
    const drafts: AnkiCard[] = cardQualityReport.splitSuggestions.map((item, idx) => ({
      id: `card-split-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      subjectId: cardSubjectId,
      cardType,
      theoryId: cardTheoryId || undefined,
      deckName,
      sourceExam: cardSourceExam ? `${cardSourceExam} (分割${idx + 1})` : `分割カード${idx + 1}`,
      tag: cardTag.trim(),
      front: item.front,
      back: item.back,
      intervalDays: 0,
      repetitions: 0,
      easeFactor: 2.5,
      learningStep: 0,
      relearning: false,
      dueAt: 0,
      lapses: 0,
      nextReviewDate: todayStr,
      updatedAt: Date.now(),
    }));
    onAddAnkiCards(drafts);
    setFeedbackBanner(`元カードを維持したまま、${drafts.length}枚の1カード1論点カードを新規追加しました。`);
  };

  const handleSoftDeleteCard = (cardId: string) => {
    const card = activeCards.find((c) => c.id === cardId);
    if (!card) return;
    onUpdateCard({ ...card, isDeleted: true });
    setFeedbackBanner('カードを削除（アーカイブ）しました。');
  };

  const handleLogAnkiStudy = () => {
    if (!onRecordStudyTime || sessionReviewedCount === 0 || loggedSessionSaved) return;
    const mins = Math.max(1, Math.round(sessionReviewedCount * 1.2));
    onRecordStudyTime(
      'resident',
      mins,
      `Anki Muscle+演習: 消化 ${sessionReviewedCount} 枚 (やり直し ${sessionAgainCount} 回)`,
      'anki'
    );
    setLoggedSessionSaved(true);
    setFeedbackBanner(`学習時間 ${mins}分 を記録しました！ナイスレップ！`);
  };

  const handleDownloadTSV = () => {
    const rows = activeCards.map((c) => [
      c.id,
      c.deckName,
      c.sourceExam || '',
      c.front.replace(/\n/g, '\\n'),
      c.back.replace(/\n/g, '\\n'),
      (c.commuteFront || '').replace(/\n/g, '\\n'),
      (c.commuteBack || '').replace(/\n/g, '\\n'),
      (c.keyPoint || '').replace(/\n/g, '\\n'),
    ]);
    const tsv = rows.map((r) => r.join('\t')).join('\n');
    const blob = new Blob([tsv], { type: 'text/tab-separated-values;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `AnkiStudio_Export_${getJSTDateString()}.tsv`;
    link.click();
    URL.revokeObjectURL(url);
    setFeedbackBanner('TSVファイルをダウンロードしました。');
  };

  const renderDeckNode = (node: DeckTreeNode) => {
    const isSelected = selectedDeckPath === node.fullPath;
    const hasChildren = node.children.length > 0;
    const isExpanded = expandedNodes[node.fullPath] ?? node.level < 3;
    const indentPx = node.level === 1 ? 8 : node.level === 2 ? 22 : 36;

    return (
      <div key={node.fullPath} className="select-none">
        <div
          className={`group flex items-center justify-between gap-1 rounded-lg pr-1.5 py-1.5 transition-colors ${
            isSelected
              ? 'bg-amber-500/15 text-amber-300 border border-amber-500/35'
              : 'text-slate-300 hover:bg-slate-800/70 border border-transparent'
          }`}
          style={{ paddingLeft: `${indentPx}px` }}
        >
          <div className="flex items-center gap-1.5 min-w-0 flex-1">
            {hasChildren ? (
              <button
                type="button"
                onClick={() => toggleExpandNode(node.fullPath)}
                className="p-0.5 text-slate-400 hover:text-slate-200 rounded"
              >
                {isExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
              </button>
            ) : (
              <span className="w-4 inline-block shrink-0" />
            )}
            <button
              type="button"
              onClick={() => handleSelectDeck(node.fullPath)}
              className="flex items-center gap-1.5 min-w-0 flex-1 text-left py-0.5"
            >
              <Folder className={`w-3.5 h-3.5 shrink-0 ${isSelected ? 'text-amber-400' : 'text-slate-400'}`} />
              <span className="truncate text-xs font-semibold">{node.name}</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {node.totalCount === 0 && (
              <button
                type="button"
                onClick={() => handleDeleteEmptyDeck(node.fullPath)}
                title="空デッキ削除"
                className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-rose-400 transition-opacity"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
            <span className="text-[11px] font-mono tabular-nums text-right min-w-[44px]">
              <span className={node.dueCount > 0 ? 'text-amber-400 font-bold' : 'text-slate-500'}>
                {node.dueCount}
              </span>
              <span className="text-slate-600">/{node.totalCount}</span>
            </span>
          </div>
        </div>

        {hasChildren && isExpanded && (
          <div className="space-y-0.5 mt-0.5">
            {node.children.map((child) => renderDeckNode(child))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4 pb-12">
      {/* Top Header: Calculation Muscle+ Style Anki Studio */}
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-[#111827] border border-slate-800 rounded-xl px-5 py-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-400">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-black text-slate-100 tracking-tight">
                Anki 限界突破計算ドリル（Muscle+ 方式）
              </h1>
              <p className="text-xs text-slate-400 mt-0.5">
                令和9年度税制改正（給与最低74万・扶養62万・特定親族123万）完全準拠 · 1問1思考の厳格演習
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex flex-wrap bg-[#0B1120] border border-slate-800 rounded-lg p-1 gap-0.5">
            <button
              type="button"
              onClick={() => setWorkspaceTab('study')}
              className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors min-h-[36px] ${
                workspaceTab === 'study' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              演習ドリル
            </button>
            <button
              type="button"
              onClick={() => setWorkspaceTab('organize')}
              className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors min-h-[36px] ${
                workspaceTab === 'organize' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              カード一覧・整理
            </button>
            <button
              type="button"
              onClick={() => setWorkspaceTab('stats')}
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-bold transition-colors min-h-[36px] ${
                workspaceTab === 'stats' ? 'bg-cyan-500 text-slate-950' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>FSRS統計</span>
            </button>
            <button
              type="button"
              onClick={() => setWorkspaceTab('settings')}
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-bold transition-colors min-h-[36px] ${
                workspaceTab === 'settings' ? 'bg-indigo-500 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>FSRS設定</span>
            </button>
          </div>

          <button
            type="button"
            onClick={openNewCardModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold border border-slate-700 min-h-[40px]"
          >
            <Plus className="w-4 h-4 text-amber-400" />
            <span>カード追加</span>
          </button>
        </div>
      </header>

      {/* Motivational Muscle+ Coach Banner */}
      <div className="rounded-xl bg-gradient-to-r from-amber-500/10 via-cyan-500/10 to-emerald-500/10 border border-slate-800 p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2.5">
          <Flame className="w-5 h-5 text-amber-400 shrink-0" />
          <span className="text-slate-200 font-semibold">
            {MUSCLE_COACH_MESSAGES[coachMsgIndex]}
          </span>
        </div>
        <div className="flex items-center gap-3 text-slate-400 shrink-0 tabular-nums font-mono text-[11px]">
          <span>
            FSRS本日新規枠残: <strong className="text-cyan-300">{globalFsrsQueue.todayNewRemainingGlobal}</strong>/{fsrsSettings.globalDailyNewLimit}
          </span>
          <span>·</span>
          <span>
            本日消化: <strong className="text-emerald-400">{sessionReviewedCount}</strong>レップ · 忘却: <strong className="text-rose-400">{sessionAgainCount}</strong>回
          </span>
        </div>
      </div>

      {globalFsrsQueue.overloadWarning?.active && workspaceTab === 'study' && (
        <div className="flex items-start justify-between gap-3 bg-amber-950/35 border border-amber-500/40 text-amber-200 px-4 py-2.5 rounded-xl text-xs">
          <div className="flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" />
            <span>{globalFsrsQueue.overloadWarning.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setWorkspaceTab('settings')}
            className="shrink-0 px-2.5 py-1 rounded bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 font-bold"
          >
            新規上限を調整
          </button>
        </div>
      )}

      {feedbackBanner && (
        <div className="flex items-center justify-between gap-3 bg-emerald-500/10 border border-emerald-500/35 text-emerald-300 px-4 py-2.5 rounded-xl text-xs font-medium">
          <span className="flex items-center gap-2">
            <Check className="w-4 h-4 shrink-0" />
            {feedbackBanner}
          </span>
          <button type="button" onClick={() => setFeedbackBanner(null)} className="text-emerald-300/70 hover:text-emerald-200">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {lastAgainCapture && workspaceTab === 'study' && (
        <div className="rounded-xl bg-rose-950/35 border border-rose-500/40 p-3 space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
              <span className="font-bold text-rose-200 truncate">
                直前のAgain原因を1タップ記録（任意）: {lastAgainCapture.title}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setLastAgainCapture(null)}
              className="text-slate-400 hover:text-white px-2 py-0.5 rounded text-[11px] shrink-0"
            >
              閉じる
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {MISTAKE_CAUSE_LIST.map((cause) => {
              const active = lastAgainCapture.causes.includes(cause.id);
              return (
                <button
                  key={cause.id}
                  type="button"
                  onClick={() => handleToggleQuickAgainCause(cause.id)}
                  title={cause.desc}
                  className={`min-h-[36px] px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-colors ${
                    active
                      ? cause.chipClass
                      : 'bg-slate-900/80 border-slate-700 text-slate-300 hover:border-rose-400/60'
                  }`}
                >
                  {cause.shortLabel}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Mobile Deck Drawer Toggle */}
      <div className="lg:hidden">
        <button
          type="button"
          onClick={() => setIsMobileDeckOpen((v) => !v)}
          className="w-full flex items-center justify-between gap-2 bg-[#111827] border border-slate-800 rounded-xl px-4 py-3 text-left min-h-[46px]"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Folder className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="text-xs font-bold text-slate-200 truncate">
              {selectedDeckPath === 'all' ? 'すべてのデッキ' : selectedDeckPath.replace(/::/g, ' › ')}
            </span>
          </div>
          <span className="text-xs text-amber-400 font-bold tabular-nums">復習 {dueQueue.length} 枚</span>
        </button>
      </div>

      {/* Main 2-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-[290px_minmax(0,1fr)] gap-4 items-start">
        {/* Left Sidebar: 3-Tier Deck Hierarchy */}
        <aside
          className={`${
            isMobileDeckOpen ? 'block' : 'hidden lg:block'
          } bg-[#111827] border border-slate-800 rounded-xl p-3 space-y-2.5`}
        >
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-bold text-slate-300 tracking-wide">
              デッキ階層（大 › 中 › 小）
            </span>
            <button
              type="button"
              onClick={() => setIsCreateDeckOpen(true)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-amber-400 hover:text-amber-300 px-2 py-1 rounded hover:bg-amber-500/10"
            >
              <FolderPlus className="w-3.5 h-3.5" />
              <span>作成</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => handleSelectDeck('all')}
            className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-bold transition-colors ${
              selectedDeckPath === 'all'
                ? 'bg-amber-500/15 text-amber-300 border border-amber-500/35'
                : 'text-slate-300 hover:bg-slate-800/70 border border-transparent'
            }`}
          >
            <span className="flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-amber-400" />
              <span>すべてのデッキ</span>
            </span>
            <span className="font-mono tabular-nums text-[11px]">
              <span className={globalStats.due > 0 ? 'text-amber-400 font-bold' : 'text-slate-500'}>
                {globalStats.due}
              </span>
              <span className="text-slate-600">/{globalStats.total}</span>
            </span>
          </button>

          <div className="space-y-0.5 max-h-[60vh] overflow-y-auto pr-0.5">
            {deckTree.map((node) => renderDeckNode(node))}
          </div>
        </aside>

        {/* Right Stage: Study / Drill Workspace */}
        <section className="min-w-0 space-y-3">
          {/* Sub Controls: Mode toggle & Scope & Exam filters */}
          <div className="bg-[#111827] border border-slate-800 rounded-xl p-3 space-y-2.5">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2.5">
              <div className="grid grid-cols-2 bg-[#0B1120] border border-slate-800 rounded-lg p-1 gap-1">
                <button
                  type="button"
                  onClick={() => setStudyMode('desk')}
                  className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-xs font-bold transition-colors min-h-[40px] ${
                    studyMode === 'desk'
                      ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-500/40'
                      : 'text-slate-400 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  <Monitor className="w-3.5 h-3.5 shrink-0" />
                  <span>机モード（数値導出）</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStudyMode('commute')}
                  className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-xs font-bold transition-colors min-h-[40px] ${
                    studyMode === 'commute'
                      ? 'bg-amber-500/20 text-amber-200 border border-amber-500/40'
                      : 'text-slate-400 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  <Train className="w-3.5 h-3.5 shrink-0" />
                  <span>移動時間（思考過程）</span>
                </button>
              </div>

              {workspaceTab === 'study' && (
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setQueueScope('due');
                      setIsAnswerShown(false);
                    }}
                    className={`px-3 py-2 rounded-lg font-semibold border transition-colors min-h-[40px] tabular-nums ${
                      queueScope === 'due'
                        ? 'bg-slate-800 text-amber-300 border-amber-500/40'
                        : 'bg-[#0B1120] text-slate-400 border-slate-800 hover:text-slate-200'
                    }`}
                  >
                    FSRS本日の復習 ({dueQueue.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setQueueScope('all');
                      setIsAnswerShown(false);
                    }}
                    className={`px-3 py-2 rounded-lg font-semibold border transition-colors min-h-[40px] tabular-nums ${
                      queueScope === 'all'
                        ? 'bg-indigo-950/80 text-cyan-300 border-cyan-500/50'
                        : 'bg-[#0B1120] text-slate-400 border-slate-800 hover:text-slate-200'
                    }`}
                    title="FSRSの期日や履歴を変更しない臨時の総点検モード"
                  >
                    試験直前・全範囲Cram ({allSortedQueue.length})
                  </button>
                </div>
              )}
            </div>

            {workspaceTab === 'study' && queueScope === 'due' && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 pt-1 border-t border-slate-800/70">
                <div className="flex flex-wrap items-center gap-2 font-mono tabular-nums">
                  <span className="text-rose-300">超過 {fsrsQueueBreakdown.overdueCards.length}</span>
                  <span>·</span>
                  <span className="text-amber-300">本日 {fsrsQueueBreakdown.dueTodayCards.length}</span>
                  <span>·</span>
                  <span className="text-indigo-300">学習中 {fsrsQueueBreakdown.learningDueCards.length}</span>
                  <span>·</span>
                  <span className="text-cyan-300">新規 {fsrsQueueBreakdown.newIncludedCards.length}</span>
                  {fsrsQueueBreakdown.learningWaitingCards.length > 0 && (
                    <>
                      <span>·</span>
                      <span className="text-purple-300">
                        再確認待ち {fsrsQueueBreakdown.learningWaitingCards.length}
                      </span>
                    </>
                  )}
                </div>
                <span className="text-[10px] text-slate-500">
                  {learnAheadWaiting
                    ? '待機中ステップを前倒し演習中（Good/Easyで本日完了）'
                    : `期限前Review ${fsrsQueueBreakdown.futureExcludedCount}枚は自動除外中`}
                </span>
              </div>
            )}

            {workspaceTab === 'study' && queueScope === 'all' && (
              <div className="rounded-lg border border-cyan-500/35 bg-cyan-950/30 px-3 py-2 text-[11px] text-cyan-200 flex items-center justify-between gap-2">
                <span>
                  試験直前・臨時の全範囲確認モード (Cram): 期限前カードも一時確認できます。<strong>FSRSの記憶状態・復習履歴は一切変更されません。</strong>（今回確認 {cramSessionCheckedCount}枚）
                </span>
                <button
                  type="button"
                  onClick={() => setQueueScope('due')}
                  className="shrink-0 px-2 py-1 rounded bg-slate-900 border border-slate-700 text-slate-200 font-bold"
                >
                  FSRS通常に戻す
                </button>
              </div>
            )}

            {hasExamSourcesInDeck && (
              <div className="flex items-center gap-1.5 overflow-x-auto pt-1 border-t border-slate-800/80">
                {examFilterOptions.map((exam) => {
                  const active = selectedExamFilter === exam;
                  const count = exam === 'all' ? deckScopedCards.length : examFilterCounts.get(exam) || 0;
                  return (
                    <button
                      key={exam}
                      type="button"
                      onClick={() => {
                        setSelectedExamFilter(exam);
                        setIsAnswerShown(false);
                        setAllPracticeCursorId(null);
                      }}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors tabular-nums ${
                        active
                          ? 'bg-slate-800 text-amber-300 border border-slate-700'
                          : 'text-slate-400 hover:text-slate-200 border border-transparent'
                      }`}
                    >
                      {exam === 'all' ? 'すべて' : exam} ({count})
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* ================================================================
              STUDY STAGE (MUSCLE+ DRILL MODE)
              ================================================================ */}
          {workspaceTab === 'study' && (
            <>
              {currentStudyCard ? (
                <div className="bg-[#111827] border border-slate-800 rounded-xl p-5 sm:p-7 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 border-b border-slate-800/80 pb-3">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0">
                      <span className="text-slate-300 font-semibold">
                        {currentStudyCard.deckName.replace(/::/g, ' › ')}
                      </span>
                      {currentStudyCard.sourceExam && (
                        <>
                          <span>·</span>
                          <span className="text-amber-300 font-medium">{currentStudyCard.sourceExam}</span>
                        </>
                      )}
                      {currentStudyCard.tag && (
                        <>
                          <span>·</span>
                          <span className="text-slate-400">{currentStudyCard.tag}</span>
                        </>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0 tabular-nums">
                      {currentStudyCard.estimatedMinutes && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/35 text-cyan-300 text-[11px] font-bold">
                          <Clock className="w-3 h-3" />
                          <span>目安 {currentStudyCard.estimatedMinutes}分</span>
                        </span>
                      )}
                      {mistakeLogs[currentStudyCard.id] && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-500/15 border border-rose-500/35 text-rose-300 text-[11px] font-semibold">
                          <Tag className="w-3 h-3" />
                          <span>
                            前回ミス: {(() => {
                              const normCat = normalizeMistakeCause(mistakeLogs[currentStudyCard.id].lastCategory);
                              return normCat ? ERROR_LABELS[normCat]?.label || '記録済' : '記録済';
                            })()}
                            {mistakeLogs[currentStudyCard.id].tags.length > 0 &&
                              ` (${mistakeLogs[currentStudyCard.id].tags.slice(0, 2).join('・')}${
                                mistakeLogs[currentStudyCard.id].tags.length > 2 ? '…' : ''
                              })`}
                          </span>
                        </span>
                      )}
                      {(() => {
                        const stageBadge = getAnkiStageBadge(currentStudyCard);
                        return (
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${stageBadge.toneClass}`}>
                            {stageBadge.label}
                          </span>
                        );
                      })()}
                      {currentCardFsrsMeta && (
                        <>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${currentCardFsrsMeta.typeMeta.badgeClass}`}>
                            {currentCardFsrsMeta.typeMeta.shortLabel}
                          </span>
                          <span className="text-[10px] font-mono text-slate-300 bg-slate-900 border border-slate-700 px-2 py-0.5 rounded">
                            D:{currentCardFsrsMeta.difficulty != null ? currentCardFsrsMeta.difficulty.toFixed(1) : '—'} · S:{currentCardFsrsMeta.stability != null ? `${currentCardFsrsMeta.stability.toFixed(1)}d` : '—'} · R:{currentCardFsrsMeta.retrievability != null ? `${Math.round(currentCardFsrsMeta.retrievability * 100)}%` : '新規'}
                          </span>
                        </>
                      )}
                      <span className="text-[11px] text-slate-500">
                        回数 {currentStudyCard.fsrs?.reps ?? currentStudyCard.repetitions}回
                        {(currentStudyCard.lapses || 0) > 0 && ` · 忘却 ${currentStudyCard.lapses}回`}
                      </span>
                      <button
                        type="button"
                        onClick={() => openEditCardModal(currentStudyCard)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#0B1120] hover:bg-slate-800 border border-slate-800 text-slate-300 text-[11px]"
                      >
                        <Edit3 className="w-3 h-3" />
                        <span>編集</span>
                      </button>
                    </div>
                  </div>

                  {/* Problem Card Front */}
                  <div className="rounded-xl bg-[#0B1120] border border-slate-800 p-4 sm:p-6 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold tracking-wider">
                      <span className={studyMode === 'desk' ? 'text-cyan-400' : 'text-amber-400'}>
                        {studyMode === 'desk'
                          ? '机モード：同じ問題から数値を導出'
                          : '移動時間（思考過程）：同じ問題で1ステップずつ確認'}
                      </span>
                      <div className="flex flex-wrap items-center gap-2 font-mono tabular-nums">
                        <div
                          className="inline-flex items-center gap-1 bg-slate-900/90 border border-slate-800 rounded-lg p-0.5 font-sans"
                          role="group"
                          aria-label="問題文の文字サイズ切替"
                        >
                          <span className="text-[10px] text-slate-400 px-1.5 font-semibold">文字</span>
                          {FRONT_FONT_LEVELS.map((preset) => {
                            const isActive = preset.level === frontFontLevel;
                            return (
                              <button
                                key={preset.level}
                                type="button"
                                onClick={() => handleChangeFrontFontLevel(preset.level)}
                                className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold transition-colors ${
                                  isActive
                                    ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-500/40'
                                    : 'text-slate-400 hover:text-slate-200 border border-transparent'
                                }`}
                              >
                                {preset.label}
                              </button>
                            );
                          })}
                        </div>
                        {checkedLineCount > 0 && (
                          <button
                            type="button"
                            onClick={() => resetCardLineChecks(currentStudyCard.id)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 hover:bg-emerald-500/25 text-[10px] font-bold"
                          >
                            <RotateCcw className="w-2.5 h-2.5" />
                            <span>確認済 {checkedLineCount}件（初期化）</span>
                          </button>
                        )}
                        <span className="text-slate-400">
                          {queueScope === 'due'
                            ? `残り ${dueQueue.length} 枚${
                                learnAheadWaiting ? '（再確認ステップ）' : ''
                              }`
                            : `残り ${Math.max(0, allSortedQueue.length - cramSessionCheckedCount)} / ${allSortedQueue.length} 枚`}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-0.5">
                      {renderedFrontLines.map((line, lineIdx) => {
                        if (!line.trim()) {
                          return <div key={lineIdx} className="h-1.5" />;
                        }
                        const isChecked = Boolean(currentCheckedMap[lineIdx]);
                        return (
                          <button
                            key={lineIdx}
                            type="button"
                            onClick={() => toggleFrontLineCheck(currentStudyCard.id, lineIdx)}
                            className={`w-full flex items-start ${activeFontPreset.rowClass} text-left rounded-lg transition-colors border ${
                              isChecked
                                ? 'bg-emerald-950/30 border-emerald-500/25 text-slate-500'
                                : 'bg-transparent border-transparent hover:bg-slate-900/70 hover:border-slate-800 text-slate-100'
                            }`}
                          >
                            <span className="shrink-0">
                              {isChecked ? (
                                <CheckSquare className={`${activeFontPreset.iconClass} text-emerald-400`} />
                              ) : (
                                <Square className={`${activeFontPreset.iconClass} text-slate-500`} />
                              )}
                            </span>
                            <span
                              className={`${activeFontPreset.textClass} whitespace-pre-wrap break-words ${
                                isChecked ? 'line-through decoration-slate-600' : ''
                              }`}
                            >
                              {line}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Interactive Numeric Input for Desk Mode */}
                    {studyMode === 'desk' && !isAnswerShown && (
                      <div className="pt-3 space-y-2.5 border-t border-slate-800/80">
                        <label className="block text-xs font-semibold text-slate-300">
                          算出金額・結論の入力（任意・セルフ検算用）：
                        </label>
                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            value={userNumericInput}
                            onChange={(e) => setUserNumericInput(e.target.value)}
                            placeholder="例: 2,979,000円"
                            className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-3 py-2.5 text-sm text-slate-100 font-mono placeholder:text-slate-600 focus:outline-none focus:border-cyan-500"
                          />
                          <div className="flex gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={handleRevealNextStep}
                              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs min-h-[42px]"
                            >
                              <ArrowRight className="w-4 h-4" />
                              <span>1つずつ表示 (1/{cardSteps.length || 1})</span>
                            </button>
                            <button
                              type="button"
                              onClick={handleRevealAllSteps}
                              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs min-h-[42px]"
                            >
                              <Eye className="w-4 h-4" />
                              <span>すべて表示</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    )}

                    {!isAnswerShown && studyMode !== 'desk' && (
                      <div className="pt-4 grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-2.5">
                        <button
                          type="button"
                          onClick={handleRevealNextStep}
                          className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm transition-colors px-4"
                        >
                          <ArrowRight className="w-4 h-4" />
                          <span>
                            思考過程を1つずつ表示（ステップ 1 / {cardSteps.length || 1}）
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={handleRevealAllSteps}
                          className="min-h-[48px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold text-xs px-4 transition-colors"
                        >
                          <Eye className="w-4 h-4 text-cyan-400" />
                          <span>全表示</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Answer Back: Step-by-Step TAC Calculation Process Ledger + Color-Coded Supplements */}
                  {isAnswerShown && (
                    <div className="space-y-4">
                      <div className="rounded-xl bg-[#0B1120] border border-slate-700/80 p-4 sm:p-6 space-y-4">
                        {/* Header & Pipeline Stage Pills */}
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider">
                                計算Muscle+ TAC計算過程（R9統一版）
                              </span>
                              <span className="text-xs font-mono font-bold text-amber-300 tabular-nums bg-amber-500/10 border border-amber-500/30 rounded px-2 py-0.5">
                                表示中: {Math.min(revealedStepCount, cardSteps.length)} / {cardSteps.length} ステップ
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 flex-wrap">
                            {isRetirementAnkiCard(currentStudyCard) && onJumpToRetirementMuscle && (
                              <button
                                type="button"
                                onClick={onJumpToRetirementMuscle}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black transition-colors min-h-[38px]"
                              >
                                <Flame className="w-3.5 h-3.5" />
                                <span>計算Muscle+ 退職所得完全攻略を開く</span>
                              </button>
                            )}
                            {(cheatSheetMatch || isRetirementAnkiCard(currentStudyCard)) && (
                              <button
                                type="button"
                                onClick={() => setIsCheatSheetModalOpen(true)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-200 text-xs font-bold transition-colors min-h-[38px]"
                              >
                                <BookOpen className="w-3.5 h-3.5 text-cyan-300" />
                                <span>📘 全体構造・攻略フローを確認（暗記シート）</span>
                              </button>
                            )}
                          </div>
                        </div>
                        <div className="space-y-1">
                          {cardStagesPresent.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                              {cardStagesPresent.map((st) => {
                                const stStyle = TAC_STAGE_STYLES[st] || TAC_STAGE_STYLES['Ⅰ 各種所得の金額'];
                                const isReached = visibleStepGroups.some((g) => g.stage === st);
                                return (
                                  <span
                                    key={st}
                                    className={`px-2 py-0.5 rounded border font-semibold transition-opacity ${
                                      isReached ? stStyle.badge : 'bg-slate-900 text-slate-500 border-slate-800 opacity-60'
                                    }`}
                                  >
                                    {st}
                                  </span>
                                );
                              })}
                            </div>
                          )}

                          {userNumericInput && (
                            <span className="text-xs text-slate-400 font-mono">
                              入力値: <strong className="text-slate-100">{userNumericInput}</strong>
                            </span>
                          )}
                        </div>

                        {/* Interactive Step Navigation Controls (+1 / -1 / Reset / Show All) */}
                        {cardSteps.length > 0 && (
                          <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900/80 border border-slate-800 rounded-xl p-2.5">
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={handleStepBack}
                                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-bold transition-colors min-h-[38px]"
                              >
                                <ArrowLeft className="w-3.5 h-3.5" />
                                <span>{revealedStepCount <= 1 ? '問題に戻る' : '1つ戻す'}</span>
                              </button>

                              {revealedStepCount < cardSteps.length ? (
                                <button
                                  type="button"
                                  onClick={handleRevealNextStep}
                                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black transition-colors min-h-[38px]"
                                >
                                  <span>次の思考ステップへ ({revealedStepCount + 1}/{cardSteps.length})</span>
                                  <ArrowRight className="w-3.5 h-3.5" />
                                </button>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-xs font-bold min-h-[38px]">
                                  <Check className="w-3.5 h-3.5" />
                                  <span>全ステップ表示完了</span>
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-2">
                              {revealedStepCount > 1 && (
                                <button
                                  type="button"
                                  onClick={handleResetSteps}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800/70 hover:bg-slate-700 text-slate-300 text-[11px] font-semibold border border-slate-700"
                                >
                                  <RotateCcw className="w-3 h-3" />
                                  <span>①から</span>
                                </button>
                              )}
                              {revealedStepCount < cardSteps.length ? (
                                <button
                                  type="button"
                                  onClick={handleRevealAllSteps}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 text-[11px] font-bold border border-cyan-500/35"
                                >
                                  <Eye className="w-3 h-3" />
                                  <span>残り全部表示</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setIsAnswerShown(false);
                                    setRevealedStepCount(0);
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-semibold border border-slate-700"
                                >
                                  <EyeOff className="w-3 h-3" />
                                  <span>解答を隠す</span>
                                </button>
                              )}
                            </div>
                          </div>
                        )}

                        {/* Retirement Flow + Step Position Banner */}
                        {isRetirementAnkiCard(currentStudyCard) && (
                          <div className="mb-4">
                            <RetirementStepFlowBanner
                              card={currentStudyCard}
                              visibleSteps={visibleStepGroups.flatMap((g) => g.items.map((i) => i.step))}
                              onOpenManualModal={() => setIsCheatSheetModalOpen(true)}
                            />
                          </div>
                        )}

                        {/* TAC Ledger Grouped by Stage (Ⅰ〜Ⅴ; only stages used appear) */}
                        {visibleStepGroups.length > 0 ? (
                          <div className="space-y-3">
                            {visibleStepGroups.map((group) => {
                              const stStyle = TAC_STAGE_STYLES[group.stage] || TAC_STAGE_STYLES['Ⅰ 各種所得の金額'];
                              return (
                                <div
                                  key={group.stage}
                                  className={`rounded-xl bg-slate-950 border ${stStyle.border} overflow-hidden`}
                                >
                                  <div className={`px-3.5 py-2 border-b ${stStyle.header} flex items-center justify-between text-xs font-extrabold`}>
                                    <span>{group.stage}</span>
                                    <span className="text-[10px] font-mono opacity-80">計算過程</span>
                                  </div>

                                  <div className="divide-y divide-slate-800/70">
                                    {group.items.map(({ step, index }) => {
                                      const tone = STEP_TONE_STYLES[step.noteTone || 'reason'];
                                      const lines = step.formula ? step.formula.split('\n') : [];
                                      const lastLine = lines.length > 0 ? lines[lines.length - 1].trim() : '';
                                      const keiMatch = lastLine.match(/^計[\s　]+(.+)$/);
                                      const subtotalValue = keiMatch ? keiMatch[1].trim() : null;
                                      const displayFormula = keiMatch ? lines.slice(0, -1).join('\n').trim() : step.formula;

                                      return (
                                        <div key={index} className="p-3 sm:p-3.5 space-y-2.5">
                                          {isRetirementAnkiCard(currentStudyCard) && (
                                            <RetirementStepLocationBadge step={step} card={currentStudyCard} />
                                          )}
                                          <div className="grid grid-cols-1 md:grid-cols-[minmax(210px,38%)_1fr] gap-2 md:gap-4 items-start text-xs">
                                            {/* Left Ledger Column: Step No + Label + Right-Aligned Amount */}
                                            <div className="space-y-1">
                                              <div className="flex items-baseline justify-between gap-2">
                                                <span className="inline-flex items-center gap-1.5 text-slate-200 font-bold">
                                                  <span className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-[10px] font-mono text-slate-300 shrink-0">
                                                    {index + 1}
                                                  </span>
                                                  <span>{step.label}</span>
                                                </span>
                                                {step.amountText && (
                                                  <span
                                                    className={`font-mono tabular-nums font-bold text-amber-300 whitespace-nowrap ${
                                                      subtotalValue ? 'border-b border-slate-600 pb-0.5' : ''
                                                    }`}
                                                  >
                                                    {step.amountText}
                                                  </span>
                                                )}
                                              </div>
                                              {subtotalValue && (
                                                <div className="flex items-baseline justify-between gap-2 pl-6">
                                                  <span className="text-slate-400 font-semibold">計</span>
                                                  <span className="font-mono tabular-nums font-bold text-cyan-200 whitespace-nowrap">
                                                    {subtotalValue}
                                                  </span>
                                                </div>
                                              )}
                                            </div>

                                            {/* Right Ledger Column: Calculation Formula */}
                                            <div className="font-mono text-xs text-slate-200 tabular-nums whitespace-pre-wrap leading-relaxed bg-slate-900/55 border border-slate-800/80 rounded-lg px-3 py-2">
                                              {displayFormula}
                                            </div>
                                          </div>

                                          {/* Color-Coded Reasoning Supplement */}
                                          {step.note && (
                                            <div className={`rounded-lg border px-3 py-2 text-xs leading-relaxed ${tone.box}`}>
                                              <span
                                                className={`inline-flex items-center px-1.5 py-0.5 rounded border text-[10px] font-bold mr-2 align-middle ${tone.badge}`}
                                              >
                                                {tone.label}
                                              </span>
                                              <span className="align-middle">{step.note}</span>
                                            </div>
                                          )}
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="text-sm sm:text-base text-slate-100 leading-relaxed whitespace-pre-line font-mono bg-slate-900/60 border border-slate-800/80 rounded-lg p-4">
                            {currentStudyCard.back}
                          </div>
                        )}

                        {currentStudyCard.keyPoint && revealedStepCount >= cardSteps.length && (
                          <div className="rounded-lg bg-amber-500/10 border border-amber-500/35 px-4 py-3 text-xs text-amber-100 leading-relaxed">
                            <span className="font-bold text-amber-400 mr-2">合格の極意:</span>
                            {currentStudyCard.keyPoint}
                          </div>
                        )}
                      </div>

                      {/* Error Category Tagging if Struggled */}
                      {showErrorTagModalForCardId === currentStudyCard.id ? (
                        <div className="rounded-xl bg-rose-500/10 border border-rose-500/40 p-4 space-y-3.5">
                          <div className="text-xs font-bold text-rose-300">
                            ミス振り返り（論点タグ・8大失点原因から選択してAgainを記録）
                          </div>

                          {/* Selectable & User-Addable Mistake Tags */}
                          <div className="space-y-2 rounded-lg bg-slate-950/70 border border-slate-800 p-3">
                            <div className="flex items-center justify-between text-[11px] text-slate-300 font-semibold">
                              <span className="inline-flex items-center gap-1.5">
                                <Tag className="w-3.5 h-3.5 text-amber-400" />
                                <span>該当する論点・ミスタグ（複数選択可）</span>
                              </span>
                              <span className="text-slate-500 tabular-nums">
                                選択中: {selectedMistakeTags.length}件
                              </span>
                            </div>

                            <div className="flex flex-wrap gap-1.5">
                              {allAvailableMistakeTags.map((tagLabel) => {
                                const isSelected = selectedMistakeTags.includes(tagLabel);
                                const isCustom = customMistakeTags.includes(tagLabel);
                                return (
                                  <button
                                    key={tagLabel}
                                    type="button"
                                    onClick={() => toggleSelectedMistakeTag(tagLabel)}
                                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors ${
                                      isSelected
                                        ? 'bg-rose-500/25 border-rose-400 text-rose-200'
                                        : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'
                                    }`}
                                  >
                                    <span>{tagLabel}</span>
                                    {isCustom && (
                                      <span
                                        role="button"
                                        tabIndex={0}
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleDeleteCustomMistakeTag(tagLabel);
                                        }}
                                        onKeyDown={(e) => {
                                          if (e.key === 'Enter' || e.key === ' ') {
                                            e.preventDefault();
                                            e.stopPropagation();
                                            handleDeleteCustomMistakeTag(tagLabel);
                                          }
                                        }}
                                        title="カスタムタグを削除"
                                        className="ml-0.5 text-slate-400 hover:text-rose-300"
                                      >
                                        <X className="w-3 h-3" />
                                      </span>
                                    )}
                                  </button>
                                );
                              })}
                            </div>

                            <div className="flex gap-2 pt-1">
                              <input
                                type="text"
                                value={newMistakeTagInput}
                                onChange={(e) => setNewMistakeTagInput(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    handleAddCustomMistakeTag();
                                  }
                                }}
                                placeholder="新しいミス振り返りタグを追加（例: 34条・家屋対象外）"
                                className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
                              />
                              <button
                                type="button"
                                onClick={handleAddCustomMistakeTag}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold shrink-0"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                <span>追加</span>
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {MISTAKE_CAUSE_LIST.map((cause) => (
                              <button
                                key={cause.id}
                                type="button"
                                onClick={() => {
                                  const nextLogs = StorageService.saveAnkiMistakeLog(
                                    currentStudyCard.id,
                                    cause.id as AnkiMistakeLog['lastCategory'],
                                    selectedMistakeTags,
                                    [cause.id]
                                  );
                                  setMistakeLogs(nextLogs);
                                  handleRateCard('again', cause.id, [cause.id]);
                                }}
                                className="flex flex-col text-left p-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-rose-500/30 text-xs transition-colors"
                              >
                                <span className="font-bold text-rose-300">{cause.label}</span>
                                <span className="text-[11px] text-slate-400 mt-0.5">{cause.desc}</span>
                              </button>
                            ))}
                          </div>
                          <button
                            type="button"
                            onClick={() => setShowErrorTagModalForCardId(null)}
                            className="text-xs text-slate-400 hover:text-slate-200 underline"
                          >
                            キャンセルして通常評価に戻る
                          </button>
                        </div>
                      ) : queueScope === 'all' ? (
                        <div className="space-y-2 rounded-xl border border-cyan-500/35 bg-cyan-950/20 p-3">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-cyan-200">
                            <span className="font-bold">Cram臨時確認（FSRSの期日・記憶状態・レビュー履歴は更新されません）</span>
                            <button
                              type="button"
                              onClick={() => handleRateCard('good', 'none')}
                              className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xs"
                            >
                              確認完了 · 次のカードへ →
                            </button>
                          </div>
                        </div>
                      ) : (
                        fsrsPreviews && (
                          <div className="space-y-2.5">
                            <div className="flex items-center justify-between text-xs text-slate-400 px-1 flex-wrap gap-1">
                              <span>
                                FSRS-7 4段階評価（{currentCardFsrsMeta?.typeMeta.label}基準 · 忘却時は必ずAgain／Hard禁止）
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedMistakeTags(mistakeLogs[currentStudyCard.id]?.tags || []);
                                  setNewMistakeTagInput('');
                                  setShowErrorTagModalForCardId(currentStudyCard.id);
                                }}
                                className="text-rose-400 hover:text-rose-300 font-semibold"
                              >
                                ⚠️ 8大失点原因・ミスタグを記録して Again
                              </button>
                            </div>
                            {currentCardFsrsMeta && (
                              <div className="text-[11px] text-slate-400 bg-slate-950/60 border border-slate-800 rounded-lg px-3 py-1.5">
                                <strong className="text-rose-300">Again基準:</strong> {currentCardFsrsMeta.typeMeta.againRule}
                              </div>
                            )}
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                              <button
                                type="button"
                                onClick={() => handleRateCard('again', 'none')}
                                title={RATING_GUIDE_ITEMS[0].sub}
                                className="min-h-[60px] flex flex-col items-center justify-center rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/35 px-3 py-2 text-rose-300 transition-colors"
                              >
                                <span className="text-xs font-bold">1. Again (忘却)</span>
                                <span className="text-[11px] text-rose-300/90 font-mono mt-0.5">{fsrsPreviews.again.label}</span>
                                <span className="text-[9px] text-rose-300/70 mt-0.5">忘却・要件欠落</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleRateCard('hard', 'none')}
                                title={RATING_GUIDE_ITEMS[1].sub}
                                className="min-h-[60px] flex flex-col items-center justify-center rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/35 px-3 py-2 text-amber-300 transition-colors"
                              >
                                <span className="text-xs font-bold">2. Hard (苦労正答)</span>
                                <span className="text-[11px] text-amber-300/90 font-mono mt-0.5">{fsrsPreviews.hard.label}</span>
                                <span className="text-[9px] text-amber-300/70 mt-0.5">苦労して正答</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleRateCard('good', 'none')}
                                title={RATING_GUIDE_ITEMS[2].sub}
                                className="min-h-[60px] flex flex-col items-center justify-center rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 px-3 py-2 text-emerald-300 transition-colors"
                              >
                                <span className="text-xs font-bold">3. Good (普通)</span>
                                <span className="text-[11px] text-emerald-300/90 font-mono mt-0.5">{fsrsPreviews.good.label}</span>
                                <span className="text-[9px] text-emerald-300/70 mt-0.5">通常の労力で正答</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleRateCard('easy', 'none')}
                                title={RATING_GUIDE_ITEMS[3].sub}
                                className="min-h-[60px] flex flex-col items-center justify-center rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/35 px-3 py-2 text-cyan-300 transition-colors"
                              >
                                <span className="text-xs font-bold">4. Easy (即答)</span>
                                <span className="text-[11px] text-cyan-300/90 font-mono mt-0.5">{fsrsPreviews.easy.label}</span>
                                <span className="text-[9px] text-cyan-300/70 mt-0.5">迷いなく即答</span>
                              </button>
                            </div>
                          </div>
                        )
                      )}
                    </div>
                  )}
                </div>
              ) : (
                /* Session Complete State */
                <div className="bg-[#111827] border border-slate-800 rounded-xl p-8 text-center space-y-4">
                  <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-amber-500/15 text-amber-400">
                    <Sparkles className="w-7 h-7" />
                  </div>
                  <div className="space-y-1.5">
                    <h2 className="text-lg font-black text-slate-100">
                      本日のFSRS復習キューを完了しました！
                    </h2>
                    <p className="text-xs text-slate-400">
                      選択中のデッキにおける本日期日カード・当日新規上限分をすべて処理しました（処理 {sessionReviewedCount}回 · Again {sessionAgainCount}回 · 期限前除外 {fsrsQueueBreakdown.futureExcludedCount}枚）。
                    </p>
                    {fsrsQueueBreakdown.learningWaitingCards.length > 0 && (
                      <p className="text-xs text-indigo-300 font-semibold pt-1">
                        ※ 数分後の再確認を待機中の学習ステップカードが {fsrsQueueBreakdown.learningWaitingCards.length}枚 あります。
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                    {fsrsQueueBreakdown.learningWaitingCards.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setLearnAheadWaiting(true)}
                        className="inline-flex items-center gap-1.5 px-5 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs min-h-[46px]"
                      >
                        <Clock className="w-4 h-4" />
                        <span>待機中の学習ステップをすぐ完了する ({fsrsQueueBreakdown.learningWaitingCards.length}枚)</span>
                      </button>
                    )}

                    {sessionReviewedCount > 0 && onRecordStudyTime && !loggedSessionSaved && (
                      <button
                        type="button"
                        onClick={handleLogAnkiStudy}
                        className="inline-flex items-center gap-1.5 px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs min-h-[46px]"
                      >
                        <Check className="w-4 h-4" />
                        <span>学習時間とセッション結果を記録する</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setQueueScope('all');
                        setAllPracticeCursorId(null);
                        setIsAnswerShown(false);
                      }}
                      className="inline-flex items-center gap-1.5 px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs border border-slate-700 min-h-[46px]"
                    >
                      <RotateCcw className="w-4 h-4 text-amber-400" />
                      <span>試験直前・臨時の全範囲確認 (Cram・FSRS非反映)</span>
                    </button>
                  </div>
                </div>
              )}
            </>
          )}

          {/* ================================================================
              ORGANIZE / LIST TAB
              ================================================================ */}
          {workspaceTab === 'organize' && (
            <div className="bg-[#111827] border border-slate-800 rounded-xl p-4 space-y-4">
              {/* Subject & Display Controls */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <button
                    type="button"
                    onClick={() => handleSelectDeck('all')}
                    className={`px-3 py-1.5 rounded-lg font-bold transition-colors whitespace-nowrap cursor-pointer border ${
                      selectedDeckPath === 'all'
                        ? 'bg-amber-500 text-slate-950 border-amber-400'
                        : 'bg-[#0B1120] text-slate-300 border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    全科目 ({organizeSubjectCounts.all})
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectDeck('住民税')}
                    className={`px-3 py-1.5 rounded-lg font-bold transition-colors whitespace-nowrap cursor-pointer border ${
                      selectedDeckPath === '住民税' || selectedDeckPath.startsWith('住民税::')
                        ? 'bg-amber-500/20 text-amber-200 border-amber-500/50'
                        : 'bg-[#0B1120] text-slate-300 border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    住民税 ({organizeSubjectCounts.resident})
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectDeck('酒税法')}
                    className={`px-3 py-1.5 rounded-lg font-bold transition-colors whitespace-nowrap cursor-pointer border ${
                      selectedDeckPath === '酒税法' || selectedDeckPath.startsWith('酒税法::')
                        ? 'bg-pink-500/20 text-pink-200 border-pink-500/50'
                        : 'bg-[#0B1120] text-slate-300 border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    酒税法 ({organizeSubjectCounts.liquor})
                  </button>
                  <span className="text-[11px] text-slate-400 ml-1">
                    表示中：<strong className="text-white tabular-nums">{organizeVisibleCards.length}</strong> /{' '}
                    <span className="tabular-nums">{organizeListCards.length}件</span>
                    {selectedDeckPath !== 'all' && (
                      <span className="text-slate-400 ml-1">({selectedDeckPath.replace(/::/g, ' › ')})</span>
                    )}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setOrganizeShowAnswers((v) => !v);
                    setOrganizeIndividualAnswerOverride({});
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors whitespace-nowrap cursor-pointer ${
                    organizeShowAnswers
                      ? 'bg-emerald-500/20 text-emerald-200 border-emerald-500/45 hover:bg-emerald-500/30'
                      : 'bg-[#0B1120] text-slate-300 border-slate-700 hover:text-white'
                  }`}
                >
                  {organizeShowAnswers ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  <span>{organizeShowAnswers ? '全カードの回答を表示中（隠す）' : '全カードの回答を一括表示'}</span>
                </button>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="問題文・回答・計算手順・ポイント・タグで検索..."
                    className="w-full bg-[#0B1120] border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-500 min-h-[42px]"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleDownloadTSV}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0B1120] hover:bg-slate-800 text-slate-300 text-xs font-semibold border border-slate-800 min-h-[42px] whitespace-nowrap cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>TSV出力</span>
                </button>
              </div>

              <div className="space-y-3">
                {organizeVisibleCards.map((card) => {
                  const subCfg =
                    fsrsSettings.perSubject[card.subjectId] || getDefaultSubjectFsrsConfig(card.subjectId);
                  const isAnswerVisible =
                    organizeIndividualAnswerOverride[card.id] !== undefined
                      ? organizeIndividualAnswerOverride[card.id]
                      : organizeShowAnswers;
                  return (
                    <OrganizeCardItem
                      key={card.id}
                      card={card}
                      isAnswerVisible={isAnswerVisible}
                      subjectFsrsConfig={subCfg}
                      nowTick={Math.floor(nowTick / 60000) * 60000}
                      onToggleAnswer={handleToggleOrganizeCardAnswer}
                      onPracticeCard={handlePracticeCardFromOrganize}
                      onEditCard={openEditCardModal}
                    />
                  );
                })}
                {organizeListCards.length === 0 && (
                  <div className="p-8 text-center text-xs text-slate-400 border border-dashed border-slate-800 rounded-xl">
                    該当するカードはありません（検索語やデッキ選択を変更してください）。
                  </div>
                )}
                {organizeVisibleCards.length < organizeListCards.length && (
                  <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => setOrganizeVisibleCount((c) => c + 20)}
                      className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-amber-300 transition-colors cursor-pointer"
                    >
                      さらに表示（+{Math.min(20, organizeListCards.length - organizeVisibleCards.length)}件 / 残り{' '}
                      {organizeListCards.length - organizeVisibleCards.length}件）
                    </button>
                    <button
                      type="button"
                      onClick={() => setOrganizeVisibleCount(organizeListCards.length)}
                      className="px-4 py-2.5 rounded-xl bg-[#0B1120] hover:bg-slate-800 border border-slate-800 text-xs font-semibold text-slate-300 transition-colors cursor-pointer"
                    >
                      すべて表示 ({organizeListCards.length}件)
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ================================================================
              FSRS-7 ANALYTICS DASHBOARD TAB
              ================================================================ */}
          {workspaceTab === 'stats' && dashboardMetrics && (
            <FsrsDashboardPanel
              metrics={dashboardMetrics}
              reviewLogs={reviewLogs}
              onFilterLeechCard={(cardId) => {
                const target = activeCards.find((c) => c.id === cardId);
                setSelectedDeckPath('all');
                setSearchQuery(target?.sourceExam || target?.front.slice(0, 16) || '');
                setWorkspaceTab('organize');
              }}
            />
          )}

          {/* ================================================================
              FSRS-7 SETTINGS & SAFE BULK RESCHEDULE TAB
              ================================================================ */}
          {workspaceTab === 'settings' && (
            <FsrsSettingsPanel
              settings={fsrsSettings}
              cards={activeCards}
              reviewLogs={reviewLogs}
              overdueCount={globalFsrsQueue.overdueCards.length}
              onSaveSettings={(next) => {
                const saved = StorageService.saveFsrsSettings(next);
                setFsrsSettings(saved);
                setFeedbackBanner('FSRS-7設定を保存しました（既存カードの期日は維持されます）。');
              }}
              onBulkRescheduleCards={(updatedCards, summary) => {
                onBatchUpsertAnkiCards(updatedCards);
                setNowTick(Date.now());
                setFeedbackBanner(summary);
              }}
            />
          )}
        </section>
      </div>

      {/* MODAL: CREATE DECK */}
      {isCreateDeckOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="bg-[#111827] border border-slate-800 rounded-2xl w-full max-w-md p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-100">新規デッキ作成（大 › 中 › 小）</h2>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">大カテゴリ</label>
                <input
                  type="text"
                  value={newDeckMajor}
                  onChange={(e) => setNewDeckMajor(e.target.value)}
                  className="w-full bg-[#0B1120] border border-slate-700 rounded-lg px-3 py-2 text-slate-100"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">中カテゴリ</label>
                <input
                  type="text"
                  value={newDeckMedium}
                  onChange={(e) => setNewDeckMedium(e.target.value)}
                  className="w-full bg-[#0B1120] border border-slate-700 rounded-lg px-3 py-2 text-slate-100"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">小カテゴリ（任意）</label>
                <input
                  type="text"
                  value={newDeckMinor}
                  onChange={(e) => setNewDeckMinor(e.target.value)}
                  placeholder="例: 第1回過去問"
                  className="w-full bg-[#0B1120] border border-slate-700 rounded-lg px-3 py-2 text-slate-100"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsCreateDeckOpen(false)}
                className="px-4 py-2 rounded-lg bg-slate-800 text-slate-300 text-xs font-semibold"
              >
                キャンセル
              </button>
              <button
                type="button"
                onClick={() => {
                  const path = buildDeckPath(newDeckMajor, newDeckMedium, newDeckMinor);
                  if (path && !customDecks.includes(path)) {
                    const next = [...customDecks, path];
                    setCustomDecks(next);
                    StorageService.saveCustomAnkiDecks(next);
                    setSelectedDeckPath(path);
                  }
                  setIsCreateDeckOpen(false);
                  setFeedbackBanner('新しいデッキを作成しました。');
                }}
                className="px-4 py-2 rounded-lg bg-amber-500 text-slate-950 text-xs font-bold"
              >
                作成する
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: EDIT / ADD CARD */}
      {isCardModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 overflow-y-auto">
          <div className="bg-[#111827] border border-slate-800 rounded-2xl w-full max-w-2xl p-6 space-y-4 my-8">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 className="text-base font-bold text-slate-100">
                {editingCard ? '演習カードの編集' : '新規演習カードの追加'}
              </h2>
              <button
                type="button"
                onClick={() => setIsCardModalOpen(false)}
                className="text-slate-400 hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCardModal} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">科目</label>
                  <select
                    value={cardSubjectId}
                    onChange={(e) => setCardSubjectId(e.target.value as SubjectId)}
                    className="w-full bg-[#0B1120] border border-slate-700 rounded-lg px-3 py-2 text-slate-100"
                  >
                    {(['resident', 'liquor', 'bookkeeping', 'financial'] as SubjectId[]).map((sid) => (
                      <option key={sid} value={sid}>
                        {SUBJECT_LABELS_JA[sid]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">カード種別（FSRS判定基準）</label>
                  <select
                    value={cardType}
                    onChange={(e) => setCardType(e.target.value as AnkiCardType)}
                    className="w-full bg-[#0B1120] border border-slate-700 rounded-lg px-3 py-2 text-slate-100"
                  >
                    {(Object.keys(CARD_TYPE_META) as AnkiCardType[]).map((ct) => (
                      <option key={ct} value={ct}>
                        {CARD_TYPE_META[ct].label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">紐付理論（任意）</label>
                  <select
                    value={cardTheoryId}
                    onChange={(e) => setCardTheoryId(e.target.value)}
                    className="w-full bg-[#0B1120] border border-slate-700 rounded-lg px-3 py-2 text-slate-100"
                  >
                    <option value="">（なし）</option>
                    {theories
                      .filter((t) => t.subjectId === cardSubjectId)
                      .map((t) => (
                        <option key={t.id} value={t.id}>
                          問{t.theoryNumber} {t.title}
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">大デッキ名</label>
                  <input
                    type="text"
                    value={cardMajor}
                    onChange={(e) => setCardMajor(e.target.value)}
                    required
                    className="w-full bg-[#0B1120] border border-slate-700 rounded-lg px-3 py-2 text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">中デッキ名</label>
                  <input
                    type="text"
                    value={cardMedium}
                    onChange={(e) => setCardMedium(e.target.value)}
                    required
                    className="w-full bg-[#0B1120] border border-slate-700 rounded-lg px-3 py-2 text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">小デッキ名</label>
                  <input
                    type="text"
                    value={cardMinor}
                    onChange={(e) => setCardMinor(e.target.value)}
                    className="w-full bg-[#0B1120] border border-slate-700 rounded-lg px-3 py-2 text-slate-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">出典元（例: 第1回（第72回））</label>
                  <input
                    type="text"
                    value={cardSourceExam}
                    onChange={(e) => setCardSourceExam(e.target.value)}
                    className="w-full bg-[#0B1120] border border-slate-700 rounded-lg px-3 py-2 text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">タグ（カンマ区切り）</label>
                  <input
                    type="text"
                    value={cardTag}
                    onChange={(e) => setCardTag(e.target.value)}
                    placeholder="例: 退職所得, 住民税"
                    className="w-full bg-[#0B1120] border border-slate-700 rounded-lg px-3 py-2 text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">目安分数（分・任意）</label>
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={cardEstimatedMinutes}
                    onChange={(e) => setCardEstimatedMinutes(e.target.value)}
                    placeholder="例: 3"
                    className="w-full bg-[#0B1120] border border-slate-700 rounded-lg px-3 py-2 text-slate-100"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-slate-300 font-semibold">表面（問題文・論点）</label>
                <textarea
                  value={cardFront}
                  onChange={(e) => setCardFront(e.target.value)}
                  rows={4}
                  required
                  placeholder="問題文や計算条件を入力..."
                  className="w-full bg-[#0B1120] border border-slate-700 rounded-lg p-3 text-slate-100 font-mono"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-slate-300 font-semibold">裏面（机モード解答・計算過程）</label>
                <textarea
                  value={cardBack}
                  onChange={(e) => setCardBack(e.target.value)}
                  rows={4}
                  required
                  placeholder="詳細な計算式や解説を入力..."
                  className="w-full bg-[#0B1120] border border-slate-700 rounded-lg p-3 text-slate-100 font-mono"
                />
              </div>

              {cardQualityReport &&
                (cardQualityReport.warnings.length > 0 ||
                  cardQualityReport.duplicateMatches.length > 0) && (
                  <div className="rounded-xl border border-amber-500/35 bg-amber-950/20 p-3 space-y-2 text-[11px]">
                    <div className="font-bold text-amber-300">カード品質チェック（1カード1論点・曖昧性・重複）</div>
                    {cardQualityReport.warnings.map((w, i) => (
                      <div key={`w-${i}`} className="text-amber-200/90">
                        • <strong>{w.title}:</strong> {w.detail}
                      </div>
                    ))}
                    {cardQualityReport.duplicateMatches.map((d) => (
                      <div key={d.id} className="text-rose-200/90">
                        • 類似カード候補 ({Math.round(d.similarity * 100)}%): {d.front.slice(0, 60)}
                      </div>
                    ))}
                    {cardQualityReport.splitSuggestions.length >= 2 && (
                      <div className="pt-1 flex flex-wrap items-center justify-between gap-2 border-t border-amber-500/20">
                        <span className="text-slate-300">
                          {cardQualityReport.splitSuggestions.length}件の原子カード分割案を検出しました（元カードは維持）
                        </span>
                        <button
                          type="button"
                          onClick={handleCreateSplitDraftCards}
                          className="px-2.5 py-1 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold"
                        >
                          分割案({cardQualityReport.splitSuggestions.length}枚)を追加作成
                        </button>
                      </div>
                    )}
                  </div>
                )}

              <div className="space-y-1">
                <label className="block text-slate-300 font-semibold">移動時間モード表面（思考プロセス用・任意）</label>
                <textarea
                  value={cardCommuteFront}
                  onChange={(e) => setCardCommuteFront(e.target.value)}
                  rows={2}
                  placeholder="移動時間用のシンプルな問いかけ..."
                  className="w-full bg-[#0B1120] border border-slate-700 rounded-lg p-3 text-slate-100"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-slate-300 font-semibold">合格の極意 / キーポイント（任意）</label>
                <input
                  type="text"
                  value={cardKeyPoint}
                  onChange={(e) => setCardKeyPoint(e.target.value)}
                  placeholder="本試験で絶対に落とせないトラップや要件..."
                  className="w-full bg-[#0B1120] border border-slate-700 rounded-lg px-3 py-2 text-slate-100"
                />
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-800">
                {editingCard && (
                  <button
                    type="button"
                    onClick={() => handleSoftDeleteCard(editingCard.id)}
                    className="px-4 py-2 rounded-lg bg-rose-500/15 text-rose-300 hover:bg-rose-500/25 text-xs font-semibold"
                  >
                    このカードを削除
                  </button>
                )}
                <div className="flex items-center gap-2 ml-auto">
                  <button
                    type="button"
                    onClick={() => setIsCardModalOpen(false)}
                    className="px-4 py-2 rounded-lg bg-slate-800 text-slate-300 text-xs font-semibold"
                  >
                    キャンセル
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs"
                  >
                    保存する
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {isCheatSheetModalOpen && (cheatSheetMatch || isRetirementAnkiCard(currentStudyCard)) && currentStudyCard && (
        <CheatSheetTopicModal
          isOpen={isCheatSheetModalOpen}
          card={currentStudyCard}
          match={cheatSheetMatch}
          onClose={() => setIsCheatSheetModalOpen(false)}
          onJumpToCheatSheet={
            onJumpToCalcCheatSheet
              ? () => {
                  setIsCheatSheetModalOpen(false);
                  onJumpToCalcCheatSheet();
                }
              : undefined
          }
          onJumpToRetirementMuscle={
            onJumpToRetirementMuscle
              ? () => {
                  setIsCheatSheetModalOpen(false);
                  onJumpToRetirementMuscle();
                }
              : undefined
          }
        />
      )}
    </div>
  );
});

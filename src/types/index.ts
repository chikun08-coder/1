export type SubjectId = 'resident' | 'liquor' | 'bookkeeping' | 'financial';

export interface SubjectInfo {
  id: SubjectId;
  name: string;
  shortName: string;
  badge: string;
  targetHours: number;
  currentHours: number;
  role: string;
  has2027Reform: boolean;
  color: string;
}

export type MistakeCauseId =
  | 'lack_of_knowledge'
  | 'recall_failure'
  | 'identification_miss'
  | 'observation_miss'
  | 'judgment_miss'
  | 'structure_gap'
  | 'execution_miss'
  | 'speed_shortage'
  | 'time_allocation_miss';

export type LegacyMistakeCategory = 'procedure_stalled' | 'calc_mistake' | 'misread';

export interface TheoryRecallChecks {
  title: boolean;
  headings: boolean;
  requirements: boolean;
  verbatim: boolean;
}

export type AdventureAbilityId =
  | 'observation'
  | 'identification'
  | 'retrieval'
  | 'judgment'
  | 'execution';

export interface TheoryPracticeLog {
  id: string;
  date: string;
  level: number;
  timeSeconds: number;
  score: number;
  reproductionRate: number;
  isPersonalBest: boolean;
  missingItems?: string[];
  feedback?: string;
  userAnswer?: string;
  nextDrillAction?: string;
  expressionFlaws?: string[];
  strengthsOverPrevious?: string[];
  source?: 'ai' | 'self';
  recallChecks?: TheoryRecallChecks;
  mistakeCauses?: MistakeCauseId[];
}

export interface TheorySubSection {
  num: string; // e.g. '[1]' or '(1)'
  heading: string;
  essence?: string; // 💡 ようはこういうこと（1行で本質をズバッと解説）
  mnemonic?: string; // 語呂合わせ
  deepDiveNote?: string; // 🔍 一字一句暗記・理屈の超解説トグル（受験生必見）
  body: string;
  keyPoints?: string[];
  status?: 'mastered' | 'learning' | 'weak'; // ◎ (mastered), ○ (learning), ❌ (weak)
  lockCount?: number; // 0: ❌, 1: ○, 2+: ◎ (2回連続で完璧)
  updatedAt?: number;
  isUserAction?: boolean;
  lastLockedAt?: string;
  diagram?: string; // 🗺️ 柱ごとの図解・構造ビジュアルフロー
  imageUrl?: string; // 🖼️ 柱ごとのビジュアルイメージ図（生成画像）
}

export interface TheoryParentSection {
  id: string;
  num: string; // e.g. '(1)', '(2)', '〔1〕', '〔2〕'
  heading: string;
  subSections: TheorySubSection[];
}

export interface TaxDifferenceItem {
  category: string;
  resident: string;
  incomeTax: string;
}

export interface StoryDialogue {
  speaker: string;
  avatar: string;
  text: string;
  side: 'left' | 'right';
}

export interface QuickKnockQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  tip: string;
}

export interface FlowStep {
  step: number;
  pillarNum?: string; // e.g. '[1]', '[2]'
  title: string;
  actor: string; // e.g. '👨 納税者', '🏛️ 市町村長', '🍶 蔵元'
  actionOrCondition: string; // 発動要件・前提事実
  judgment: string; // 税法上の判定基準
  outcome: string; // 結論・法的効果（課税/非課税/通知など）
  subNote?: string; // 語呂・実務注意点
}

export interface DailyQueueItem {
  id: string;
  theoryId: string;
  theoryNumber: string;
  theoryTitle: string;
  pillarNum: string;
  pillarHeading: string;
  taskType: 'quiz' | 'diagram' | 'cloze' | 'outline';
  reasonLabel: string;
  urgency: 'high' | 'medium' | 'normal';
  subSection: TheorySubSection;
  quickKnockQuestion?: QuickKnockQuestion;
  flowStep?: FlowStep;
}

export interface TheoryItem {
  id: string;
  theoryNumber: string; // '1-1', '1-2', '3-4', etc.
  subjectId: SubjectId;
  title: string;
  category: string;
  subCategory?: string; // 細分類タグ（例: '人的控除', '税額控除', '非課税・減免'）
  isRevised2027: boolean;
  standardMinutes: number;
  priorityRank: 'S' | 'A' | 'B' | 'D'; // S: 超最重要, A: 頻出・単体/応用本命, B: 標準, D: 直近本試験出題済（自動復習除外）
  priorityOrder: number; // 覚えるべき順序 (1, 2, 3...)
  examRankNote: string; // 本試験出題ランキング、出題回数
  mnemonics: string[]; // 語呂合わせ一覧
  lv1Hint: string;
  lv2Outline: string[];
  lv3KeyRequirements: string[];
  lv4FullText: string;
  easyExplanation?: string; // 【1】超日常語訳・要するにこういうこと
  clozeKeywords?: string[]; // 【2】タップでめくる虫食い対象ワード
  storyDialogue?: StoryDialogue[]; // 【4】キャラクター吹き出し・ストーリー図解
  quickKnockQuestions?: QuickKnockQuestion[]; // 【5】3秒即答クイックノック
  flowSteps?: FlowStep[]; // 【6】柱の構造フロー図（各柱の判定ステップと結論）
  parentSections?: TheoryParentSection[];
  structuredSubSections?: TheorySubSection[];
  pillarStatuses?: Record<string, { status: 'mastered' | 'learning' | 'weak'; lockCount: number; updatedAt?: number; isUserAction?: boolean }>;
  taxDifferenceTable?: TaxDifferenceItem[];
  visualDiagram?: string;
  bestScore: number;
  bestTimeSeconds: number;
  currentStage: number; // 1 to 5
  lastPracticed?: string;
  history: TheoryPracticeLog[];
}

export type CalcStageId = 'read' | 'income' | 'deduction' | 'tax_credit' | 'write_verify';

export interface CalcStageLap {
  stageId: CalcStageId;
  label: string;
  targetSeconds: number;
  actualSeconds: number;
}

export interface CalcStageDefinition {
  id: CalcStageId;
  shortLabel: string;
  label: string;
  ratio: number;
  guide: string;
}

export interface PastExamTableBlock {
  unitNote?: string;
  headers: string[];
  rows: string[][];
}

export interface PastExamMaterialLine {
  id: string;
  text: string;
  notes?: string[];
  table?: PastExamTableBlock;
  hintText?: string;
  isReformed?: boolean;
}

export interface PastExamTaxpayerSection {
  id: string;
  name: string;
  dobOrAge: string;
  relationNote?: string;
  materials: PastExamMaterialLine[];
}

export interface PastExamTaxReformDiff {
  topic: string;
  oldValue: string;
  newValue: string;
  impactedPerson: string;
}

export interface PastExamTaxpayerResult {
  name: string;
  prefIncomeTax: number;
  prefPerCapita: number;
  prefTotal: number;
  muniIncomeTax: number;
  muniPerCapita: number;
  muniTotal: number;
  totalTax: number;
  specialCollectedPref: number;
  specialCollectedMuni: number;
  specialCollectedTotal: number;
  isExempt?: boolean;
  reformedChanged?: boolean;
  note?: string;
}

export interface PastExamProcessStep {
  sectionLabel: string;
  label: string;
  amountText: string;
  formula: string;
  importance: 'required' | 'omittable';
  points?: number;
  omitTip?: string;
  isReformedHighlight?: boolean;
}

export interface PastExamProcessBlock {
  personName: string;
  expectedPointsNote?: string;
  timeBudgetMinutes?: number; // 個別で解く時の目安（分）
  steps: PastExamProcessStep[];
}

export interface UserExamReflectionWrongPerson {
  name: string;
  userPref: number;
  correctPref: number;
  userMuni: number;
  correctMuni: number;
}

export interface UserExamReflectionHistoryEntry {
  id: string;
  recordedAt: number;
  date: string;
  solveScope: 'all' | 'person';
  personName?: string;
  timeSeconds?: number;
  matchedCount: number;
  totalCheckedCount: number;
  wrongPersons: UserExamReflectionWrongPerson[];
  mistakeTags: Record<string, string[]>;
  memo: string;
}

export interface UserExamReflection {
  examId: string;
  userAnswers: Record<string, { pref: string; muni: string }>;
  mistakeTags: Record<string, string[]>; // personName -> array of mistake reasons
  memo: string;
  updatedAt: number;
  history?: UserExamReflectionHistoryEntry[];
}

export interface PastExamExcerptPage {
  title: string;
  src: string;
}

export interface ResidentPastExamDetail {
  id: string;
  examNo: string;
  label: string;
  originalEraLabel: string;
  unifiedEraLabel: string;
  targetMinutes: number;
  priorityBadge: string;
  mainTopics: string[];
  promptLead: string;
  preconditions: string[];
  taxpayers: PastExamTaxpayerSection[];
  taxReformDiffs: PastExamTaxReformDiff[];
  ntaExamPoints: string[];
  examRoadNotes: string[];
  expectedScoreBreakdown: string;
  answerSummary: PastExamTaxpayerResult[];
  processBlocks: PastExamProcessBlock[];
  excerptImages: {
    problems: PastExamExcerptPage[];
    tacAnswers: PastExamExcerptPage[];
  };
  ntaPdfUrl?: string;
}

export type CalcSpeedPhase = 'accuracy_fix' | 'speed_shortening';

export interface CalcSpeedProgressionState {
  phase: CalcSpeedPhase;
  shortenedTargetMinutes?: number;
  shorteningLevel: number;
  dismissedAtStreak?: number;
  updatedAt: number;
}

export interface CalculationLog {
  id: string;
  date: string;
  timeSeconds: number;
  previousBestSeconds?: number;
  isCorrect: boolean;
  errorCategory: 'none' | MistakeCauseId | LegacyMistakeCategory;
  mistakeCauses?: MistakeCauseId[];
  isCompletedInTime?: boolean;
  memo: string;
  isPersonalBest: boolean;
  stageLaps?: CalcStageLap[];
  solveScope?: 'all' | 'person';
  personName?: string;
  targetMinutesUsed?: number;
  speedPhaseUsed?: CalcSpeedPhase;
  mistakeTags?: string[];
  wrongPersons?: UserExamReflectionWrongPerson[];
  practiceMode?: 'full' | 'recall_first' | 'rationale';
  isRetryAttempt?: boolean;
  retryPassed?: boolean;
  mistakeNoteId?: string;
  rationaleChecked?: boolean;
  rationalePassed?: boolean;
}

export interface CalculationItem {
  id: string;
  subjectId: SubjectId;
  title: string;
  category: string;
  targetMinutes: number;
  bestTimeSeconds: number;
  consecutiveCorrect: number;
  logs: CalculationLog[];
  speedState?: CalcSpeedProgressionState;
  personSpeedStates?: Record<string, CalcSpeedProgressionState>;
  updatedAt?: number;
}

export type AnkiStudyMode = 'desk' | 'commute';
export type AnkiRating = 'again' | 'hard' | 'good' | 'easy';
export type AnkiStepTone = 'reason' | 'rule' | 'trap' | 'reform' | 'result';
export type AnkiCardType = 'verbatim' | 'concept' | 'number' | 'general';
export type FSRSCardState = 'new' | 'learning' | 'review' | 'relearning';
export type FSRSStateNumber = 0 | 1 | 2 | 3;

export interface FSRSMemorySnapshot {
  model: 'FSRS-7';
  state: FSRSStateNumber; // 0=New, 1=Learning, 2=Review, 3=Relearning
  stability: number;
  stabilityFast: number;
  difficulty: number;
  reps: number;
  lapses: number;
  learningStep: number;
  scheduledDays: number;
  dueIso: string;
  dueJstDate: string; // YYYY-MM-DD (Asia/Tokyo)
  lastReviewIso: string | null;
  desiredRetentionUsed: number;
  weightsVersion?: string;
}

export interface AnkiReviewLog {
  id: string;
  cardId: string;
  itemKind: 'anki' | 'theory';
  subjectId: SubjectId;
  deckName: string;
  rating: AnkiRating;
  ratingNum: 1 | 2 | 3 | 4;
  reviewedAtMs: number;
  reviewedAtIso: string;
  jstDate: string;
  reviewDurationMs: number;
  elapsedDays: number;
  scheduledDays: number;
  beforeState: {
    state: FSRSStateNumber;
    stability: number;
    stabilityFast: number;
    difficulty: number;
    retrievability: number;
    dueIso: string;
    learningStep: number;
  };
  afterState: {
    state: FSRSStateNumber;
    stability: number;
    stabilityFast: number;
    difficulty: number;
    dueIso: string;
    dueJstDate: string;
    learningStep: number;
  };
  desiredRetentionUsed: number;
  weightsVersion: string;
  isCram?: boolean;
  mistakeCauses?: MistakeCauseId[];
  recallChecks?: TheoryRecallChecks;
  estimatedSeconds?: number;
}

export interface SubjectFsrsConfig {
  desiredRetention: number; // 0.85 - 0.97 (default 0.90)
  dailyNewLimit: number;
  learningSteps: string[];
  relearningSteps: string[];
  maximumInterval: number;
  enableFuzz: boolean;
  weights: number[]; // FSRS-7 34-element weights
  weightsSource: 'default' | 'custom';
}

export interface FsrsSettings {
  version: 1;
  globalDailyNewLimit: number; // default 30
  notionToggleQuota: number; // default 3
  pauseNewCards: boolean;
  reviewPriorityMode: boolean;
  perSubject: Record<SubjectId, SubjectFsrsConfig>;
  preMigrationBackupAt?: string;
  updatedAt: number;
}

export interface AnkiCalcStep {
  stage: string;
  label: string;
  amountText?: string;
  formula: string;
  note?: string;
  noteTone?: AnkiStepTone;
  flowName?: string;
  flowStepLabels?: string[];
  flowStepNumbers?: number[];
  flowAction?: string;
}

export interface AnkiMistakeLog {
  cardId: string;
  lastCategory: MistakeCauseId | LegacyMistakeCategory;
  causes?: MistakeCauseId[];
  tags: string[];
  updatedAt: number;
  count: number;
}

export interface AnkiCard {
  id: string;
  subjectId: SubjectId;
  theoryId?: string;
  deckName: string; // 3-tier hierarchy e.g. '住民税::TAC過去問集::第1回 各種所得の金額'
  front: string; // 問題文（机・移動時間共通）
  back: string; // 解答・計算過程（フォールバック／TSV用テキスト）
  steps?: AnkiCalcStep[]; // 1つずつ表示できる思考過程・TAC計算過程ステップ
  estimatedMinutes?: number; // 問題ごとの目安分数
  commuteFront?: string; // 後方互換用
  commuteBack?: string; // 思考プロセス要約
  keyPoint?: string; // 1行の重要ポイント・ひっかけ注意
  sourceExam?: string; // 例: '1. 配当所得 (6問)'
  lapses?: number; // 忘却回数 (Again選択回数)
  isDeleted?: boolean; // ソフトデリート（同期復活防止）
  deckMovedAt?: number; // 手動移動タイムスタンプ
  tag: string;
  cardType?: AnkiCardType; // 'verbatim' | 'concept' | 'number' | 'general'
  fsrs?: FSRSMemorySnapshot; // FSRS-7 dual-trace memory state
  intervalDays: number;
  repetitions: number;
  easeFactor: number;
  learningStep?: number; // 0: 1回目(新規), 1: 2回目(10分後), 2: 卒業済(復習カード)
  relearning?: boolean; // 再学習中（忘却後 <10分ステップ）
  dueAt?: number; // 分単位スケジュールの次回期日(epoch ms)
  nextReviewDate: string;
  lastReviewedDate?: string;
  updatedAt?: number;
}

export interface StudySession {
  id: string;
  date: string;
  subjectId: SubjectId;
  minutes: number;
  type: 'theory' | 'calc' | 'anki' | 'lecture';
  notes: string;
}

export interface TrainerMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface MonthlyMilestone {
  monthKey: string; // '2026-11', '2026-12', '2027-01', ...
  label: string; // '2026年11月'
  phase: 'basic' | 'applied' | 'pre_exam' | 'exam';
  phaseName: string; // '基礎定着期', '応用展開期', '直前総仕上げ期', '本試験'
  targetMasteredPillars: number; // 目標暗記本数（◎）
  targetTotalHours: number; // 目標累計学習時間
  focusTheoriesNote: string; // 今月の重点論点
  updatedAt?: number;
}

export interface TheorySRSData {
  theoryId: string;
  intervalDays: number; // 互換用（FSRS算出日数も反映）
  level: number; // 1..5 互換用段階
  lastReviewedDate: string; // YYYY-MM-DD
  nextDueDate: string; // YYYY-MM-DD
  lapseCount: number; // 忘却回数
  cardType?: AnkiCardType;
  fsrs?: FSRSMemorySnapshot;
  updatedAt?: number;
}

export interface WeakCalcDiagnosis {
  calcId: string;
  subjectId: SubjectId;
  title: string;
  category: string;
  attempts: number;
  accuracyPercent: number;
  targetSeconds: number;
  bestSeconds: number;
  latestSeconds: number;
  targetGapSeconds: number; // positive = slower than target (exceeds target), negative = faster than target
  topErrorCategory: CalculationLog['errorCategory'];
  weakScore: number;
  reasonLabel: string;
}

export interface CalcStageBottleneck {
  stageId: CalcStageId;
  label: string;
  samples: number;
  avgActualSeconds: number;
  avgTargetSeconds: number;
  avgDeltaSeconds: number;
  ratioPercent: number;
}

export interface AchievementBadge {
  id: string;
  title: string;
  description: string;
  category: 'streak' | 'theory' | 'calc' | 'hours';
  unlocked: boolean;
  progressText: string;
  progressPercent: number;
  accentColor: string;
}

export interface PersonalRecordItem {
  id: string;
  label: string;
  valueText: string;
  subText: string;
  accentColor: string;
}

export interface PassRankInfo {
  rank: 'E' | 'D' | 'C' | 'B' | 'A';
  title: string;
  nextTitle: string;
  xpPercent: number;
  summary: string;
}

export interface TomorrowMenuItem {
  id: string;
  timeSlot: string;
  subjectId: SubjectId;
  type: 'theory' | 'calc' | 'anki';
  targetId?: string;
  title: string;
  targetMinutes: number;
  reason: string;
}

export interface AITrainerAnalysisResult {
  generatedAt: string;
  overallStatus: string;
  paceVerdict: string;
  subjectInsights: {
    residentWeakPillars: string[];
    liquorUnmemorized: string[];
    bookkeepingAndFinancialNote: string;
  };
  tomorrowMenu: TomorrowMenuItem[];
}

export interface AbilityScoreItem {
  id: AdventureAbilityId;
  label: string;
  subLabel: string;
  score: number | null; // 0-100, null when insufficient samples
  sampleCount: number;
  weakCauseCount: number;
  hint: string;
}

export interface GrowthKpiComparison {
  id:
    | 'accuracy'
    | 'recall'
    | 'theory_repro'
    | 'avg_time'
    | 'mistake_rate'
    | 'relapse_rate'
    | 'in_time_completion';
  label: string;
  baselineLabel: string;
  baselineText: string;
  latestLabel: string;
  latestText: string;
  deltaText: string;
  isImproved: boolean | null;
  sampleCount: number;
}

export interface AdventureWeakTopicItem {
  id: string;
  kind: 'theory' | 'calc' | 'anki';
  subjectId: SubjectId;
  targetId: string;
  title: string;
  priorityScore: number;
  accuracyPercent: number | null;
  relapseRatePercent: number | null;
  avgSeconds: number | null;
  targetSeconds: number | null;
  retrievabilityPercent: number | null;
  lapses: number;
  topCauses: MistakeCauseId[];
  reasonBadges: string[];
  recommendedAction: string;
}

export interface AdventureOsSnapshot {
  totalMistakeEvents: number;
  causeCounts: Record<MistakeCauseId, number>;
  topCauses: Array<{ id: MistakeCauseId; count: number; percent: number }>;
  abilities: AbilityScoreItem[];
  kpis: GrowthKpiComparison[];
  theoryRecallSummary: {
    sampleCount: number;
    titleRate: number | null;
    headingsRate: number | null;
    requirementsRate: number | null;
    verbatimRate: number | null;
    avgRecallSeconds: number | null;
    relapseRate: number | null;
  };
  subjectSummaries: Array<{
    subjectId: SubjectId;
    accuracyPercent: number | null;
    relapseRatePercent: number | null;
    inTimeCompletionPercent: number | null;
    weakCount: number;
    mistakeCount: number;
  }>;
  weakTopics: AdventureWeakTopicItem[];
}

// ============================================================================
// zei-fit Learning OS Extensions (■1 - ■12)
// ============================================================================

export type TheoryFiveStageId =
  | 'understanding'
  | 'pillar'
  | 'cumulative'
  | 'blank_recall'
  | 'application';

export interface TheoryFiveStageRecord {
  completed: boolean;
  completedAt?: string;
  score?: number;
  method?: string;
  attempts: number;
  lastAttemptAt?: string;
}

export interface TheoryFiveStageProgress {
  theoryId: string;
  stages: Record<TheoryFiveStageId, TheoryFiveStageRecord>;
  cumulativeMaxPillarIndex: number; // Highest pillar index reached cleanly in cumulative mode
  updatedAt: number;
}

export type ThreeDaySlotId =
  | 'day1_am'
  | 'day1_pm'
  | 'day2_am'
  | 'day2_pm'
  | 'day3_am'
  | 'day3_pm';

export interface ThreeDaySlotRecord {
  slotId: ThreeDaySlotId;
  dayNumber: 1 | 2 | 3;
  meridiem: 'am' | 'pm';
  scheduledDate: string; // YYYY-MM-DD (JST)
  completed: boolean;
  completedAt?: string;
  recallScore?: number; // 0-100
  note?: string;
}

export interface ThreeDayRetentionSchedule {
  theoryId: string;
  startedDate: string; // YYYY-MM-DD (JST)
  slots: Record<ThreeDaySlotId, ThreeDaySlotRecord>;
  status: 'active' | 'needs_reinforcement' | 'retained';
  updatedAt: number;
}

export type MistakeNoteSourceKind = 'calc' | 'theory' | 'anki' | 'past_exam';

export type MistakeLinkedTargetKind = 'cheat_sheet' | 'theory' | 'calc' | 'retirement_studio';

export interface MistakeLinkedTarget {
  kind: MistakeLinkedTargetKind;
  id: string;
  label: string;
  subLabel?: string;
}

export interface MistakeSupplementRecord {
  missingKnowledge: string;
  absolutePreventionRule: string;
  linkedTargets?: MistakeLinkedTarget[];
  updatedAt: number;
}

export interface MistakeNoteRetestRecord {
  id: string;
  date: string;
  passed: boolean;
  note?: string;
}

export interface MistakeNoteRecord {
  id: string;
  subjectId: SubjectId;
  sourceKind: MistakeNoteSourceKind;
  sourceId?: string;
  topic: string;
  wrongJudgment: string;
  correctJudgment: string;
  cause: MistakeCauseId;
  nextCheckPoint: string;
  linkedTargets?: MistakeLinkedTarget[];
  relapseCount: number;
  priorityScore: number;
  status: 'active' | 'overcome';
  overcomeAt?: string;
  retestHistory: MistakeNoteRetestRecord[];
  createdAt: number;
  updatedAt: number;
}

export type TheoryDiffSegmentKind = 'match' | 'missing' | 'wrong' | 'order_mismatch' | 'stt_likely';

export interface TheoryDiffSegment {
  kind: TheoryDiffSegmentKind;
  expected: string;
  actual: string;
  note?: string;
}

export interface TheoryDiffResult {
  accuracyPercent: number;
  verbatimAccuracyPercent: number;
  matchedCount: number;
  missingCount: number;
  wrongCount: number;
  orderMismatchCount: number;
  sttHomophoneCount: number;
  segments: TheoryDiffSegment[];
  missingPhrases: string[];
  sttSuspectedPhrases: Array<{ expected: string; actual: string }>;
}

export interface TheoryAiSupportRequirementMeaning {
  term: string;
  meaning: string;
  basisQuote: string;
}

export interface TheoryAiSupportQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  basisQuote: string;
  explanation: string;
}

export interface TheoryAiSupportResponse {
  theoryId: string;
  generatedAt: string;
  originalQuotes: string[];
  purposeAndBackground: string;
  mechanismExplanation: string;
  concreteExample: string;
  comparisonExample: string;
  requirementsMeanings: TheoryAiSupportRequirementMeaning[];
  verificationCaveats: string[];
  comprehensionQuestions: TheoryAiSupportQuestion[];
  answerToUserQuestion?: string;
}

export interface TheoryAiSupportHistoryEntry {
  id: string;
  question?: string;
  savedAt: number;
  response: TheoryAiSupportResponse;
  quizAnswers?: Record<number, number>;
  quizSubmitted?: boolean;
  quizScorePercent?: number;
}

export interface TheoryAiSupportRecord {
  theoryId: string;
  latestEntryId: string;
  history: TheoryAiSupportHistoryEntry[];
  updatedAt: number;
}

export interface DailyPriorityActionItem {
  id: string;
  kind: 'three_day' | 'mistake_note' | 'theory_stage' | 'calc_review' | 'theory_stale';
  badge: '新規' | '復習' | '維持復習' | '3日定着' | '弱点克服';
  subjectId: SubjectId;
  title: string;
  reason: string;
  estimatedMinutes: number;
  urgencyScore: number;
  targetTheoryId?: string;
  targetCalcId?: string;
  targetMistakeNoteId?: string;
  targetThreeDaySlot?: ThreeDaySlotId;
  recommendedMode?: 'cumulative' | 'voice_recall' | 'ai_support' | 'efficiency_calc' | 'mistake_retest';
}


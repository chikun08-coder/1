import { AnkiCardType } from '../types';

export type CheatSheetStageId = 'step1' | 'step2' | 'step3' | 'step4' | 'step5';

export interface CheatSheetTable {
  caption: string;
  headers: string[];
  rows: Array<{
    cells: string[];
    highlightR9?: boolean;
  }>;
  footnote?: string;
}

export interface CheatSheetBlock {
  id: string;
  title: string;
  keyRule: string;
  isR9Point?: boolean;
  bullets?: string[];
  table?: CheatSheetTable;
}

export interface CheatSheetStage {
  id: CheatSheetStageId;
  roman: string;
  title: string;
  subtitle: string;
  accentColor: string;
  quickFormula: string;
  blocks: CheatSheetBlock[];
}

export interface MasterFlowStage {
  id: CheatSheetStageId;
  roman: string;
  title: string;
  input: string;
  compute: string;
  deduct: string;
  output: string;
  roundingRule: string;
  colorText: string;
  colorBorder: string;
  colorBg: string;
}

export interface ProcessDiagramStep {
  stepNum?: string;
  title: string;
  formulaOrRule: string;
  subNote?: string;
  tone?: 'default' | 'accent' | 'warn' | 'reform';
}

export interface ProcessVisualDiagram {
  id:
    | 'loss-offset'
    | 'deduction-order'
    | 'comprehensive-vs-separate'
    | 'special-deduction-pos'
    | 'tax-credit-order'
    | 'rounding-timing';
  title: string;
  shortTitle: string;
  stageId: CheatSheetStageId;
  summary: string;
  steps: ProcessDiagramStep[];
  exceptionStrip?: {
    title: string;
    items: string[];
  };
}

export interface QuickTableRow {
  bracket: string;
  criterion?: string;
  formula: string;
  deductionOrRate: string;
  trapNote?: string;
  roundingRule?: string;
  highlightR9?: boolean;
  needsCheck?: boolean;
}

export interface CheatSheetQuickTable {
  id: string;
  caption: string;
  selectionCriterion: string;
  headers: string[];
  rows: QuickTableRow[];
  footnote?: string;
}

export interface TopicKpiFigure {
  value: string;
  label: string;
  sub?: string;
  tone?: 'cyan' | 'amber' | 'emerald' | 'rose';
}

export interface TopicDiffComparison {
  label: string;
  oldValue: string;
  newValue: string;
  note?: string;
  needsCheck?: boolean;
}

export interface LawAuditNote {
  id: string;
  topicId: string;
  title: string;
  originalText: string;
  issue: string;
  sourceEvidence: string;
  proposedCorrection: string;
}

export interface AnkiCandidateSeed {
  id: string;
  front: string;
  back: string;
  keyPoint: string;
  cardType: AnkiCardType;
  tag: string;
  deckName: string;
}

export interface CheatSheetTopic {
  id: string;
  stageId: CheatSheetStageId;
  stageLabel: string;
  title: string;
  priority: 'S' | 'A' | 'B';
  isR9Point?: boolean;
  hasVerificationFlag?: boolean;
  kpiFigures?: TopicKpiFigure[];
  diffComparisons?: TopicDiffComparison[];
  /** LEVEL 1: 3秒判定（1〜3行・数値/矢印/比較優先） */
  level1Lines: Array<{
    condition: string;
    result: string;
    emphasis?: boolean;
  }>;
  /** LEVEL 2: 背景・理解（原則1〜2文） */
  level2Reason: string;
  /** LEVEL 3: 詳細・例外・速算表（折りたたみ） */
  level3Details: Array<{
    heading: string;
    points: string[];
  }>;
  tables?: CheatSheetQuickTable[];
  /** 間違えやすいポイント（試験トラップのみ分離表示） */
  traps: string[];
  /** 要確認法令・改正注記 */
  verificationNotes?: LawAuditNote[];
  /** 既存計算Muscle+ / Ankiデータとの連動メタ */
  linkage: {
    keywords: string[];
    deckPath?: string;
    sourceExamFilter?: string;
    mistakeTagPatterns: string[];
    calcIds: string[];
  };
  /** 選択式Anki追加候補（0〜2枚、1論点1カードのみ） */
  ankiCandidates: AnkiCandidateSeed[];
}

export const MASTER_FLOW_STAGES: MasterFlowStage[] = [
  {
    id: 'step1',
    roman: 'Ⅰ',
    title: '各種所得の金額',
    input: '各種収入金額・源泉徴収票・支払調書・帳簿明細',
    compute: '10種類の所得区分ごとに「収入 − 必要経費（又は法定控除）」を算定',
    deduct: '青色特別控除 / 給与・公的年金等控除 / 総合譲渡・山林・一時の50万控除',
    output: '各種所得の金額（総合 / 一時・総長 / 分離土地 / 分離株式 / 退職）',
    roundingRule: '一般退職所得＝(収入−控除)×1/2後に1,000円未満切捨',
    colorText: 'text-cyan-300',
    colorBorder: 'border-cyan-500/40',
    colorBg: 'bg-cyan-950/20',
  },
  {
    id: 'step2',
    roman: 'Ⅱ',
    title: '課税標準',
    input: 'Ⅰで算出した各種所得（現年分離の退職所得は翌年度課税標準に不算入）',
    compute: '損益通算（不・事・総譲・山林）＋ 総合長期・一時×1/2 ＋ 繰越控除',
    deduct: '所得金額調整控除（給与所得から控除）＋ 非課税判定（135万 / 35万基準）',
    output: '総所得金額・山林所得・分離長期/短期・上場配当・株式譲渡',
    roundingRule: '各課税標準ベースを集計（1/2乗算・通算後の端数はこの段階ではそのまま保持）',
    colorText: 'text-emerald-300',
    colorBorder: 'border-emerald-500/40',
    colorBg: 'bg-emerald-950/20',
  },
  {
    id: 'step3',
    roman: 'Ⅲ',
    title: '所得控除',
    input: 'Ⅱの合計所得金額 / 総所得金額等・家族情報・各種控除証明書',
    compute: '物的控除(6種) ＋ 人的控除(8種)をR9基準(62万/89万/123万)で判定',
    deduct: '雑損・医療費(orセルフメ)・社保・小規模・生保・地震・障害・寡婦/ひとり親・勤労・配(特)・扶養・特定親族・基礎43万',
    output: '所得控除合計額（および調整控除用の「人的控除の差」リスト）',
    roundingRule: '生保・地震・医療費の算定端数は法規定に従い円未満調整',
    colorText: 'text-amber-300',
    colorBorder: 'border-amber-500/40',
    colorBg: 'bg-amber-950/20',
  },
  {
    id: 'step4',
    roman: 'Ⅳ',
    title: '課税所得金額',
    input: 'Ⅱの課税標準（所得区分別）と Ⅲの所得控除合計額',
    compute: '総所得→山林→分短→分長→上場配→株譲→先物の順に所得控除を控除',
    deduct: '分離土地建物の特別控除（3,000万 / 100万 / 5,000万）はここで控除！',
    output: '課税総所得金額・課税長期譲渡所得金額・課税株式等譲渡所得金額 等',
    roundingRule: '各課税所得区分ごとに 1,000円未満切捨',
    colorText: 'text-purple-300',
    colorBorder: 'border-purple-500/40',
    colorBg: 'bg-purple-950/20',
  },
  {
    id: 'step5',
    roman: 'Ⅴ',
    title: '納付税額',
    input: 'Ⅳの各課税所得金額（県民税・市民税別）',
    compute: '算出所得割(10% / 5% / 9% / 4%) − 税額控除（調整→配当→住宅→寄附→配当株割）',
    deduct: '均等割(県1,000円・市3,000円 ※森林環境税除外)を加算、年金特別徴収等を区分',
    output: '納付すべき県民税額・市民税額（＋該当時は現年分離退職の特別徴収税額）',
    roundingRule: '寄附特例＝円未満切上 ／ 所得割確定・納付税額・年金仮徴収＝100円未満切捨',
    colorText: 'text-rose-300',
    colorBorder: 'border-rose-500/40',
    colorBg: 'bg-rose-950/20',
  },
];

export const PROCESS_VISUAL_DIAGRAMS: ProcessVisualDiagram[] = [
  {
    id: 'loss-offset',
    title: '損益通算の順序（不・事・山・譲）と不可ライン',
    shortTitle: '1. 損益通算順序',
    stageId: 'step2',
    summary: '経常所得グループの通算（第1次）→ 総合譲渡・一時との通算（第2次）→ 山林・退職への順で機械的に流す。',
    steps: [
      {
        stepNum: 'STEP 1',
        title: '経常所得（不動産・事業）の赤字',
        formulaOrRule: '① 他の経常所得（利・配・給・雑）と通算 → ② 一時・総合長期譲渡(1/2後) → ③ 山林 → ④ 退職',
        subNote: '※不動産赤字のうち「土地等取得負債利子」は先に切り捨て（通算不可）',
        tone: 'accent',
      },
      {
        stepNum: 'STEP 2',
        title: '総合譲渡所得の赤字',
        formulaOrRule: '① まず総合譲渡内部（短期⇔長期）で通算 → ② 一時所得(1/2前) → ③ 経常所得 → ④ 山林 → ⑤ 退職',
        subNote: '※特別控除50万円は通算後の黒字から短期優先で控除',
        tone: 'default',
      },
      {
        stepNum: 'STEP 3',
        title: '山林所得の赤字',
        formulaOrRule: '① 経常所得 → ② 総合譲渡・一時所得(1/2後) → ③ 退職所得',
        tone: 'default',
      },
    ],
    exceptionStrip: {
      title: '損益通算 絶対不可の6項目',
      items: [
        '配当・給与・一時・雑所得の赤字（雑所得内部の黒字と赤字は通算可）',
        '不動産赤字のうち土地等取得負債利子相当額',
        '分離課税（土地建物譲渡）の赤字（分離土地内部のみ通算）',
        '一般株式等と上場株式等の間の譲渡損益通算（上場株譲渡損は分離上場配当・特定公社債利子とは通算可）',
        '1個/1組30万円以下の生活通常動産（書画・骨董等）の譲渡損（非課税のため損もなし）',
        '生活に通常必要でない資産（別荘・競走馬・ゴルフ会員権等）の譲渡損と他所得（総合譲渡内は可）',
      ],
    },
  },
  {
    id: 'deduction-order',
    title: '所得控除の控除順序（Ⅳ 課税所得金額）',
    shortTitle: '2. 所得控除順序',
    stageId: 'step4',
    summary: '雑損控除を含むすべての所得控除（物的6＋人的8）は、経常・臨時の区別なく同一の順序で順次控除する。',
    steps: [
      {
        stepNum: '第1順位',
        title: '総所得金額（総合課税の合計）',
        formulaOrRule: 'まずここから全額控除（引ききれなければ次順位へ）',
        tone: 'accent',
      },
      {
        stepNum: '第2順位',
        title: '山林所得金額',
        formulaOrRule: '総所得から引ききれない残額を控除',
        tone: 'default',
      },
      {
        stepNum: '第3〜4順位',
        title: '分離短期譲渡 → 分離長期譲渡',
        formulaOrRule: '分離土地建物の譲渡所得から特別控除（3,000万/100万/5,000万）を控除し、なお残額があれば総所得・山林から引ききれなかった所得控除を順次控除',
        subNote: '※分離土地の特別控除(3,000万/100万/5,000万)と所得控除はいずれもⅣ段階で控除',
        tone: 'warn',
      },
      {
        stepNum: '第5〜7順位',
        title: '上場株式等配当(分離) → 株式等譲渡 → 先物取引',
        formulaOrRule: '⑤ 上場株式等の配当 → ⑥ 株式等譲渡所得金額 → ⑦ 先物取引に係る雑所得等',
        subNote: '※退職所得(現年分離)からは年中に他に所得がない等の例外を除き翌年度所得割の控除順序には原則入らない',
        tone: 'default',
      },
    ],
  },
  {
    id: 'comprehensive-vs-separate',
    title: '総合課税 vs 分離課税の分岐・合流マップ',
    shortTitle: '3. 総合 vs 分離',
    stageId: 'step1',
    summary: '同じ「配当」「譲渡」でも選択や資産の種類によって合算先と税率がまったく異なる。',
    steps: [
      {
        stepNum: '総合課税',
        title: '利(国外)・配(非上場/大口/総合選択)・不・事・給・雑・総譲・一時',
        formulaOrRule: '合算後 10%（県4%・市6%）｜ 総合長期譲渡と一時所得のみ Ⅱで ×1/2',
        subNote: '総合配当には「配当控除」あり。株式譲渡損との通算は不可',
        tone: 'accent',
      },
      {
        stepNum: '分離(土地建物)',
        title: '分離短期(5年以下) / 分離長期(5年超 ※1/1判定)',
        formulaOrRule: '一般短期 9%（県3.6/市5.4）・一般長期 5%（県2/市3）・軽減居住用/優良 4%（2,000万超5%）',
        subNote: '他所得と損益通算不可。特別控除は Ⅳ で控除',
        tone: 'default',
      },
      {
        stepNum: '分離(金融)',
        title: '特定公社債利子・上場株式等配当(分離選択)・株式等譲渡',
        formulaOrRule: '一律 5%（県2%・市3%）｜ 配当割・株譲割 5% が特別徴収済なら Ⅴ で税額控除',
        subNote: '上場株譲渡損は分離上場配当・特定公社債利子と通算可（一般株⇔上場株は不可）',
        tone: 'default',
      },
      {
        stepNum: '現年分離 / 除外',
        title: '退職所得（現年分離）・国内預貯金利子（利子割5%完結）',
        formulaOrRule: '退職＝現年分として 4%/6% を Ⅴ の特別徴収欄へ（翌年度所得割に含めない）',
        subNote: '国内預貯金利子は県民税利子割5%で課税関係完結（所得割除外）',
        tone: 'warn',
      },
    ],
  },
  {
    id: 'special-deduction-pos',
    title: '特別控除の適用位置（Ⅰ vs Ⅱ vs Ⅳ）',
    shortTitle: '4. 特別控除の位置',
    stageId: 'step4',
    summary: '「どこで50万・3,000万を引くか」を間違えると損益通算と1/2計算がすべて崩れる。',
    steps: [
      {
        stepNum: '工程 Ⅰ で控除',
        title: '青色特別控除(65/55/10万)・山林50万・総合譲渡50万・一時50万',
        formulaOrRule: '各種所得の算定内で直接控除（総合譲渡50万は短期優先、一時50万は1/2前に控除）',
        tone: 'accent',
      },
      {
        stepNum: '工程 Ⅱ で 1/2',
        title: '総合長期譲渡所得・一時所得の課税標準算入',
        formulaOrRule: '50万円控除後の残額に対して ×1/2 して総所得金額へ算入',
        tone: 'default',
      },
      {
        stepNum: '工程 Ⅳ で控除',
        title: '分離土地建物の特別控除（3,000万 / 100万 / 5,000万）',
        formulaOrRule: 'Ⅰの譲渡所得やⅡの合計所得金額にはまだ引かれない金額が入り、Ⅳの段階で控除！',
        subNote: '★超頻出：居住用3,000万控除後の課税長期譲渡0円でも、合計所得金額（扶養・非課税・基礎判定）には控除前金額が入る！',
        tone: 'warn',
      },
    ],
  },
  {
    id: 'tax-credit-order',
    title: '税額控除の適用順序（Ⅴ 納付税額）',
    shortTitle: '5. 税額控除順序',
    stageId: 'step5',
    summary: '所得割額から引く順序が決まっており、途中で引ききれない場合の還付・充当可否が異なる。',
    steps: [
      {
        stepNum: '① 調整控除',
        title: '算出所得割額 − 調整控除（基礎0円時は0円）',
        formulaOrRule: '※ふるさと納税「特例控除の上限(×20%)」の基準はこの調整控除後所得割額！',
        tone: 'reform',
      },
      {
        stepNum: '② 配当控除',
        title: '総合課税の配当所得がある場合',
        formulaOrRule: '課税総所得等1,000万以下（剰余金 県1.2%/市1.6% 等）・超部分 1/2',
        tone: 'default',
      },
      {
        stepNum: '③ 住宅借入金控除',
        title: '所得税で控除しきれなかった分を住民税へ（R8改正でR12年居住まで延長）',
        formulaOrRule: '上限 {IT課税総所得等 ＋ (※1 IT基礎−48万)} × 5%[97,500] 又は 7%[136,500] × 2/5(県) / 3/5(市)',
        tone: 'default',
      },
      {
        stepNum: '④ 寄附金税額控除',
        title: '基本控除(4%/6%) ＋ 特例控除(ふるさと納税) ＋ 申告特例',
        formulaOrRule: '※①〜④は「所得割額」が限度（引ききれなくても還付なし）',
        tone: 'accent',
      },
      {
        stepNum: '⑤ 外国税額 → ⑥ 配当割・株譲割',
        title: '特別徴収済の配当割・株式等譲渡所得割の控除',
        formulaOrRule: '県2/5・市3/5。引ききれない不足額は還付又は未納市県民税（県均等→市所得→市均等）へ充当！',
        tone: 'warn',
      },
    ],
  },
  {
    id: 'rounding-timing',
    title: '端数処理のタイミング総整理',
    shortTitle: '6. 端数処理',
    stageId: 'step5',
    summary: '「切捨・切上」と「単位（1円 / 100円 / 1,000円 / 4,000円）」を処理工程ごとに固定記憶する。',
    steps: [
      {
        stepNum: 'Ⅰ 所得算定',
        title: '退職所得(×1/2後)・退職重複年数・給与端数帯',
        formulaOrRule: '一般退職：(収入−控除)×1/2 → 千円未満切捨 ／ 勤続年数：全体は1年未満切上、2社重複年数は切捨',
        subNote: '給与220万超〜360万未満：4,000円単位切捨後に×70%−80,000',
        tone: 'accent',
      },
      {
        stepNum: 'Ⅳ 課税所得',
        title: '課税総所得金額・課税山林・課税分離譲渡・課税株式等',
        formulaOrRule: '各課税所得金額ごとに 1,000円未満切捨',
        tone: 'default',
      },
      {
        stepNum: 'Ⅴ 税額控除',
        title: '寄附金税額控除（基本・特例・申告特例）・住宅・調整等',
        formulaOrRule: '寄附金税額控除（基本・特例・申告特例）は 円未満切上！（※県・市ごとに切上処理を確認）',
        tone: 'warn',
      },
      {
        stepNum: 'Ⅴ 最終税額',
        title: '所得割額・納付税額・現年退職特別徴収・年金仮徴収',
        formulaOrRule: '所得割確定／均等割＋所得割の合計／現年分離退職／年金仮徴収(4・6・8月) → 100円未満切捨',
        subNote: '年金本徴収(10・12・2月)は3等分の100円未満端数を10月分に加算',
        tone: 'default',
      },
    ],
  },
];

export const TAX_LAW_AUDIT_ITEMS: LawAuditNote[] = [
  {
    id: 'audit-r8-basic-deduction',
    topicId: 'topic-step3-basic',
    title: 'R8年分 所得税基礎控除の段階区分（ふるさと納税特例割合の判定基礎）',
    originalText:
      '1,320,000円以下: 1,040,000円 ／ 1,320,001〜3,360,000円: 880,000円 ／ 3,360,001〜4,890,000円: 680,000円 ／ 4,890,001〜23,500,000円: 620,000円',
    issue:
      '令和7年度税制改正時の区分（88万・68万）と、令和8年度税制改正後の令和8年分所得税基礎控除（令和9年度住民税のふるさと納税判定基礎＝489万円以下104万・655万円以下67万・655万超62万）で中間区分が異なります（出題・模試の前提年度を要確認）。',
    sourceEvidence:
      '国税庁「令和8年分 基礎控除」および各自治体令和9年度住民税算定資料：令和8年分所得税の基礎控除は 4,890,000円以下＝104万円（本則62万＋特例42万）、4,890,001〜6,550,000円＝67万円（本則62万＋特例5万）、6,550,001〜23,500,000円＝62万円。住民税は43万円据置のため差額（61万/24万/19万）をふるさと納税の税率帯判定で控除。',
    proposedCorrection:
      '令和9年度本試験基準：489万円以下は1,040,000円（差 -610,000円）、489万超〜655万円以下は670,000円（差 -240,000円）、655万超〜2,350万円以下は620,000円（差 -190,000円）。※旧模試・令和7年分基準の問題では88万/68万区分を使うため問題文の注記を必ず確認。',
  },
];

export const MUSCLE_CHEAT_TOPICS: CheatSheetTopic[] = [
  // =========================================================================
  // STAGE Ⅰ：各種所得の金額
  // =========================================================================
  {
    id: 'topic-step1-interest-div-biz',
    stageId: 'step1',
    stageLabel: 'Ⅰ 各種所得の金額',
    title: '利子・配当・不動産・事業・家内労働者（R9改正）',
    priority: 'S',
    isR9Point: true,
    kpiFigures: [
      { value: '69万円', label: '家内労働者 最低保障(R9)', sub: '旧65万 · 時限+5万非適用', tone: 'amber' },
      { value: '65/55/10万', label: '青色申告特別控除', sub: '電子65 / 紙55 / 非事業10', tone: 'cyan' },
      { value: '5%', label: '利子割・配当割', sub: '国内預貯金は利子割で完結', tone: 'emerald' },
    ],
    diffComparisons: [
      {
        label: '家内労働者等の必要経費最低保障額',
        oldValue: '65万円（給与収入65万未満）',
        newValue: '69万円（給与収入69万未満）',
        note: '給与の時限加算+5万（計74万）は家内労働者に非適用',
      },
    ],
    level1Lines: [
      { condition: '国内預貯金利子', result: '利子割5%特別徴収で課税完結（所得割除外）｜ 国外預金利子＝総合課税' },
      { condition: '上場株式等配当', result: '口座/銘柄ごとに「申告不要(5%)」「総合(配当控除)」「分離(2%/3%・上場株損通算)」選択' },
      { condition: '家内労働者特例(R9)', result: '事業・雑の経費最低保障 69万円（充当順：①給与収入→②事業実額→③雑収入限度→④事業）', emphasis: true },
    ],
    level2Reason:
      '利子・配当はすでに源泉（特別徴収5%）されているため「申告して通算・配当控除をとるか／申告不要で終わるか」の有利選択が核になる。家内労働者は給与69万基準に揃えた最低経費保障。',
    level3Details: [
      {
        heading: '利子所得・配当所得の算式と選択ルール',
        points: [
          '利子所得 ＝ 収入金額（必要経費なし）。特定公社債利子は「申告不要（配当割5%）」又は「申告分離課税」を選択可。',
          '配当所得 ＝ 収入金額 − 株式等取得負債利子（所有期間按分）。非上場配当・大口株主(持株3%以上)の上場配当は総合課税のみ。',
        ],
      },
      {
        heading: '不動産所得・事業所得・専従者・家内労働者の詳細',
        points: [
          '不動産所得 ＝ 総収入 − 必要経費 − 青色特別控除（事業的規模：電子65万/紙55万、非事業的規模：10万）。',
          '事業所得 ＝ 総収入 − 必要経費 − 青色特別控除（65万/55万/10万）。青色専従者給与は要件充足で全額経費（配偶者控除・扶養控除は適用不可）。',
          '白色事業専従者控除 ＝ 配偶者86万円・その他親族50万円（ただし「専従者控除前所得 ÷ (専従者数＋1)」が限度）。',
          '家内労働者等の特例（R9）：給与収入69万円未満が対象（給与所得控除の時限+5万円は非適用）。充当順：①給与等の収入金額 → ②事業所得の実額必要経費 → ③雑所得の総収入金額を限度 → ④事業所得。',
        ],
      },
    ],
    traps: [
      '不動産所得の赤字のうち「土地等取得のための負債利子」部分は損益通算不可（建物分負債利子は通算可）。',
      '青色・白色事業専従者に該当する配偶者・親族は、その金額にかかわらず配偶者(特別)控除・扶養控除の対象外。',
      '家内労働者69万円は「給与収入」と合算して判定するため、給与収入が69万円以上なら特例適用なし。',
    ],
    linkage: {
      keywords: ['利子', '配当', '不動産', '事業', '青色', '家内労働者', '69万'],
      deckPath: '住民税::TAC過去問集::第1回 各種所得の金額',
      sourceExamFilter: '1. 配当所得 (6問)',
      mistakeTagPatterns: ['家内労働者（R9 69万）', '給与・年金・事業所得', '配当・譲渡（分離/総合/損益通算）'],
      calcIds: ['res-past-76', 'res-past-75'],
    },
    ankiCandidates: [
      {
        id: 'cand-step1-kanai-69',
        front: '【R9改正】家内労働者等の必要経費の最低保障額と、給与所得控除の時限加算（+5万円）の適用有無は？',
        back: '最低保障額：69万円（旧65万円）。\n給与所得控除の時限加算(+5万円＝74万円)は家内労働者には非適用。\n充当順：①給与収入 → ②事業実額経費 → ③雑所得総収入限度 → ④事業所得。',
        keyPoint: '給与は74万だが家内労働者は69万！',
        cardType: 'number',
        tag: 'R9改正,家内労働者,Ⅰ各種所得',
        deckName: '住民税::直前暗記::Ⅰ 各種所得',
      },
      {
        id: 'cand-step1-white-senju',
        front: '白色申告の事業専従者控除の上限額（配偶者・その他親族）と所得限度算式は？',
        back: '配偶者：86万円 ／ その他親族：50万円。\nただし「専従者控除前所得 ÷ (専従者数 ＋ 1)」が上限。',
        keyPoint: '86万・50万と(人数+1)除算上限！',
        cardType: 'number',
        tag: '事業所得,専従者,Ⅰ各種所得',
        deckName: '住民税::直前暗記::Ⅰ 各種所得',
      },
    ],
  },
  {
    id: 'topic-step1-salary',
    stageId: 'step1',
    stageLabel: 'Ⅰ 各種所得の金額',
    title: '給与所得 速算表（R9改正・最低保障74万円）',
    priority: 'S',
    isR9Point: true,
    kpiFigures: [
      { value: '74万円', label: '最低保障控除(R9)', sub: '220万円以下一律', tone: 'amber' },
      { value: '195万円', label: '控除上限(850万超)', sub: '収入 − 195万円', tone: 'cyan' },
      { value: '4,000円', label: '端数切捨単位', sub: '220万超〜360万未満帯', tone: 'rose' },
    ],
    diffComparisons: [
      {
        label: '給与所得控除 最低保障額・適用帯',
        oldValue: '65万円（190万円以下）',
        newValue: '74万円（220万円以下一律）',
        note: '本則69万＋R8/R9分時限措置+5万＝74万。74万以下は所得0円',
      },
    ],
    level1Lines: [
      { condition: '給与収入 220万円以下(R9)', result: '給与所得＝max(0, A − 74万円)（控除 一律74万円｜74万円以下は所得0円）', emphasis: true },
      { condition: '220万超〜360万未満', result: '給与所得＝⌊A ÷ 4,000⌋ × 4,000 × 70% − 80,000円（控除＝端数後 × 30% ＋ 80,000円）', emphasis: true },
      { condition: '360万〜 / 660万〜 / 850万超', result: 'A×80%−44万(控除A×20%+44万) ／ A×90%−110万(控除A×10%+110万) ／ A−195万' },
    ],
    level2Reason:
      '令和8年分所得（令和9年度住民税）では最低保障額が65万→74万へ引き上げられ、220万円以下までフラットに74万円控除となったため、非課税判定(119万/209万)にも直結する。',
    level3Details: [
      {
        heading: '端数処理・R9改正推移・特定支出控除',
        points: [
          '令和9年度改正（令和8年分所得）：最低保障額が65万円→74万円へ引上げ（190万円超〜220万円以下帯も含め220万円以下一律74万円控除）。',
          '端数処理ルール：住民税の速算計算では、給与収入 2,200,001円〜3,599,999円の区分のみ収入金額を4,000円で除して1未満切捨て×4,000円とした後に「×70% − 80,000」する。',
          '特定支出控除がある場合、給与所得控除額の1/2超部分を追加控除可。',
        ],
      },
    ],
    tables: [
      {
        id: 'tbl-salary-r9',
        caption: '給与所得金額 速算表（令和9年度住民税・最低保障74万円）',
        selectionCriterion: '給与収入(A)を6段階に当てはめる。2ヶ所以上の給与は合算後のAで判定。',
        headers: ['給与収入(A)', '給与所得の算式', '給与所得控除額', '注意点・端数処理'],
        rows: [
          {
            bracket: '740,000円 以下',
            formula: '0円',
            deductionOrRate: '収入金額の全額',
            trapNote: 'R9最低保障ライン',
            highlightR9: true,
          },
          {
            bracket: '740,001円 〜 2,200,000円',
            formula: 'A − 740,000円',
            deductionOrRate: '740,000円（一律）',
            trapNote: '190万超〜220万以下も74万（旧表と異なる）',
            highlightR9: true,
          },
          {
            bracket: '2,200,001円 〜 3,599,999円',
            formula: '⌊A ÷ 4,000⌋ × 4,000 × 70% − 80,000円',
            deductionOrRate: '端数処理後 × 30% ＋ 80,000円',
            trapNote: '4,000円未満切捨てを忘れない！',
            roundingRule: '4,000円単位切捨',
          },
          {
            bracket: '3,600,000円 〜 6,599,999円',
            formula: 'A × 80% − 440,000円',
            deductionOrRate: 'A × 20% ＋ 440,000円',
            trapNote: '360万境界は上下の式で同額',
          },
          {
            bracket: '6,600,000円 〜 8,499,999円',
            formula: 'A × 90% − 1,100,000円',
            deductionOrRate: 'A × 10% ＋ 1,100,000円',
          },
          {
            bracket: '8,500,000円 超',
            formula: 'A − 1,950,000円',
            deductionOrRate: '1,950,000円（上限）',
            trapNote: '850万超なら「所得金額調整控除」の有無も必ず確認',
          },
        ],
        footnote: '※特定支出控除がある場合、給与所得控除額の1/2超部分を追加控除可。',
      },
    ],
    traps: [
      '2ヶ所以上から給与がある場合は「収入を合算してから」1回だけ速算表を適用する（別々に引かない）。',
      '220万超〜360万未満帯で「4,000円単位切捨」を忘れると数百〜数千円のズレが発生する。',
      '給与収入850万超を見たら即「所得金額調整控除（上限15万）」の要件（23歳未満扶養等）をチェックする。',
    ],
    linkage: {
      keywords: ['給与', '74万', '4,000', '220万'],
      deckPath: '住民税::TAC過去問集::第5回 本試験過去問（71〜76回）',
      mistakeTagPatterns: ['給与・年金・事業所得', 'R9改正ライン（62万/89万/123万）'],
      calcIds: ['res-past-76-re', 'res-past-76', 'res-calc-1'],
    },
    ankiCandidates: [
      {
        id: 'cand-step1-salary-220-360',
        front: '【R9改正】給与収入が「220万円以下」および「220万超〜360万未満」の場合の給与所得金額の算式は？',
        back: '・220万円以下：A − 740,000円（控除一律74万円）\n・220万超〜360万未満：⌊A ÷ 4,000⌋ × 4,000 × 70% − 80,000円',
        keyPoint: '220万以下一律74万＆4,000円単位端数切捨！',
        cardType: 'number',
        tag: 'R9改正,給与所得,速算表',
        deckName: '住民税::直前暗記::Ⅰ 各種所得',
      },
    ],
  },
  {
    id: 'topic-step1-pension-misc',
    stageId: 'step1',
    stageLabel: 'Ⅰ 各種所得の金額',
    title: '公的年金等・雑所得 速算表（65歳判定＝前年12/31）',
    priority: 'S',
    kpiFigures: [
      { value: '60万 / 110万', label: '最低控除(未満/以上)', sub: 'R9年も据置', tone: 'cyan' },
      { value: '−10万 / −20万', label: '他所得1,000万/2,000万超', sub: '下限 50/100万・40/90万', tone: 'rose' },
      { value: 'S37.1.1', label: '65歳判定(R8年分)', sub: '以前生まれが65歳以上', tone: 'amber' },
    ],
    level1Lines: [
      { condition: '65歳判定', result: '前年12/31時点（年齢計算法：昭和37年1月1日以前生まれ → 65歳以上）', emphasis: true },
      { condition: '最低保障控除', result: '65歳未満 〜130万 → 60万円 ／ 65歳以上 〜330万 → 110万円' },
      { condition: '他所得調整', result: '年金以外の合計所得 1,000万超で控除−10万円、2,000万超で控除−20万円', emphasis: true },
    ],
    level2Reason:
      '公的年金等控除は老後の生活保障として65歳以上に厚く（110万円）、逆に他に高額所得（分離譲渡等含む）がある人は控除を10万・20万円圧縮する設計になっている。',
    level3Details: [
      {
        heading: '業務・その他雑所得＆非課税・通算ルール',
        points: [
          '雑所得 ＝ ①公的年金等（収入 − 公的年金等控除）＋ ②業務・その他（総収入 − 必要経費）。',
          '障害年金・遺族年金は非課税（合計所得金額にも含めない）。',
          '雑所得の赤字（例：原稿料等の業務赤字）は「雑所得内部（公的年金等など）」とは通算できるが、他所得（給与・事業等）とは損益通算不可。',
          '他の所得判定における「公的年金等以外の合計所得金額」には申告分離課税の譲渡所得等も含む点に注意！',
        ],
      },
    ],
    tables: [
      {
        id: 'tbl-pension',
        caption: '公的年金等 雑所得速算表（他所得1,000万円以下の場合）',
        selectionCriterion: 'まず前年12/31時点で「65歳未満／65歳以上」を判定し、次に他所得1,000万/2,000万超の減額有無を確認。',
        headers: ['年齢・公的年金等の収入(B)', '雑所得金額の算式', '公的年金等控除額', '他所得1,000万/2,000万超'],
        rows: [
          {
            bracket: '65歳未満｜〜 1,300,000円',
            criterion: '65歳未満',
            formula: 'max(0, B − 600,000)',
            deductionOrRate: '600,000円',
            trapNote: '他所得1,000万超なら50万、2,000万超なら40万',
          },
          {
            bracket: '65歳未満｜1,300,001 〜 4,099,999円',
            criterion: '65歳未満',
            formula: 'B × 75% − 275,000円',
            deductionOrRate: 'B × 25% ＋ 275,000円',
            trapNote: '他所得1,000万超: −10万 / 2,000万超: −20万',
          },
          {
            bracket: '65歳以上｜〜 3,300,000円',
            criterion: '65歳以上',
            formula: 'max(0, B − 1,100,000)',
            deductionOrRate: '1,100,000円',
            trapNote: '他所得1,000万超なら100万、2,000万超なら90万',
          },
          {
            bracket: '65歳以上｜3,300,001 〜 4,099,999円',
            criterion: '65歳以上',
            formula: 'B × 75% − 275,000円',
            deductionOrRate: 'B × 25% ＋ 275,000円',
            trapNote: '他所得1,000万超: −10万 / 2,000万超: −20万',
          },
          {
            bracket: '共通｜4,100,000 〜 7,699,999円',
            criterion: '年齢共通',
            formula: 'B × 85% − 685,000円',
            deductionOrRate: 'B × 15% ＋ 685,000円',
            trapNote: '他所得1,000万超: −10万 / 2,000万超: −20万',
          },
          {
            bracket: '共通｜7,700,000 〜 9,999,999円',
            criterion: '年齢共通',
            formula: 'B × 95% − 1,455,000円',
            deductionOrRate: 'B × 5% ＋ 1,455,000円',
            trapNote: '他所得1,000万超: −10万 / 2,000万超: −20万',
          },
          {
            bracket: '共通｜10,000,000円 超',
            criterion: '年齢共通',
            formula: 'B − 1,955,000円',
            deductionOrRate: '1,955,000円（上限）',
            trapNote: '他所得1,000万超: −10万 / 2,000万超: −20万',
          },
        ],
        footnote: '※他所得1,000万超〜2,000万以下：上記控除額から10万円減額（下限50万/100万）。2,000万超：20万円減額（下限40万/90万）。',
      },
    ],
    traps: [
      '「1月1日生まれ」は年齢計算ニ関スル法律により前日12/31に年齢が加算される（昭和37年1月1日生＝65歳以上）。',
      '分離課税の不動産譲渡（3,000万控除前）などで他所得が1,000万超になると年金控除が−10万/−20万される見落としが多発！',
      '障害年金・遺族年金は非課税だが、企業年金・確定給付年金は「公的年金等」に含まれる。',
    ],
    linkage: {
      keywords: ['公的年金', '雑所得', '65歳', '遺族年金', '障害年金'],
      deckPath: '住民税::TAC過去問集::第5回 本試験過去問（71〜76回）',
      mistakeTagPatterns: ['給与・年金・事業所得'],
      calcIds: ['res-past-76-re', 'res-past-75', 'res-past-74'],
    },
    ankiCandidates: [
      {
        id: 'cand-step1-pension-other-income',
        front: '公的年金等控除額が「−10万円」「−20万円」減額される基準（対象となる所得の範囲に注意）は？',
        back: '公的年金等以外の「合計所得金額」（申告分離課税の譲渡所得等＝特別控除前を含む）が、\n・1,000万円超〜2,000万円以下：一律 −10万円\n・2,000万円超：一律 −20万円',
        keyPoint: '分離譲渡（3,000万控除前）も含む合計所得で判定！',
        cardType: 'number',
        tag: '公的年金,雑所得,Ⅰ各種所得',
        deckName: '住民税::直前暗記::Ⅰ 各種所得',
      },
    ],
  },
  {
    id: 'topic-step1-transfer-forest-temp',
    stageId: 'step1',
    stageLabel: 'Ⅰ 各種所得の金額',
    title: '譲渡所得（総合・分離・株式）・山林所得・一時所得',
    priority: 'S',
    kpiFigures: [
      { value: '30万円超', label: '貴金属・書画・骨董', sub: '30万以下非課税＝損もなし', tone: 'rose' },
      { value: '5年超', label: '長期/短期(1/1判定)', sub: '所有期間判定基準日', tone: 'cyan' },
      { value: '50万円', label: '特別控除(総譲/山/一時)', sub: 'Ⅰで控除（土地はⅣ）', tone: 'amber' },
    ],
    level1Lines: [
      { condition: '生活用動産・書画骨董', result: '通常動産は非課税（貴金属・書画骨董等は1個/1組30万円超のみ課税、30万以下は損もなし）', emphasis: true },
      { condition: '分離土地建物', result: '収入−(取得費[不明5%]＋譲渡費)｜ 譲渡年1/1で5年超＝長期、特別控除は Ⅳ で控除！', emphasis: true },
      { condition: '株式等・山林・一時', result: '上場株⇔一般株は通算不可 ／ 山林概算50% ／ 一時はⅠで50万控除→Ⅱで×1/2' },
    ],
    level2Reason:
      '譲渡所得は「生活通常動産非課税・書画骨董30万基準」「所有期間5年(譲渡年1/1)」「総合はⅠで50万・分離土地はⅣで3,000万控除」の3軸を切り分けるのが最速解法の鍵。',
    level3Details: [
      {
        heading: '山林所得の計算・概算経費',
        points: [
          '山林所得 ＝ 総収入 − 必要経費 − 青色(10万) − 特別控除(50万)。',
          '概算経費控除（租特法30・所有期間15年以上）：(収入 − 伐採・譲渡経費) × 50% ＋ 伐採・譲渡経費。',
        ],
      },
      {
        heading: '譲渡所得（総合／分離土地建物／株式等）の整理',
        points: [
          '譲渡所得（総合）＝ 総収入 − (取得費＋譲渡費用) − 特別控除50万円（短期→長期の順に控除）。ゴルフ会員権等の譲渡損は総合譲渡内通算可・他所得通算不可。',
          '譲渡所得（分離土地建物）＝ 収入 − (取得費[不明時5%]＋譲渡費用)。所有期間5年超(譲渡年1/1判定)は長期、5年以下は短期。特別控除(3,000万/100万等)は「Ⅳ 課税所得」で控除！',
          '譲渡所得（株式等）＝ 収入 − (取得費＋譲渡費用)。一般株等と上場株等の間は損益通算不可。上場株等譲渡損は分離上場配当・特定公社債利子と通算可。',
        ],
      },
      {
        heading: '一時所得の計算と課税/非課税例',
        points: [
          '一時所得 ＝ 総収入 − 支出金額 − 特別控除(50万円)（※Ⅱ課税標準で1/2）。',
          '非課税：宝くじ当せん金・ノーベル賞等 ／ 課税：懸賞金・生命保険満期金・ふるさと納税返礼品。',
        ],
      },
    ],
    traps: [
      '「1組30万円以下の書画・骨董を売って赤字が出た」→ 非課税資産なので譲渡損も発生しない（他と通算不可）。',
      '分離土地建物の長期/短期判定は実際の売却日ではなく「譲渡した年の1月1日」時点で5年超か否か！',
      'ふるさと納税の返礼品は「一時所得」の総収入に算入（特別控除50万以下のため他の一時所得がある時のみ課税影響）。',
    ],
    linkage: {
      keywords: ['譲渡', '山林', '一時', '30万', '概算経費', '5年', '株式'],
      deckPath: '住民税::TAC過去問集::第1回 各種所得の金額',
      sourceExamFilter: '6. 譲渡所得 (5問)',
      mistakeTagPatterns: ['配当・譲渡（分離/総合/損益通算）', '分離譲渡・特別控除（5,000万限度）'],
      calcIds: ['res-past-76', 'res-past-74', 'res-past-72'],
    },
    ankiCandidates: [
      {
        id: 'cand-step1-antique-30',
        front: '貴金属・書画・骨董等の生活用動産について、課税対象となる金額基準と、基準以下の譲渡損の扱いは？',
        back: '1個又は1組の価額が「30万円超」のものが課税対象。\n30万円以下は非課税のため、譲渡損が生じてもなかったものとみなされ通算不可。',
        keyPoint: '30万円以下は「非課税＝損もゼロ」！',
        cardType: 'number',
        tag: '譲渡所得,生活用動産,Ⅰ各種所得',
        deckName: '住民税::直前暗記::Ⅰ 各種所得',
      },
      {
        id: 'cand-step1-forest-50',
        front: '山林所得の概算経費控除（所有期間15年以上・租特法30）の計算式は？',
        back: '(収入金額 − 伐採・譲渡経費) × 50% ＋ 伐採・譲渡経費',
        keyPoint: '先に伐採譲渡経費を引いて50%、最後に足し戻す！',
        cardType: 'general',
        tag: '山林所得,概算経費,Ⅰ各種所得',
        deckName: '住民税::直前暗記::Ⅰ 各種所得',
      },
    ],
  },
  {
    id: 'topic-step1-retirement',
    stageId: 'step1',
    stageLabel: 'Ⅰ 各種所得の金額',
    title: '退職所得（9ステップ完全攻略・一般/特定役員/短期・特殊S1〜S5）',
    priority: 'A',
    kpiFigures: [
      { value: '1年未満 切上', label: '全体勤続年数', sub: '最低2年＝80万円・障害+100万', tone: 'cyan' },
      { value: '20万 vs 切捨', label: '重複20万 / 改訂前職切捨', sub: '2社重複20万/年 · 改訂の前職期間のみ切捨', tone: 'rose' },
      { value: '県4% / 市6%', label: '現年分離課税', sub: '千円未満切捨後→各税額百円未満切捨', tone: 'amber' },
    ],
    level1Lines: [
      { condition: '基本9ステップ順序', result: '①収入確認 → ②年数(切上) → ③控除額 → ④種類判定 → ⑤控除後 → ⑥1/2・300万 → ⑦千円切捨 → ⑧県4%・市6% → ⑨百円切捨', emphasis: true },
      { condition: 'A 一般 / B 特定役員 / C 短期', result: '一般(>5年)：×1/2 ｜ 特定役員(役員≦5年)：1/2なし ｜ 短期(使用人≦5年)：300万超部分1/2なし', emphasis: true },
      { condition: '特殊ケース S1〜S5', result: 'S1社内混合(役員先控除) / S2不足通算(1/2前) / S3重複20万 / S4改訂(前職切捨) / S5申告書未提出(普通徴収)' },
    ],
    level2Reason:
      '退職所得は支払時に特別徴収（現年分離課税）で完結するため翌年度住民税の計算本体には合流しない。ただし問題では独立問または「令和8年度中に特別徴収された税額」欄として出題される。',
    tables: [
      {
        id: 'tbl-retirement-categories',
        caption: '退職手当等 3区分 比較表（STEP 4 & STEP 6）',
        selectionCriterion: '「役員等か使用人か」×「切上後勤続年数≦5年か」で分類',
        headers: ['区分', '適用要件（勤続年数・職位）', '適用算式', '1/2・300万判定', '要注意トラップ'],
        rows: [
          {
            bracket: 'A：一般退職手当等',
            criterion: '一般社員・役員で切上後勤続年数 ＞ 5年（6年以上）',
            formula: '(収入 − 控除) × 1/2',
            deductionOrRate: '1/2あり · 300万判定なし',
            trapNote: '役員でも切上後6年以上（例：8年8月→9年）なら一般！',
          },
          {
            bracket: 'B：特定役員退職手当等',
            criterion: '役員等（取締役・理事・公務員等）の勤続年数 ≦ 5年',
            formula: '収入 − 控除（×1）',
            deductionOrRate: '1/2なし（全額課税）',
            trapNote: '使用人期間から役員昇格時は役員分のみ区分し先に40万×役員年数を控除(S1)',
          },
          {
            bracket: 'C：短期退職手当等',
            criterion: '役員等以外の者として勤務した短期勤続年数 ≦ 5年',
            formula: '≦300万：×1/2 ／ >300万：150万+(控除後−300万)',
            deductionOrRate: '要300万円判定（控除後）',
            trapNote: '300万判定は「収入」ではなく「控除後（不足通算後）」で行う！',
          },
        ],
      },
    ],
    level3Details: [
      {
        heading: 'STEP 2〜3：勤続年数・退職所得控除額・障害者加算',
        points: [
          '勤続年数（原則）：1年未満端数はすべて切上げ（4年1日→5年、5年1日→6年）。',
          '退職所得控除額：20年以下＝40万円×年数（最低80万円）、20年超＝800万円＋70万円×(年数−20年)。障害者直接基因退職は＋100万円。',
          '前職退職金による控除額改訂（特殊S4）：全体勤続年数は「1年未満切上げ」だが、差し引く前職期間だけは「1年未満切捨て」。',
        ],
      },
      {
        heading: '特殊ケース S1〜S3・S5：混合支給・控除不足・同一年2社支給',
        points: [
          'S1 同一社内混合（役員＋使用人）：まず特定役員分の控除（40万×役員年数、重複時は20万/年）を差し引き、全体控除額の残額を一般/短期分へ配分。',
          'S2 控除不足（△）通算：特定役員・短期が控除不足なら、一般の「1/2前」または短期の「300万判定前」の残額から引く。',
          'S3 同一年2社支給（重複20万調整）：特定役員（又は短期）と他社一般が重複する場合、特定役員の重複年数（切上）×20万円＋非重複×40万円を控除。年間合算税額からA社既徴収税額を差し引く。',
          'S5 退職所得申告書未提出：他社と通算せず単体で特別徴収し、年間合算適正税額との差額が普通徴収される。',
        ],
      },
    ],
    traps: [
      '現年分離課税のため「合計所得金額」「総所得金額等」には退職所得を絶対に含めない（非課税判定135万からも除外）。',
      '「全体勤続年数＝1年未満切上げ」vs「控除改訂の前職期間＝1年未満切捨て」vs「2社重複期間(特定役員)＝1年未満切上げで20万/年」を混同しない！',
      '1,000円未満切捨ては必ず「1/2適用・合算が終わった後」、100円未満切捨ては「県4%・市6%を別々に出した後」。',
    ],
    linkage: {
      keywords: ['退職', '短期退職', '特定役員', '重複', '現年分離'],
      deckPath: '住民税::TAC過去問集::第1回 各種所得の金額',
      sourceExamFilter: '4. 退職所得 (12問)',
      mistakeTagPatterns: ['端数処理（百円/千円未満）'],
      calcIds: ['res-past-76', 'res-past-73', 'res-calc-retire-1', 'res-calc-retire-2', 'res-calc-retire-3', 'res-calc-retire-4'],
    },
    ankiCandidates: [
      {
        id: 'cand-step1-retire-rounding',
        front: '退職所得の計算で「全体勤続年数」と「控除改訂の前職期間（S4）」と「2社重複の特定役員期間（S3）」の扱いの違いは？',
        back: '・全体勤続年数：1年未満「切上」\n・S4 控除改訂の差し引く前職期間：1年未満「切捨」\n・S3 2社重複の特定役員/短期期間：1年未満「切上」して 20万円/年（非重複は40万円/年）',
        keyPoint: 'S4の前職控除だけ切捨て、S3重複は切上げて20万/年！',
        cardType: 'number',
        tag: '退職所得,端数処理,Ⅰ各種所得',
        deckName: '住民税::直前暗記::Ⅰ 各種所得',
      },
    ],
  },

  // =========================================================================
  // STAGE Ⅱ：課税標準
  // =========================================================================
  {
    id: 'topic-step2-loss-offset',
    stageId: 'step2',
    stageLabel: 'Ⅱ 課税標準',
    title: '損益通算の順序（不・事・山・譲）と不可一覧',
    priority: 'S',
    kpiFigures: [
      { value: '4所得のみ', label: '通算できる赤字', sub: '不動産・事業・山林・総合譲渡', tone: 'cyan' },
      { value: '経→総→山', label: '通算の発動順序', sub: '不事 → 総譲 → 山林', tone: 'amber' },
      { value: '× 1/2', label: '一時・総合長期譲渡', sub: '50万控除後の黒字に適用', tone: 'emerald' },
    ],
    level1Lines: [
      { condition: '通算可能4所得', result: '不動産・事業・山林・譲渡（総合＋ゴルフ会員権等の同種内）の赤字のみ' },
      { condition: '通算順序', result: '①不事赤字→経常→一時/総長(1/2後)→山→退 ／ ②総譲赤字→一時→経常→山→退 ／ ③山林赤字→経常→総譲/一時→退', emphasis: true },
      { condition: '通算不可', result: '配/給/一時/雑の赤字・土地負債利子・分離土地赤字・一般株⇔上場株・30万以下動産・別荘等と他所得', emphasis: true },
    ],
    level2Reason:
      '損益通算は「経常グループ（不・事）」「臨時譲渡グループ（総譲・一時）」「山林」の同じ性質同士でまず相殺し、それでも残った赤字だけを他グループへ波及させる構造。',
    level3Details: [
      {
        heading: '通算順序と1/2乗算のタイミング',
        points: [
          '① 不動産・事業の赤字 → 経常(利・配・給・雑) → 一時・総合長期譲渡（1/2後の金額と通算） → 山林 → 退職。',
          '② 総合譲渡の赤字 → まず総合譲渡内部（短期⇔長期） → 一時所得（特別控除50万枠や1/2処理の前段階/同区分） → 経常 → 山林 → 退職。',
          '③ 山林の赤字 → 経常 → 総合譲渡・一時(1/2後) → 退職。',
        ],
      },
      {
        heading: '損益通算 不可一覧（全6パターン）',
        points: [
          '配当・給与・一時・雑所得の赤字（雑所得内部の黒字と赤字は通算可）。',
          '不動産所得の赤字のうち「土地等取得負債利子」に相当する金額。',
          '分離課税の土地建物の赤字（分離土地譲渡内部でのみ通算可）。',
          '一般株式等と上場株式等の間の赤字（上場株譲渡損は分離上場配当・特定公社債利子とは通算可）。',
          '30万円以下の生活通常動産（書画・骨董等）の譲渡損（非課税のため損もなし）。',
          '生活に通常必要でない資産（別荘・競走馬・ゴルフ会員権等）の赤字と他所得との通算。',
        ],
      },
    ],
    traps: [
      '不動産赤字に土地取得負債利子がある時：赤字全額と負債利子の「いずれか少ない金額」を通算から除外する！',
      'ゴルフ会員権の譲渡損は「他所得（給与等）」とは通算不可だが、「総合譲渡（別の絵画・車等の譲渡益）」とは通算可。',
      '総合長期譲渡や一時所得を1/2に「する前に」通算するのか「した後に」通算するのか（不事・山林からは1/2後、総譲赤字→一時は1/2前）。',
    ],
    linkage: {
      keywords: ['損益通算', '負債利子', '生活に通常必要でない', '課税標準'],
      deckPath: '住民税::TAC過去問集::第2回 課税標準のまとめ',
      sourceExamFilter: '1. 課税標準・損益通算 (5問)',
      mistakeTagPatterns: ['配当・譲渡（分離/総合/損益通算）'],
      calcIds: ['res-past-74', 'res-past-72'],
    },
    ankiCandidates: [
      {
        id: 'cand-step2-loss-order',
        front: '不動産・事業所得の赤字を損益通算する順番は？（経常・一時/総長・山林・退職、および総長・一時の1/2との関係）',
        back: '① 経常所得（利・配・給・雑）\n② 一時・総合長期譲渡（※1/2後の金額から控除）\n③ 山林所得\n④ 退職所得',
        keyPoint: '経常 → 一時/総長(1/2後) → 山林 → 退職！',
        cardType: 'general',
        tag: '損益通算,順序,Ⅱ課税標準',
        deckName: '住民税::直前暗記::Ⅱ 課税標準',
      },
    ],
  },
  {
    id: 'topic-step2-income-adjustment',
    stageId: 'step2',
    stageLabel: 'Ⅱ 課税標準',
    title: '所得金額調整控除（給与850万超・給与年金併給）',
    priority: 'A',
    kpiFigures: [
      { value: '上限 15万円', label: '① 子育て・障害特例', sub: '(min(給与,1000万)−850万)×10%', tone: 'cyan' },
      { value: '上限 10万円', label: '② 給与・年金併給', sub: '両方の所得が合計10万超時', tone: 'emerald' },
    ],
    level1Lines: [
      { condition: '① 子育て・障害(850万超)', result: '(min(給与収入, 1,000万) − 850万) × 10%（上限15万）｜ 夫婦双方で適用可！', emphasis: true },
      { condition: '② 給与＋年金併給', result: '給与所得 ＋ 公的年金雑所得 ＞ 10万円 → min(給,10万)＋min(年,10万)−10万円（上限10万）' },
    ],
    level2Reason:
      '令和2年改正で給与所得控除上限が195万円(850万超)へ引き下げられた増税分を「子育て・介護世帯」で緩和するのが①、給与と年金の両方で10万ずつ控除縮小した調整が②。',
    level3Details: [
      {
        heading: '2つの特例の適用要件詳細',
        points: [
          '① 子育て・障害特例：給与収入850万円超 ＋ (本人が特別障害者 / 23歳未満扶養親族 / 特別障害者である同一生計配偶者または扶養親族)。夫婦共働きで双方850万超なら「双方」に適用可。',
          '② 給与・年金併給特例：給与所得(控除後) ＋ 公的年金雑所得 ＞ 10万円 の場合に適用。①と②の要件を両方満たす場合は①を先に控除した後の給与所得等で②を適用。',
        ],
      },
    ],
    traps: [
      '扶養控除は夫婦のどちらか一方しか取れないが、「23歳未満扶養親族による所得金額調整控除①」は夫婦ともに850万超なら両方から控除できる！',
      '所得金額調整控除①は「給与収入（850万〜1,000万）」、②は「給与所得・年金雑所得（控除後）」を使って計算する。',
      '①の扶養親族要件は「合計所得62万円以下(R9)」だが、23歳未満には年少扶養(16歳未満)も含まれる。',
    ],
    linkage: {
      keywords: ['所得金額調整控除', '850万', '23歳未満', '併給'],
      deckPath: '住民税::TAC過去問集::第5回 本試験過去問（71〜76回）',
      mistakeTagPatterns: ['給与・年金・事業所得'],
      calcIds: ['res-past-76-re', 'res-past-75'],
    },
    ankiCandidates: [
      {
        id: 'cand-step2-adj-couple',
        front: '給与収入850万超の子育て・障害に係る所得金額調整控除は、夫婦共働きで23歳未満の子がいる場合どうなるか？',
        back: '扶養控除と異なり重複適用制限がないため、夫婦双方が給与収入850万円超であれば「夫婦双方」で適用可能（上限各15万円）。',
        keyPoint: '扶養控除と違い「夫婦双方」適用できる！',
        cardType: 'concept',
        tag: '所得金額調整控除,Ⅱ課税標準',
        deckName: '住民税::直前暗記::Ⅱ 課税標準',
      },
    ],
  },
  {
    id: 'topic-step2-tax-exemption',
    stageId: 'step2',
    stageLabel: 'Ⅱ 課税標準',
    title: '住民税の非課税判定ライン（R9・森林環境税除外）',
    priority: 'S',
    isR9Point: true,
    kpiFigures: [
      { value: '135万円', label: '人的非課税ライン', sub: 'R9給与 209万以下（均・所とも0）', tone: 'emerald' },
      { value: '45万円', label: '単身 非課税ライン', sub: 'R9給与 119万以下(35万+10万)', tone: 'amber' },
      { value: '16歳未満も○', label: '年少扶養の人数', sub: '均等割/所得割の人数に含む！', tone: 'rose' },
    ],
    diffComparisons: [
      {
        label: '均等割非課税（単身者／扶養加算）',
        oldValue: 'R9給与110万(単) / 配扶58万以下',
        newValue: 'R9給与119万以下(単) / 配扶62万以下',
        note: '所得判定45万＋給与最低74万＝119万。人的非課税135万＋74万＝209万',
      },
    ],
    level1Lines: [
      { condition: '人的非課税(均+所=0)', result: '障害者/未成年(1/1で18歳未満)/寡婦/ひとり親 かつ 合計所得(退職除) ≦ 135万円(給与209万)', emphasis: true },
      { condition: '均等割非課税(所も0)', result: '合計所得 ≦ 35万 × (本人+配+扶) ＋ 10万 ＋ (配扶あり時 21万)｜ 単身45万(給与119万)', emphasis: true },
      { condition: '所得割非課税', result: '総所得金額等(繰越後) ≦ 35万 × (本人+配+扶) ＋ 10万 ＋ (配扶あり時 32万)' },
    ],
    level2Reason:
      '非課税判定を最初に見抜けば、その人の所得控除や税額控除を1円も計算せず「非課税（0円）」で即答できる。R9では扶養・配偶者要件が62万円以下へ上がったため加算人数が増えるケースに注意。',
    level3Details: [
      {
        heading: '非課税3段階の判定ポイント',
        points: [
          '① 人的非課税：障害者・未成年者(1/1時点で18歳未満、婚姻歴有無の注意点確認)・寡婦・ひとり親に該当し、合計所得金額（退職除く）≦ 135万円 → 均等割も所得割も非課税。',
          '② 均等割非課税：合計所得金額（繰越控除前）で判定。該当すれば所得割も自動的に非課税。',
          '③ 所得割非課税：総所得金額等（繰越控除後）で判定。扶養親族がいる場合のみ「+21万」と「+32万」の差（11万円帯）で「均等割のみ課税（所得割0）」が生じる。',
        ],
      },
    ],
    tables: [
      {
        id: 'tbl-exemption',
        caption: '非課税判定基準（X県・Y市 標準基準／森林環境税除外）',
        selectionCriterion: '①人的非課税 → ②均等割非課税 → ③所得割非課税 の順に確認。',
        headers: ['区分', '計算式・基準額', '判定対象所得／単身目安', '注意点'],
        rows: [
          {
            bracket: '人的非課税（均等＋所得とも0）',
            criterion: '合計所得金額（分離退職除く）',
            formula: '合計所得 ≦ 1,350,000円',
            deductionOrRate: '合計所得金額（退職除く）\n障害者・未成年(1/1で18歳未満)・寡婦・ひとり親',
            trapNote: 'R9給与収入なら 209万円以下が非課税',
            highlightR9: true,
          },
          {
            bracket: '均等割非課税（該当なら所得割も0）',
            criterion: '合計所得金額（繰越控除前）',
            formula: '35万×(本人+配+扶)＋10万＋(配・扶あり時 21万)',
            deductionOrRate: '合計所得金額（繰越控除前）\n単身：450,000円以下（R9給与119万円以下）',
            trapNote: '16歳未満年少扶養も人数に含める！ R9は配扶62万以下が対象',
            highlightR9: true,
          },
          {
            bracket: '所得割非課税（均等割のみ課税帯あり）',
            criterion: '総所得金額等（繰越控除後）',
            formula: '35万×(本人+配+扶)＋10万＋(配・扶あり時 32万)',
            deductionOrRate: '総所得金額等（繰越控除後）\n単身：450,000円以下',
            trapNote: '扶養あり時のみ均等割との差(+11万)で均等割のみ課税帯が発生',
          },
        ],
        footnote: '※令和9年度改正で配偶者・扶養親族の要件が合計所得62万円以下へ引上げられたため、扶養加算対象人数に注意。',
      },
    ],
    traps: [
      '扶養控除が取れない「16歳未満の年少扶養親族」も、非課税限度額の人数(本人+配+扶)にはカウントする！',
      '「特定親族（合計62万超〜123万）」は扶養親族ではないため、非課税限度額の人数には含めない！',
      '均等割非課税は「合計所得金額（繰越控除前）」、所得割非課税は「総所得金額等（繰越控除後）」で判定対象が異なる。',
    ],
    linkage: {
      keywords: ['非課税', '135万', '35万', '21万', '32万', '年少扶養'],
      deckPath: '住民税::TAC過去問集::第5回 本試験過去問（71〜76回）',
      mistakeTagPatterns: ['非課税判定（35万加算・均等割）'],
      calcIds: ['res-past-76-re', 'res-past-76', 'res-past-75', 'res-past-73'],
    },
    ankiCandidates: [
      {
        id: 'cand-step2-exempt-16',
        front: '住民税の均等割・所得割の非課税限度額計算における「16歳未満の年少扶養親族」および「特定親族（62万超〜）」の人数算入可否は？',
        back: '・16歳未満の年少扶養親族：人数に含める（○）\n・特定親族（62万超〜123万）：扶養親族に該当しないため含めない（×）',
        keyPoint: '16歳未満は入れる、62万超の特定親族は入れない！',
        cardType: 'concept',
        tag: '非課税判定,R9改正,Ⅱ課税標準',
        deckName: '住民税::直前暗記::Ⅱ 課税標準',
      },
    ],
  },

  // =========================================================================
  // STAGE Ⅲ：所得控除
  // =========================================================================
  {
    id: 'topic-step3-physical-general',
    stageId: 'step3',
    stageLabel: 'Ⅲ 所得控除',
    title: '物的控除①（雑損・医療費/セルフメ・社保・小規模）',
    priority: 'S',
    isR9Point: true,
    kpiFigures: [
      { value: '10万 vs 5%', label: '医療費 足切りライン', sub: 'いずれか少ない方・上限200万', tone: 'cyan' },
      { value: '12,000円', label: 'セルフメディケーション', sub: '上限88,000円・通常と選択', tone: 'emerald' },
      { value: '62万円以下', label: '雑損 親族所得(R9)', sub: '旧58万・生活通常資産のみ', tone: 'amber' },
    ],
    level1Lines: [
      { condition: '雑損控除', result: 'max(差引損失額 − 総所得等×10%, 災害関連支出 − 5万円)｜ 盗難/横領○・詐欺/別荘×' },
      { condition: '医療費(選択)', result: '通常＝支払−補てん−min(10万,総所得等×5%)[上限200万] ／ セルフメ＝支払−補てん−1.2万[上限8.8万]', emphasis: true },
      { condition: '社保・小規模', result: '支払額全額（社保＝生計一親族分○[年金天引は本人分のみ] ／ 小規模[iDeCo]＝本人分のみ）' },
    ],
    level2Reason:
      '物的控除は「誰の分を払ったか（本人限定か生計一親族分も可か）」と「保険金などの補てん差し引き漏れ」が出題者の定番ひっかけポイント。',
    level3Details: [
      {
        heading: '雑損控除・医療費控除・社保・小規模の精査',
        points: [
          '雑損控除の対象資産：本人又は前年総所得等62万円以下(R9)の生計一親族の生活通常資産（盗難・横領可／詐欺・恐喝・別荘・30万超書画骨董等不可）。保険金補てん控除。',
          '医療費控除：人間ドック（異常なし）・予防接種・健康増進目的サプリ等は対象外。高額療養費・出産育児一時金・生命保険入院給付金等の補てん金はその給付目的となった医療費のみから控除（引ききれなくても他の医療費からは引かない）。',
          'セルフメディケーション税制：一定の予防取組（健診等）が必須。通常の医療費控除との選択適用。',
          '社会保険料控除：公的年金から特別徴収（天引き）される介護保険料・国民健康保険料・後期高齢者医療保険料は本人のみ（配偶者が代わりに払ったことにはできない）。',
        ],
      },
    ],
    traps: [
      '医療費の補てん金（入院給付金等）がその入院医療費を上回っても、余剰分を別の通院・歯科等の医療費から引くことはしない！',
      '雑損控除の親族所得要件もR9で「62万円以下」に引き上げ（別荘や30万超の貴金属・書画骨董の災害損失は雑損対象外）。',
      '年金天引きの国保料・介護保険料は「口座振替と違い」配偶者等が控除することは絶対不可。',
    ],
    linkage: {
      keywords: ['雑損', '医療費', 'セルフメ', '人間ドック', '社会保険', '小規模'],
      deckPath: '住民税::TAC過去問集::第2回 課税標準のまとめ',
      sourceExamFilter: '3. 医療費控除 (7問)',
      mistakeTagPatterns: ['物的控除（医療費/保険/小規模）'],
      calcIds: ['res-past-76', 'res-past-75', 'res-past-73'],
    },
    ankiCandidates: [
      {
        id: 'cand-step3-zasson-62',
        front: '雑損控除の対象となる「生活に通常必要な資産」の親族所有分（R9所得要件）および、盗難・横領・詐欺・別荘の可否は？',
        back: '・生計一親族の総所得金額等「62万円以下(R9)」の所有資産も対象。\n・盗難・横領：○ ／ 詐欺・恐喝・別荘・30万超書画骨董：×',
        keyPoint: 'R9は62万以下、盗難横領○・詐欺×！',
        cardType: 'concept',
        tag: '雑損控除,R9改正,Ⅲ所得控除',
        deckName: '住民税::直前暗記::Ⅲ 所得控除',
      },
    ],
  },
  {
    id: 'topic-step3-insurance-table',
    stageId: 'step3',
    stageLabel: 'Ⅲ 所得控除',
    title: '物的控除②（生命保険料・地震保険料 速算表）',
    priority: 'S',
    kpiFigures: [
      { value: '70,000円', label: '生命保険 合計上限', sub: '3区分各2.8万(旧3.5万)', tone: 'cyan' },
      { value: '25,000円', label: '地震保険 控除上限', sub: '支払×1/2(旧長期は上限1万)', tone: 'amber' },
    ],
    level1Lines: [
      { condition: '生命：新契約(各2.8万)', result: '〜1.2万全額 ／ 〜3.2万 1/2+6千 ／ 〜5.6万 1/4+1.4万 ／ 5.6万超 2.8万' },
      { condition: '生命：旧契約(各3.5万)', result: '〜1.5万全額 ／ 〜4.0万 1/2+7.5千 ／ 〜7.0万 1/4+1.75万 ／ 7.0万超 3.5万（併用2.8万）' },
      { condition: '地震・旧長期(合算2.5万)', result: '地震＝支払×1/2（上限2.5万） ／ 旧長期＝〜5千全・〜1.5万 1/2+2.5千・超 1万（同一契約は有利選択）', emphasis: true },
    ],
    level2Reason:
      '住民税の保険料控除は「所得税より上限が低い（新2.8万・旧3.5万・地震1/2上限2.5万・旧長期上限1万）」ため、所得税の数値（4万・5万・地震5万・旧長期1.5万）と絶対に混同しないこと。',
    level3Details: [
      {
        heading: '新旧併用の有利選択と地震＋旧長期の判定',
        points: [
          '同一区分（一般又は個人年金）に新契約と旧契約の両方がある場合：①新のみ算定（上限2.8万）、②旧のみ算定（上限3.5万）、③新旧合算算定（上限2.8万）のうち最も有利な金額を選択。',
          'なお旧契約のみで3.5万円が2つあっても、3種（一般・介護・年金）合算の上限は 70,000円。',
          '同一契約が「地震保険」と「旧長期損害保険（H18.12.31以前）」の両方を満たす場合は有利な一方のみを選択。',
        ],
      },
    ],
    tables: [
      {
        id: 'tbl-insurance',
        caption: '生命保険料・地震保険料 速算表（住民税）',
        selectionCriterion: '一般・介護医療・個人年金の3区分ごとに「新・旧・併用」を算定し、最後に合計70,000円でキャップ。',
        headers: ['区分', '控除額の算式', '支払保険料等(C)の区分', '上限・注意点'],
        rows: [
          {
            bracket: '生命：新契約（一般・介護・年金）',
            formula: '全額 / C×1/2＋6,000 / C×1/4＋14,000 / 28,000',
            deductionOrRate: '〜12,000 / 〜32,000 / 〜56,000 / 56,000超',
            trapNote: '各28,000円（3種計70,000円）',
          },
          {
            bracket: '生命：旧契約（一般・年金）',
            formula: '全額 / C×1/2＋7,500 / C×1/4＋17,500 / 35,000',
            deductionOrRate: '〜15,000 / 〜40,000 / 〜70,000 / 70,000超',
            trapNote: '各35,000円（新旧併用上限は各28,000円）',
          },
          {
            bracket: '地震保険料',
            formula: '支払保険料 × 1/2',
            deductionOrRate: '全額区分（支払上限50,000円分）',
            trapNote: '控除上限 25,000円（所得税5万と混同注意）',
          },
          {
            bracket: '旧長期損害保険（H18.12.31以前）',
            formula: '全額 / C×1/2＋2,500 / 10,000',
            deductionOrRate: '〜5,000 / 〜15,000 / 15,000超',
            trapNote: '上限 10,000円（地震と合算上限25,000円・所得税1.5万と混同注意）',
          },
        ],
        footnote: '※同一契約が地震＋旧長期の両方を満たす場合は有利な一方のみを選択。',
      },
    ],
    traps: [
      '「旧契約で支払4万円超」なら、新契約と合算上限2.8万より「旧契約のみ（上限3.5万）」の方が有利になることが多い！',
      '地震保険の住民税上限は25,000円（支払×1/2）、旧長期は10,000円。所得税の5万/1.5万を書かない！',
      '介護医療保険料には旧契約区分が存在しない（すべて新契約）。',
    ],
    linkage: {
      keywords: ['生命保険', '地震保険', '旧長期', '28,000', '35,000', '70,000'],
      deckPath: '住民税::TAC過去問集::第5回 本試験過去問（71〜76回）',
      mistakeTagPatterns: ['物的控除（医療費/保険/小規模）'],
      calcIds: ['res-past-76', 'res-past-74', 'res-calc-1'],
    },
    ankiCandidates: [
      {
        id: 'cand-step3-ins-earth',
        front: '住民税の「地震保険料控除」および「旧長期損害保険料控除」の控除上限額（合算上限含む）は？',
        back: '・地震保険料：支払額×1/2（控除上限 25,000円）\n・旧長期損害：最大 10,000円\n・合算上限：25,000円（※同一契約が両方に該当する場合は有利な一方のみ選択）',
        keyPoint: '住民税は地震2.5万・旧長期1万（所得税の5万/1.5万と区別）！',
        cardType: 'number',
        tag: '地震保険料,物的控除,Ⅲ所得控除',
        deckName: '住民税::直前暗記::Ⅲ 所得控除',
      },
    ],
  },
  {
    id: 'topic-step3-personal-r9',
    stageId: 'step3',
    stageLabel: 'Ⅲ 所得控除',
    title: '人的控除（障害者・ひとり親・寡婦・勤労学生・扶養 R9要件）',
    priority: 'S',
    isR9Point: true,
    kpiFigures: [
      { value: '62万円以下', label: '扶養・配・ひとり親の子', sub: 'R9改正（旧58万）', tone: 'amber' },
      { value: '89万円以下', label: '勤労学生控除(R9)', sub: '旧85万・勤労外10万以下', tone: 'cyan' },
      { value: '26 / 30 / 53万', label: '障害者控除', sub: '16歳未満の年少扶養にも可', tone: 'emerald' },
    ],
    diffComparisons: [
      { label: '配偶者・扶養親族・ひとり親の子の所得要件', oldValue: '合計所得 58万円以下', newValue: '合計所得 62万円以下' },
      { label: '勤労学生控除の所得要件', oldValue: '合計所得 85万円以下', newValue: '合計所得 89万円以下' },
    ],
    level1Lines: [
      { condition: '扶養・配・ひとり親の子(R9)', result: '合計所得 62万円以下（一般扶33万 / 特定45万 / 老人38万 / 同居老親45万）', emphasis: true },
      { condition: '勤労学生 / ひとり親 / 寡婦', result: '勤労26万(89万以下・他10万以下) ／ ひとり親30万(本人500万以下) ／ 寡婦26万(女性のみ・500万以下)', emphasis: true },
      { condition: '障害者控除', result: '一般 26万 ／ 特別 30万 ／ 同居特別 53万（年少16歳未満にも適用可！）' },
    ],
    level2Reason:
      '令和9年度改正で各種扶養等の所得要件が一律＋4万円（58万→62万、85万→89万）引き上げられた。住民税と所得税で控除額が33万/38万・26万/27万・30万/35万など異なるため住民税専用数値を維持する。',
    level3Details: [
      {
        heading: '人的控除（8種類）の全要件リスト',
        points: [
          '障害者控除：一般 26万円 / 特別 30万円 / 同居特別 53万円（同一生計配偶者・扶養親族が対象。16歳未満の年少扶養にも適用可！）。',
          'ひとり親控除：30万円（未婚/死別/離婚・事実婚「未届」不可・生計一の子[合計62万以下]・本人合計所得500万以下・男女不問）。',
          '寡婦控除：26万円（ひとり親非該当の女性・夫と死別後未婚等又は離婚後扶養親族[合計62万以下]あり・本人合計500万以下・事実婚不可）。',
          '勤労学生控除（R9）：26万円（合計所得 89万円以下[旧85万]・うち勤労以外10万円以下）。',
          '扶養控除（R9）：配偶者以外の親族等で生計一・合計所得 62万円以下(旧58万)・16歳以上。一般 33万円 / 特定(19〜22歳) 45万円 / 老人(70歳以上) 38万円 / 同居老親(直系尊属) 45万円。',
        ],
      },
    ],
    traps: [
      '住民票に「未届の夫/妻」の記載がある場合は「事実婚」に該当するため、ひとり親控除・寡婦控除ともに適用不可！',
      '16歳未満の年少扶養親族に「扶養控除(33万)」は取れないが、「障害者控除(26/30/53万)」は取れる！',
      '「同居老親等(45万)」は本人又は配偶者の「直系尊属（父母・祖父母）」のみ（同居の兄・叔父等70歳以上は38万）。',
    ],
    linkage: {
      keywords: ['扶養', '障害者', 'ひとり親', '寡婦', '勤労学生', '62万', '89万'],
      deckPath: '住民税::TAC過去問集::第2回 課税標準のまとめ',
      sourceExamFilter: '5. 寡婦・ひとり親 (6問)',
      mistakeTagPatterns: ['R9改正ライン（62万/89万/123万）', '人的控除（配偶者/扶養/特定親族）'],
      calcIds: ['res-past-76-re', 'res-past-76', 'res-calc-1'],
    },
    ankiCandidates: [
      {
        id: 'cand-step3-personal-limits',
        front: '【R9改正】住民税における「扶養親族・配偶者」「勤労学生」「ひとり親の本人・子」の合計所得要件は？',
        back: '・配偶者・扶養親族・ひとり親の子：62万円以下（旧58万）\n・勤労学生：89万円以下（旧85万・うち勤労以外10万円以下）\n・ひとり親・寡婦の本人上限：500万円以下',
        keyPoint: '扶養等62万・勤労89万・本人500万！',
        cardType: 'number',
        tag: 'R9改正,人的控除,Ⅲ所得控除',
        deckName: '住民税::直前暗記::Ⅲ 所得控除',
      },
    ],
  },
  {
    id: 'topic-step3-spouse-tokutei',
    stageId: 'step3',
    stageLabel: 'Ⅲ 所得控除',
    title: '配偶者(特別)控除・特定親族特別控除 速算表（R9）',
    priority: 'S',
    isR9Point: true,
    kpiFigures: [
      { value: '62超〜95万', label: '配特33万 / 特親45万帯', sub: 'R9で下限62万超へスライド', tone: 'amber' },
      { value: '123万円', label: '特定親族特別控除 上限', sub: '19〜23歳未満・本人制限なし', tone: 'cyan' },
      { value: '差 0円', label: '特定親族の人的控除差', sub: '調整控除で絶対に加算しない！', tone: 'rose' },
    ],
    diffComparisons: [
      { label: '配偶者特別控除 満額33万の帯域', oldValue: '58万超〜95万円以下', newValue: '62万超〜95万円以下' },
      { label: '特定親族特別控除のスタートライン', oldValue: '58万超〜123万円以下', newValue: '62万超〜123万円以下' },
    ],
    level1Lines: [
      { condition: '配偶者控除(〜62万)', result: '本人900万/950万/1,000万以下で 33(老38) / 22(26) / 11(13)万 ｜ 人的差5万(老10万)' },
      { condition: '配偶者特別控除(62超〜133万)', result: '62超〜95万＝満額33万(人的差5万) → 以降5万刻みで逓減（1,000万超は0円）', emphasis: true },
      { condition: '特定親族特別控除(19〜23歳)', result: '62超〜95万(45万)→〜100(41)→〜105(31)→〜110(21)→〜115(11)→〜120(6)→〜123(3)｜ 人的差 0円！', emphasis: true },
    ],
    level2Reason:
      '配偶者・大学生年代の子（19〜22歳）の働き損を防ぐため段階逓減が設けられている。特に「特定親族特別控除は本人所得制限なし・調整控除の人的控除差は0円」が本試験最大の狙い目。',
    level3Details: [
      {
        heading: '重複適用・人的控除の差の注意点',
        points: [
          '本人の合計所得金額が1,000万円超の場合、配偶者控除・配偶者特別控除は0円（人的控除の差も0円）。',
          '特定親族特別控除（19歳以上23歳未満）：納税者本人の合計所得制限なし。配偶者特別控除・他の親族との重複適用不可。',
          '調整控除の計算における人的控除差は、配偶者特別控除(62超〜95万帯)には「5万/3万/2万」があるが、特定親族特別控除は「0円」として計算する！',
        ],
      },
    ],
    tables: [
      {
        id: 'tbl-spouse-special',
        caption: '配偶者(特別)控除・特定親族特別控除 速算表（R9統一）',
        selectionCriterion: 'まず対象者の合計所得が62万以下か超か判定。配特は本人所得3区分（900/950/1,000万以下）、特親は制限なし。',
        headers: ['対象区分', '控除額（本人900万以下 / 950 / 1,000）', '対象者の合計所得金額', '人的控除差・注意点'],
        rows: [
          {
            bracket: '配偶者控除（一般 / 老人70歳〜）',
            formula: '33万(38万) / 22万(26万) / 11万(13万)',
            deductionOrRate: '62万円 以下',
            trapNote: '人的控除差：一般 5万/4万/2万 ・ 老人 10万/6万/3万',
            highlightR9: true,
          },
          {
            bracket: '配偶者特別控除 ①',
            formula: '33万 / 22万 / 11万',
            deductionOrRate: '62万超 〜 95万円 以下',
            trapNote: '人的控除差：5万 / 4万 / 2万',
            highlightR9: true,
          },
          { bracket: '配偶者特別控除 ②', formula: '31万 / 21万 / 11万', deductionOrRate: '95万超 〜 100万円 以下', trapNote: '人的控除差：5万 / 3万 / 1万' },
          { bracket: '配偶者特別控除 ③', formula: '26万 / 18万 / 9万', deductionOrRate: '100万超 〜 105万円 以下', trapNote: '人的控除差：5万 / 3万 / 2万' },
          { bracket: '配偶者特別控除 ④', formula: '21万 / 14万 / 7万', deductionOrRate: '105万超 〜 110万円 以下', trapNote: '人的控除差：5万 / 4万 / 2万' },
          { bracket: '配偶者特別控除 ⑤', formula: '16万 / 11万 / 6万', deductionOrRate: '110万超 〜 115万円 以下', trapNote: '人的控除差：5万 / 3万 / 1万' },
          { bracket: '配偶者特別控除 ⑥', formula: '11万 / 8万 / 4万', deductionOrRate: '115万超 〜 120万円 以下', trapNote: '人的控除差：5万 / 3万 / 2万' },
          { bracket: '配偶者特別控除 ⑦', formula: '6万 / 4万 / 2万', deductionOrRate: '120万超 〜 125万円 以下', trapNote: '人的控除差：5万 / 4万 / 2万' },
          { bracket: '配偶者特別控除 ⑧', formula: '3万 / 2万 / 1万', deductionOrRate: '125万超 〜 130万円 以下', trapNote: '人的控除差：3万 / 2万 / 1万' },
          { bracket: '配偶者特別控除 ⑨', formula: '1万 / 1万 / 1万', deductionOrRate: '130万超 〜 133万円 以下', trapNote: '人的控除差：2万 / 1万 / 0円' },
          {
            bracket: '特定親族特別控除（19歳以上23歳未満）',
            formula: '45万 / 41万 / 31万 / 21万 / 11万 / 6万 / 3万',
            deductionOrRate: '62万超〜95万 / 〜100万 / 〜105万 / 〜110万 / 〜115万 / 〜120万 / 〜123万',
            trapNote: '人的控除差：0円（全帯域差なし！）／ 本人所得制限なし',
            highlightR9: true,
          },
        ],
        footnote: '※本人の合計所得が1,000万超は配控・配特0円（人的差0）。※特定親族特別控除は本人所得制限なし、配特・他親族と重複適用不可。',
      },
    ],
    traps: [
      '特定扶養(〜62万)は調整控除の人的控除差「18万円」だが、特定親族特別控除(62万超〜123万)は「0円」！',
      '特定親族特別控除は「本人1,000万超でも適用可能」（配偶者控除のような所得制限がない）。',
      '配偶者特別控除は「配偶者の合計所得が62万円以下」なら適用できない（その場合は配偶者控除）。',
    ],
    linkage: {
      keywords: ['配偶者', '特定親族', '123万', '95万', '45万', '人的控除差'],
      deckPath: '住民税::TAC過去問集::第5回 本試験過去問（71〜76回）',
      mistakeTagPatterns: ['R9改正ライン（62万/89万/123万）', '人的控除（配偶者/扶養/特定親族）'],
      calcIds: ['res-past-76-re', 'res-past-76', 'res-calc-1'],
    },
    ankiCandidates: [
      {
        id: 'cand-step3-tokutei-table',
        front: '【R9】特定親族特別控除（19〜23歳未満）の住民税控除額7段階（62万超〜123万）と、調整控除の人的控除差は？',
        back: '・〜95万：45万 ／ 〜100万：41万 ／ 〜105万：31万 ／ 〜110万：21万 ／ 〜115万：11万 ／ 〜120万：6万 ／ 〜123万：3万\n・調整控除の人的控除差：0円（全帯域差なし）',
        keyPoint: '45→41→31→21→11→6→3万、人的差は0円！',
        cardType: 'number',
        tag: '特定親族特別控除,R9改正,Ⅲ所得控除',
        deckName: '住民税::直前暗記::Ⅲ 所得控除',
      },
    ],
  },
  {
    id: 'topic-step3-basic',
    stageId: 'step3',
    stageLabel: 'Ⅲ 所得控除',
    title: '基礎控除 比較表（住民税 vs R8年分所得税 ※ふるさと納税判定用）',
    priority: 'S',
    isR9Point: true,
    hasVerificationFlag: true,
    kpiFigures: [
      { value: '43万円', label: '住民税 基礎控除', sub: '調整控除の基礎差は一律5万円', tone: 'cyan' },
      { value: '104万 / 67万', label: 'R8所得税 基礎控除(要確認)', sub: '489万以下104万・655万以下67万', tone: 'amber' },
    ],
    diffComparisons: [
      {
        label: 'ふるさと納税 税率判定用 IT基礎控除（合計132万超〜655万帯）',
        oldValue: 'R7区分/旧模試: 88万(〜336万) / 68万(〜489万) / 62万(489万超)',
        newValue: 'R8国税庁/R9住民税: 104万(〜489万) / 67万(〜655万) / 62万(655万超)',
        note: '要確認：問題前提がR8年分改正（104万/67万/62万）か旧模試基準（88万/68万）かを必ず照合',
        needsCheck: true,
      },
    ],
    level1Lines: [
      { condition: '住民税 基礎控除', result: '2,400万以下 43万 ／ 〜2,450万 29万 ／ 〜2,500万 15万 ／ 超 0円（調整控除の基礎差は一律5万）' },
      { condition: 'ふるさと納税判定差額', result: '「調整控除の基礎差5万 ＋ max(0, IT基礎−48万)」を住民税課税総所得等から引いて税率帯判定！', emphasis: true },
      { condition: '【要確認】R8 IT基礎区分', result: '旧基準(88万/68万/62万) vs 国税庁R8(489万以下104万・655万以下67万・655万超62万) を確認', emphasis: true },
    ],
    level2Reason:
      '住民税の基礎控除自体は43万円のまま動かないが、所得税の基礎控除が大きく引き上げられたため、「ふるさと納税の特例割合」を計算する時の限界税率判定でその増加差額を引く必要がある（なお調整控除自体の基礎控除差は法律上一律5万円）。',
    level3Details: [
      {
        heading: '調整控除の「基礎控除 人的控除の差（一律5万円）」との関係',
        points: [
          '調整控除における「基礎控除の人的控除の差」は、地方税法第314条の6により合計所得2,500万円以下（2,400万超〜2,500万以下を含む）について一律 50,000円（5万円）で計算する（2,500万円超は調整控除そのものが適用なし＝0円）。',
          'ふるさと納税の特例割合判定時は、人的控除差（基礎一律5万＋その他）に加えて「IT基礎控除 − 48万円（0未満は0）」＝「人的控除差調整額」を差し引くため、合計所得489万円以下では実質 61万円（＝5万＋(104万−48万)）を引く構造になる。',
        ],
      },
    ],
    tables: [
      {
        id: 'tbl-basic-compare',
        caption: '基礎控除の住民税・R8所得税比較（調整控除の基礎差は一律5万円）',
        selectionCriterion: '所得割計算には中央列「住民税 基礎控除」を使用。右列はふるさと納税の所得税率帯判定に使用。',
        headers: ['本人の合計所得金額', '住民税 基礎控除', 'R8所得税 基礎控除(旧模試 / 国税庁R8)', 'ふるさと納税 税率判定用差額'],
        rows: [
          {
            bracket: '1,320,000円 以下',
            formula: '430,000円',
            deductionOrRate: '1,040,000円',
            trapNote: '−610,000円（住民税課総等から控除）',
            highlightR9: true,
          },
          {
            bracket: '1,320,001 〜 3,360,000円',
            formula: '430,000円',
            deductionOrRate: '旧: 880,000円 ／ R8: 1,040,000円',
            trapNote: '旧: −450,000円 ／ R8: −610,000円（要確認）',
            highlightR9: true,
            needsCheck: true,
          },
          {
            bracket: '3,360,001 〜 4,890,000円',
            formula: '430,000円',
            deductionOrRate: '旧: 680,000円 ／ R8: 1,040,000円',
            trapNote: '旧: −250,000円 ／ R8: −610,000円（要確認）',
            highlightR9: true,
            needsCheck: true,
          },
          {
            bracket: '4,890,001 〜 23,500,000円',
            formula: '430,000円',
            deductionOrRate: '旧: 620,000円 ／ R8: 〜655万 67万・超 62万',
            trapNote: '旧: −190,000円 ／ R8: 〜655万 −240,000円（要確認）',
            highlightR9: true,
            needsCheck: true,
          },
          { bracket: '23,500,001 〜 24,000,000円', formula: '430,000円', deductionOrRate: '480,000円', trapNote: '−50,000円（調整控除の基礎差 一律5万円）' },
          { bracket: '24,000,001 〜 24,500,000円', formula: '290,000円', deductionOrRate: '320,000円', trapNote: '調整控除の基礎差は一律50,000円（IT基礎増額分0）' },
          { bracket: '24,500,001 〜 25,000,000円', formula: '150,000円', deductionOrRate: '160,000円', trapNote: '調整控除の基礎差は一律50,000円（IT基礎増額分0）' },
          { bracket: '25,000,000円 超', formula: '0円', deductionOrRate: '0円', trapNote: '0円（調整控除も適用なし）' },
        ],
        footnote: '※調整控除における「基礎控除の人的控除の差」は、合計所得2,500万円以下（2,400万超〜2,500万以下を含む）について法律上 一律 50,000円（2,500万超は調整控除適用なし＝0円）で計算。',
      },
    ],
    traps: [
      '住民税の所得控除としては依然「43万円」を使う（104万円や62万円を住民税の課税標準から直接引かない！）。',
      '合計所得2,400万超〜2,500万以下でも調整控除の基礎控除差は一律5万円（2,500万超は調整控除自体が0円）。',
      '【要確認】ふるさと納税の限界税率計算では、問題前提が令和8年度改正（489万以下104万/655万以下67万）か旧模試基準（88万/68万）かを問題文の注記で必ず確認する。',
    ],
    verificationNotes: [TAX_LAW_AUDIT_ITEMS[0]],
    linkage: {
      keywords: ['基礎控除', '43万', '104万', '2,500万', '寄附金'],
      deckPath: '住民税::TAC過去問集::第4回 税額控除のまとめなど',
      sourceExamFilter: '2. 寄附金・配当控除 (10問)',
      mistakeTagPatterns: ['寄附金税額控除（R8 IT基礎考慮）'],
      calcIds: ['res-past-76', 'res-calc-2'],
    },
    ankiCandidates: [
      {
        id: 'cand-step3-basic-resident',
        front: '住民税の基礎控除額（2,400万以下〜2,500万超）4段階と、2,500万超時の調整控除の扱いは？',
        back: '・2,400万以下：43万円\n・〜2,450万：29万円\n・〜2,500万：15万円\n・2,500万超：0円（調整控除も適用なし）',
        keyPoint: '43 → 29 → 15 → 0（2,500万超は調整控除も0）！',
        cardType: 'number',
        tag: '基礎控除,Ⅲ所得控除',
        deckName: '住民税::直前暗記::Ⅲ 所得控除',
      },
    ],
  },

  // =========================================================================
  // STAGE Ⅳ：課税所得金額
  // =========================================================================
  {
    id: 'topic-step4-order-rounding',
    stageId: 'step4',
    stageLabel: 'Ⅳ 課税所得金額',
    title: '所得控除の控除順序・分離特別控除の位置・千円未満切捨',
    priority: 'S',
    kpiFigures: [
      { value: '1,000円未満切捨', label: '各課税所得の端数', sub: '区分ごとに必ず切捨', tone: 'cyan' },
      { value: 'Ⅳ で控除', label: '分離土地 特別控除', sub: '3,000万 / 100万 / 5,000万', tone: 'amber' },
    ],
    level1Lines: [
      { condition: '所得控除の控除順序', result: '①総所得 → ②山林 → ③分離短期 → ④分離長期 → ⑤上場配当 → ⑥株式譲渡 → ⑦先物', emphasis: true },
      { condition: '分離土地の特別控除', result: '居住用3,000万 / 低未利用100万 / 収用等5,000万 はこの工程 Ⅳ で控除！', emphasis: true },
      { condition: '端数処理', result: '控除後の課税総所得・課税山林・課税長期譲渡・課税配当等・課税株譲それぞれ「1,000円未満切捨」' },
    ],
    level2Reason:
      '総合所得から引ききれない所得控除が残った場合にのみ山林・分離へ順に充当し、さらに土地建物譲渡の特別控除はⅠではなくここⅣで引くため、非課税・扶養判定(Ⅱ)に影響を与えずに済む。',
    level3Details: [
      {
        heading: '控除順序・分離特別控除・端数処理の全規定',
        points: [
          '所得控除の控除順序：①総所得金額 → ②山林所得金額 → ③分離短期譲渡 → ④分離長期譲渡 → ⑤上場株式等の配当 → ⑥株式等譲渡所得金額 → ⑦先物取引（雑損控除は経常的・臨時的の区別なく左記順序）。',
          '分離土地建物の特別控除（通算限度5,000万円）：居住用財産の3,000万円特別控除（租特法35）、低未利用土地等の100万円特別控除（租特法35の3）、収用等の5,000万円特別控除。',
          '端数処理：控除後の「課税総所得金額」「課税山林所得金額」「課税長期譲渡所得金額」「課税配当所得等」「課税株式等譲渡所得金額」それぞれについて 1,000円未満切捨。',
        ],
      },
    ],
    traps: [
      '居住用3,000万特別控除により課税長期譲渡所得が0円になっても、「合計所得金額(Ⅱ)」は控除前金額のため、配偶者・扶養・非課税判定に影響する！',
      '1,000円未満切捨は「所得控除を引く前」ではなく「所得控除（及び特別控除）をすべて引いた後」に各区分で行う。',
      '雑損控除は他の所得控除と区別せず、同じ①総所得→②山林→…の順で控除する。',
    ],
    linkage: {
      keywords: ['控除順序', '特別控除', '3,000万', '1,000円未満', '課税総所得'],
      deckPath: '住民税::TAC過去問集::第3回 特別控除のまとめなど',
      sourceExamFilter: '1. 居住用3,000万・併用 (5問)',
      mistakeTagPatterns: ['分離譲渡・特別控除（5,000万限度）', '端数処理（百円/千円未満）'],
      calcIds: ['res-past-74', 'res-past-72'],
    },
    ankiCandidates: [
      {
        id: 'cand-step4-order',
        front: '課税所得金額の算定における「所得控除の控除順序（①〜⑦）」と「分離土地建物の特別控除の適用工程」は？',
        back: '・順序：①総所得 → ②山林 → ③分短 → ④分長 → ⑤上場配当 → ⑥株式譲渡 → ⑦先物\n・分離土地特別控除（3,000万等）：Ⅳ 課税所得金額の段階で控除（各区分控除後 1,000円未満切捨）',
        keyPoint: '総→山→分短→分長→配→株→先、土地特控はⅣ！',
        cardType: 'general',
        tag: '控除順序,特別控除,Ⅳ課税所得',
        deckName: '住民税::直前暗記::Ⅳ 課税所得',
      },
    ],
  },

  // =========================================================================
  // STAGE Ⅴ：納付税額
  // =========================================================================
  {
    id: 'topic-step5-rates',
    stageId: 'step5',
    stageLabel: 'Ⅴ 納付税額',
    title: '(1)均等割・(2)算出所得割の税率表（県/市・端数処理）',
    priority: 'S',
    kpiFigures: [
      { value: '1,000 / 3,000', label: '均等割(県 / 市)', sub: '森林環境税1,000円は除外', tone: 'cyan' },
      { value: '10% / 5% / 9%', label: '標準所得割税率', sub: '総合10 / 長期株5 / 短期9', tone: 'amber' },
      { value: '100円未満切捨', label: '納付税額 端数', sub: '均等割＋所得割の合計', tone: 'rose' },
    ],
    level1Lines: [
      { condition: '均等割(森林環境税除外)', result: '県民税 1,000円 ／ 市民税 3,000円（政令市・森林環境税1,000円は計算除外）' },
      { condition: '所得割 税率(県/市)', result: '総合・山林・退職 4%/6%(10%) ｜ 長期・株・配 2%/3%(5%) ｜ 短期一般 3.6%/5.4%(9%)', emphasis: true },
      { condition: '軽減長期(4%帯)', result: '優良住宅地(31の2)[3,000万併用不可]・居住用軽減(31の3)[併用可]：2,000万以下 1.6%/2.4%(4%)、超 2%/3%(5%)', emphasis: true },
    ],
    level2Reason:
      '住民税は原則「県民税2 : 市民税3」の比率（総合なら4%・6%、分離長期なら2%・3%、軽減長期なら1.6%・2.4%）で構成されている。',
    level3Details: [
      {
        heading: '山林5分5乗・端数処理・軽減税率の併用可否',
        points: [
          '課税山林所得の算出所得割：課税山林所得 × 1/5 × 4%(県) / 6%(市) × 5（5分5乗課税）。',
          '納付税額の端数処理：所得割額確定時および「均等割額 ＋ 所得割額（各種税額控除後）」の合計額につき 100円未満切捨。',
          '優良住宅地等（租特法31の2）は3,000万特別控除等と併用不可、居住用軽減（租特法31の3・所有期間10年超）は3,000万特別控除と併用可。',
        ],
      },
    ],
    tables: [
      {
        id: 'tbl-tax-rates',
        caption: '所得割 標準税率一覧（県民税 / 市民税）',
        selectionCriterion: 'Ⅳの各課税所得金額に該当区分の県・市税率を個別に掛けて算出所得割を求める。',
        headers: ['課税所得区分', '県民税率 / 市民税率', '合計税率', '特記事項'],
        rows: [
          {
            bracket: '課税総所得・課税山林(5分5乗)・退職',
            formula: '4% / 6%',
            deductionOrRate: '合計 10%',
            trapNote: '山林は 1/5 して税率を掛け ×5',
          },
          {
            bracket: '課税短期譲渡所得（一般）',
            formula: '3.6% / 5.4%',
            deductionOrRate: '合計 9%',
            trapNote: '国・自治体等への軽減は 2% / 3% (5%)',
          },
          {
            bracket: '課税長期譲渡所得（一般）',
            formula: '2% / 3%',
            deductionOrRate: '合計 5%',
          },
          {
            bracket: '優良住宅地等(31の2)・居住用軽減(31の3)',
            formula: '1.6% / 2.4%（2,000万超 2% / 3%）',
            deductionOrRate: '合計 4%（2,000万超部分 5%）',
            trapNote: '優良住宅地等(31の2)は3,000万特別控除と併用不可／居住用軽減(31の3)は併用可',
          },
          {
            bracket: '上場株式配当・上場/一般株式譲渡・先物',
            formula: '2% / 3%',
            deductionOrRate: '合計 5%',
          },
        ],
      },
    ],
    traps: [
      '「森林環境税（1,000円）」は問題前提で考慮しない指示になっているため、均等割は必ず「県1,000・市3,000（計4,000円）」とする。',
      '短期譲渡（一般）の「3.6%・5.4%（計9%）」と国等譲渡軽減「2%・3%（計5%）」の区別を資料の譲渡先で確認する。',
      '優良住宅地等（31の2）の軽減税率（4%）は居住用3,000万円特別控除等と併用できない（居住用10年超軽減31の3とは規定が異なる点も要注意）。',
    ],
    linkage: {
      keywords: ['税率', '均等割', '優良住宅地', '軽減税率', '1.6%', '3.6%'],
      deckPath: '住民税::TAC過去問集::第3回 特別控除のまとめなど',
      sourceExamFilter: '2. 区画整理・優良・収用等 (7問)',
      mistakeTagPatterns: ['軽減税率（居住用/優良/国等）', '端数処理（百円/千円未満）'],
      calcIds: ['res-past-76', 'res-past-72', 'res-calc-3'],
    },
    ankiCandidates: [
      {
        id: 'cand-step5-rates',
        front: '住民税の「分離短期譲渡（一般）」および「優良住宅地等・居住用軽減（2,000万以下）」の県民税・市民税税率は？',
        back: '・分離短期譲渡（一般）：県 3.6% ／ 市 5.4%（計 9%）\n・優良住宅地等・居住用軽減（2,000万以下）：県 1.6% ／ 市 2.4%（計 4%、超部分 5%）',
        keyPoint: '短期9%(3.6/5.4)・軽減4%(1.6/2.4)！',
        cardType: 'number',
        tag: '税率,分離譲渡,Ⅴ納付税額',
        deckName: '住民税::直前暗記::Ⅴ 納付税額',
      },
    ],
  },
  {
    id: 'topic-step5-adjust-div-house',
    stageId: 'step5',
    stageLabel: 'Ⅴ 納付税額',
    title: '調整控除・配当控除・住宅借入金等特別税額控除',
    priority: 'S',
    isR9Point: true,
    kpiFigures: [
      { value: '最低 5万円', label: '調整控除(200万超時)', sub: '2,500万超は0円', tone: 'cyan' },
      { value: '18万 vs 0円', label: '特定扶養 vs 特定親族', sub: '人的控除差の最大トラップ！', tone: 'rose' },
      { value: '5% / 7%', label: '住宅借入金 住民税上限', sub: '上限97,500 / 136,500円', tone: 'amber' },
    ],
    level1Lines: [
      { condition: '調整控除(200万超/以下)', result: '以下：min(差計, 課所得)×2%/3% ｜ 超：max(差計−(課所得−200万), 5万)×2%/3%（2,500万超は0円）', emphasis: true },
      { condition: '人的控除差(基礎一律5万)', result: '基一律5万・一障1・特障10・同特22・ひ親5・寡/勤1・配/一扶5・特扶18・老10・同老13・特親 0円!', emphasis: true },
      { condition: '配当控除 / 住宅ローン', result: '配当(1千万以下)：剰1.2%/1.6% ｜ 住宅：min(未済, {IT課総＋(※1 IT基礎−48万)}×5%[97,500]or7%[136,500])×2/5,3/5' },
    ],
    level2Reason:
      '①調整控除：基礎控除差は2,500万以下一律5万円（特定親族特別控除は0円、2,500万超は適用なし）。②住宅ローン控除限度額：R7/R8改正で所得税の基礎控除が48万円超に拡大した分だけIT課税総所得が小さくなり住民税上限まで縮むのを防ぐため、H28〜R7居住は「＋(IT基礎−48万円)」を足し戻す（ふるさと納税の「−(IT基礎−48万)」とは逆方向！）。',
    level3Details: [
      {
        heading: '調整控除・人的控除の差 全項目（基礎控除差は一律5万円）',
        points: [
          '調整控除（合計所得2,500万超の場合は適用なし＝0円）：\n  ・課税所得等200万以下：min(人的控除差合計, 課税所得等) × 2%(県) / 3%(市)\n  ・課税所得等200万超：max(人的控除差合計 − (課税所得等 − 200万), 50,000) × 2%(県) / 3%(市)',
          '主な人的控除の差（IT − 住民税）：基礎 一律5万（2,400万超〜2,500万以下も5万・2,500万超は調整控除0） / 一般障害 1万 / 特別障害 10万 / 同居特障 22万 / ひとり親 5万 / 寡婦・勤労学生 1万 / 配偶者・一般扶養 5万 / 特定扶養 18万 / 老人扶養・老人配 10万 / 同居老親 13万 / 配特(〜95万帯) 5万 / 特定親族特別控除 0円！',
        ],
      },
      {
        heading: '配当控除・住宅借入金等特別税額控除（R8改正対応）',
        points: [
          '配当控除（総合課税の配当）：課税総所得等1,000万円以下部分は 剰余金 1.2%(県)/1.6%(市)、非外貨投信 0.6%/0.8%、外貨投信 0.3%/0.4%。1,000万円超部分は各1/2（例：剰余金0.6%/0.8%）。',
          '住宅借入金等特別税額控除：min(①前年IT住宅控除額 − ②適用前IT額, 控除限度額) × 2/5(県) / 3/5(市)（指定都市は1/5・4/5）。\n  ・控除限度額 ＝ {前年分IT課税総所得金額等 ＋ (※1 前年分IT基礎控除 − 48万円)} × 5%※2（最高 97,500円※2）。\n  ・※1：居住年がH28〜R7年の各年である場合の措置（0円を下回る場合は0）。\n  ・※2：居住年がH26〜R3年かつ特定取得に該当する場合は「7%・最高 136,500円」。\n  ・R8改正：R8.1.1〜R12.12.31居住分まで5年延長（減収額はR9年度分以降全額国費補塡）。',
        ],
      },
    ],
    traps: [
      '「調整控除の200万基準」の課税所得等には「課税総所得・課税山林・課税退職（通常ゼロ）」だけでなく分離課税の課税長期/短期/株譲等も含めた合計課税所得等で判定する。',
      '「特定親族特別控除（45万〜3万）」を適用した年の調整控除では人的控除差を「0円」とする（18万円を入れない！）。',
      '配当控除は「総合課税を選択した上場配当・非上場配当」のみ対象（申告分離選択分・特定公社債利子には適用なし）。',
    ],
    linkage: {
      keywords: ['調整控除', '人的控除', '配当控除', '住宅借入金', '特定親族', '97,500'],
      deckPath: '住民税::TAC過去問集::第4回 税額控除のまとめなど',
      sourceExamFilter: '1. 住宅ローン控除 (4問)',
      mistakeTagPatterns: ['調整控除', '住宅借入金等特別税額控除', '配当控除・配当株割控除'],
      calcIds: ['res-past-76', 'res-past-75', 'res-calc-2'],
    },
    ankiCandidates: [
      {
        id: 'cand-step5-jinteki-diff',
        front: '調整控除の主な人的控除の差：①同居特別障害、②特定扶養、③同居老親、④ひとり親、⑤特定親族特別控除はそれぞれいくら？',
        back: '① 同居特別障害：22万円\n② 特定扶養：18万円\n③ 同居老親：13万円\n④ ひとり親：5万円\n⑤ 特定親族特別控除：0円',
        keyPoint: '22 / 18 / 13 / 5 / 0 の5本を1秒で出す！',
        cardType: 'number',
        tag: '調整控除,人的控除の差,Ⅴ納付税額',
        deckName: '住民税::直前暗記::Ⅴ 納付税額',
      },
      {
        id: 'cand-step5-div-credit',
        front: '住民税の配当控除率（課税総所得等1,000万円以下・県民税／市民税）は？（剰余金・非外貨投信・外貨投信）',
        back: '・剰余金の配当：県 1.2% ／ 市 1.6%（計2.8%）\n・非外貨建証券投信：県 0.6% ／ 市 0.8%\n・外貨建証券投信：県 0.3% ／ 市 0.4%\n（※1,000万円超部分はそれぞれ1/2）',
        keyPoint: '1.2/1.6 → 半分 → さらに半分！',
        cardType: 'number',
        tag: '配当控除,税額控除,Ⅴ納付税額',
        deckName: '住民税::直前暗記::Ⅴ 納付税額',
      },
    ],
  },
  {
    id: 'topic-step5-donation-withholding',
    stageId: 'step5',
    stageLabel: 'Ⅴ 納付税額',
    title: '寄附金税額控除・配当株割控除・特別徴収（年金/退職）',
    priority: 'S',
    isR9Point: true,
    kpiFigures: [
      { value: '総所得×30%', label: '対象寄附金の上限', sub: '政治団体・政党等は対象外', tone: 'cyan' },
      { value: '所得割×20%', label: 'R9 ふるさと特例上限', sub: '193万円定額上限はR10年度〜', tone: 'amber' },
      { value: '円未満 切上', label: '寄附金控除 端数', sub: '基本・特例・申告特例すべて', tone: 'rose' },
    ],
    level1Lines: [
      { condition: '寄附(基本+特例)', result: '基本＝(寄附−2千)×4%/6% ｜ 特例＝(ふるさと−2千)×特例割合×2/5,3/5（調整後所得割×20%上限）※円未満切上', emphasis: true },
      { condition: 'R9特例割合の判定', result: '「住民税課税総所得等 − (基礎差5万 ＋ max(0, IT基礎−48万))」＝「住課総 − (IT基礎 − 43万)」で5%〜45%判定！', emphasis: true },
      { condition: '配当株割 / 年金特徴', result: '配当株割＝2/5,3/5控除(不足は還付/充当) ｜ 年金仮徴収(4･6･8月)＝前年度年税×1/2÷3(100円未満切捨)' },
    ],
    level2Reason:
      'ふるさと納税の特例割合（例：10%帯なら79.79%）は「100% − 10%(住民税基本) − 所得税率×1.021」で決まるため、住民税の課税総所得等から人的控除差（基礎5万＋(IT基礎−48万) ＝ トータル「IT基礎−43万」※2重引き禁止！）を差し引いて「所得税側の本当の課税総所得(限界税率帯)」へ戻して判定する（193万円の定額上限はR9.1.1以後寄附＝R10年度〜のためR9年度は対象外）。',
    level3Details: [
      {
        heading: '寄附金税額控除・R9特例割合・ワンストップ特例',
        points: [
          '対象寄附金上限：寄附合計 ≦ 課税標準の合計額の30%（標準ケースでは総所得金額等×30%と一致。政治団体・政党・認定NPOの一部以外の非対象寄附を除く）。',
          '① 基本控除 ＝ (対象寄附金額 − 2,000円) × 4%(県) / 6%(市)（※円未満切上）。',
          '② 特例控除（ふるさと納税のみ）＝ (ふるさと納税額 − 2,000円) × 特例割合 × 2/5(県) / 3/5(市)（上限：調整控除後所得割額 × 20% ※193万円定額上限はR9.1.1以後の寄附＝令和10年度個人住民税から適用のためR9年度は対象外）。※円未満切上。',
          'R9特例割合の判定基準（住民税課税総所得等 − 人的控除差調整額）：5%帯 84.895% (5.105/84.895) / 10%帯 79.79% (10.21/79.79) / 20%帯 69.58% (20.42/69.58) / 23%帯 66.517% (23.483/66.517) / 33%帯 56.307% (33.693/56.307) / 40%帯 49.16% (40.84/49.16) / 45%帯 44.055% (45.945/44.055)。',
          '申告特例控除（ワンストップ特例）：寄附先5自治体以下 ＋ 確定申告（医療費控除等含む）をしていない場合のみ、「円未満切上前の特例控除額」× (所得税率×1.021) / 特例割合 を県・市それぞれ計算し、最後に円未満切上。',
        ],
      },
      {
        heading: '配当割・株式等譲渡所得割額控除・公的年金特別徴収',
        points: [
          '配当割・株式等譲渡所得割額控除：申告分離等を選択した場合、特別徴収税額 × 2/5(県) / 3/5(市) を所得割から控除。控除不足額は還付又は未納市県民税（県均等→市所得→市均等）へ充当。',
          '公的年金からの特別徴収：仮徴収（4・6・8月）＝ 前年度年税額 × 1/2 ÷ 3（100円未満切捨）、本徴収（10・12・2月）＝ (当年度年税額 − 仮徴収合計) を3等分（100円未満端数は10月加算）。',
        ],
      },
    ],
    traps: [
      '医療費控除や雑損控除等で「確定申告」をすると、5団体以下のワンストップ特例はすべて無効（申告特例控除＝0円）になる！',
      '寄附金基本控除の対象は「総所得金額等の30%」が上限だが、2,000円を引く「前」の寄附合計額に30%キャップを掛ける。',
      '政治団体への寄附金は住民税の寄附金税額控除の対象外（所得控除・税額控除とも不可）。',
      'ふるさと納税の193万円定額上限は「令和9年1月1日以後の寄附＝令和10年度住民税」から適用のため、令和9年度試験では適用しない。',
    ],
    linkage: {
      keywords: ['寄附金', 'ふるさと', '特例割合', 'ワンストップ', '配当割', '年金特別徴収'],
      deckPath: '住民税::TAC過去問集::第4回 税額控除のまとめなど',
      sourceExamFilter: '2. 寄附金・配当控除 (10問)',
      mistakeTagPatterns: ['寄附金税額控除（R8 IT基礎考慮）', '配当控除・配当株割控除', '端数処理（百円/千円未満）'],
      calcIds: ['res-past-76-re', 'res-past-76', 'res-past-75', 'res-calc-2'],
    },
    ankiCandidates: [
      {
        id: 'cand-step5-furusato-onestop',
        front: 'ふるさと納税の「ワンストップ特例（申告特例控除）」が無効となる条件と、特例控除上限（調整控除後所得割×20%）のR9判定式は？',
        back: '・無効条件：寄附先が6自治体以上、または医療費控除等で確定申告をした場合\n・限界税率判定：住民税課税総所得等 − 人的控除差 − IT基礎控除増加差\n・特例上限：調整控除後所得割額 × 20%（※193万定額上限はR10年度〜）',
        keyPoint: '確定申告あり＆6団体以上はワンストップ全滅！',
        cardType: 'general',
        tag: 'ふるさと納税,R9改正,Ⅴ納付税額',
        deckName: '住民税::直前暗記::Ⅴ 納付税額',
      },
      {
        id: 'cand-step5-pension-collect',
        front: '公的年金からの特別徴収における「仮徴収（4・6・8月）」および「本徴収（10・12・2月）」の算定と端数処理は？',
        back: '・仮徴収：前年度年税額 × 1/2 ÷ 3（100円未満切捨）\n・本徴収：(当年度年税額 − 仮徴収合計) ÷ 3（100円未満端数は10月に加算）',
        keyPoint: '仮は100円切捨、本は10月へ端数寄せ！',
        cardType: 'number',
        tag: '年金特別徴収,端数処理,Ⅴ納付税額',
        deckName: '住民税::直前暗記::Ⅴ 納付税額',
      },
    ],
  },
];

// Backward-compatible export preserving original shape & 100% of original records
export const RESIDENT_CALC_CHEAT_SHEET: CheatSheetStage[] = [
  {
    id: 'step1',
    roman: 'Ⅰ',
    title: '各種所得の金額',
    subtitle: '10種類の所得の暗記事項・R9改正ライン・速算表',
    accentColor: 'text-cyan-300',
    quickFormula: '収入金額 − 必要経費等（または各種所得控除・特別控除）＝ 各種所得の金額',
    blocks: [
      {
        id: 'step1-overview',
        title: '10種類の所得 早見まとめ（計算式・課税方式・注意点）',
        keyRule: '「利子・配当の申告要否」「30万円以下の書画骨董」「家内労働者R9 69万・給与74万」を即断',
        isR9Point: true,
        bullets: [
          '利子所得 ＝ 収入金額（経費なし）。国内預貯金利子は利子割5%で特別徴収完結（所得割除外）。特定公社債利子は申告不要(配当割5%)／申告分離を選択可。国外預金利子は総合課税。',
          '配当所得 ＝ 収入金額 − 株式等取得負債利子（所有期間按分）。非上場・大口(3%以上)は総合。上場等は口座/銘柄ごとに「申告不要(5%)」「総合(配当控除あり)」「分離(2%/3%・上場株譲渡損と通算可)」を選択。',
          '不動産所得 ＝ 総収入 − 必要経費 − 青色特別控除(事業的規模: 電子65万/紙55万、非事業的規模: 10万)。赤字のうち土地等取得負債利子は損益通算不可。',
          '事業所得 ＝ 総収入 − 必要経費 − 青色特別控除(65万/55万/10万)。青色専従者給与は要件充足で全額経費(配控・扶養不可)。白色専従者控除＝配偶者86万・他50万（専従前所得÷(人数+1)限度）。',
          '家内労働者等の特例（R9改正）：事業所得・雑所得の必要経費最低保障額 69万円（旧65万円・給与収入69万円未満が対象。給与時限+5万は非適用）。充当順：①給与収入 → ②事業実額経費 → ③雑所得総収入限度 → ④事業所得。',
          '給与所得 ＝ 収入金額 − 給与所得控除額（R9は220万以下一律74万円）。',
          '退職所得 ＝ (収入 − 退職所得控除額) × 1/2（現年分離課税のため翌年度所得割の課税標準に含めない）。特定役員(5年以下)は1/2なし。短期退職(役員以外5年以下)は控除後300万超の部分に1/2なし。',
          '山林所得 ＝ 総収入 − 必要経費 − 青色(10万) − 特別控除(50万)。概算経費(租特法30・15年以上所有)：(収入 − 伐採譲渡経費) × 50% ＋ 伐採譲渡経費。',
          '譲渡所得（総合）＝ 総収入 − (取得費＋譲渡費用) − 特別控除50万円（短期→長期の順に控除）。生活通常動産は非課税（ただし貴金属・書画・骨董等で1個/1組30万円超は課税、30万円以下は非課税＝譲渡損もなし）。ゴルフ会員権等の譲渡損は総合譲渡内通算可・他所得通算不可。',
          '譲渡所得（分離土地建物）＝ 収入 − (取得費[不明時5%]＋譲渡費用)。所有期間5年超(譲渡年1/1判定)は長期、5年以下は短期。特別控除(3,000万/100万等)は「Ⅳ 課税所得」で控除！',
          '譲渡所得（株式等）＝ 収入 − (取得費＋譲渡費用)。一般株等と上場株等の間は損益通算不可。上場株等譲渡損は分離上場配当・特定公社債利子と通算可。',
          '一時所得 ＝ 総収入 − 支出金額 − 特別控除(50万円)（※Ⅱ課税標準で1/2）。宝くじ・ノーベル賞等は非課税、懸賞金・保険満期金・ふるさと納税返礼品は課税。',
          '雑所得 ＝ ①公的年金等(収入 − 公的年金等控除) ＋ ②業務・その他(総収入 − 必要経費)。障害年金・遺族年金は非課税。雑所得の赤字は他所得と通算不可（雑所得内部は通算可）。',
        ],
      },
      {
        id: 'step1-salary-table',
        title: '給与所得 速算表（R9年度改正・最低保障74万円）',
        keyRule: '220万円以下は一律74万円控除。220万超〜360万未満は4,000円単位端数切捨を忘れない！',
        isR9Point: true,
        bullets: [
          '端数処理ルール：給与収入 2,200,001円〜3,599,999円の区分のみ、収入金額を4,000円で除して1未満切捨て×4,000円とした後に「×70% − 80,000」する。',
          '令和9年度改正（令和8年分所得）：最低保障額が65万円→74万円へ引上げ（190万円超〜220万円以下帯も含め220万円以下一律74万円控除）。',
        ],
        table: {
          caption: '給与所得金額 速算表（令和9年度）',
          headers: ['給与等の収入金額（A）', '給与所得控除額', '給与所得金額の算式'],
          rows: [
            { cells: ['740,000円 以下', '収入金額の全額', '0円'], highlightR9: true },
            { cells: ['740,001円 〜 2,200,000円', '740,000円', 'A − 740,000円'], highlightR9: true },
            {
              cells: [
                '2,200,001円 〜 3,599,999円',
                '端数処理後×30%＋80,000円',
                '⌊A ÷ 4,000⌋ × 4,000 × 70% − 80,000円',
              ],
            },
            { cells: ['3,600,000円 〜 6,599,999円', 'A × 20% ＋ 440,000円', 'A × 80% − 440,000円'] },
            { cells: ['6,600,000円 〜 8,499,999円', 'A × 10% ＋ 1,100,000円', 'A × 90% − 1,100,000円'] },
            { cells: ['8,500,000円 超', '1,950,000円（上限）', 'A − 1,950,000円'] },
          ],
          footnote: '※特定支出控除がある場合、給与所得控除額の1/2超部分を追加控除可。',
        },
      },
      {
        id: 'step1-pension-table',
        title: '公的年金等に係る雑所得 速算表（65歳判定＝前年12/31）',
        keyRule: '前年12/31時点で65歳以上か未満か（1/1生は対象）。他所得1,000万超で−10万、2,000万超で−20万',
        bullets: [
          '年齢計算ニ関スル法律により、昭和37年1月1日以前生まれ＝前年12/31で65歳以上に該当。',
          '公的年金等以外の合計所得金額（申告分離譲渡等含む）が1,000万円超〜2,000万円以下は控除額一律−10万円、2,000万円超は−20万円。',
        ],
        table: {
          caption: '公的年金等 雑所得速算表（他所得1,000万円以下の場合）',
          headers: ['年齢区分', '公的年金等の収入（B）', '公的年金等控除額', '雑所得金額の算式'],
          rows: [
            { cells: ['65歳未満', '〜 1,300,000円', '600,000円', 'max(0, B − 600,000)'] },
            { cells: ['65歳未満', '1,300,001 〜 4,099,999円', 'B × 25% ＋ 275,000円', 'B × 75% − 275,000円'] },
            { cells: ['65歳以上', '〜 3,300,000円', '1,100,000円', 'max(0, B − 1,100,000)'] },
            { cells: ['65歳以上', '3,300,001 〜 4,099,999円', 'B × 25% ＋ 275,000円', 'B × 75% − 275,000円'] },
            { cells: ['共通', '4,100,000 〜 7,699,999円', 'B × 15% ＋ 685,000円', 'B × 85% − 685,000円'] },
            { cells: ['共通', '7,700,000 〜 9,999,999円', 'B × 5% ＋ 1,455,000円', 'B × 95% − 1,455,000円'] },
            { cells: ['共通', '10,000,000円 超', '1,955,000円（上限）', 'B − 1,955,000円'] },
          ],
          footnote: '※他所得1,000万超〜2,000万以下：上記控除額から10万円減額（下限50万/100万）。2,000万超：20万円減額（下限40万/90万）。',
        },
      },
      {
        id: 'step1-retirement',
        title: '退職所得の暗記事項（現年分離・短期/特定役員・2社重複）',
        keyRule: '全体年数は1年未満「切上」、同一年2社支給の重複期間年数は1年未満「切捨」！',
        bullets: [
          '退職所得控除額：勤続20年以下＝40万円×年数（最低80万円）、20年超＝800万円＋70万円×(年数−20年)。障害者退職は＋100万円。',
          '一般退職所得 ＝ (収入 − 控除) × 1/2（千円未満切捨）。税額は「Ⅴ 納付税額」の現年分離税額欄へ（4%県 / 6%市、百円未満切捨）。',
          '特定役員退職（役員勤続5年以下）：1/2なし。短期退職（役員以外・勤続5年以下）：控除後300万以下は×1/2、300万超部分はそのまま加算。',
          '同一年2社以上から支給：前職分の控除済と重複する期間（1年未満切捨）の20万/年(重複年数控除)や重複控除額を調整計算して合算差引税額を求める。',
        ],
      },
    ],
  },
  {
    id: 'step2',
    roman: 'Ⅱ',
    title: '課税標準',
    subtitle: '損益通算・所得金額調整控除・合計所得・非課税判定',
    accentColor: 'text-emerald-300',
    quickFormula: '各種所得の集計 ＋ 総合長期譲渡・一時所得×1/2 − 所得金額調整控除 − 損益通算・繰越控除 ＝ 課税標準',
    blocks: [
      {
        id: 'step2-aggregation',
        title: '損益通算の順序（不・事・山・譲）と不可一覧',
        keyRule: '経常(不・事) → 総譲 → 山林の順。生活通常不要資産・雑・株間の赤字に注意',
        bullets: [
          '通算可能所得：不動産・事業・山林・譲渡（総合＋ゴルフ会員権等の同種内）の4つのみ。',
          '通算順序：①不・事の赤字 → 経常(利・配・給・雑) → 一時・総長(1/2後) → 山林 → 退職。②総譲の赤字 → 一時 → 経常 → 山林 → 退職。③山林の赤字 → 経常 → 総譲・一時 → 退職。',
          '通算不可一覧：配当・給与・一時・雑の赤字 / 不動産赤字のうち土地等取得負債利子 / 分離土地建物の赤字 / 一般株と上場株間の赤字 / 30万円以下の生活通常動産(書画等)の赤字 / 生活に通常必要でない資産(別荘・競走馬・ゴルフ会員権)の赤字と他所得の通算。',
        ],
      },
      {
        id: 'step2-adjustment-income',
        title: '所得金額調整控除（給与所得から控除する2つの特例）',
        keyRule: '①子育て/障害は夫婦ともに適用可(上限15万) ／ ②給与・年金併給(上限10万)',
        bullets: [
          '① 子育て・障害特例：給与収入850万超 ＋ (本人特別障害 / 23歳未満扶養親族 / 特別障害の同一生計配偶者・扶養親族) → (min(給与収入, 1,000万) − 850万) × 10%（上限15万円）。夫婦双方の扶養親族でも双方適用可。',
          '② 給与・年金併給特例：給与所得(控除後) ＋ 公的年金雑所得 ＞ 10万円 → min(給与所得, 10万) ＋ min(年金雑所得, 10万) − 10万円（上限10万円）。',
        ],
      },
      {
        id: 'step2-exemption',
        title: '住民税の非課税判定ライン（R9・森林環境税除外）',
        keyRule: '人的135万（未成年は1/1判定）／均等割(35万×人数＋10万＋21万)／所得割(同＋32万)',
        isR9Point: true,
        table: {
          caption: '非課税判定基準（X県・Y市 標準基準）',
          headers: ['区分', '判定対象所得', '計算式・基準額', '注意点'],
          rows: [
            {
              cells: [
                '人的非課税\n（均等割＋所得割とも0）',
                '合計所得金額\n（分離退職除く）',
                '1,350,000円 以下',
                '障害者・未成年者(1/1で18歳未満)・寡婦・ひとり親に該当。給与収入ならR9で209万円以下が非課税。',
              ],
            },
            {
              cells: [
                '均等割非課税\n（該当なら所得割も0）',
                '合計所得金額',
                '35万×(本人+配+扶)＋10万\n＋(配・扶あり時 21万)',
                '単身者は450,000円以下（R9給与収入 1,190,000円以下）。16歳未満年少扶養も人数に含める！',
              ],
              highlightR9: true,
            },
            {
              cells: [
                '所得割非課税\n（均等割のみ課税の場合あり）',
                '総所得金額等\n（繰越控除後）',
                '35万×(本人+配+扶)＋10万\n＋(配・扶あり時 32万)',
                '単身者は450,000円以下。扶養親族等がいる場合のみ均等割との差(+11万)で均等割のみ課税帯が発生。',
              ],
            },
          ],
          footnote: '※令和9年度改正で配偶者・扶養親族の要件が合計所得62万円以下へ引上げられたため、扶養加算対象人数に注意。',
        },
      },
    ],
  },
  {
    id: 'step3',
    roman: 'Ⅲ',
    title: '所得控除',
    subtitle: '物的6控除＋人的8控除（R9扶養62万・勤労89万・特定親族・IT基礎対比）',
    accentColor: 'text-amber-300',
    quickFormula: '物的控除(6種) ＋ 人的控除(8種) ＝ 所得控除合計額',
    blocks: [
      {
        id: 'step3-physical',
        title: '物的控除（6種類）暗記・速算表',
        keyRule: '地震と旧長期「一の契約は有利選択」／医療費「人間ドック異常なし除外・補てん控除」',
        isR9Point: true,
        bullets: [
          '雑損控除 ＝ max(差引損失額 − 総所得等×10%, 災害関連支出 − 5万円)。対象：本人又は前年総所得等62万円以下(R9)の生計一親族の生活通常資産（盗難・横領可／詐欺・別荘不可）。保険金補てん控除。',
          '医療費控除（選択）：通常＝支払−補てん−min(10万, 総所得等×5%)（上限200万）。セルフメ＝支払−補てん−12,000円（上限88,000円・予防取組必須）。人間ドック(異常なし)・予防接種は除外。',
          '社会保険料控除・小規模企業共済等掛金控除：支払額全額。社保は生計一親族分も可（年金天引きは本人分のみ）、小規模(iDeCo等)は本人分のみ。',
        ],
        table: {
          caption: '生命保険料・地震保険料 速算表（住民税）',
          headers: ['区分', '支払保険料等（C）', '控除額の算式', '上限'],
          rows: [
            {
              cells: [
                '生命：新契約\n（一般・介護・年金）',
                '〜12,000 / 〜32,000 / 〜56,000 / 56,000超',
                '全額 / C×1/2＋6,000 / C×1/4＋14,000 / 28,000',
                '各28,000円\n(3種計70,000円)',
              ],
            },
            {
              cells: [
                '生命：旧契約\n（一般・年金）',
                '〜15,000 / 〜40,000 / 〜70,000 / 70,000超',
                '全額 / C×1/2＋7,500 / C×1/4＋17,500 / 35,000',
                '各35,000円\n(新旧併用は各2.8万)',
              ],
            },
            {
              cells: ['地震保険料', '全額区分（上限50,000円分）', '支払保険料 × 1/2', '25,000円'],
            },
            {
              cells: [
                '旧長期損害保険\n（H18.12.31以前）',
                '〜5,000 / 〜15,000 / 15,000超',
                '全額 / C×1/2＋2,500 / 10,000',
                '10,000円\n(地震合算25,000円)',
              ],
            },
          ],
          footnote: '※同一契約が地震＋旧長期の両方を満たす場合は有利な一方のみを選択。',
        },
      },
      {
        id: 'step3-personal',
        title: '人的控除（8種類・R9改正要件）暗記リスト',
        keyRule: 'R9上限：配偶者・扶養・ひとり親の子＝62万 ／ 勤労学生＝89万 ／ 特定親族＝62超〜123万',
        isR9Point: true,
        bullets: [
          '障害者控除：一般 26万円 / 特別 30万円 / 同居特別 53万円（年少16歳未満にも適用可！）。',
          'ひとり親控除：30万円（未婚/死別/離婚・事実婚「未届」不可・生計一の子[合計62万以下]・本人合計500万以下・男女不問）。',
          '寡婦控除：26万円（ひとり親非該当の女性・夫と死別後未婚等又は離婚後扶養親族[合計62万以下]あり・本人合計500万以下・事実婚不可）。',
          '勤労学生控除（R9）：26万円（合計所得 89万円以下[旧85万]・うち勤労以外10万円以下）。',
          '扶養控除（R9）：配偶者以外の親族等で生計一・合計所得 62万円以下(旧58万)・16歳以上。一般 33万円 / 特定(19〜22歳) 45万円 / 老人(70歳以上) 38万円 / 同居老親(直系尊属) 45万円。',
        ],
      },
      {
        id: 'step3-spouse-special',
        title: '配偶者控除・配偶者特別控除・特定親族特別控除 速算表（R9）',
        keyRule: '配特33万帯は62超〜95万(人的差5万あり！)。特定親族(19〜22歳)は45〜3万(人的差0円！)',
        isR9Point: true,
        table: {
          caption: '配偶者(特別)控除・特定親族特別控除 速算表（R9統一）',
          headers: ['対象区分', '対象者の合計所得金額', '控除額（本人900万以下 / 950 / 1,000）', '人的控除差'],
          rows: [
            {
              cells: ['配偶者控除（一般 / 老人）', '62万円 以下', '33万(38万) / 22万(26万) / 11万(13万)', '一般 5万/4万/2万 ・ 老人 10万/6万/3万'],
              highlightR9: true,
            },
            { cells: ['配偶者特別控除', '62万超 〜 95万円 以下', '33万 / 22万 / 11万', '5万 / 4万 / 2万'], highlightR9: true },
            { cells: ['配偶者特別控除', '95万超 〜 100万円 以下', '31万 / 21万 / 11万', '5万 / 3万 / 1万'] },
            { cells: ['配偶者特別控除', '100万超 〜 105万円 以下', '26万 / 18万 / 9万', '5万 / 3万 / 2万'] },
            { cells: ['配偶者特別控除', '105万超 〜 110万円 以下', '21万 / 14万 / 7万', '5万 / 4万 / 2万'] },
            { cells: ['配偶者特別控除', '110万超 〜 115万円 以下', '16万 / 11万 / 6万', '5万 / 3万 / 1万'] },
            { cells: ['配偶者特別控除', '115万超 〜 120万円 以下', '11万 / 8万 / 4万', '5万 / 3万 / 2万'] },
            { cells: ['配偶者特別控除', '120万超 〜 125万円 以下', '6万 / 4万 / 2万', '5万 / 4万 / 2万'] },
            { cells: ['配偶者特別控除', '125万超 〜 130万円 以下', '3万 / 2万 / 1万', '3万 / 2万 / 1万'] },
            { cells: ['配偶者特別控除', '130万超 〜 133万円 以下', '1万 / 1万 / 1万', '2万 / 1万 / 0円'] },
            {
              cells: [
                '特定親族特別控除\n（19歳以上23歳未満）',
                '62万超〜95万 / 〜100万 / 〜105万 / 〜110万 / 〜115万 / 〜120万 / 〜123万',
                '45万 / 41万 / 31万 / 21万 / 11万 / 6万 / 3万',
                '0円（全帯域差なし）',
              ],
              highlightR9: true,
            },
          ],
          footnote:
            '※本人の合計所得が1,000万超は配控・配特0円（人的差0）。※特定親族特別控除は本人所得制限なし、配特・他親族と重複適用不可。',
        },
      },
      {
        id: 'step3-basic',
        title: '基礎控除 比較表（住民税 vs R8年分所得税＝寄附特例率で必須）',
        keyRule: '住民税43万は据置・調整控除の基礎差は一律5万！一方R8所得税は104万〜62万へ段階拡大 → ふるさと納税の税率帯判定で考慮',
        isR9Point: true,
        table: {
          caption: '基礎控除の住民税・R8所得税比較（R9住民税計算用）',
          headers: ['本人の合計所得金額', '住民税 基礎控除', 'R8年分所得税 基礎控除', 'ふるさと納税 税率判定用差額'],
          rows: [
            { cells: ['1,320,000円 以下', '430,000円', '1,040,000円', '−610,000円（住民税課総等から控除）'], highlightR9: true },
            { cells: ['1,320,001 〜 3,360,000円', '430,000円', '旧: 880,000円 ／ R8: 1,040,000円', '旧: −450,000円 ／ R8: −610,000円'], highlightR9: true },
            { cells: ['3,360,001 〜 4,890,000円', '430,000円', '旧: 680,000円 ／ R8: 1,040,000円', '旧: −250,000円 ／ R8: −610,000円'], highlightR9: true },
            { cells: ['4,890,001 〜 23,500,000円', '430,000円', '旧: 620,000円 ／ R8: 〜655万 67万・超 62万', '旧: −190,000円 ／ R8: 〜655万 −240,000円'], highlightR9: true },
            { cells: ['23,500,001 〜 24,000,000円', '430,000円', '480,000円', '−50,000円（調整控除の基礎差 一律5万円）'] },
            { cells: ['24,000,001 〜 24,500,000円', '290,000円', '320,000円', '調整控除の基礎差は一律50,000円（IT基礎増額分0）'] },
            { cells: ['24,500,001 〜 25,000,000円', '150,000円', '160,000円', '調整控除の基礎差は一律50,000円（IT基礎増額分0）'] },
            { cells: ['25,000,000円 超', '0円', '0円', '0円（調整控除も適用なし）'] },
          ],
          footnote: '※調整控除における「基礎控除の人的控除の差」は、合計所得2,500万円以下（2,400万超〜2,500万以下を含む）について法律上 一律 50,000円（2,500万超は調整控除適用なし＝0）で計算。',
        },
      },
    ],
  },
  {
    id: 'step4',
    roman: 'Ⅳ',
    title: '課税所得金額（千円未満切捨）',
    subtitle: '控除順序・分離土地の特別控除・千円未満切捨',
    accentColor: 'text-purple-300',
    quickFormula: '課税標準 − 所得控除合計 ＝ 課税総所得金額等（各区分1,000円未満切捨）',
    blocks: [
      {
        id: 'step4-order',
        title: '所得控除の控除順序と分離特別控除の位置',
        keyRule: '総所得 → 山林 → 分短 → 分長 → 上場配 → 株譲 の順で控除。土地3,000万/100万控除はここⅣ！',
        bullets: [
          '所得控除の控除順序：①総所得金額 → ②山林所得金額 → ③分離短期譲渡 → ④分離長期譲渡 → ⑤上場株式等の配当 → ⑥株式等譲渡所得金額 → ⑦先物取引（雑損は経常的・臨時的区別なく左記順序）。',
          '分離土地建物の特別控除はⅣの段階で控除：居住用財産の3,000万円特別控除（租特法35）、低未利用土地等の100万円特別控除（租特法35の3）、収用等の5,000万円特別控除。',
          '端数処理：控除後の「課税総所得金額」「課税山林所得金額」「課税長期譲渡所得金額」「課税配当所得等」「課税株式等譲渡所得金額」それぞれについて 1,000円未満切捨。',
        ],
      },
    ],
  },
  {
    id: 'step5',
    roman: 'Ⅴ',
    title: '納付税額',
    subtitle: '均等割＋所得割＝納付税額（税率・調整控除・住宅・寄附・配当株割・特別徴収）',
    accentColor: 'text-rose-300',
    quickFormula: 'Ⅴ 納付税額 ＝ (1)均等割(1,000/3,000) ＋ (2)所得割(算出−調整−各種税額控除) → 百円未満切捨',
    blocks: [
      {
        id: 'step5-rates',
        title: '(1) 均等割・(2) 算出所得割の税率表（県民税 / 市民税）',
        keyRule: '均等割1,000/3,000（森林環境税除外）／優良住宅地1.6%/2.4%／分離上場株2%/3%',
        bullets: [
          '均等割（X県・Y市）：県民税 1,000円 / 市民税 3,000円（森林環境税1,000円は計算除外）。',
          '納付税額の端数処理：均等割額 ＋ 所得割額（各種税額控除後）の合計額につき 100円未満切捨！',
        ],
        table: {
          caption: '所得割 標準税率一覧（県 / 市）',
          headers: ['課税所得区分', '県民税率', '市民税率', '合計税率・特記事項'],
          rows: [
            { cells: ['課税総所得・課税山林(5分5乗)・退職', '4%', '6%', '10%（山林は1/5して税率×5）'] },
            { cells: ['課税短期譲渡所得（一般）', '3.6%', '5.4%', '9%（国・自治体等への軽減は2%/3%）'] },
            { cells: ['課税長期譲渡所得（一般）', '2%', '3%', '5%'] },
            {
              cells: [
                '優良住宅地等（租特法31の2）\n居住用軽減（租特法31の3）',
                '1.6%（2,000万超 2%）',
                '2.4%（2,000万超 3%）',
                '4%（超部分5%）。優良住宅地等(31の2)は3,000万特別控除と併用不可／居住用軽減(31の3)は併用可',
              ],
            },
            { cells: ['上場株式配当・上場/一般株式譲渡・先物', '2%', '3%', '5%'] },
          ],
        },
      },
      {
        id: 'step5-adjust-div-house',
        title: '調整控除・配当控除・住宅借入金等特別税額控除',
        keyRule: '調整控除は200万超でも最低5万(2,500万超は0円)。基礎控除差は一律5万、特定親族は「0円」！',
        isR9Point: true,
        bullets: [
          '調整控除（基礎控除0円[合計2,500万超]の場合は適用なし＝0円）：\n　・課税所得等200万以下：min(人的控除差合計, 課税所得等) × 2%(県) / 3%(市)\n　・課税所得等200万超：max(人的控除差合計 − (課税所得等 − 200万), 50,000) × 2%(県) / 3%(市)',
          '主な人的控除の差（IT − 住民税）：基礎 一律5万(2,400万超〜2,500万以下も5万、2,500万超は調整控除0) / 一般障害 1万 / 特別障害 10万 / 同居特障 22万 / ひとり親 5万 / 寡婦・勤労学生 1万 / 配偶者・一般扶養 5万 / 特定扶養 18万 / 老人扶養・老人配 10万 / 同居老親 13万 / 配特(〜95万帯) 5万 / 特定親族特別控除 0円！',
          '配当控除（総合課税の配当）：課税総所得等1,000万以下は 剰余金 1.2%(県)/1.6%(市)、非外貨投信 0.6%/0.8%、外貨投信 0.3%/0.4%。1,000万超部分は各1/2（例：0.6%/0.8%）。',
          '住宅借入金等特別税額控除：min(①前年IT住宅控除額 − ②適用前IT額, {前年分IT課税総所得等 ＋ (※1 前年分IT基礎 − 48万円)} × 5%※2[上限97,500円※2]) × 2/5(県) / 3/5(市)（指定都市1/5・4/5）。※1：H28〜R7年居住(0未満は0)、※2：H26〜R3年特定取得は7%・136,500円。R8改正でR12.12.31居住まで5年延長（減収額はR9年度以降全額国費補塡）。',
        ],
      },
      {
        id: 'step5-donation-withholding',
        title: '寄附金税額控除・配当割株割控除・特別徴収（年金/現年退職）',
        keyRule: '寄附特例割合は「基礎差5万＋max(0, IT基礎−48万) ＝ IT基礎−43万」を引いて判定！193万上限はR10〜',
        isR9Point: true,
        bullets: [
          '寄附金税額控除（上限：寄附合計 ≦ 課税標準の合計額の30%［通常＝総所得等×30%］、政治団体等は非該当）：\n　① 基本 ＝ (対象寄附 − 2,000円) × 4%(県) / 6%(市)\n　② 特例（ふるさと納税のみ）＝ (ふるさと − 2,000円) × 特例割合 × 2/5(県) / 3/5(市)（上限：調整控除後所得割額 × 20% ※193万円定額上限はR9.1.1以後の寄附＝令和10年度住民税から適用）。※円未満切上！',
          'R9特例割合の判定（住民税課税総所得等 − [基礎差5万＋max(0, IT基礎−48万)]）：5%帯 84.895% (申告特例比 5.105/84.895) / 10%帯 79.79% (10.21/79.79) / 20%帯 69.58% (20.42/69.58) / 23%帯 66.517% (23.483/66.517) / 33%帯 56.307% (33.693/56.307) / 40%帯 49.16% (40.84/49.16) / 45%帯 44.055% (45.945/44.055)。',
          '申告特例控除（ワンストップ特例）：5自治体以下＋確定申告(医療費控除等含む)をしていない場合のみ、「円未満切上前の特例控除額」× 所得税率×1.021 / 特例割合 を計算し円未満切上。',
          '配当割・株式等譲渡所得割額控除：申告分離等を選択した場合、特別徴収税額 × 2/5(県) / 3/5(市) を所得割から控除。控除不足額は還付又は未納市県民税（県均等→市所得→市均等）へ充当。',
          '公的年金からの特別徴収：仮徴収（4・6・8月）＝ 前年度年税額 × 1/2 ÷ 3（100円未満切捨）、本徴収（10・12・2月）＝ 当年度年税額 − 仮徴収合計 を3等分（端数は10月加算）。',
        ],
      },
    ],
  },
];

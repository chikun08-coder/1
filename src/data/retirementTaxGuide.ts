import { AnkiCalcStep, AnkiCard } from '../types';

export interface RetirementStepDetail {
  id: string; // 'STEP1' .. 'STEP9'
  stepNum: number;
  numCircle: string; // '①' .. '⑨'
  shortTitle: string;
  title: string;
  lookAt: string; // ① 何を見る？
  judge: string; // ② どう判断する？
  compute: string; // ③ 何を計算する？
  useNumbers: string; // ④ どの数字を使う？
  nextAction: string; // ⑤ 次は何をする？
  formula: string;
  trap: string;
  tone: 'cyan' | 'amber' | 'purple' | 'emerald' | 'lime';
}

export interface RetirementClassificationRule {
  id: 'general' | 'executive' | 'short';
  code: 'A' | 'B' | 'C';
  name: string;
  shortName: string;
  whenApplies: string;
  yearsRule: string;
  officerDefinitionNote?: string;
  hasHalfTaxation: string;
  needs300ManCheck: string;
  formula: string;
  trapNote: string;
  accentClass: string;
}

export interface RetirementSpecialFlowStep {
  code: string; // 'S1-1' etc.
  title: string;
  rule: string;
  formula: string;
}

export interface RetirementSpecialFlow {
  id: 'S1' | 'S2' | 'S3' | 'S4' | 'S5';
  title: string;
  shortTitle: string;
  triggerCondition: string;
  keyWarning: string;
  steps: RetirementSpecialFlowStep[];
}

export interface RetirementTemplateItem {
  num: string;
  label: string;
  stepRef: string;
  formulaHint: string;
}

export interface RetirementChecklistItem {
  id: string;
  stepRef: string;
  label: string;
  detail: string;
}

export const RETIREMENT_BASIC_STEPS: RetirementStepDetail[] = [
  {
    id: 'STEP1',
    stepNum: 1,
    numCircle: '①',
    shortTitle: '収入金額確認',
    title: 'STEP 1｜退職金の収入金額を確認する',
    lookAt: '問題文の「退職手当等の支給額」「税引前金額」「所得税等の源泉徴収前の額」および「退職所得申告書（受給に関する申告書）の提出有無」。',
    judge: '手取額ではなく必ず「税引前（源泉徴収前・特別徴収前）の総額」を使う。同一年に2か所以上から受給する場合や、同一会社分でも「役員分」「使用人分」の区分がある場合は分けてメモする。',
    compute: '区分ごとの収入金額を確定する（合算・区分整理のみ）。',
    useNumbers: '支給された退職金総額（万円ではなく1円単位で正確に読む）。',
    nextAction: 'STEP 2（勤続年数の計算）へ進む。',
    formula: '収入金額 ＝ 税引前支給総額（円）',
    trap: '手取額や年末調整の給与収入と絶対に混ぜない。株主総会決議などで前年退任・今年支払など支払確定時期にも注意。',
    tone: 'cyan',
  },
  {
    id: 'STEP2',
    stepNum: 2,
    numCircle: '②',
    shortTitle: '勤続年数',
    title: 'STEP 2｜勤続年数を計算する（1年未満は切上げ）',
    lookAt: '「入社日〜退職日」または「〇年〇カ月（〇日）」。役員へ昇格している場合は「使用人期間」と「役員等期間」の両方を見る。',
    judge: '1年未満の端数（1カ月でも、わずか1日でも！）があるか？\nYES → 1年に切り上げる（例：19年6月 → 20年、4年1日 → 5年）。\nNO → そのまま（例：15年ちょうど → 15年）。',
    compute: '勤続期間を年数へ変換（1年未満切上げ）。※前職控除を引き算する場合の「前職期間」だけは1年未満切捨て（特殊S4）。',
    useNumbers: '就職年月日〜退職年月日、または問題記載の勤務年数・月数・日数。',
    nextAction: 'STEP 3（退職所得控除額の計算）へ進む。',
    formula: '勤続年数 ＝ 端数があれば＋1年（1年未満切上げ）',
    trap: '4年1日→5年（短期/特定役員のまま）、5年1日→6年（5年超になり一般退職へ！）。1日の違いで区分が激変するので必ず厳密に切上げ判定する。',
    tone: 'cyan',
  },
  {
    id: 'STEP3',
    stepNum: 3,
    numCircle: '③',
    shortTitle: '控除額計算',
    title: 'STEP 3｜退職所得控除額を計算する',
    lookAt: 'STEP 2で確定した「勤続年数」と、「障害者になったことに直接基因して退職（障害者退職）」の記載があるか。',
    judge: '① 勤続年数は20年以下か、20年超か？\n② 計算額が80万円未満（勤続1年など）にならないか？（最低80万円保障）\n③ 障害者退職に該当するか？（＋100万円加算）',
    compute:
      '・20年以下：40万円 × 勤続年数（最低80万円）\n・20年超：800万円 ＋ 70万円 × (勤続年数 − 20年)\n・障害者退職：上記金額 ＋ 100万円',
    useNumbers: 'STEP 2の切上げ後勤続年数、および障害者退職の有無。',
    nextAction: 'STEP 4（退職手当等の種類判定）へ進む。',
    formula: '20年以下: 40万×年数(最低80万) / 20年超: 800万＋70万×(年数−20) / 障害者: ＋100万',
    trap: '20年超なのに全期間に70万円を掛けてしまうミス、または20年超の800万円基礎枠を忘れるミス、障害者加算100万円の加算漏れに注意。',
    tone: 'amber',
  },
  {
    id: 'STEP4',
    stepNum: 4,
    numCircle: '④',
    shortTitle: '種類判定',
    title: 'STEP 4｜退職手当等の種類を判定する（最重要分岐）',
    lookAt: '退職者の「職位（役員等か、役員以外の使用人か）」と、STEP 2で切り上げた後の「勤続年数（5年以下か、5年超か）」。',
    judge:
      '① 役員等（取締役・執行役・監査役・理事・公務員・議会議員等）で、役員等勤続年数が5年以下 → 【B：特定役員退職手当等】\n② 役員等以外（一般社員・使用人等）で、勤続年数が5年以下 → 【C：短期退職手当等】\n③ 上記以外（勤続6年以上、または役員勤続が5年超） → 【A：一般退職手当等】',
    compute: '※同一社内で使用人→役員昇格や2社兼務がある場合（特殊S1・S3）は、区分ごとに金額と控除額を分離して計算する。',
    useNumbers: '役職区分（役員等 / 使用人）と切上げ後の各勤続年数（5年以下境界）。',
    nextAction: 'STEP 5（控除後の金額）へ進む。',
    formula: '役員≦5年 → B:特定役員 ｜ 使用人≦5年 → C:短期 ｜ 6年以上 → A:一般',
    trap: '「役員だから即・特定役員」ではない！役員でも勤続5年超（例：8年8月→9年）なら「一般退職手当等（1/2あり）」。逆に役員期間が「4年1月→5年」なら特定役員。',
    tone: 'purple',
  },
  {
    id: 'STEP5',
    stepNum: 5,
    numCircle: '⑤',
    shortTitle: '控除後残額',
    title: 'STEP 5｜控除後の金額を算定する（① − ③）',
    lookAt: 'STEP 1の「収入金額」とSTEP 3の「退職所得控除額」。',
    judge: '単独の退職金ならマイナス（0未満）は所得0円（課税なし）。ただし特定役員・短期と他区分が混在する問題でマイナスが出た場合は「控除不足（△）」として特殊S2の通算へ回す！',
    compute: '控除後の金額 ＝ 収入金額 − 退職所得控除額',
    useNumbers: 'STEP 1の収入金額、STEP 3の退職所得控除額。',
    nextAction: 'STEP 6（1/2課税・300万円判定）へ進む（控除不足△があれば先に特殊S2の通算）。',
    formula: '控除後の金額 ＝ 収入金額 − 退職所得控除額',
    trap: '単独退職なら0円止まりだが、複数・混合ケースでは△（控除不足）を捨てずに他区分の「1/2前 / 300万円判定前」から引く！',
    tone: 'amber',
  },
  {
    id: 'STEP6',
    stepNum: 6,
    numCircle: '⑥',
    shortTitle: '1/2・300万',
    title: 'STEP 6｜1/2計算・300万円判定を実行する',
    lookAt: 'STEP 4で判定した「種類（A一般 / B特定役員 / C短期）」と、STEP 5の「控除後の金額（特殊S2の不足調整がある場合は調整後の額）」。',
    judge:
      '・A 一般退職手当等 → 迷わず × 1/2\n・B 特定役員退職手当等 → 1/2なし（そのまま × 1）\n・C 短期退職手当等 → 控除後が300万円以下か？\n　　YES（300万円以下）→ 全体に × 1/2\n　　NO（300万円超）→ 300万円までは1/2（150万円）、300万円超部分は1/2なし',
    compute:
      '・A 一般：(控除後) × 1/2\n・B 特定役員：控除後そのまま\n・C 短期(300万超)：1,500,000 ＋ (控除後 − 3,000,000)',
    useNumbers: 'STEP 5の控除後金額（不足通算がある場合は通算後の控除後金額）。',
    nextAction: 'STEP 7（1,000円未満切捨て）へ進む。',
    formula: '一般: ×1/2 ｜ 特定役員: ×1 ｜ 短期(>300万): 150万＋(控除後−300万)',
    trap: '短期で300万円を超えたときに「全体に1/2なし」とするミス、または控除前の収入金額で300万円判定をしてしまうミスに注意（必ず「控除後」で300万円判定）。',
    tone: 'purple',
  },
  {
    id: 'STEP7',
    stepNum: 7,
    numCircle: '⑦',
    shortTitle: '千円切捨',
    title: 'STEP 7｜退職所得の金額を確定する（1,000円未満切捨て）',
    lookAt: 'STEP 6で1/2計算または300万円判定を終えた後の金額（複数区分がある場合は各区分の合算後の額）。',
    judge: '1,000円未満の端数があるか？あれば切り捨てる。※「控除後」や「1/2を掛ける前」ではなく、必ず「1/2後・合算後」の最終所得に対して行う。',
    compute: '退職所得の金額 ＝ Math.floor(STEP 6の金額 / 1,000) × 1,000',
    useNumbers: 'STEP 6の計算結果（全区分合算後）。',
    nextAction: 'STEP 8（住民税 県民税4%・市民税6%の計算）へ進む。※退職所得のみを問う問題ならここでGOAL。',
    formula: '退職所得金額 ＝ STEP 6の結果（1,000円未満切捨て）',
    trap: '1/2を掛ける前に千円未満切捨をしてしまうと端数がズレる！また、退職所得は「現年分離課税」なので翌年度の総所得金額・合計所得金額には絶対に合算しない。',
    tone: 'emerald',
  },
  {
    id: 'STEP8',
    stepNum: 8,
    numCircle: '⑧',
    shortTitle: '県4%・市6%',
    title: 'STEP 8｜住民税（県民税4％・市民税6％）を別々に計算する',
    lookAt: 'STEP 7で確定した「退職所得の金額」と、「退職所得の受給に関する申告書」の提出有無（特殊S5）。',
    judge: '住民税の退職所得（現年分離課税）は標準税率一律 県民税4％・市民税6％（計10%）。※調整控除・所得控除・税額控除・均等割は一切関係なし！',
    compute: '・県民税（算出額）＝ 退職所得の金額 × 4%\n・市民税（算出額）＝ 退職所得の金額 × 6%',
    useNumbers: 'STEP 7の退職所得金額（千円未満切捨後）と、固定税率 4% / 6%。',
    nextAction: 'STEP 9（各税額の100円未満切捨て・納付税額確定）へ進む。',
    formula: '県民税 ＝ 退職所得 × 4% ／ 市民税 ＝ 退職所得 × 6%',
    trap: '10%で一括計算してから4:6に分けると、100円未満切捨てで端数が100円ズレることがある！必ず「県4%」「市6%」を別々に計算する。',
    tone: 'lime',
  },
  {
    id: 'STEP9',
    stepNum: 9,
    numCircle: '⑨',
    shortTitle: '百円切捨・納付',
    title: 'STEP 9｜各税額の100円未満切捨て・特別徴収税額の確定',
    lookAt: 'STEP 8で出した県民税額・市民税額、および同一年2社目以降の場合は「A社等で既に特別徴収された税額」。',
    judge: '県民税・市民税それぞれに100円未満の端数があれば切り捨てる。2社目以降（申告書提出済）は年適正税額から既徴収税額を差し引く（マイナスなら還付）。未提出分があれば普通徴収（特殊S5）。',
    compute: '・県民税 ＝ Math.floor(県4% / 100) × 100\n・市民税 ＝ Math.floor(市6% / 100) × 100\n・納付額合計 ＝ 県民税 ＋ 市民税（2社目以降は既徴収済を差引）',
    useNumbers: 'STEP 8の県4%・市6%の金額、既徴収済税額（ある場合）。',
    nextAction: 'GOAL！最後にミス防止チェックリストを確認する。',
    formula: '各税額 100円未満切捨て → 納付税額 ＝ 県(百円切捨) ＋ 市(百円切捨)',
    trap: '百円未満切捨を「合計後」にするのではなく、「県民税」「市民税」それぞれ個別に行うこと！',
    tone: 'lime',
  },
];

export const RETIREMENT_CLASSIFICATIONS: RetirementClassificationRule[] = [
  {
    id: 'general',
    code: 'A',
    name: 'A：一般退職手当等',
    shortName: '一般退職',
    whenApplies: '特定役員退職手当等にも短期退職手当等にも該当しないすべての退職手当等（勤続5年超の一般社員・勤続5年超の役員など）。',
    yearsRule: '勤続年数 ＞ 5年（6年以上）※役員であっても役員勤続5年超なら一般退職になる！',
    officerDefinitionNote: '役員等であっても勤続年数（1年未満切上後）が5年を超えていれば一般退職手当等（1/2課税あり）に分類。',
    hasHalfTaxation: 'あり（控除後に × 1/2）',
    needs300ManCheck: '不要（金額にかかわらず全額 × 1/2）',
    formula: '(収入金額 − 退職所得控除額) × 1/2 → 千円未満切捨',
    trapNote: '役員の肩書だけで特定役員にしないこと。問題文「役員勤続8年8月→9年（＞5年）」は一般退職！',
    accentClass: 'border-cyan-500/50 bg-cyan-950/20 text-cyan-300',
  },
  {
    id: 'executive',
    code: 'B',
    name: 'B：特定役員退職手当等',
    shortName: '特定役員',
    whenApplies: '役員等としての勤続年数が「5年以下」である者が、その役員等勤続年数に応じて支払を受ける退職手当等。',
    yearsRule: '役員等としての勤続年数 ≦ 5年（※1年未満切上げ後で判定！4年1日→5年＝該当／5年1日→6年＝非該当）',
    officerDefinitionNote: '役員等とは：法人税法上の役員（取締役・執行役・会計参与・監査役・理事・監事・清算人・使用人以外の相談役/顧問等）、国会議員・地方公共団体議会議員、国家公務員・地方公務員。',
    hasHalfTaxation: 'なし（1/2課税なし・全額課税）',
    needs300ManCheck: '不要（1円から1/2適用なし）',
    formula: '収入金額 − 退職所得控除額（×1のまま）→ 千円未満切捨',
    trapNote: '使用人期間から役員へ昇格した場合、規定等で使用人分・役員分が明確区分されていれば、役員期間見合い分のみが特定役員になる（特殊S1）。',
    accentClass: 'border-amber-500/50 bg-amber-950/20 text-amber-300',
  },
  {
    id: 'short',
    code: 'C',
    name: 'C：短期退職手当等',
    shortName: '短期退職',
    whenApplies: '「短期勤続年数（役員等以外の者として勤務した期間のみで計算した勤続年数）」が5年以下であり、特定役員に該当しない退職手当等。',
    yearsRule: '短期勤続年数（非役員期間ベース）≦ 5年（※切上げ後で判定。同一年に複数社・前職ありでも短期勤続年数で判定）',
    officerDefinitionNote: '役員等としての勤務期間を一切含まない、または除いた使用人期間等の「短期勤続年数」が5年以下である場合に適用（R4年度課税以降）。',
    hasHalfTaxation: '一部あり（控除後300万円までのみ × 1/2、300万円超は1/2なし）',
    needs300ManCheck: '必須（控除後残額が300万円超か判定）',
    formula: '① 控除後 ≦ 300万 → 控除後 × 1/2\n② 控除後 ＞ 300万 → 1,500,000 ＋ (控除後 − 3,000,000)',
    trapNote: '300万円超の判定は「収入金額」ではなく「退職所得控除を差し引いた後の残額（控除不足調整がある場合は調整後）」で行う！',
    accentClass: 'border-purple-500/50 bg-purple-950/20 text-purple-300',
  },
];

export const RETIREMENT_SPECIAL_FLOWS: RetirementSpecialFlow[] = [
  {
    id: 'S1',
    title: '特殊フロー S1｜同一社内の混合支給（特定役員＋短期 / 特定役員＋一般）',
    shortTitle: 'S1 同一社内混合',
    triggerCondition: '1回の退職金の中に「役員期間見合い分（役員5年以下）」と「使用人期間見合い分（一般または短期）」の両方が含まれる場合（昇格時に退職金不支給など）。',
    keyWarning: '必ず「特定役員分」の控除額を先に確定させ、全体の控除額からそれを引いた残りを「使用人分（一般・短期）」の控除額にする！',
    steps: [
      {
        code: 'S1-1',
        title: '特定役員分の控除と所得（重複なし時は40万×役員年数）',
        rule: '役員期間（1年未満切上）× 40万円 を役員分退職金から控除。1/2課税なしで所得算出。',
        formula: '役員控除 ＝ 40万円 × 役員年数（切上） → 役員所得 ＝ 役員退職金 − 役員控除',
      },
      {
        code: 'S1-2',
        title: '全体控除額から役員控除を引いた残額を使用人分へ配分',
        rule: '全体勤続年数（切上）に基づく全体控除額から、S1-1の役員控除額を差し引いた残りを一般/短期の控除額とする。',
        formula: '一般/短期控除 ＝ 全体控除額 − 役員控除 → 短期なら300万判定 / 一般なら×1/2',
      },
    ],
  },
  {
    id: 'S2',
    title: '特殊フロー S2｜控除不足（△）が発生したときの通算順序',
    shortTitle: 'S2 控除不足通算',
    triggerCondition: '複数区分（特定役員＋一般、特定役員＋短期、短期＋一般）の計算で、片方の「収入 − 控除額」がマイナス（控除不足）になった場合。',
    keyWarning: 'マイナス（控除不足）は、相手方の「×1/2を掛ける前」または「300万円判定をする前」の金額から差し引く！',
    steps: [
      {
        code: 'S2-1',
        title: '控除不足額（△）の確定',
        rule: '収入が控除額に満たない区分について、マイナス額（不足額）をそのまま保持する（0で切らない）。',
        formula: '不足額 ＝ 収入 − 控除額 ＜ 0（例：500,000 − 800,000 ＝ △300,000）',
      },
      {
        code: 'S2-2',
        title: '【重要】一般の「1/2前」または短期の「300万判定前」から差引',
        rule: '・特定役員/短期が不足 → 一般の「1/2する前」や短期の「300万判定前」の残額から不足額を引く。\n・一般側が不足（△）→ 1/2せずそのまま特定役員の所得から引く。',
        formula: '一般調整後 ＝ (一般控除後 − 不足額) × 1/2\n短期調整後 ＝ (短期控除後 − 不足額) で300万判定！',
      },
    ],
  },
  {
    id: 'S3',
    title: '特殊フロー S3｜同一年2社以上支給・勤務期間重複あり（20万円/年調整）',
    shortTitle: 'S3 2社支給・重複20万',
    triggerCondition: '同じ年に2社以上から退職金を受ける場合、および2社の勤務期間が全部または一部重複している場合。',
    keyWarning: '「特定役員/短期」と「一般」の重複期間は控除単価が1年20万円になる！（※特定役員の全体年数も重複年数も「1年未満切上げ」して 20万×重複＋40万×非重複）',
    steps: [
      {
        code: 'S3-1',
        title: '先払A社退職時の特別徴収税額を算定（単体計算）',
        rule: 'まずA社退職時点の情報だけで通常通り STEP 1〜9 を計算し、既徴収税額（県・市）を求める。',
        formula: 'A社単体：A勤続(切上) → A控除 → A所得 → A県4%・A市6%（百円切捨）',
      },
      {
        code: 'S3-2',
        title: '重複がある特定役員/短期の控除額算定（20万×重複＋40万×非重複）',
        rule: '重複期間がある特定役員（または短期）は、重複年数（切上）を20万円/年、非重複年数（全体切上−重複切上）を40万円/年として控除額を出す。',
        formula: '特定役員/短期控除 ＝ 20万円 × 重複年数(切上) ＋ 40万円 × (全体年数 − 重複年数)',
      },
      {
        code: 'S3-3',
        title: '年間合算年数（最長＋非重複期間 → 切上げ）で総控除＆一般控除',
        rule: 'A社期間＋B社非重複期間＝全体勤続年数（1年未満切上）で総退職所得控除額を算出し、S3-2を引いた残りを一般の控除額にして各区分を合算。',
        formula: '一般控除 ＝ 全体年数控除額 − S3-2の控除額 → 合算退職所得確定',
      },
      {
        code: 'S3-4',
        title: '年間適正税額 − A社既徴収税額 ＝ B社特別徴収税額（または還付）',
        rule: '合算退職所得×4%・6%（各百円切捨）の年税額から、A社既徴収税額を差し引く（マイナスなら還付）。',
        formula: 'B社特徴税額 ＝ 年適正税額（県・市） − A社既徴収税額（県・市）',
      },
    ],
  },
  {
    id: 'S4',
    title: '特殊フロー S4｜前職退職金からの「退職所得控除額の改訂」（切上 vs 切捨）',
    shortTitle: 'S4 控除改訂(切上vs切捨)',
    triggerCondition: '過去に退職金の支給を受けたこと（前年以前4年内など、または前職期間を含めて今回の退職金を計算する規定）がある場合。',
    keyWarning: '全体勤続年数は「1年未満切上げ」だが、差し引く前職期間の年数だけは「1年未満切捨て」にする！（納税者有利の逆転端数処理）',
    steps: [
      {
        code: 'S4-1',
        title: '全体勤続年数（前職＋現職）を「1年未満切上げ」して控除計算',
        rule: 'B社（前職）とA社（現職）を通算した全体の期間を計算し、1年未満の端数があれば「切り上げ」て全体控除額を出す。',
        formula: '全体年数 ＝ (B期間 ＋ A期間) → ★1年未満切上げ → 全体控除額',
      },
      {
        code: 'S4-2',
        title: '差し引く前職期間を「1年未満切捨て」して前職控除額を算定',
        rule: '控除額から差し引く前職B社の勤続期間は、1年未満の端数を「切り捨て」て40万×切捨年数（20年超なら800万+70万）を算出。',
        formula: '前職年数 ＝ B期間 → ★1年未満切捨て → 前職みなし控除額',
      },
      {
        code: 'S4-3',
        title: '改訂退職所得控除額 ＝ S4-1 − S4-2',
        rule: '算出した改訂退職所得控除額を使って STEP 5〜9 を実行する。',
        formula: '改訂退職所得控除額 ＝ 全体控除額 − 前職みなし控除額',
      },
    ],
  },
  {
    id: 'S5',
    title: '特殊フロー S5｜「退職所得申告書」未提出時の普通徴収調整',
    shortTitle: 'S5 申告書未提出・普通徴収',
    triggerCondition: '同一年2社支給などの問題で「退職所得の受給に関する申告書」を提出していない場合。',
    keyWarning: '申告書未提出の会社でも（所得税の源泉徴収対象であれば）前職を通算せずその会社単体で特別徴収し、年間合算適正税額との不足差額が「普通徴収」になる！',
    steps: [
      {
        code: 'S5-1',
        title: '各社それぞれ「単体」で特別徴収税額を計算',
        rule: 'B社はA社の情報を持たないため、B社単独の勤続年数（切上）・控除額でB社単体の特別徴収税額（県・市）を徴収する。',
        formula: '特徴合計 ＝ A社単体特徴税額 ＋ B社単体特徴税額',
      },
      {
        code: 'S5-2',
        title: '年間合算適正税額 − 特徴合計 ＝ 普通徴収税額',
        rule: '特殊S3の年間合算により算出した適正年税額（県・市）から、各社単体の特徴合計を差し引いた不足分が普通徴収される。',
        formula: '普通徴収（県・市） ＝ 年間合算適正税額 − (A社単体特徴 ＋ B社単体特徴)',
      },
    ],
  },
];

export const RETIREMENT_ANSWER_TEMPLATE: RetirementTemplateItem[] = [
  { num: '①', label: '収入金額（税引前総額）', stepRef: 'STEP 1', formulaHint: '＝ ○○円（区分ごとに整理）' },
  { num: '②', label: '勤続年数（1年未満切上）', stepRef: 'STEP 2', formulaHint: '＝ ○年（※改訂の前職は切捨）' },
  { num: '③', label: '退職所得控除額', stepRef: 'STEP 3', formulaHint: '＝ ○○円（40万/70万・最低80万・障害+100万）' },
  { num: '④', label: '退職手当等の分類', stepRef: 'STEP 4', formulaHint: '＝ 一般 / 特定役員(≦5年) / 短期(≦5年)' },
  { num: '⑤', label: '控除後の金額', stepRef: 'STEP 5', formulaHint: '＝ ① − ③（※△なら特殊S2へ）' },
  { num: '⑥', label: '1/2計算・300万円判定', stepRef: 'STEP 6', formulaHint: '＝ 一般×1/2 / 役員×1 / 短期150万+(⑤−300万)' },
  { num: '⑦', label: '退職所得の金額', stepRef: 'STEP 7', formulaHint: '＝ ○○円（各区分合計後）' },
  { num: '⑧', label: '千円未満切捨て後', stepRef: 'STEP 7', formulaHint: '＝ ○○,000円（1,000円未満切捨）' },
  { num: '⑨', label: '市民税（6％）', stepRef: 'STEP 8', formulaHint: '＝ ⑧ × 6% ＝ ○○円' },
  { num: '⑩', label: '県民税（4％）', stepRef: 'STEP 8', formulaHint: '＝ ⑧ × 4% ＝ ○○円' },
  { num: '⑪', label: '百円未満切捨て（県・市別）', stepRef: 'STEP 9', formulaHint: '＝ 県 ○○00円 / 市 ○○00円' },
  { num: '⑫', label: '住民税の納付額合計', stepRef: 'STEP 9', formulaHint: '＝ ⑪県 ＋ ⑪市（2社目は既徴収差引）' },
];

export const RETIREMENT_CHECKLIST: RetirementChecklistItem[] = [
  { id: 'chk-1', stepRef: 'STEP 1', label: '収入金額は「税引前（源泉徴収前）」の金額を使ったか', detail: '手取額や役員分/使用人分の取り違えがないか確認' },
  { id: 'chk-2', stepRef: 'STEP 2', label: '勤続年数の「1年未満切上げ」を忘れていないか', detail: '4年1日→5年、5年1日→6年など境界日数を厳密確認' },
  { id: 'chk-3', stepRef: 'STEP 3', label: '控除額：20年超は「800万＋70万×(年数−20)」／最低80万／障害者＋100万を適用したか', detail: '20年超で全期間70万にしていないか、障害加算漏れがないか' },
  { id: 'chk-4', stepRef: 'STEP 4', label: '特定役員（役員≦5年）と短期（役員以外≦5年）を勤続年数だけで誤分類していないか', detail: '役員でも6年以上なら一般（1/2あり）になる！' },
  { id: 'chk-5', stepRef: 'STEP 6', label: '短期退職は「控除後（調整後）」の金額で300万円超判定をしたか', detail: '収入額ではなく控除後300万超の部分のみ1/2なし' },
  { id: 'chk-6', stepRef: '特殊S2', label: '控除不足（△）を「1/2前」または「300万判定前」の残額から差し引いたか', detail: '通算順序が逆になると答えがズレる！' },
  { id: 'chk-7', stepRef: 'STEP 7', label: '1/2適用・合算が終わった「後」に1,000円未満切捨てをしたか', detail: '控除直後や1/2前に切り捨てていないか' },
  { id: 'chk-8', stepRef: 'STEP 8-9', label: '県民税4％・市民税6％を「別々に」計算し、各税額の100円未満切捨てをしたか', detail: '10%合算ではなく県4%・市6%でそれぞれ100円未満切捨' },
  { id: 'chk-9', stepRef: '住民税接続', label: '退職所得を翌年度課税（総所得金額・合計所得金額）に混ぜていないか', detail: '現年分離課税のため非課税判定135万円等にも絶対に含めない' },
];

export interface CardFlowGuideSummary {
  flowIds: Array<'BASIC' | 'S1' | 'S2' | 'S3' | 'S4' | 'S5'>;
  primaryFlowLabel: string;
  activeBasicSteps: number[]; // e.g. [1,2,3,4,5,6,7]
  specialNotes: string;
}

export function isRetirementAnkiCard(card: AnkiCard | null | undefined): boolean {
  if (!card) return false;
  const s = `${card.sourceExam || ''} ${card.tag || ''} ${card.front || ''}`;
  return (
    card.id.startsWith('tac1-08-ret') ||
    card.id.startsWith('tac1-09-ret') ||
    card.id.startsWith('tac1-10-ret') ||
    card.id.startsWith('tac1-11-ret') ||
    card.id.startsWith('tac1-12-ret') ||
    card.id.startsWith('tac1-13-ret') ||
    card.id.startsWith('tac1-14-ret') ||
    card.id.startsWith('tac1-15-ret') ||
    card.id.startsWith('tac1-16-ret') ||
    card.id.startsWith('tac1-17-ret') ||
    card.id.startsWith('tac1-18-ret') ||
    card.id.startsWith('tac1-19-ret') ||
    s.includes('4. 退職所得') ||
    s.includes('4.退職所得') ||
    s.includes('退職所得')
  );
}

/**
 * Returns the exact manual flow context for any retirement Anki card (including custom/candidate cards)
 * and derives active basic step numbers (1..9) from the currently visible steps.
 */
export function resolveCardRetirementFlowSummary(
  card: AnkiCard | null | undefined,
  visibleSteps: AnkiCalcStep[] = []
): CardFlowGuideSummary {
  const text = `${card?.id || ''} ${card?.tag || ''} ${card?.front || ''} ${card?.back || ''}`;
  const flowIds: Array<'BASIC' | 'S1' | 'S2' | 'S3' | 'S4' | 'S5'> = ['BASIC'];

  if (text.includes('改訂') || card?.id === 'tac1-10-ret-case2') flowIds.push('S4');
  if (text.includes('未提出') || text.includes('普通徴収') || card?.id === 'tac1-09-ret-case1') flowIds.push('S5');
  if (
    text.includes('重複') ||
    text.includes('同一年2回') ||
    text.includes('2以上') ||
    ['tac1-09-ret-case1', 'tac1-14-ret-case4', 'tac1-15-ret-case5', 'tac1-16-ret-h26', 'tac1-17-ret-ex4', 'tac1-18-ret-ex5', 'tac1-19-ret-r04'].includes(card?.id || '')
  ) {
    flowIds.push('S3');
  }
  if (
    text.includes('昇格') ||
    text.includes('役員期間分') ||
    ['tac1-11-ret-ex2', 'tac1-12-ret-ex3', 'tac1-13-ret-case3'].includes(card?.id || '')
  ) {
    flowIds.push('S1');
  }
  if (
    text.includes('控除不足') ||
    text.includes('控除未満') ||
    text.includes('不足') ||
    ['tac1-12-ret-ex3', 'tac1-14-ret-case4', 'tac1-15-ret-case5', 'tac1-18-ret-ex5'].includes(card?.id || '')
  ) {
    flowIds.push('S2');
  }

  const specialLabels: Record<'S1' | 'S2' | 'S3' | 'S4' | 'S5', string> = {
    S1: 'S1:同一社内混合',
    S2: 'S2:控除不足通算',
    S3: 'S3:2社・重複20万調整',
    S4: 'S4:控除改訂(切上vs切捨)',
    S5: 'S5:申告書未提出・普通徴収',
  };

  const specials = flowIds.filter((f): f is 'S1' | 'S2' | 'S3' | 'S4' | 'S5' => f !== 'BASIC');
  const primaryFlowLabel =
    specials.length > 0
      ? `基本9ステップ ＋ ${specials.map((s) => specialLabels[s]).join(' / ')}`
      : '基本9ステップフロー（単体計算）';

  const activeSet = new Set<number>();
  visibleSteps.forEach((st) => {
    if (Array.isArray(st.flowStepNumbers)) {
      st.flowStepNumbers.forEach((n) => activeSet.add(n));
    }
    const combined = `${st.flowName || ''} ${(st.flowStepLabels || []).join(' ')} ${st.label} ${st.formula} ${st.stage}`;
    const stepMatches = combined.match(/STEP\s*([1-9])/gi);
    if (stepMatches) {
      stepMatches.forEach((m) => {
        const n = Number(m.replace(/\D/g, ''));
        if (n >= 1 && n <= 9) activeSet.add(n);
      });
    }
    if (st.stage.includes('Ⅴ') || combined.includes('特徴') || combined.includes('普通徴収') || combined.includes('県')) {
      activeSet.add(8);
      activeSet.add(9);
    }
    if (combined.includes('控除')) {
      activeSet.add(2);
      activeSet.add(3);
    }
    if (combined.includes('短期') || combined.includes('特定役員') || combined.includes('一般')) {
      activeSet.add(4);
      activeSet.add(5);
      activeSet.add(6);
      activeSet.add(7);
    }
  });

  return {
    flowIds,
    primaryFlowLabel,
    activeBasicSteps: Array.from(activeSet).sort((a, b) => a - b),
    specialNotes: specials.map((s) => RETIREMENT_SPECIAL_FLOWS.find((f) => f.id === s)?.keyWarning || '').filter(Boolean).join(' ／ '),
  };
}

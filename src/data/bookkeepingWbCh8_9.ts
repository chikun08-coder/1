import { BookkeepingCalcDetail } from './bookkeepingProfitLossTypes';

export const BOOKKEEPING_WB_CH8_9: BookkeepingCalcDetail[] = [
  // =========================================================================
  // Chapter 8: 特殊商品売買 1 (問1〜問7)
  // =========================================================================
  {
    id: 'bk-wb-ch8-1',
    kind: 'workbook',
    chapter: 8,
    chapterTitle: '特殊商品売買 1',
    problemNumber: '問題 8-1',
    title: '割賦販売',
    difficulty: '基礎',
    rank: 'A',
    targetMinutes: 8,
    pageRef: '問題集 p.24 / 解答 p.116-119 / 答案 p.25-26',
    promptLead: '下記の【資料】に基づいて、前期末残高勘定、各時点の仕訳、前T/B・決算整理仕訳・後T/Bを示しなさい（重要な金融要素は考慮しない）。',
    materials: [
      {
        id: 'm1',
        heading: '【資料】取引明細（すべて掛け・一般は三分法）',
        items: [
          { id: 'm1-1', text: '(3) 前期末商品棚卸高 350円、前期末売掛金 1,000円、前期末割賦売掛金 1,500円' },
          { id: 'm1-2', text: '(4) 商品 8,450円を仕入れた。' },
          { id: 'm1-3', text: '(5) 商品 5,000円（売価）を一般販売した。 (6) 売掛金 4,750円を現金回収した。' },
          { id: 'm1-4', text: '(7) 商品 7,500円（売価）を割賦販売した。 (8) 割賦売掛金 6,500円を現金回収した。' },
          { id: 'm1-5', text: '(9) 期末商品棚卸高 300円' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'table',
        title: '(1) 前期末 残高（単位：円）',
        headers: ['勘定科目', '金額'],
        rows: [
          { id: 'b1', cells: [{ value: '売掛金' }, { isBlank: true, answer: '1000', align: 'right' }] },
          { id: 'b2', cells: [{ value: '割賦売掛金' }, { isBlank: true, answer: '1500', align: 'right' }] },
          { id: 'b3', cells: [{ value: '繰越商品' }, { isBlank: true, answer: '350', align: 'right' }] },
        ],
      },
      {
        kind: 'journal',
        title: '(2)〜(6) 期中仕訳 & (8) 決算整理仕訳',
        unitNote: '単位：円',
        rows: [
          { id: 'j2', label: '(2)仕入', debitAccAnswer: '仕入', debitAmtAnswer: '8450', creditAccAnswer: '買掛金', creditAmtAnswer: '8450' },
          { id: 'j3', label: '(3)一般売上', debitAccAnswer: '売掛金', debitAmtAnswer: '5000', creditAccAnswer: '一般売上', creditAmtAnswer: '5000' },
          { id: 'j4', label: '(4)売掛回収', debitAccAnswer: '現金', debitAmtAnswer: '4750', creditAccAnswer: '売掛金', creditAmtAnswer: '4750' },
          { id: 'j5', label: '(5)割賦売上', debitAccAnswer: '割賦売掛金', debitAmtAnswer: '7500', creditAccAnswer: '割賦売上', creditAmtAnswer: '7500' },
          { id: 'j6', label: '(6)割賦回収', debitAccAnswer: '現金', debitAmtAnswer: '6500', creditAccAnswer: '割賦売掛金', creditAmtAnswer: '6500' },
          { id: 'j8a', label: '(8)決算①', debitAccAnswer: '仕入', debitAmtAnswer: '350', creditAccAnswer: '繰越商品', creditAmtAnswer: '350' },
          { id: 'j8b', label: '(8)決算②', debitAccAnswer: '繰越商品', debitAmtAnswer: '300', creditAccAnswer: '仕入', creditAmtAnswer: '300' },
        ],
      },
      {
        kind: 'table',
        title: '(7) 決算整理前残高試算表 / (9) 決算整理後残高試算表',
        unitNote: '単位：円',
        headers: ['区分', '売掛金', '割賦売掛金', '繰越商品', '仕入', '一般売上', '割賦売上'],
        rows: [
          { id: 'tb-pre', cells: [{ value: '(7)前T/B' }, { isBlank: true, answer: '1250', align: 'right' }, { isBlank: true, answer: '2500', align: 'right' }, { isBlank: true, answer: '350', align: 'right' }, { isBlank: true, answer: '8450', align: 'right' }, { isBlank: true, answer: '5000', align: 'right' }, { isBlank: true, answer: '7500', align: 'right' }] },
          { id: 'tb-post', cells: [{ value: '(9)後T/B' }, { isBlank: true, answer: '1250', align: 'right' }, { isBlank: true, answer: '2500', align: 'right' }, { isBlank: true, answer: '300', align: 'right' }, { isBlank: true, answer: '8500', align: 'right' }, { isBlank: true, answer: '5000', align: 'right' }, { isBlank: true, answer: '7500', align: 'right' }] },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '前T/B 売掛金／割賦売掛金', value: '1,250円 ／ 2,500円' },
        { label: '後T/B 繰越商品／仕入（売上原価）', value: '300円 ／ 8,500円' },
      ],
      steps: [
        {
          title: '収益認識基準適用後の割賦販売＝原則「販売基準」一本！',
          formula: '売掛金 = 1,000 + 5,000 − 4,750 = 1,250 ／ 割賦売掛金 = 1,500 + 7,500 − 6,500 = 2,500',
          detail: '旧基準の「回収基準・繰延売上利益控除」は廃止されたため、一般販売と全く同じく引渡時に全額を「割賦売上」計上する！',
        },
      ],
      tacPoint: '収益認識基準適用下では割賦販売でも回収基準は認められず、販売基準（引渡時に全額収益計上）で処理する。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '問題文の「前期利益率30%」「当期利益率40%」「前期分1,000円回収」は旧回収基準時代のダミー情報（ひっかけ）！収益認識基準ではすべて無視して販売基準でサクッと処理する。',
      ],
      commonTraps: ['ダミーの利益率40%を使って「繰延売上利益」を計算しようとするミス。'],
      guideTopicIds: ['ch8-1'],
      companionIds: ['bk-ex-ch8-1', 'bk-wb-ch8-2'],
    },
  },
  {
    id: 'bk-wb-ch8-2',
    kind: 'workbook',
    chapter: 8,
    chapterTitle: '特殊商品売買 1',
    problemNumber: '問題 8-2',
    title: '重要な金融要素の調整(1)',
    difficulty: '基礎',
    rank: 'A',
    targetMinutes: 3,
    pageRef: '問題集 p.24 / 解答 p.119-120 / 答案 p.26',
    promptLead: '次の各取引について仕訳しなさい（利息相当分は回収期間にわたって均等に配分して計上）。',
    materials: [
      {
        id: 'm1',
        heading: '取引資料',
        items: [
          { id: 'm1-1', text: '(1) 商品（現金販売価格 35,000円、割賦販売高 40,000円）を割賦販売により売り上げた。代金は10回の分割払い。' },
          { id: 'm1-2', text: '(2) 割賦代金のうち 4,000円を現金で回収した。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '仕訳',
        unitNote: '単位：円',
        rows: [
          { id: 'j1', label: '(1) 販売時', debitAccAnswer: '割賦売掛金', debitAmtAnswer: '35000', creditAccAnswer: '売上', creditAmtAnswer: '35000' },
          { id: 'j2', label: '(2) 回収時', debitAccAnswer: '現金', debitAmtAnswer: '4000', creditAccAnswer: '割賦売掛金/受取利息', creditAmtAnswer: '3500/500', rowHint: '貸方：割賦売掛金 3,500 / 受取利息 500' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '(1) 販売時', value: '割賦売掛金 35,000 ／ 売上 35,000' },
        { label: '(2) 回収時', value: '現金 4,000 ／ 割賦売掛金 3,500・受取利息 500' },
      ],
      steps: [
        {
          title: '現金販売価格と割賦販売高の差額＝利息相当額（均等配分）',
          formula: '1回元本回収 = 35,000 ÷ 10 = 3,500円 ／ 1回利息 = (40,000 − 35,000) ÷ 10 = 500円',
          detail: '販売時は現金販売価格35,000円で売上と割賦売掛金を計上する（利息控除方式）。',
        },
      ],
      tacPoint: '重要な金融要素が含まれる割賦販売は「現金販売価格＝売上」「差額＝受取利息」に区分する。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '「割賦売掛金 40,000」ではなく「現金価格 35,000」で起こすのが原則処理！1回4,000円の入金を「元本返済3,500＋利息500」に分ける。',
      ],
      commonTraps: ['(1)で割賦売掛金 40,000／売上 40,000と仕訳してしまうミス。'],
      guideTopicIds: ['ch8-1'],
      companionIds: ['bk-ex-ch8-2', 'bk-wb-ch8-3'],
    },
  },
  {
    id: 'bk-wb-ch8-3',
    kind: 'workbook',
    chapter: 8,
    chapterTitle: '特殊商品売買 1',
    problemNumber: '問題 8-3',
    title: '重要な金融要素の調整(2)',
    difficulty: '応用',
    rank: 'A',
    targetMinutes: 8,
    pageRef: '問題集 p.24-25 / 解答 p.120-123 / 答案 p.27',
    promptLead: 'X1年4月1日に車両を割賦販売したA社の仕訳(1)(2)を完成させなさい（端数は都度四捨五入・利息法）。',
    materials: [
      {
        id: 'm1',
        heading: '【資料】条件',
        items: [
          { id: 'm1-1', text: '販売総額 360,000円（販売時X1/4/1に90,000円、X2/3/31、X3/3/31、X4/3/31に各90,000円を現金回収）。' },
          { id: 'm1-2', text: '年利 4.803%（複利）の利息が含まれる（現金販売価格は各自算定・A社は利息法により引渡時に全額売上計上）。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '仕訳（(1)利息控除方式 ／ (2)評価勘定方式）',
        unitNote: '単位：円',
        rows: [
          { id: 'j1', label: '(1) X1/4/1販売', prefilledDebitAcc: '現金 / 割賦売掛金', prefilledDebitAmt: '90000 / (空欄)', debitAccAnswer: '現金/割賦売掛金', debitAmtAnswer: '90000/246000', creditAccAnswer: '売上', creditAmtAnswer: '336000', rowHint: '借方：現金 90,000・割賦売掛金 246,000 ／ 貸方：売上 336,000' },
          { id: 'j2', label: '(2) X3/3/31回収', prefilledDebitAcc: '現金 / 利息未決算', prefilledDebitAmt: '90000 / (空欄)', debitAccAnswer: '現金/利息未決算', debitAmtAnswer: '90000/8060', creditAccAnswer: '割賦売掛金/受取利息', creditAmtAnswer: '90000/8060', rowHint: '借方：現金 90,000・利息未決算 8,060 ／ 貸方：割賦売掛金 90,000・受取利息 8,060' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '現金販売価格（現在価値）', value: '336,000円（90,000 + 85,875 + 81,940 + 78,185）' },
        { label: '(1) X1/4/1', value: '現金 90,000・割賦売掛金 246,000 ／ 売上 336,000' },
        { label: '(2) X3/3/31', value: '現金 90,000・利息未決算 8,060 ／ 割賦売掛金 90,000・受取利息 8,060' },
      ],
      steps: [
        {
          title: '1. 割引現在価値で現金販売価格を算定',
          formula: 'X1/4/1＝90,000、X2/3/31＝90,000÷1.04803＝85,875、X3/3/31＝90,000÷1.04803²＝81,940、X4/3/31＝90,000÷1.04803³＝78,185 → 合計 336,000円',
          detail: '電卓の定数計算で「1.04803 ÷÷ 90000 ＝（→85,875）÷ 1.04803 ＝…」と順に割り引く！',
        },
        {
          title: '2. 利息法の償却表',
          formula: 'X1末残 246,000 × 4.803% = X2利息 11,815（元本返済 90,000−11,815=78,185 → X2末残 167,815）。X3利息 = 167,815 × 4.803% = 8,060円！',
          detail: '頭金90,000円は即回収なので残元本は336,000−90,000＝246,000円からスタートする点に注意！',
        },
      ],
      tacPoint: '現在価値の計算（÷1.04803のn乗）と利息法スケジュール作成を電卓で素早く正確に回す。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '2級までのリース取引でやった「現在価値割引＋利息法」の応用！頭金90,000円は「販売日当日(X1/4/1)」なので割り引かずにそのまま足すのがポイント！',
      ],
      commonTraps: ['1回目の頭金90,000円まで1.04803で割ってしまうミス。'],
      guideTopicIds: ['ch8-1'],
      companionIds: ['bk-ex-ch8-3', 'bk-wb-ch8-2'],
    },
  },
  {
    id: 'bk-wb-ch8-4',
    kind: 'workbook',
    chapter: 8,
    chapterTitle: '特殊商品売買 1',
    problemNumber: '問題 8-4',
    title: '委託販売(1)',
    difficulty: '基礎',
    rank: 'A',
    targetMinutes: 2,
    pageRef: '問題集 p.25 / 解答 p.124-125 / 答案 p.27',
    promptLead: '下記の【資料】に基づいて、決算整理後残高試算表を示しなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【資料】前T/B と 条件',
        items: [
          { id: 'm1-1', text: '前T/B（単位：円）：繰越商品 390 ／ 積送品 210 ／ 仕入 9,300 ／ 一般売上 8,370 ／ 積送品売上 3,150' },
          { id: 'm1-2', text: '(2) 積送品売上を計上の都度、その原価を仕入勘定へ振り替えている（その都度法）。 (3) 期末手許商品 465円' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'table',
        title: '決算整理後残高試算表',
        unitNote: '単位：円',
        headers: ['借方科目', '金額', '貸方科目', '金額'],
        rows: [
          { id: 'tb1', cells: [{ value: '繰越商品' }, { isBlank: true, answer: '465', align: 'right' }, { value: '一般売上' }, { value: '8,370', align: 'right' }] },
          { id: 'tb2', cells: [{ value: '積送品' }, { isBlank: true, answer: '210', align: 'right' }, { value: '積送品売上' }, { value: '3,150', align: 'right' }] },
          { id: 'tb3', cells: [{ value: '仕入' }, { isBlank: true, answer: '9225', align: 'right' }, { value: '' }, { value: '' }] },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '積送品（後T/B）', value: '210円（その都度法なので前T/Bがすでに期末積送品！）' },
        { label: '仕入（売上原価合計）', value: '9,225円（前T/B 9,300 ＋ 期首手許 390 − 期末手許 465）' },
      ],
      steps: [
        {
          title: '「その都度法」の委託販売は決算整理仕訳ゼロ',
          detail: '期中に積送品原価が既に積送品→仕入へ振り替えられているので、前T/B積送品210円がそのまま期末積送品になる。決算整理は一般商品（し・く・り・く・し）だけ！',
        },
      ],
      tacPoint: 'その都度法＝前T/B積送品＝期末積送品。機械的にいじらないよう条件文を読む。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '「その都度法」と「期末一括法（次問8-5）」の対比！その都度法は期中で（借）仕入/（貸）積送品 を切っているので、期末は手許商品の仕入整理だけで済む。',
      ],
      commonTraps: ['前T/Bの積送品210円を期首積送品だと思い込んで仕入に足してしまうミス。'],
      guideTopicIds: ['ch8-2'],
      companionIds: ['bk-ex-ch8-5', 'bk-wb-ch8-5'],
    },
  },
  {
    id: 'bk-wb-ch8-5',
    kind: 'workbook',
    chapter: 8,
    chapterTitle: '特殊商品売買 1',
    problemNumber: '問題 8-5',
    title: '委託販売(2)',
    difficulty: '基礎',
    rank: 'A',
    targetMinutes: 4,
    pageRef: '問題集 p.25-26 / 解答 p.125-126 / 答案 p.28',
    promptLead: '下記の【資料】に基づいて、(1)決算整理仕訳及び(2)決算整理後残高試算表を示しなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【資料1・2】',
        items: [
          { id: 'm1-1', text: '前T/B（単位：円）：繰越商品 9,480 ／ 積送品 16,500 ／ 仕入 82,350 ／ 一般売上（各自推定）／ 積送品売上（各自推定）' },
          { id: 'm1-2', text: '① 期末積送品 1,800円 ／ ② 一般売上の原価率は 75% ／ ③ 積送品売価は原価の 40%増 ／ ④ 期末一括法 ／ ⑤ 期末手許商品 8,220円' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '(1) 決算整理仕訳',
        unitNote: '単位：円',
        rows: [
          { id: 'j1', label: '一般①', debitAccAnswer: '仕入', debitAmtAnswer: '9480', creditAccAnswer: '繰越商品', creditAmtAnswer: '9480' },
          { id: 'j2', label: '一般②', debitAccAnswer: '繰越商品', debitAmtAnswer: '8220', creditAccAnswer: '仕入', creditAmtAnswer: '8220' },
          { id: 'j3', label: '委託', debitAccAnswer: '仕入', debitAmtAnswer: '14700', creditAccAnswer: '積送品', creditAmtAnswer: '14700' },
        ],
      },
      {
        kind: 'table',
        title: '(2) 決算整理後残高試算表',
        unitNote: '単位：円',
        headers: ['借方科目', '金額', '貸方科目', '金額'],
        rows: [
          { id: 'tb1', cells: [{ value: '繰越商品' }, { isBlank: true, answer: '8220', align: 'right' }, { value: '一般売上' }, { isBlank: true, answer: '111480', align: 'right' }] },
          { id: 'tb2', cells: [{ value: '積送品' }, { isBlank: true, answer: '1800', align: 'right' }, { value: '積送品売上' }, { isBlank: true, answer: '20580', align: 'right' }] },
          { id: 'tb3', cells: [{ value: '仕入' }, { isBlank: true, answer: '98310', align: 'right' }, { value: '' }, { value: '' }] },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '一般売上原価 → 一般売上', value: '83,610 ÷ 0.75 ＝ 111,480円' },
        { label: '積送品売上原価 → 積送品売上', value: '14,700 × 1.4 ＝ 20,580円' },
        { label: '後T/B 仕入合計', value: '83,610 + 14,700 = 98,310円' },
      ],
      steps: [
        {
          title: '期末一括法は前T/Bの仕入に「当期積送高」が含まれていない！',
          formula: '一般売上原価 = 9,480 + 82,350 − 8,220 = 83,610円 → 一般売上 = 83,610 ÷ 0.75 = 111,480円。積送売上原価 = 16,500 − 1,800 = 14,700円 → 積送売上 = 14,700 × 1.4 = 20,580円。',
          detail: '期末一括法では、期中に積送したとき（借）積送品／（貸）仕入 を行っているため、前T/B仕入82,350は「正味の一般仕入」になっている！',
        },
      ],
      tacPoint: '期末一括法では、前T/B積送品＝「期首積送＋当期積送」。そこから期末積送1,800を引けば積送品売上原価になる！',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '一般販売と委託販売をゴッチャにしない！期末一括法は「前T/B仕入＝一般仕入」「前T/B積送品＝積送品の合計」なので、それぞれ別々のボックスで売上原価を出してから最後に合算(83,610+14,700)する！',
      ],
      commonTraps: ['一般売上の原価計算に積送品売上原価14,700円まで混ぜてから÷0.75してしまうミス。'],
      guideTopicIds: ['ch8-2'],
      companionIds: ['bk-ex-ch8-5', 'bk-wb-ch8-4'],
    },
  },
  {
    id: 'bk-wb-ch8-6',
    kind: 'workbook',
    chapter: 8,
    chapterTitle: '特殊商品売買 1',
    problemNumber: '問題 8-6',
    title: '委託販売(3)',
    difficulty: '応用',
    rank: 'A',
    targetMinutes: 6,
    pageRef: '問題集 p.26 / 解答 p.127-129 / 答案 p.29',
    promptLead: '下記の【資料】に基づいて、問1（先入先出法）及び問2（平均法）に答えなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【資料1・2】',
        items: [
          { id: 'm1-1', text: '前T/B（単位：円）：繰越商品 272,000 ／ 積送品 384,000 ／ 繰延積送諸掛 1,120 ／ 仕入 488,000 ／ 積送諸掛費 32,800 ／ 一般売上 548,000 ／ 積送品売上 400,000' },
          { id: 'm1-2', text: '1 期末一括法。2 期末手許商品 320,000円。3 積送品売上は受託者売上額で計上（販売諸掛も含めて積送諸掛費32,800に計上）。' },
          { id: 'm1-3', text: '4 期首積送品 64,000円、当期積送高 320,000円、期末積送品 80,000円。' },
          { id: 'm1-4', text: '5 積送諸掛費のうち 6,560円は当期の発送諸掛である（残額は販売諸掛）。期末積送品に係る発送諸掛は問1先入先出法・問2平均法で算定。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '問1 決算整理仕訳（先入先出法）',
        unitNote: '単位：円',
        rows: [
          { id: 'j1', label: '一般①', debitAccAnswer: '仕入', debitAmtAnswer: '272000', creditAccAnswer: '繰越商品', creditAmtAnswer: '272000' },
          { id: 'j2', label: '一般②', debitAccAnswer: '繰越商品', debitAmtAnswer: '320000', creditAccAnswer: '仕入', creditAmtAnswer: '320000' },
          { id: 'j3', label: '委託①', debitAccAnswer: '仕入', debitAmtAnswer: '304000', creditAccAnswer: '積送品', creditAmtAnswer: '304000' },
          { id: 'j4', label: '委託②期首諸掛', debitAccAnswer: '積送諸掛費', debitAmtAnswer: '1120', creditAccAnswer: '繰延積送諸掛', creditAmtAnswer: '1120' },
          { id: 'j5', label: '委託③期末諸掛', debitAccAnswer: '繰延積送諸掛', debitAmtAnswer: '1640', creditAccAnswer: '積送諸掛費', creditAmtAnswer: '1640' },
        ],
      },
      {
        kind: 'table',
        title: '問1 決算整理後残高試算表',
        unitNote: '単位：円',
        headers: ['借方科目', '金額', '貸方科目', '金額'],
        rows: [
          { id: 'tb1', cells: [{ value: '繰越商品' }, { isBlank: true, answer: '320000', align: 'right' }, { value: '一般売上' }, { value: '548,000', align: 'right' }] },
          { id: 'tb2', cells: [{ value: '積送品' }, { isBlank: true, answer: '80000', align: 'right' }, { value: '積送品売上' }, { value: '400,000', align: 'right' }] },
          { id: 'tb3', cells: [{ value: '繰延積送諸掛' }, { isBlank: true, answer: '1640', align: 'right' }, { value: '' }, { value: '' }] },
          { id: 'tb4', cells: [{ value: '仕入' }, { isBlank: true, answer: '744000', align: 'right' }, { value: '' }, { value: '' }] },
          { id: 'tb5', cells: [{ value: '積送諸掛費' }, { isBlank: true, answer: '32280', align: 'right' }, { value: '' }, { value: '' }] },
        ],
      },
      {
        kind: 'kv_list',
        title: '問2 平均法の場合（後T/B金額）',
        items: [
          { id: 'q2-1', prompt: '繰延積送諸掛', suffix: '円', answer: '1600' },
          { id: 'q2-2', prompt: '積送諸掛費', suffix: '円', answer: '32320' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '問1（先入先出法）', value: '繰延積送諸掛 1,640円 ／ 積送諸掛費 32,280円' },
        { label: '問2（平均法）', value: '繰延積送諸掛 1,600円 ／ 積送諸掛費 32,320円' },
      ],
      steps: [
        {
          title: '発送諸掛(6,560円)だけが繰延対象！販売諸掛は当期費用！',
          formula: '問1(先入先出)：6,560 × (80,000 ÷ 320,000) = 1,640円。問2(平均)：(1,120+6,560) × (80,000 ÷ 384,000) = 1,600円',
          detail: '受託者の販売諸掛（32,800−6,560=26,240円）は「すでに売れた商品」にかかった販売費なので絶対に繰り延べない！',
        },
      ],
      tacPoint: '受託者売上額で積送品売上を計上すると、販売諸掛も「積送諸掛費」に含まれる。繰延対象は発送諸掛(6,560)のみ！',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '発送諸掛＝積送品という資産の取得原価（だから期末在庫分を「繰延積送諸掛」として次期に繰り越す）。販売諸掛＝ただの販管費！この2つを混ぜないのが鉄則！',
      ],
      commonTraps: ['32,800円全額を期末積送品に按分してしまうミス（発送諸掛6,560円だけ按分！）。'],
      guideTopicIds: ['ch8-3'],
      companionIds: ['bk-ex-ch8-6'],
    },
  },
  {
    id: 'bk-wb-ch8-7',
    kind: 'workbook',
    chapter: 8,
    chapterTitle: '特殊商品売買 1',
    problemNumber: '問題 8-7',
    title: '受託販売',
    difficulty: '基礎',
    rank: 'A',
    targetMinutes: 6,
    pageRef: '問題集 p.26-27 / 解答 p.130-131 / 答案 p.30',
    promptLead: '受託者X社（委託者Y社）における(1)〜(5)の仕訳を示しなさい（不要は「仕訳なし」）。',
    materials: [
      {
        id: 'm1',
        heading: '取引資料',
        items: [
          { id: 'm1-1', text: '(1) X社はY社より商品（仕入額 45,000円）の販売を委託され受託品を受け取った。' },
          { id: 'm1-2', text: '(2) X社は受託品を 68,000円で売り上げ、代金は現金で受け取った。' },
          { id: 'm1-3', text: '(3) X社は立替費用として、雑費 2,000円を現金で支払った。' },
          { id: 'm1-4', text: '(4) X社は売上計算書（売上高 68,000 − 雑費 2,000 − 手数料 5,000 ＝ 差引手取額 61,000）を作成・送付し、販売手数料 5,000円を計上した。' },
          { id: 'm1-5', text: '(5) X社は残金 61,000円をY社へ送付した（現金）。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '受託者X社の仕訳',
        unitNote: '単位：円',
        rows: [
          { id: 'j1', label: '(1)受取時', debitAccAnswer: '仕訳なし', debitAmtAnswer: '', creditAccAnswer: '', creditAmtAnswer: '' },
          { id: 'j2', label: '(2)販売時', debitAccAnswer: '現金', debitAmtAnswer: '68000', creditAccAnswer: '受託販売', creditAmtAnswer: '68000' },
          { id: 'j3', label: '(3)立替費用', debitAccAnswer: '受託販売', debitAmtAnswer: '2000', creditAccAnswer: '現金', creditAmtAnswer: '2000' },
          { id: 'j4', label: '(4)売上計算書', debitAccAnswer: '受託販売', debitAmtAnswer: '5000', creditAccAnswer: '受取手数料', creditAmtAnswer: '5000' },
          { id: 'j5', label: '(5)残金送付', debitAccAnswer: '受託販売', debitAmtAnswer: '61000', creditAccAnswer: '現金', creditAmtAnswer: '61000' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '(1)', value: '仕訳なし（他人の預かり品のため）' },
        { label: '(2)〜(5)', value: '現金68,000/受託販売68,000、受託販売2,000/現金2,000、受託販売5,000/受取手数料5,000、受託販売61,000/現金61,000' },
      ],
      steps: [
        {
          title: '受託販売勘定＝委託者Y社への「債権・債務の精算箱」',
          detail: '販売で預かった68,000はY社への債務(貸方)。立て替えた費用2,000と報酬5,000は相殺(借方)。残額61,000を送金して受託販売勘定はゼロになる！',
        },
      ],
      tacPoint: '受託者側では商品は他人所有。損益になるのは「受取手数料」だけ！',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '「受託品を受け取ったとき(45,000円)」は絶対に仕訳しない！Y社の所有物だから。また売っても「売上」ではなく「受託販売(預かり負債)」にするのが絶対ルール。',
      ],
      commonTraps: ['(1)で受託品45,000を仕訳してしまう／(2)で「売上」を使ってしまうミス。'],
      guideTopicIds: ['ch8-4'],
      companionIds: ['bk-ex-ch8-7'],
    },
  },

  // =========================================================================
  // Chapter 9: 特殊商品売買 2 (問1〜問6)
  // =========================================================================
  {
    id: 'bk-wb-ch9-1',
    kind: 'workbook',
    chapter: 9,
    chapterTitle: '特殊商品売買 2',
    problemNumber: '問題 9-1',
    title: '未着品売買(1)',
    difficulty: '基礎',
    rank: 'A',
    targetMinutes: 10,
    pageRef: '問題集 p.28 / 解答 p.132-133 / 答案 p.31-32',
    promptLead: '下記の【資料】に基づいて、(1)期末一括法、(2)その都度法により、仕訳及び試算表を示しなさい（すべて掛け）。',
    materials: [
      {
        id: 'm1',
        heading: '【資料】残高試算表の一部（単位：円）',
        items: [
          { id: 'm1-1', text: '① 期首手許商品 2,400円 ／ 期首貨物代表証券 480円' },
          { id: 'm1-2', text: '② 貨物代表証券購入高 12,240円 ／ ③ 現品引取高 3,360円 ／ ④ 証券販売高 9,600円（売価・原価率0.9）' },
          { id: 'm1-3', text: '⑤ 一般商品仕入高 21,120円 ／ ⑥ 一般販売高 30,000円（売価・原価率0.8）' },
          { id: 'm1-4', text: '⑦ 期末手許商品 2,880円 ／ 期末貨物代表証券 720円' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'table',
        title: '(1) 期末一括法 仕訳＆試算表（単位：円）',
        headers: ['区分', '借方項目・金額', '貸方項目・金額'],
        rows: [
          { id: 'k-2', cells: [{ value: '証券購入時' }, { isBlank: true, answer: '未着品 12240', placeholder: '科目 金額' }, { value: '買掛金 12,240' }] },
          { id: 'k-3', cells: [{ value: '現品引取時' }, { isBlank: true, answer: '仕入 3360' }, { isBlank: true, answer: '未着品 3360' }] },
          { id: 'k-4', cells: [{ value: '証券販売時' }, { value: '売掛金 9,600' }, { isBlank: true, answer: '未着品売上 9600' }] },
          { id: 'k-pre', cells: [{ value: '前T/B 未着品 / 仕入' }, { isBlank: true, answer: '9360 / 24480' }, { value: '一般売上 30,000 / 未着品売上 9,600' }] },
          { id: 'k-adj1', cells: [{ value: '決算①期首' }, { isBlank: true, answer: '仕入 2400' }, { isBlank: true, answer: '繰越商品 2400' }] },
          { id: 'k-adj2', cells: [{ value: '決算②期末' }, { isBlank: true, answer: '繰越商品 2880' }, { isBlank: true, answer: '仕入 2880' }] },
          { id: 'k-adj3', cells: [{ value: '決算③未着原価' }, { isBlank: true, answer: '仕入 8640' }, { isBlank: true, answer: '未着品 8640' }] },
          { id: 'k-post', cells: [{ value: '後T/B 繰越/未着/仕入' }, { isBlank: true, answer: '2880 / 720 / 32640' }, { value: '一般売上 30,000 / 未着品売上 9,600' }] },
        ],
      },
      {
        kind: 'table',
        title: '(2) その都度法 仕訳＆試算表（単位：円）',
        headers: ['区分', '借方項目・金額', '貸方項目・金額'],
        rows: [
          { id: 's-4b', cells: [{ value: '証券販売(原価)' }, { isBlank: true, answer: '仕入 8640' }, { isBlank: true, answer: '未着品 8640' }] },
          { id: 's-pre', cells: [{ value: '前T/B 未着品 / 仕入' }, { isBlank: true, answer: '720 / 33120' }, { value: '一般売上 30,000 / 未着品売上 9,600' }] },
          { id: 's-post', cells: [{ value: '後T/B 繰越/未着/仕入' }, { isBlank: true, answer: '2880 / 720 / 32640' }, { value: '一般売上 30,000 / 未着品売上 9,600' }] },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '証券販売売上原価', value: '9,600 × 0.9 ＝ 8,640円' },
        { label: '最終的な後T/B（どちらも同額）', value: '繰越商品 2,880 ／ 未着品 720 ／ 仕入 32,640' },
      ],
      steps: [
        {
          title: '期末一括法 vs その都度法の違いは「証券販売時(8,640)」のタイミングだけ！',
          formula: '未着品ボックス：期首480 + 購入12,240 − 現品引取3,360 − 販売原価8,640 = 期末未着品720円！',
          detail: '現品引取時はどちらも（借）仕入 3,360 / （貸）未着品 3,360。証券販売時の原価8,640円を「販売時に切る(その都度法)」か「決算時に切る(期末一括法)」かだけの違い！',
        },
      ],
      tacPoint: '現品引取時と貨物代表証券販売時の仕訳が両法でどう違うか対比して整理する。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '「未着品」＝貨物代表証券で管理している倉庫到着前の商品。「現品を引き取った(3,360)」ら手許商品の仕入勘定に振り替え、証券のまま転売(8,640)したら売上原価として仕入勘定へ振り替える！',
      ],
      commonTraps: ['現品引取3,360円を引いた残りを忘れて前T/B未着品を12,720円にしてしまうミス。'],
      guideTopicIds: ['ch9-1'],
      companionIds: ['bk-ex-ch9-1', 'bk-ex-ch9-2', 'bk-ex-ch9-3', 'bk-wb-ch9-2'],
    },
  },
  {
    id: 'bk-wb-ch9-2',
    kind: 'workbook',
    chapter: 9,
    chapterTitle: '特殊商品売買 2',
    problemNumber: '問題 9-2',
    title: '未着品売買(2)',
    difficulty: '基礎',
    rank: 'A',
    targetMinutes: 3,
    pageRef: '問題集 p.28 / 解答 p.134 / 答案 p.32',
    promptLead: '下記の【資料】に基づいて、決算整理後残高試算表を作成しなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【資料1・2】',
        items: [
          { id: 'm1-1', text: '前T/B（単位：千円）：繰越商品 19,680 ／ 未着品 63,360 ／ 仕入 234,120 ／ 一般売上 294,000 ／ 未着品売上 62,400' },
          { id: 'm1-2', text: '(1) 決算日に貨物代表証券 3,600千円について現品引取を行ったが未処理。未着品売買の原価率は 85%、売上原価は期末に一括計上。' },
          { id: 'm1-3', text: '(2) 期末手許商品棚卸高 22,200千円、期末未着品：各自推定 千円' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'table',
        title: '決算整理後残高試算表',
        unitNote: '単位：千円',
        headers: ['借方科目', '金額', '貸方科目', '金額'],
        rows: [
          { id: 'tb1', cells: [{ value: '繰越商品' }, { isBlank: true, answer: '22200', align: 'right' }, { value: '一般売上' }, { value: '294,000', align: 'right' }] },
          { id: 'tb2', cells: [{ value: '未着品' }, { isBlank: true, answer: '6720', align: 'right' }, { value: '未着品売上' }, { value: '62,400', align: 'right' }] },
          { id: 'tb3', cells: [{ value: '仕入' }, { isBlank: true, answer: '288240', align: 'right' }, { value: '' }, { value: '' }] },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '未着品（期末）', value: '6,720千円（63,360 − 現品引取3,600 − 未着原価53,040）' },
        { label: '仕入（売上原価合計）', value: '288,240千円' },
      ],
      steps: [
        {
          title: '未処理の現品引取と一括法の未着品売上原価',
          formula: '現品引取：仕入3,600 / 未着品3,600。未着原価 = 62,400×85% = 53,040 → 仕入53,040 / 未着品53,040。合計仕入 = 234,120+3,600+19,680−22,200+53,040 = 288,240千円。',
          detail: '未処理の現品引取3,600を仕入側へ移すのがポイント（期末手許22,200にはすでに含まれているので二重加算しない！）。',
        },
      ],
      tacPoint: '期末一括法では前T/B未着品から「未処理の現品引取」と「未着品売上原価」の2つを差し引く。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '「期末手許商品棚卸高22,200」の中には、決算日に現品を引き取った3,600円分がもう倉庫に入っている！だから仕入の借方に+3,600して引けばピッタリ合う。',
      ],
      commonTraps: ['22,200円にさらに3,600円を足してしまうミス。'],
      guideTopicIds: ['ch9-1'],
      companionIds: ['bk-wb-ch9-1'],
    },
  },
  {
    id: 'bk-wb-ch9-3',
    kind: 'workbook',
    chapter: 9,
    chapterTitle: '特殊商品売買 2',
    problemNumber: '問題 9-3',
    title: '試用販売(1)',
    difficulty: '基礎',
    rank: 'B',
    targetMinutes: 5,
    pageRef: '問題集 p.29 / 解答 p.135-136 / 答案 p.33',
    promptLead: '下記の【資料】に基づいて、決算整理後残高試算表を作成しなさい（対照勘定法）。',
    materials: [
      {
        id: 'm1',
        heading: '【資料1・2】',
        items: [
          { id: 'm1-1', text: '前T/B（単位：千円）：繰越商品 20,400 ／ 繰越試用品 (空欄) ／ 仕入 214,560 ／ 試用未収金 14,760 ／ 一般売上 180,000 ／ 試用品売上 102,120 ／ 試用仮売上 14,760' },
          { id: 'm1-2', text: '(1) 期末手許商品 21,840千円' },
          { id: 'm1-3', text: '(2) 試用未収金の前期繰越高は 13,200千円（すべて期中に買取意思表示済）。' },
          { id: 'm1-4', text: '(3) 前期の一般原価率 78%（試用売価＝一般売価の10%増）、当期の一般原価率 80%（試用売価＝一般売価の20%増）。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'table',
        title: '決算整理後残高試算表',
        unitNote: '単位：千円',
        headers: ['借方科目', '金額', '貸方科目', '金額'],
        rows: [
          { id: 'tb1', cells: [{ value: '繰越商品' }, { isBlank: true, answer: '21840', align: 'right' }, { value: '一般売上' }, { value: '180,000', align: 'right' }] },
          { id: 'tb2', cells: [{ value: '繰越試用品' }, { isBlank: true, answer: '9840', align: 'right' }, { value: '試用品売上' }, { value: '102,120', align: 'right' }] },
          { id: 'tb3', cells: [{ value: '仕入' }, { isBlank: true, answer: '212640', align: 'right' }, { value: '試用仮売上' }, { value: '14,760', align: 'right' }] },
          { id: 'tb4', cells: [{ value: '試用未収金' }, { value: '14,760', align: 'right' }, { value: '' }, { value: '' }] },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '繰越試用品（期末）', value: '9,840千円（14,760 × 0.8 ÷ 1.2）' },
        { label: '仕入（売上原価合計）', value: '212,640千円（214,560 + 20,400 − 21,840 + 期首試用品9,360 − 期末試用品9,840）' },
      ],
      steps: [
        {
          title: '試用販売の原価率＝「一般原価率 ÷ (1 + 試用売価の上乗せ率)」',
          formula: '前期末試用原価率 = 0.78 ÷ 1.1 → 期首試用品 = 13,200 × 0.78 ÷ 1.1 = 9,360千円。当期末試用原価率 = 0.8 ÷ 1.2 → 期末試用品 = 14,760 × 0.8 ÷ 1.2 = 9,840千円。',
          detail: '「対照勘定法」では、試送中は「試用未収金／試用仮売上」が売価で立っているため、決算でその売価を原価率掛けして「繰越試用品」を計上する！',
        },
      ],
      tacPoint: '対照勘定法の「繰越試用品」は、一般の「繰越商品」と同じように（借）仕入/（貸）繰越試用品、（借）繰越試用品/（貸）仕入 を切る！',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '試用売価が一般より20%高い＝原価が80でも売価は120！だから試用原価率は「80 ÷ 120」になる。絶対に「0.8 ÷ 1.2」を分数でそのまま掛ける（途中で四捨五入しない）！',
      ],
      commonTraps: ['0.78÷1.1を先に0.71などと丸めて端数がズレるミス。'],
      guideTopicIds: ['ch9-2'],
      companionIds: ['bk-ex-ch9-6', 'bk-wb-ch9-4'],
    },
  },
  {
    id: 'bk-wb-ch9-4',
    kind: 'workbook',
    chapter: 9,
    chapterTitle: '特殊商品売買 2',
    problemNumber: '問題 9-4',
    title: '試用販売(2)',
    difficulty: '応用',
    rank: 'B',
    targetMinutes: 5,
    pageRef: '問題集 p.29 / 解答 p.136-137 / 答案 p.33',
    promptLead: '下記の【資料】に基づいて、決算整理後残高試算表（一部）を作成しなさい（対照勘定法）。',
    materials: [
      {
        id: 'm1',
        heading: '【資料1・2】',
        items: [
          { id: 'm1-1', text: '前T/B（単位：千円）：繰越商品 18,720 ／ 繰越試用品 9,240 ／ 仕入 183,360 ／ 試用未収金 11,880 ／ 一般売上 154,200 ／ 試用品売上 81,960 ／ 試用仮売上 11,880' },
          { id: 'm1-2', text: '(1) 期末手許商品 19,200千円 ／ (2) 試用未収金前期繰越 12,900千円、当期試送高 81,840千円（売価）' },
          { id: 'm1-3', text: '(3) 当期の試用販売の売価は、一般販売の売価の10%増である（一般原価率は各自算定）。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'table',
        title: '決算整理後残高試算表',
        unitNote: '単位：千円',
        headers: ['借方科目', '金額', '貸方科目', '金額'],
        rows: [
          { id: 'tb1', cells: [{ value: '繰越商品' }, { isBlank: true, answer: '19200', align: 'right' }, { value: '一般売上' }, { value: '154,200', align: 'right' }] },
          { id: 'tb2', cells: [{ value: '繰越試用品' }, { isBlank: true, answer: '8640', align: 'right' }, { value: '試用品売上' }, { value: '81,960', align: 'right' }] },
          { id: 'tb3', cells: [{ value: '仕入' }, { isBlank: true, answer: '183480', align: 'right' }, { value: '試用仮売上' }, { value: '11,880', align: 'right' }] },
          { id: 'tb4', cells: [{ value: '試用未収金' }, { value: '11,880', align: 'right' }, { value: '' }, { value: '' }] },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '一般原価率 ／ 試用原価率', value: '0.8（80%） ／ 0.8 ÷ 1.1' },
        { label: '繰越試用品 ／ 仕入', value: '8,640千円 ／ 183,480千円' },
      ],
      steps: [
        {
          title: '当期一般原価率の算定（手許ボックス＝一般＋試送）',
          formula: '手許引渡原価 = 18,720 + 183,360 − 19,200 = 182,880千円。手許引渡売価(一般売価ベース) = 一般売上154,200 + 試送売価(81,840÷1.1=74,400) = 228,600千円 → 一般原価率 = 182,880 ÷ 228,600 = 0.8！',
          detail: '当期に「試送」した商品も手許商品ボックスから払い出されている点がカギ！期末試用品 = 11,880 × (0.8 ÷ 1.1) = 8,640千円。',
        },
      ],
      tacPoint: '対照勘定法では試送品も手許在庫から払出されるため、原価率算定時は「当期試送高」を一般売価ベースに直して合算する！',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '【最重要イメージ】対照勘定法では「期首手許＋仕入−期末手許」から出ていった分が【一般販売】と【試送(試用品を客先に送った分)】の両方になる！だから「試用品売上81,960」ではなく「当期試送高81,840(÷1.1)」を分母に足す！',
      ],
      commonTraps: ['分母に「試用品売上81,960」を使ってしまい原価率が割り切れなくなるミス。'],
      guideTopicIds: ['ch9-2'],
      companionIds: ['bk-ex-ch9-6', 'bk-wb-ch9-3'],
    },
  },
  {
    id: 'bk-wb-ch9-5',
    kind: 'workbook',
    chapter: 9,
    chapterTitle: '特殊商品売買 2',
    problemNumber: '問題 9-5',
    title: '委託買付',
    difficulty: '基礎',
    rank: 'B',
    targetMinutes: 5,
    pageRef: '問題集 p.30 / 解答 p.138 / 答案 p.33',
    promptLead: '次の一連の取引について、X商店（委託者）の仕訳を示しなさい（三分法）。',
    materials: [
      {
        id: 'm1',
        heading: '取引資料',
        items: [
          { id: 'm1-1', text: '(1) X商店はY商店に商品の買付を委託し、買付代金の一部として 70,000円を現金で前払いした。' },
          { id: 'm1-2', text: '(2) Y商店から、買付計算書（商品代金 210,000 ＋ 立替諸掛 1,630 ＋ 買付手数料 17,110 ＝ 合計 228,740 − 手付金 70,000 ＝ 請求金額 158,740）とともに商品が送付されてきた。' },
          { id: 'm1-3', text: '(3) 上記買付代金の残金を当座預金口座からY商店に支払った。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '委託者X商店の仕訳',
        unitNote: '単位：円',
        rows: [
          { id: 'j1', label: '(1)', debitAccAnswer: '委託買付', debitAmtAnswer: '70000', creditAccAnswer: '現金', creditAmtAnswer: '70000' },
          { id: 'j2', label: '(2)', debitAccAnswer: '仕入', debitAmtAnswer: '228740', creditAccAnswer: '委託買付', creditAmtAnswer: '228740' },
          { id: 'j3', label: '(3)', debitAccAnswer: '委託買付', debitAmtAnswer: '158740', creditAccAnswer: '当座預金', creditAmtAnswer: '158740' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '(1) 手付金支払', value: '委託買付 70,000 ／ 現金 70,000' },
        { label: '(2) 商品到着', value: '仕入 228,740 ／ 委託買付 228,740（諸掛・手数料もすべて仕入原価！）' },
        { label: '(3) 残金決済', value: '委託買付 158,740 ／ 当座預金 158,740' },
      ],
      steps: [
        {
          title: '立替諸掛と買付手数料＝付随費用＝「仕入」に含める！',
          detail: '委託者側は普通の仕入として「仕入 228,740円」にまとめ、相手方Y商店との債権債務を「委託買付」勘定一本で管理する。',
        },
      ],
      tacPoint: '委託者側は通常の仕入に準じて処理し、立替諸掛・買付手数料も含めて「仕入」勘定、債権債務は「委託買付」勘定。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '手付金70,000は「前払金」ではなく「委託買付」勘定で統一管理する。また買付手数料17,110は「支払手数料」にせず「仕入原価」に算入する点に注意！',
      ],
      commonTraps: ['手数料17,110を別行で「支払手数料」として仕訳してしまうミス。'],
      guideTopicIds: ['ch9-3'],
      companionIds: ['bk-ex-ch9-7', 'bk-wb-ch9-6'],
    },
  },
  {
    id: 'bk-wb-ch9-6',
    kind: 'workbook',
    chapter: 9,
    chapterTitle: '特殊商品売買 2',
    problemNumber: '問題 9-6',
    title: '受託買付',
    difficulty: '基礎',
    rank: 'B',
    targetMinutes: 6,
    pageRef: '問題集 p.31 / 解答 p.139-140 / 答案 p.34',
    promptLead: '次のA社（受託者）の取引(1)〜(5)について仕訳を示しなさい。',
    materials: [
      {
        id: 'm1',
        heading: '取引資料',
        items: [
          { id: 'm1-1', text: '(1) B社から商品の買付を委託され、手付金 300,000円が当座預金に振り込まれた。' },
          { id: 'm1-2', text: '(2) 商品の買付を行い、代金 680,000円は掛けとした。' },
          { id: 'm1-3', text: '(3) B社に商品を発送し、B社負担の発送運賃 9,130円を現金で立替払いした。' },
          { id: 'm1-4', text: '(4) 買付計算書を送付し、買付手数料 37,320円を計上した（請求額 426,450円）。' },
          { id: 'm1-5', text: '(5) B社から請求金額を現金で受け取り、直ちに当座預金に預け入れた。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '受託者A社の仕訳',
        unitNote: '単位：円',
        rows: [
          { id: 'j1', label: '(1)手付金受取', debitAccAnswer: '当座預金', debitAmtAnswer: '300000', creditAccAnswer: '受託買付', creditAmtAnswer: '300000' },
          { id: 'j2', label: '(2)商品買付', debitAccAnswer: '受託買付', debitAmtAnswer: '680000', creditAccAnswer: '買掛金', creditAmtAnswer: '680000' },
          { id: 'j3', label: '(3)立替諸掛', debitAccAnswer: '受託買付', debitAmtAnswer: '9130', creditAccAnswer: '現金', creditAmtAnswer: '9130' },
          { id: 'j4', label: '(4)買付手数料', debitAccAnswer: '受託買付', debitAmtAnswer: '37320', creditAccAnswer: '受取手数料', creditAmtAnswer: '37320' },
          { id: 'j5', label: '(5)請求額回収', debitAccAnswer: '当座預金', debitAmtAnswer: '426450', creditAccAnswer: '受託買付', creditAmtAnswer: '426450' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '受託者側の損益科目', value: '(4)の「受取手数料 37,320円」のみ！' },
        { label: 'それ以外の精算', value: 'すべて「受託買付」勘定で処理し、最後に426,450円回収して残高ゼロ！' },
      ],
      steps: [
        {
          title: '人のお金で買い物をしてあげるだけ＝「仕入」は一切登場しない',
          detail: '手付金受取(貸方300,000)と、買付代金680,000・立替運賃9,130・手数料37,320(借方計726,450)の差額426,450円を回収すれば受託買付勘定は綺麗に0円になる！',
        },
      ],
      tacPoint: '受託者側では商品は自社の仕入ではない！損益は「受取手数料」のみで、B社との債権債務は「受託買付」勘定を使う。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '(5)で「現金で受け取り、直ちに当座預金に預け入れた」とあるときは借方「当座預金」（現金を経由しない）！3級の基本ルールもぬかりなく！',
      ],
      commonTraps: ['(2)の借方を「仕入 680,000」にしてしまうミス。委託された買付なので「受託買付」！'],
      guideTopicIds: ['ch9-3'],
      companionIds: ['bk-ex-ch9-8', 'bk-wb-ch9-5'],
    },
  },
];

import { BookkeepingCalcDetail } from './bookkeepingProfitLossTypes';

export const BOOKKEEPING_EX_CH4_5: BookkeepingCalcDetail[] = [
  // Chapter 4 Examples (10)
  {
    id: 'bk-ex-ch4-1',
    kind: 'example',
    chapter: 4,
    chapterTitle: '商品有高帳と期末商品の評価',
    problemNumber: '例題 4-1',
    title: '払出単価の決定方法',
    difficulty: '例題',
    targetMinutes: 5,
    pageRef: '教科書 p.49〜52',
    promptLead: '次の資料に基づいて、①先入先出法、②移動平均法、③総平均法、④最終仕入原価法による売上原価と期末商品棚卸高を求めなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【資料】当期の商品取引',
        items: [
          { id: 'm1-1', text: '① 期首繰越：60個 ＠240円（14,400円）' },
          { id: 'm1-2', text: '② 仕入：180個 ＠288円（51,840円）' },
          { id: 'm1-3', text: '③ 売上：180個' },
          { id: 'm1-4', text: '④ 仕入：240個 ＠300円（72,000円）' },
          { id: 'm1-5', text: '⑤ 売上：180個' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'table',
        title: '解答欄',
        unitNote: '単位：円',
        headers: ['評価方法', '売上原価', '期末商品棚卸高'],
        rows: [
          { id: 'fifo', cells: [{ value: '① 先入先出法' }, { isBlank: true, answer: '102240', align: 'right' }, { isBlank: true, answer: '36000', align: 'right' }] },
          { id: 'mov', cells: [{ value: '② 移動平均法' }, { isBlank: true, answer: '102816', align: 'right' }, { isBlank: true, answer: '35424', align: 'right' }] },
          { id: 'avg', cells: [{ value: '③ 総平均法' }, { isBlank: true, answer: '103680', align: 'right' }, { isBlank: true, answer: '34560', align: 'right' }] },
          { id: 'last', cells: [{ value: '④ 最終仕入原価法' }, { isBlank: true, answer: '102240', align: 'right' }, { isBlank: true, answer: '36000', align: 'right' }] },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '① 先入先出法', value: '売上原価 102,240円 ／ 期末 36,000円' },
        { label: '② 移動平均法', value: '売上原価 102,816円 ／ 期末 35,424円' },
        { label: '③ 総平均法', value: '売上原価 103,680円 ／ 期末 34,560円' },
        { label: '④ 最終仕入原価法', value: '売上原価 102,240円 ／ 期末 36,000円' },
      ],
      steps: [
        {
          title: '前提の数量と金額合計を整理',
          formula: '総仕入可能：60＋180＋240＝480個、14,400＋51,840＋72,000＝138,240円 ／ 売上：360個、期末：120個',
          detail: 'どの方法でも「売上原価＋期末＝138,240円」になるため、期末を出せば売上原価も検算できる。',
        },
        {
          title: '① 先入先出法・② 移動平均法・③ 総平均法・④ 最終仕入原価法',
          formula: '① 期末120×＠300＝36,000 → 原価102,240 ／ ② (14,400+51,840)/240＝＠276 → ③180×276＝49,680(残60×276＝16,560) → ④後(16,560+72,000)/300＝＠295.2 → ⑤180×295.2＝53,136 → 原価102,816・期末35,424 ／ ③ 138,240÷480＝＠288 → 原価103,680・期末34,560 ／ ④ 最終単価＠300×120＝36,000',
          detail: '最終仕入原価法は期中の払出単価を個別追跡せず、期末在庫に最終仕入単価＠300を掛けて一発で期末を出す。',
        },
      ],
      tacPoint: '総平均法と最終仕入原価法は「期末にまとめて単価計算」する点、先入先出法・移動平均法と対比して押さえる。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '3級でおなじみの先入先出・移動平均に加え、2級以降で「総平均法」「最終仕入原価法」が加わる。',
        'すべての方法で「売上原価＋期末在庫＝138,240円」のボックス一致が必ず成立する！',
      ],
      commonTraps: ['移動平均法で「③売上180個」の後に残高60個×＠276＝16,560円を出してから、④72,000円を足し忘れるミス。'],
      guideTopicIds: ['ch4-1'],
      companionIds: ['bk-wb-ch4-1'],
    },
  },
  {
    id: 'bk-ex-ch4-2',
    kind: 'example',
    chapter: 4,
    chapterTitle: '商品有高帳と期末商品の評価',
    problemNumber: '例題 4-2',
    title: '期末商品の評価',
    difficulty: '例題',
    targetMinutes: 5,
    pageRef: '教科書 p.56〜57',
    promptLead: '次の資料に基づいて、①決算整理仕訳および②翌期首の振戻仕訳を示しなさい（商品評価損は独立科目「商品評価損益」で処理する）。',
    materials: [
      {
        id: 'm1',
        heading: '【資料】',
        items: [
          { id: 'm1-1', text: '決算整理前残高試算表：繰越商品 15,000円 ／ 仕入 129,000円' },
          { id: 'm1-2', text: '期末帳簿棚卸数量：150個（取得原価 ＠260円）' },
          { id: 'm1-3', text: '期末実地棚卸数量：135個（内訳：品質低下品 15個、良品 120個）' },
          { id: 'm1-4', text: '正味売却価額：品質低下品 ＠160円（切放法）、良品 ＠255円（洗替法）' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '① 決算整理仕訳',
        rows: [
          { id: 'c1', label: '期首振替', debitAccAnswer: '仕入', debitAmtAnswer: '15000', creditAccAnswer: '繰越商品', creditAmtAnswer: '15000' },
          { id: 'c2', label: '期末計上', debitAccAnswer: '繰越商品', debitAmtAnswer: '39000', creditAccAnswer: '仕入', creditAmtAnswer: '39000' },
          { id: 'c3', label: '棚卸減耗損', debitAccAnswer: '棚卸減耗費', debitAmtAnswer: '3900', creditAccAnswer: '繰越商品', creditAmtAnswer: '3900' },
          { id: 'c4', label: '商品評価損', debitAccAnswer: '商品評価損益', debitAmtAnswer: '2100', creditAccAnswer: '繰越商品', creditAmtAnswer: '2100' },
        ],
      },
      {
        kind: 'journal',
        title: '② 翌期首振戻仕訳',
        rows: [
          { id: 'n1', label: '洗替法戻入', debitAccAnswer: '繰越商品', debitAmtAnswer: '600', creditAccAnswer: '商品評価損益', creditAmtAnswer: '600' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '棚卸減耗費', value: '3,900円（15個×＠260）' },
        { label: '商品評価損益', value: '2,100円（切放1,500＋洗替600）／ 翌期首戻入 600円' },
      ],
      journals: [
        {
          subLabel: '① 決算整理仕訳',
          lines: [
            { debitAcc: '仕入', debitAmt: '15,000', creditAcc: '繰越商品', creditAmt: '15,000' },
            { debitAcc: '繰越商品', debitAmt: '39,000', creditAcc: '仕入', creditAmt: '39,000' },
            { debitAcc: '棚卸減耗費', debitAmt: '3,900', creditAcc: '繰越商品', creditAmt: '3,900' },
            { debitAcc: '商品評価損益', debitAmt: '2,100', creditAcc: '繰越商品', creditAmt: '2,100' },
          ],
        },
        {
          subLabel: '② 翌期首振戻仕訳',
          lines: [{ debitAcc: '繰越商品', debitAmt: '600', creditAcc: '商品評価損益', creditAmt: '600' }],
        },
      ],
      steps: [
        {
          title: 'ボックス図で減耗と評価損を計算',
          formula: '帳簿150×260＝39,000 ／ 減耗＝(150−135)×260＝3,900 ／ 評価損＝劣化15×(260−160)＋良品120×(260−255)＝1,500＋600＝2,100',
          detail: '翌期首に振り戻すのは「洗替法」を採用した良品の評価損600円のみ。切放法（1,500円）と減耗（3,900円）は戻さない！',
        },
      ],
      tacPoint: '切放法＝切り放して戻さない、洗替法＝翌期首に評価損だけ逆仕訳で戻す。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '2級では「棚卸減耗損・商品評価損」だったが、TAC簿記論では「棚卸減耗費・商品評価損益」を使う問題が多い。指示に必ず合わせること。',
      ],
      commonTraps: ['翌期首の振戻しに切放法の1,500円まで含めて2,100円全額戻してしまうミス。'],
      guideTopicIds: ['ch4-2'],
      companionIds: ['bk-wb-ch4-2', 'bk-wb-ch4-3', 'bk-wb-ch4-4', 'bk-wb-ch4-5'],
    },
  },
  {
    id: 'bk-ex-ch4-3',
    kind: 'example',
    chapter: 4,
    chapterTitle: '商品有高帳と期末商品の評価',
    problemNumber: '例題 4-3',
    title: '期末商品の評価―原価処理を行う場合',
    difficulty: '例題',
    targetMinutes: 4,
    pageRef: '教科書 p.60〜61',
    promptLead: '例題4-2と同一資料において、商品評価損について「売上原価の内訳項目（原価処理）」とする場合の①決算整理仕訳および②翌期首の振戻仕訳を示しなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【資料】',
        items: [
          { id: 'm1-1', text: '数値・評価方法は例題4-2と同じ（前T/B繰越15,000、期末帳簿39,000、減耗3,900、評価損：劣化1,500切放・良品600洗替）' },
          { id: 'm1-2', text: '商品評価損は「仕入」勘定に含めて処理（原価処理）する。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '① 決算整理仕訳',
        rows: [
          { id: 'c1', label: '期首振替', debitAccAnswer: '仕入', debitAmtAnswer: '15000', creditAccAnswer: '繰越商品', creditAmtAnswer: '15000' },
          { id: 'c2', label: '期末計上', debitAccAnswer: '繰越商品', debitAmtAnswer: '39000', creditAccAnswer: '仕入', creditAmtAnswer: '39000' },
          { id: 'c3', label: '棚卸減耗費', debitAccAnswer: '棚卸減耗費', debitAmtAnswer: '3900', creditAccAnswer: '繰越商品', creditAmtAnswer: '3900' },
          { id: 'c4', label: '評価損(原価処理)', debitAccAnswer: '仕入', debitAmtAnswer: '2100', creditAccAnswer: '繰越商品', creditAmtAnswer: '2100' },
        ],
      },
      {
        kind: 'journal',
        title: '② 翌期首振戻仕訳',
        rows: [
          { id: 'n1', label: '洗替法戻入', debitAccAnswer: '繰越商品', debitAmtAnswer: '600', creditAccAnswer: '仕入', creditAmtAnswer: '600' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '決算（評価損）', value: '仕入 2,100 ／ 繰越商品 2,100' },
        { label: '翌期首戻入', value: '繰越商品 600 ／ 仕入 600' },
      ],
      journals: [
        {
          subLabel: '① 決算整理仕訳',
          lines: [
            { debitAcc: '仕入', debitAmt: '15,000', creditAcc: '繰越商品', creditAmt: '15,000' },
            { debitAcc: '繰越商品', debitAmt: '39,000', creditAcc: '仕入', creditAmt: '39,000' },
            { debitAcc: '棚卸減耗費', debitAmt: '3,900', creditAcc: '繰越商品', creditAmt: '3,900' },
            { debitAcc: '仕入', debitAmt: '2,100', creditAcc: '繰越商品', creditAmt: '2,100' },
          ],
        },
        {
          subLabel: '② 翌期首振戻仕訳',
          lines: [{ debitAcc: '繰越商品', debitAmt: '600', creditAcc: '仕入', creditAmt: '600' }],
        },
      ],
      steps: [
        {
          title: '原価処理は科目を「仕入」にするだけ',
          detail: '独立科目「商品評価損益」の代わりに「仕入」勘定を使う。翌期首の洗替戻入も「繰越商品／仕入 600」で相手勘定を揃える。',
        },
      ],
      tacPoint: '原価処理→「商品評価損益」を「仕入」に置換（翌期首戻入の貸方も「仕入」）。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '財務諸表のP/L上で「売上原価の内訳項目」にする方法。問題文の「原価処理」「売上原価に含める」という表現を見逃さない。',
      ],
      commonTraps: ['翌期首戻入の貸方を「商品評価損益」にしてしまい、科目がズレるミス。'],
      guideTopicIds: ['ch4-3'],
      companionIds: ['bk-wb-ch4-6', 'bk-wb-ch4-7'],
    },
  },
  {
    id: 'bk-ex-ch4-4',
    kind: 'example',
    chapter: 4,
    chapterTitle: '商品有高帳と期末商品の評価',
    problemNumber: '例題 4-4',
    title: '売価還元法',
    difficulty: '例題',
    targetMinutes: 4,
    pageRef: '教科書 p.64〜65',
    promptLead: '次の資料に基づいて、売価還元法（通常）による決算整理仕訳を示しなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【資料】',
        items: [
          { id: 'm1-1', text: '前T/B（原価）：繰越商品 2,700円 ／ 仕入 15,300円 ／ 売上 18,150円' },
          { id: 'm1-2', text: '売価データ：期首商品売価 3,450円 ／ 当期仕入売価 18,900円（原始値入額 3,600円）' },
          { id: 'm1-3', text: '純値上額 1,650円 ／ 純値下額 1,500円 ／ 期末帳簿棚卸売価 4,350円' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '決算整理仕訳',
        rows: [
          { id: 'j1', label: '期首振替', debitAccAnswer: '仕入', debitAmtAnswer: '2700', creditAccAnswer: '繰越商品', creditAmtAnswer: '2700' },
          { id: 'j2', label: '期末計上', debitAccAnswer: '繰越商品', debitAmtAnswer: '3480', creditAccAnswer: '仕入', creditAmtAnswer: '3480' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [{ label: '原価率 ／ 期末商品原価', value: '0.8（80%） ／ 3,480円' }],
      journals: [
        {
          lines: [
            { debitAcc: '仕入', debitAmt: '2,700', creditAcc: '繰越商品', creditAmt: '2,700' },
            { debitAcc: '繰越商品', debitAmt: '3,480', creditAcc: '仕入', creditAmt: '3,480' },
          ],
        },
      ],
      steps: [
        {
          title: '原価率＝(期首原価＋仕入原価) ÷ (期首売価＋原始売価＋純値上−純値下)',
          formula: '(2,700＋15,300) ÷ (3,450＋18,900＋1,650−1,500) ＝ 18,000 ÷ 22,500 ＝ 0.8（80%）',
          detail: '期末商品原価 ＝ 期末帳簿売価 4,350 × 0.8 ＝ 3,480円。',
        },
      ],
      tacPoint: '分母は「純値上を足し、純値下を引く」。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '小売業などで品数が膨大なとき、すべて売価で集計し、期末に「原価率」を一括で掛けて原価に戻す方法。',
      ],
      commonTraps: ['分母の「当期仕入売価 18,900円」にすでに原始値入3,600円が含まれているのに、二重に3,600円を足してしまうミス。'],
      guideTopicIds: ['ch4-4'],
      companionIds: ['bk-wb-ch4-8', 'bk-wb-ch4-9', 'bk-wb-ch4-10'],
    },
  },
  {
    id: 'bk-ex-ch4-5',
    kind: 'example',
    chapter: 4,
    chapterTitle: '商品有高帳と期末商品の評価',
    problemNumber: '例題 4-5',
    title: '売価還元法―収益性の低下①（通常＋正味売却価額）',
    difficulty: '例題',
    targetMinutes: 5,
    pageRef: '教科書 p.68〜69',
    promptLead: '例題4-4の資料に加え、期末実地棚卸売価4,200円、期末商品の正味売却価額3,000円である場合の決算整理仕訳を示しなさい（評価損は独立科目「商品評価損益」）。',
    materials: [
      {
        id: 'm1',
        heading: '【資料】',
        items: [
          { id: 'm1-1', text: '例題4-4の数値（原価率 0.8、期末帳簿売価 4,350円 → 帳簿原価 3,480円）' },
          { id: 'm1-2', text: '期末実地棚卸売価：4,200円 ／ 正味売却価額：3,000円' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '決算整理仕訳',
        rows: [
          { id: 'j1', label: '期首振替', debitAccAnswer: '仕入', debitAmtAnswer: '2700', creditAccAnswer: '繰越商品', creditAmtAnswer: '2700' },
          { id: 'j2', label: '期末計上', debitAccAnswer: '繰越商品', debitAmtAnswer: '3480', creditAccAnswer: '仕入', creditAmtAnswer: '3480' },
          { id: 'j3', label: '棚卸減耗費', debitAccAnswer: '棚卸減耗費', debitAmtAnswer: '120', creditAccAnswer: '繰越商品', creditAmtAnswer: '120' },
          { id: 'j4', label: '商品評価損', debitAccAnswer: '商品評価損益', debitAmtAnswer: '360', creditAccAnswer: '繰越商品', creditAmtAnswer: '360' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '棚卸減耗費 ／ 商品評価損益', value: '120円 ／ 360円' },
      ],
      journals: [
        {
          lines: [
            { debitAcc: '仕入', debitAmt: '2,700', creditAcc: '繰越商品', creditAmt: '2,700' },
            { debitAcc: '繰越商品', debitAmt: '3,480', creditAcc: '仕入', creditAmt: '3,480' },
            { debitAcc: '棚卸減耗費', debitAmt: '120', creditAcc: '繰越商品', creditAmt: '120' },
            { debitAcc: '商品評価損益', debitAmt: '360', creditAcc: '繰越商品', creditAmt: '360' },
          ],
        },
      ],
      steps: [
        {
          title: '減耗費と評価損の計算',
          formula: '減耗費 ＝ (4,350 − 4,200) × 0.8 ＝ 120円 ／ 実地原価 ＝ 4,200 × 0.8 ＝ 3,360円 ／ 商品評価損 ＝ 3,360 − 3,000 ＝ 360円',
          detail: '通常の原価率0.8で実地原価3,360円を出し、正味売却価額3,000円との差額360円を評価損とする。',
        },
      ],
      tacPoint: '減耗費は「(帳簿売価−実地売価)×通常原価率」。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: ['売価還元法でも基本のボックス計算は変わらない。違いは単価ではなく「通常原価率0.8」で売価→原価へ変換するだけ。'],
      commonTraps: ['評価損を「帳簿原価3,480 − 3,000＝480円」にして減耗分まで評価損に混ぜるミス。'],
      guideTopicIds: ['ch4-4'],
      companionIds: ['bk-wb-ch4-8', 'bk-wb-ch4-9'],
    },
  },
  {
    id: 'bk-ex-ch4-6',
    kind: 'example',
    chapter: 4,
    chapterTitle: '商品有高帳と期末商品の評価',
    problemNumber: '例題 4-6',
    title: '売価還元法―収益性の低下②（特例処理：売価還元低価法）',
    difficulty: '例題',
    targetMinutes: 5,
    pageRef: '教科書 p.70〜71',
    promptLead: '例題4-5の資料において、実務上の特例処理（売価還元低価法：値下額を原価率の分母から控除しない方法）を採用する場合の決算整理仕訳を示しなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【資料】',
        items: [
          { id: 'm1-1', text: '原価：期首2,700＋仕入15,300＝18,000円' },
          { id: 'm1-2', text: '売価：期首3,450＋仕入売価18,900＋純値上1,650−純値下1,500' },
          { id: 'm1-3', text: '期末帳簿売価4,350円、期末実地売価4,200円（評価損は商品評価損益勘定）' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '決算整理仕訳',
        rows: [
          { id: 'j1', label: '期首振替', debitAccAnswer: '仕入', debitAmtAnswer: '2700', creditAccAnswer: '繰越商品', creditAmtAnswer: '2700' },
          { id: 'j2', label: '期末計上', debitAccAnswer: '繰越商品', debitAmtAnswer: '3480', creditAccAnswer: '仕入', creditAmtAnswer: '3480' },
          { id: 'j3', label: '棚卸減耗費', debitAccAnswer: '棚卸減耗費', debitAmtAnswer: '120', creditAccAnswer: '繰越商品', creditAmtAnswer: '120' },
          { id: 'j4', label: '商品評価損', debitAccAnswer: '商品評価損益', debitAmtAnswer: '210', creditAccAnswer: '繰越商品', creditAmtAnswer: '210' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '特例原価率 ／ 期末評価額', value: '0.75（75%） ／ 3,150円（評価損 210円）' },
      ],
      journals: [
        {
          lines: [
            { debitAcc: '仕入', debitAmt: '2,700', creditAcc: '繰越商品', creditAmt: '2,700' },
            { debitAcc: '繰越商品', debitAmt: '3,480', creditAcc: '仕入', creditAmt: '3,480' },
            { debitAcc: '棚卸減耗費', debitAmt: '120', creditAcc: '繰越商品', creditAmt: '120' },
            { debitAcc: '商品評価損益', debitAmt: '210', creditAcc: '繰越商品', creditAmt: '210' },
          ],
        },
      ],
      steps: [
        {
          title: '2種類の原価率を使い分ける',
          formula: '通常原価率＝0.8（帳簿原価3,480・減耗120用） ／ 特例原価率＝18,000÷(3,450+18,900+1,650)＝18,000÷24,000＝0.75',
          detail: '実地原価 3,360円 − 低価法評価額 (4,200 × 0.75 ＝ 3,150円) ＝ 商品評価損 210円。',
        },
      ],
      tacPoint: '棚卸減耗は「通常原価率」、評価損は「通常原価率−低価法原価率（値下除外）」。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        'なぜ純値下1,500を引かないと評価損が出るのか？分母が大きくなる→原価率が下がる(0.8→0.75)→期末評価額が下がる＝値下による価値下落を評価損に反映する仕組み！',
      ],
      commonTraps: ['減耗費120の計算にも0.75を使ってしまうミス（減耗は通常原価率0.8！）。'],
      guideTopicIds: ['ch4-4'],
      companionIds: ['bk-wb-ch4-9', 'bk-wb-ch4-10'],
    },
  },
  {
    id: 'bk-ex-ch4-7',
    kind: 'example',
    chapter: 4,
    chapterTitle: '商品有高帳と期末商品の評価',
    problemNumber: '例題 4-7',
    title: '仕入諸掛',
    difficulty: '例題',
    targetMinutes: 5,
    pageRef: '教科書 p.73',
    promptLead: '次の資料に基づいて、問1（仕入諸掛を仕入原価に直接加算する方法）および問2（仕入諸掛費勘定を設けて決算で調整する方法）の期中・決算仕訳を示しなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【資料】',
        items: [
          { id: 'm1-1', text: '期首商品：購入代価 24,000円 ／ 仕入諸掛 420円' },
          { id: 'm1-2', text: '当期仕入：購入代価 120,000円（掛け）／ 仕入諸掛 2,460円（現金払い）' },
          { id: 'm1-3', text: '期末商品：購入代価 30,000円 ／ 仕入諸掛 600円' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '問1：直接加算する方法',
        rows: [
          { id: 'q1-1', label: '期中仕入', debitAccAnswer: '仕入', debitAmtAnswer: '122460', creditAccAnswer: '買掛金', creditAmtAnswer: '120000', rowHint: '貸方2行:買掛金120,000／現金2,460' },
          { id: 'q1-2', label: '期中諸掛', debitAccAnswer: '', debitAmtAnswer: '', creditAccAnswer: '現金', creditAmtAnswer: '2460' },
          { id: 'q1-3', label: '決算(期首)', debitAccAnswer: '仕入', debitAmtAnswer: '24420', creditAccAnswer: '繰越商品', creditAmtAnswer: '24420' },
          { id: 'q1-4', label: '決算(期末)', debitAccAnswer: '繰越商品', debitAmtAnswer: '30600', creditAccAnswer: '仕入', creditAmtAnswer: '30600' },
        ],
      },
      {
        kind: 'journal',
        title: '問2：仕入諸掛費勘定を設ける方法',
        rows: [
          { id: 'q2-1', label: '期中(商品)', debitAccAnswer: '仕入', debitAmtAnswer: '120000', creditAccAnswer: '買掛金', creditAmtAnswer: '120000' },
          { id: 'q2-2', label: '期中(諸掛)', debitAccAnswer: '仕入諸掛費', debitAmtAnswer: '2460', creditAccAnswer: '現金', creditAmtAnswer: '2460' },
          { id: 'q2-3', label: '決算(期首商品)', debitAccAnswer: '仕入', debitAmtAnswer: '24000', creditAccAnswer: '繰越商品', creditAmtAnswer: '24000' },
          { id: 'q2-4', label: '決算(期首諸掛)', debitAccAnswer: '仕入諸掛費', debitAmtAnswer: '420', creditAccAnswer: '繰延仕入諸掛', creditAmtAnswer: '420' },
          { id: 'q2-5', label: '決算(期末商品)', debitAccAnswer: '繰越商品', debitAmtAnswer: '30000', creditAccAnswer: '仕入', creditAmtAnswer: '30000' },
          { id: 'q2-6', label: '決算(期末諸掛)', debitAccAnswer: '繰延仕入諸掛', debitAmtAnswer: '600', creditAccAnswer: '仕入諸掛費', creditAmtAnswer: '600' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '問1 期末繰越商品', value: '30,600円（購入代価＋諸掛）' },
        { label: '問2 期末繰越資産', value: '繰越商品 30,000円 ／ 繰延仕入諸掛 600円' },
      ],
      journals: [
        {
          subLabel: '問1：直接加算',
          lines: [
            { debitAcc: '仕入', debitAmt: '122,460', creditAcc: '買掛金', creditAmt: '120,000' },
            { debitAcc: '', debitAmt: '', creditAcc: '現金', creditAmt: '2,460' },
            { debitAcc: '仕入', debitAmt: '24,420', creditAcc: '繰越商品', creditAmt: '24,420' },
            { debitAcc: '繰越商品', debitAmt: '30,600', creditAcc: '仕入', creditAmt: '30,600' },
          ],
        },
        {
          subLabel: '問2：仕入諸掛費勘定',
          lines: [
            { debitAcc: '仕入', debitAmt: '120,000', creditAcc: '買掛金', creditAmt: '120,000' },
            { debitAcc: '仕入諸掛費', debitAmt: '2,460', creditAcc: '現金', creditAmt: '2,460' },
            { debitAcc: '仕入', debitAmt: '24,000', creditAcc: '繰越商品', creditAmt: '24,000' },
            { debitAcc: '仕入諸掛費', debitAmt: '420', creditAcc: '繰延仕入諸掛', creditAmt: '420' },
            { debitAcc: '繰越商品', debitAmt: '30,000', creditAcc: '仕入', creditAmt: '30,000' },
            { debitAcc: '繰延仕入諸掛', debitAmt: '600', creditAcc: '仕入諸掛費', creditAmt: '600' },
          ],
        },
      ],
      steps: [
        {
          title: '2つの方法の違い',
          detail: '問1は3級と同じく「仕入」に直接含める。問2は「仕入諸掛費」を別勘定で管理し、期末残存分を「繰延仕入諸掛」として資産繰延べ（実質は繰越商品の一部）。',
        },
      ],
      tacPoint: '仕入諸掛費の期末繰延勘定は「繰延仕入諸掛」（B/S表示は商品に加算）。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '3級では仕入諸掛をその場で仕入に足していた。簿記論では「諸掛だけ別勘定で集計し、決算で期末在庫分を繰延べる」パターンが出る！',
      ],
      commonTraps: ['問2で決算の「仕入諸掛費 420 / 繰延仕入諸掛 420」の期首戻入れを忘れるミス。'],
      guideTopicIds: ['ch4-5'],
      companionIds: ['bk-ex-ch4-8', 'bk-wb-ch4-11'],
    },
  },
  {
    id: 'bk-ex-ch4-8',
    kind: 'example',
    chapter: 4,
    chapterTitle: '商品有高帳と期末商品の評価',
    problemNumber: '例題 4-8',
    title: '仕入諸掛の按分計算',
    difficulty: '例題',
    targetMinutes: 4,
    pageRef: '教科書 p.75〜76',
    promptLead: '次の資料に基づいて、期末商品に含まれる仕入諸掛の金額を、問1（総平均法による按分）および問2（先入先出法による按分）で求めなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【資料】',
        items: [
          { id: 'm1-1', text: '期首商品：購入代価 24,000円 ／ 仕入諸掛 420円' },
          { id: 'm1-2', text: '当期仕入：購入代価 120,000円 ／ 仕入諸掛 2,460円' },
          { id: 'm1-3', text: '期末商品：購入代価 30,000円' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'kv_list',
        title: '解答欄',
        items: [
          { id: 'q1', prompt: '問1 総平均法による按分', suffix: '円', answer: '600' },
          { id: 'q2', prompt: '問2 先入先出法による按分', suffix: '円', answer: '615' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '問1 総平均法', value: '600円' },
        { label: '問2 先入先出法', value: '615円' },
      ],
      steps: [
        {
          title: '購入代価の比率で諸掛を按分する',
          formula: '問1(総平均)：(420＋2,460) × 30,000 ÷ (24,000＋120,000) ＝ 2,880 × 30,000 ÷ 144,000 ＝ 600円\n問2(先入先出)：2,460 × 30,000 ÷ 120,000 ＝ 615円',
          detail: '先入先出法では「期末に残っているのは当期仕入分だけ」とみなすため、分母も分子も当期仕入だけを使う！',
        },
      ],
      tacPoint: '総平均＝期首＋当期で按分、先入先出＝当期分だけで按分。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: ['総合問題では期末商品の諸掛が直接与えられず、この按分計算で「繰延仕入諸掛」を求めさせるのが定番。'],
      commonTraps: ['先入先出法なのに分母を144,000（期首＋当期）にしてしまうミス。'],
      guideTopicIds: ['ch4-5'],
      companionIds: ['bk-wb-ch4-11'],
    },
  },
  {
    id: 'bk-ex-ch4-9',
    kind: 'example',
    chapter: 4,
    chapterTitle: '商品有高帳と期末商品の評価',
    problemNumber: '例題 4-9',
    title: '仕入の計上基準',
    difficulty: '例題',
    targetMinutes: 4,
    pageRef: '教科書 p.78',
    promptLead: '次の取引について、問1（入荷基準）および問2（検収基準）による(1)・(2)の仕訳を示しなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【取引】',
        items: [
          { id: 'm1-1', text: '(1) 仕入先から注文していた商品 50,000円（掛け）が到着した。' },
          { id: 'm1-2', text: '(2) 上記商品の検収を完了した際、品違い 500円（返品）および品質不良による値引き 200円が生じた。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '問1：入荷基準 ／ 問2：検収基準',
        rows: [
          { id: 'q1-1', label: '問1 (1)到着時', debitAccAnswer: '仕入', debitAmtAnswer: '50000', creditAccAnswer: '買掛金', creditAmtAnswer: '50000' },
          { id: 'q1-2', label: '問1 (2)検収時', debitAccAnswer: '買掛金', debitAmtAnswer: '700', creditAccAnswer: '仕入', creditAmtAnswer: '700' },
          { id: 'q2-1', label: '問2 (1)到着時', debitAccAnswer: '仕訳なし', debitAmtAnswer: '0', creditAccAnswer: '仕訳なし', creditAmtAnswer: '0' },
          { id: 'q2-2', label: '問2 (2)検収時', debitAccAnswer: '仕入', debitAmtAnswer: '49300', creditAccAnswer: '買掛金', creditAmtAnswer: '49300' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '問1 入荷基準', value: '(1) 仕入50,000/買掛50,000 → (2) 買掛700/仕入700' },
        { label: '問2 検収基準', value: '(1) 仕訳なし → (2) 仕入49,300/買掛49,300' },
      ],
      journals: [
        {
          subLabel: '問1 入荷基準',
          lines: [
            { debitAcc: '仕入', debitAmt: '50,000', creditAcc: '買掛金', creditAmt: '50,000' },
            { debitAcc: '買掛金', debitAmt: '700', creditAcc: '仕入', creditAmt: '700' },
          ],
        },
        {
          subLabel: '問2 検収基準',
          lines: [
            { debitAcc: '（仕訳なし）', debitAmt: '-', creditAcc: '', creditAmt: '' },
            { debitAcc: '仕入', debitAmt: '49,300', creditAcc: '買掛金', creditAmt: '49,300' },
          ],
        },
      ],
      steps: [
        {
          title: 'どの基準かで「いつ仕入計上するか」が変わる',
          detail: '検収基準では「検収完了時点」で初めて計上するため、その前に見つかった返品500＋値引200＝700円を差し引いた正味49,300円で計上する。',
        },
      ],
      tacPoint: '決算日またぎ（末日到着・翌期検収）の未着・未検収整理で超重要。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: ['月末・期末に到着だけして検収が終わっていない商品は、検収基準なら「当期仕入にしない＆在庫にも入れない」判断が必須になる。'],
      commonTraps: ['検収基準なのに到着時に50,000円で仕訳を切ってしまうミス。'],
      guideTopicIds: ['ch4-6'],
      companionIds: ['bk-wb-ch4-12'],
    },
  },
  {
    id: 'bk-ex-ch4-10',
    kind: 'example',
    chapter: 4,
    chapterTitle: '商品有高帳と期末商品の評価',
    problemNumber: '例題 4-10',
    title: '売上の計上基準',
    difficulty: '例題',
    targetMinutes: 5,
    pageRef: '教科書 p.80〜81',
    promptLead: '次の取引について、問1（出荷基準）、問2（引渡基準）、問3（検収基準）による(1)〜(3)の仕訳を示しなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【取引】',
        items: [
          { id: 'm1-1', text: '(1) 得意先に商品 60,000円（掛け）を発送した。' },
          { id: 'm1-2', text: '(2) 上記商品が得意先に到着（引渡し）した。' },
          { id: 'm1-3', text: '(3) 得意先にて検収が完了し、品違い 600円（返品）および値引き 400円の連絡を受けた。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '各基準の仕訳（該当しない時点は「仕訳なし」）',
        rows: [
          { id: 'q1-1', label: '問1 出荷 (1)', debitAccAnswer: '売掛金', debitAmtAnswer: '60000', creditAccAnswer: '売上', creditAmtAnswer: '60000' },
          { id: 'q1-2', label: '問1 出荷 (2)', debitAccAnswer: '仕訳なし', debitAmtAnswer: '0', creditAccAnswer: '仕訳なし', creditAmtAnswer: '0' },
          { id: 'q1-3', label: '問1 出荷 (3)', debitAccAnswer: '売上', debitAmtAnswer: '1000', creditAccAnswer: '売掛金', creditAmtAnswer: '1000' },
          { id: 'q2-1', label: '問2 引渡 (1)', debitAccAnswer: '仕訳なし', debitAmtAnswer: '0', creditAccAnswer: '仕訳なし', creditAmtAnswer: '0' },
          { id: 'q2-2', label: '問2 引渡 (2)', debitAccAnswer: '売掛金', debitAmtAnswer: '60000', creditAccAnswer: '売上', creditAmtAnswer: '60000' },
          { id: 'q2-3', label: '問2 引渡 (3)', debitAccAnswer: '売上', debitAmtAnswer: '1000', creditAccAnswer: '売掛金', creditAmtAnswer: '1000' },
          { id: 'q3-1', label: '問3 検収 (1)(2)', debitAccAnswer: '仕訳なし', debitAmtAnswer: '0', creditAccAnswer: '仕訳なし', creditAmtAnswer: '0' },
          { id: 'q3-2', label: '問3 検収 (3)', debitAccAnswer: '売掛金', debitAmtAnswer: '59000', creditAccAnswer: '売上', creditAmtAnswer: '59000' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '問1 出荷', value: '(1) 売掛60,000/売上60,000 (2) なし (3) 売上1,000/売掛1,000' },
        { label: '問2 引渡', value: '(1) なし (2) 売掛60,000/売上60,000 (3) 売上1,000/売掛1,000' },
        { label: '問3 検収', value: '(1)(2) なし (3) 売掛59,000/売上59,000' },
      ],
      steps: [
        {
          title: '収益認識基準と出荷基準の重要ポイント',
          detail: '原則は顧客が支配を獲得した「引渡基準」または「検収基準」。出荷〜到着が通常の期間内であれば代替的に「出荷基準」も認められる。',
        },
      ],
      tacPoint: '決算日前に発送し翌期到着・検収なら、引渡・検収基準では売上取消＆期末在庫に加算！',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: ['3級では「発送した＝すぐ売上」だったが、簿記論では取引条件（着荷・検収基準）により期末の「未着発送分」を売上から取り消して期末商品に戻す処理が頻出。'],
      commonTraps: ['発送日に計上した売上を翌期検収なのに取り消さず、かつ期末在庫にも戻し忘れるミス。'],
      guideTopicIds: ['ch4-6'],
      companionIds: ['bk-wb-ch4-13'],
    },
  },
  // Chapter 5 Example (1)
  {
    id: 'bk-ex-ch5-1',
    kind: 'example',
    chapter: 5,
    chapterTitle: '収益認識基準の基礎',
    problemNumber: '例題 5-1',
    title: '5ステップの適用',
    difficulty: '例題',
    targetMinutes: 4,
    pageRef: '教科書 p.92〜93',
    promptLead: '次の資料に基づいて、当期および翌期に認識すべき収益の金額をそれぞれ求めなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【資料】',
        items: [
          { id: 'm1-1', text: '当社は当期首にX社と、商品Aの販売および2年間の保守サービスを提供する契約を締結し、対価 12,000円を受け取った。' },
          { id: 'm1-2', text: '商品Aは当期首に引き渡し済み、保守サービスは2年間均等に提供される。' },
          { id: 'm1-3', text: '独立販売価格：商品A 10,000円 ／ 保守サービス 1,000円/年（2年計 2,000円）' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'kv_list',
        title: '解答欄',
        items: [
          { id: 'cur', prompt: '当期の収益認識額', suffix: '円', answer: '11000' },
          { id: 'nxt', prompt: '翌期の収益認識額', suffix: '円', answer: '1000' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '当期認識額 ／ 翌期認識額', value: '11,000円 ／ 1,000円' },
      ],
      steps: [
        {
          title: '5ステップで分解して考える',
          formula: '①契約識別 → ②履行義務：商品A引渡＋2年保守の2つ → ③取引価格12,000円 → ④配分：A 10,000円・保守2,000円(年1,000円) → ⑤当期：10,000＋1,000＝11,000円、翌期：1,000円',
          detail: '受け取った12,000円のうち翌期分1,000円は当期末に「契約負債（前受金）」として繰り延べる。',
        },
      ],
      tacPoint: '「一時点（商品引渡）」と「一定期間（保守サービス）」の2つの履行義務を必ず切り分ける。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: ['3級・旧2級では「受け取った12,000円をすべて当期売上にしがち」だが、新収益認識基準では別個の履行義務（保守）に取引価格を配分し、サービス期間で按分する。'],
      commonTraps: ['当期に12,000円全額を売上計上してしまうミス。'],
      guideTopicIds: ['ch5-1'],
      companionIds: ['bk-wb-ch5-1', 'bk-wb-ch5-2'],
    },
  },
];

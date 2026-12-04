import { BookkeepingCalcDetail } from './bookkeepingProfitLossTypes';

export const BOOKKEEPING_WB_CH4B_5: BookkeepingCalcDetail[] = [
  {
    id: 'bk-wb-ch4-8',
    kind: 'workbook',
    chapter: 4,
    chapterTitle: '一般商品売買 3',
    problemNumber: '問題 4-8',
    title: '売価還元法(1)',
    difficulty: '基礎',
    rank: 'A',
    targetMinutes: 5,
    pageRef: '問題集 p.12 / 解答 p.81-82 / 答案 p.13',
    promptLead: '下記の【資料】に基づいて、(1)決算整理仕訳及び(2)決算整理後残高試算表を示しなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【資料1】決算整理前残高試算表',
        tables: [
          {
            unitNote: '単位：千円',
            headers: ['借方科目', '金額', '貸方科目', '金額'],
            rows: [
              ['繰越商品', '12,600', '売上', '228,000'],
              ['仕入', '168,840', '', ''],
            ],
          },
        ],
      },
      {
        id: 'm2',
        heading: '【資料2】商品データ',
        items: [
          { id: 'm2-1', text: '1 期末商品は、売価還元法により評価する。3 売上原価は仕入勘定で算定、4 商品評価損は原価処理する。' },
          { id: 'm2-2', text: '期首商品売価：16,800千円 ／ 原始値入額：55,960千円' },
          { id: 'm2-3', text: '値上額：22,000千円 ／ 値上取消額：4,400千円 ／ 値下額：10,000千円 ／ 値下取消額：2,800千円' },
          { id: 'm2-4', text: '期末帳簿棚卸売価：24,000千円 ／ 期末実地棚卸売価：20,000千円 ／ 正味売却価額：14,000千円' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '(1) 決算整理仕訳',
        unitNote: '単位：千円',
        rows: [
          { id: 'j1', label: '①', debitAccAnswer: '仕入', debitAmtAnswer: '12600', creditAccAnswer: '繰越商品', creditAmtAnswer: '12600' },
          { id: 'j2', label: '②', debitAccAnswer: '繰越商品', debitAmtAnswer: '17280', creditAccAnswer: '仕入', creditAmtAnswer: '17280' },
          { id: 'j3', label: '③減耗・評価', debitAccAnswer: '棚卸減耗費/仕入', debitAmtAnswer: '2880/400', creditAccAnswer: '繰越商品', creditAmtAnswer: '3280', rowHint: '借方：棚卸減耗費 2,880・仕入 400 ／ 貸方：繰越商品 3,280' },
        ],
      },
      {
        kind: 'table',
        title: '(2) 決算整理後残高試算表',
        unitNote: '単位：千円',
        headers: ['借方科目', '金額', '貸方科目', '金額'],
        rows: [
          { id: 'tb1', cells: [{ value: '繰越商品' }, { isBlank: true, answer: '14000', align: 'right' }, { value: '売上' }, { value: '228,000', align: 'right' }] },
          { id: 'tb2', cells: [{ value: '仕入' }, { isBlank: true, answer: '164560', align: 'right' }, { value: '' }, { value: '' }] },
          { id: 'tb3', cells: [{ value: '棚卸減耗費' }, { isBlank: true, answer: '2880', align: 'right' }, { value: '' }, { value: '' }] },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '原価率', value: '0.72（72%）' },
        { label: '期末帳簿棚卸高', value: '17,280千円（24,000 × 0.72）' },
        { label: '棚卸減耗費 ／ 商品評価損（原価処理）', value: '2,880千円 ／ 400千円' },
      ],
      steps: [
        {
          title: '1. 原価率の算定（原則法）',
          formula: '原価合計 = 12,600 + 168,840 = 181,440千円。売価合計 = 16,800 + (168,840+55,960) + (22,000−4,400) − (10,000−2,800) = 252,000千円 → 181,440 ÷ 252,000 = 0.72',
          detail: '当期仕入売価＝当期仕入原価168,840＋原始値入額55,960＝224,800千円。純値上17,600を加え、純値下7,200を引く。',
        },
        {
          title: '2. 減耗と評価損',
          formula: '減耗 = (24,000−20,000)×0.72 = 2,880千円 ／ 評価損 = (17,280−2,880) − 14,000 = 400千円',
          detail: '評価損は原価処理の指示なので借方「仕入 400」。',
        },
      ],
      tacPoint: '売価還元法の原価率の分母＝期首売価＋原始値入込仕入売価＋純値上−純値下。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '「原始値入額」とは「仕入れた商品に最初につけた利益」のこと。だから『当期仕入原価＋原始値入額＝当期仕入商品の売価』になる！',
        '【検算テク】売価ボックスの借方売価合計252,000 ＝ 当期売上228,000 ＋ 期末帳簿売価24,000 でピッタリ一致する！',
      ],
      commonTraps: ['値下取消(2,800)を逆に引いてしまうミス（純値下＝値下10,000−値下取消2,800＝7,200）。'],
      guideTopicIds: ['ch4-4'],
      companionIds: ['bk-ex-ch4-4', 'bk-wb-ch4-9'],
    },
  },
  {
    id: 'bk-wb-ch4-9',
    kind: 'workbook',
    chapter: 4,
    chapterTitle: '一般商品売買 3',
    problemNumber: '問題 4-9',
    title: '売価還元法(2)',
    difficulty: '基礎',
    rank: 'A',
    targetMinutes: 5,
    pageRef: '問題集 p.13 / 解答 p.83-84 / 答案 p.14',
    promptLead: '下記の【資料】に基づいて、(1)決算整理仕訳及び(2)決算整理後残高試算表を示しなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【資料1】前T/B（問題4-8と同額・単位：千円）',
        items: [{ id: 'm1-1', text: '繰越商品 12,600 ／ 仕入 168,840 ／ 売上 228,000' }],
      },
      {
        id: 'm2',
        heading: '【資料2】売価還元低価法（特例原価率）',
        items: [
          { id: 'm2-1', text: '1 期末商品帳簿棚卸高は売価還元法の原価率（原則）、収益性の低下に基づく切下げには値下額及び値下取消額を除外した売価還元法の原価率（特例＝売価還元低価法）を用いる。' },
          { id: 'm2-2', text: '2 期首売価 16,800 ／ 原始値入 55,960 ／ 値上 22,000 ／ 値上取消 4,400 ／ 値下 10,000 ／ 値下取消 2,800 ／ 期末帳簿売価 24,000 ／ 期末実地売価 20,000（単位：千円）' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '(1) 決算整理仕訳',
        unitNote: '単位：千円',
        rows: [
          { id: 'j1', label: '①', debitAccAnswer: '仕入', debitAmtAnswer: '12600', creditAccAnswer: '繰越商品', creditAmtAnswer: '12600' },
          { id: 'j2', label: '②', debitAccAnswer: '繰越商品', debitAmtAnswer: '17280', creditAccAnswer: '仕入', creditAmtAnswer: '17280' },
          { id: 'j3', label: '③評価損・減耗', debitAccAnswer: '商品評価損/棚卸減耗費', debitAmtAnswer: '400/2880', creditAccAnswer: '繰越商品', creditAmtAnswer: '3280', rowHint: '借方：商品評価損 400・棚卸減耗費 2,880 ／ 貸方：繰越商品 3,280' },
        ],
      },
      {
        kind: 'table',
        title: '(2) 決算整理後残高試算表',
        unitNote: '単位：千円',
        headers: ['借方科目', '金額', '貸方科目', '金額'],
        rows: [
          { id: 'tb1', cells: [{ value: '繰越商品' }, { isBlank: true, answer: '14000', align: 'right' }, { value: '売上' }, { value: '228,000', align: 'right' }] },
          { id: 'tb2', cells: [{ value: '仕入' }, { isBlank: true, answer: '164160', align: 'right' }, { value: '' }, { value: '' }] },
          { id: 'tb3', cells: [{ value: '商品評価損' }, { isBlank: true, answer: '400', align: 'right' }, { value: '' }, { value: '' }] },
          { id: 'tb4', cells: [{ value: '棚卸減耗費' }, { isBlank: true, answer: '2880', align: 'right' }, { value: '' }, { value: '' }] },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '原則原価率 vs 特例原価率', value: '原則 0.72（72%） ／ 特例 0.70（70%）' },
        { label: '商品評価損（独立科目）', value: '14,400 − (20,000 × 0.70) = 400千円' },
      ],
      steps: [
        {
          title: '特例原価率（売価還元低価法）の算定',
          formula: '181,440 ÷ (252,000 + 純値下7,200) = 181,440 ÷ 259,200 = 0.70（70%）',
          detail: '分母から「純値下 7,200」を引かないので分母が大きくなり、原価率が0.72→0.70に下がる。これが低価法評価額(14,000千円)になる！',
        },
      ],
      tacPoint: '「特例処理＝純値下を分母から引かない＝原価率が低くなる＝実地売価×(原則率−特例率)がそのまま評価損になる」！',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        'なぜ純値下を引かないと低価法になるのか？→ バーゲン等で売価を値引いた分を分母に残すと、見かけの売価合計が増え、原価率が低く計算されるため自動的に切下げができる実務の知恵！',
      ],
      commonTraps: ['期末帳簿棚卸高(24,000×0.72)にも特例率0.70を掛けてしまうミス！帳簿と減耗は必ず「原則0.72」、評価損だけ「特例0.70」を使う！'],
      guideTopicIds: ['ch4-4'],
      companionIds: ['bk-ex-ch4-5', 'bk-wb-ch4-8'],
    },
  },
  {
    id: 'bk-wb-ch4-10',
    kind: 'workbook',
    chapter: 4,
    chapterTitle: '一般商品売買 3',
    problemNumber: '問題 4-10',
    title: '売価還元法(3)・他勘定振替',
    difficulty: '応用',
    rank: 'B',
    targetMinutes: 5,
    pageRef: '問題集 p.13-14 / 解答 p.85-86 / 答案 p.14',
    promptLead: '下記の【資料】に基づいて、決算整理後残高試算表を示しなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【資料1】前T/B と 【資料2】売価データ',
        items: [
          { id: 'm1-1', text: '前T/B（単位：円）：繰越商品 4,800 ／ 仕入 45,600 ／ 売上 61,600' },
          { id: 'm1-2', text: '(2) 期中に見本品として 2,400円（売価）の商品を提供したが未処理である。' },
          { id: 'm1-3', text: '(3) 売価：期首 6,400 ／ 仕入商品 61,600 ／ 純値上 4,000 ／ 期末帳簿 8,000（見本品考慮済）／ 期末実地 7,600' },
          { id: 'm1-4', text: '(4) 正味売却価額 5,200円。収益性の低下による切下額は売上原価に算入（原価処理）。' },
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
          { id: 'tb1', cells: [{ value: '繰越商品' }, { isBlank: true, answer: '5200', align: 'right' }, { value: '売上' }, { value: '61,600', align: 'right' }] },
          { id: 'tb2', cells: [{ value: '仕入' }, { isBlank: true, answer: '43240', align: 'right' }, { value: '' }, { value: '' }] },
          { id: 'tb3', cells: [{ value: '見本品費' }, { isBlank: true, answer: '1680', align: 'right' }, { value: '' }, { value: '' }] },
          { id: 'tb4', cells: [{ value: '棚卸減耗費' }, { isBlank: true, answer: '280', align: 'right' }, { value: '' }, { value: '' }] },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '原価率', value: '50,400 ÷ 72,000 = 0.7（70%）' },
        { label: '見本品費（他勘定振替）', value: '売価 2,400 × 0.7 = 1,680円' },
        { label: '棚卸減耗費 ／ 評価損（原価処理）', value: '280円 ／ 120円（後T/B仕入 43,240円）' },
      ],
      steps: [
        {
          title: '売価から原価へ換算する順序',
          formula: '原価率 = (4,800+45,600) ÷ (6,400+61,600+4,000) = 0.7 → 見本品費 = 2,400×0.7 = 1,680、期末帳簿 = 8,000×0.7 = 5,600、減耗 = 400×0.7 = 280、評価損 = (5,600−280)−5,200 = 120。',
          detail: '純仕入 = 45,600 − 1,680 = 43,920 → 売上原価 = 4,800 + 43,920 − 5,600 + 120 = 43,240円。',
        },
      ],
      tacPoint: '売価還元法では、他勘定振替(見本品)の売価を先に原価率で掛けて原価換算し、正味売却価額とは「原価ベース」で比較する。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '注意：見本品費を払出しても、原価率の分子（50,400）と分母（72,000）からは「見本品を引かない」のがポイント！（引くと単なる在庫移動で原価率が壊れる）。',
      ],
      commonTraps: ['見本品2,400円の原価分を原価率の分子から引いてしまうミス。'],
      guideTopicIds: ['ch4-4', 'ch2-4'],
      companionIds: ['bk-ex-ch4-6'],
    },
  },
  {
    id: 'bk-wb-ch4-11',
    kind: 'workbook',
    chapter: 4,
    chapterTitle: '一般商品売買 3',
    problemNumber: '問題 4-11',
    title: '仕入諸掛',
    difficulty: '基礎',
    rank: 'A',
    targetMinutes: 6,
    pageRef: '問題集 p.14 / 解答 p.87-88 / 答案 p.15',
    promptLead: '下記の【資料】に基づいて、問1〜問3に答えなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【資料1】決算整理前残高試算表',
        tables: [
          {
            unitNote: '単位：円',
            headers: ['借方科目', '金額', '貸方科目', '金額'],
            rows: [
              ['繰越商品', '43,200', '売上', '1,200,000'],
              ['仕入', '760,000', '', ''],
              ['営業費', '320,000', '', ''],
            ],
          },
        ],
      },
      {
        id: 'm2',
        heading: '【資料2】補足データ',
        items: [
          { id: 'm2-1', text: '1 期首商品棚卸高 43,200円には、仕入諸掛 3,200円が含まれている（送状価額 40,000円）。' },
          { id: 'm2-2', text: '2 営業費のうち 76,000円は、商品仕入に係る支払運賃である。' },
          { id: 'm2-3', text: '3 期末商品帳簿棚卸高は 33,600円（送状価額）であり、実地棚卸高と一致している。売上原価は仕入勘定で算定。' },
          { id: 'm2-4', text: '4 払出単価は先入先出法を採用（問3のみ総平均法・期末送状価額32,000円で仕入諸掛を計算）。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '問1 決算整理仕訳',
        unitNote: '単位：円',
        rows: [
          { id: 'j1', label: '①諸掛', debitAccAnswer: '仕入', debitAmtAnswer: '76000', creditAccAnswer: '営業費', creditAmtAnswer: '76000' },
          { id: 'j2', label: '②期首', debitAccAnswer: '仕入', debitAmtAnswer: '43200', creditAccAnswer: '繰越商品', creditAmtAnswer: '43200' },
          { id: 'j3', label: '③期末', debitAccAnswer: '繰越商品', debitAmtAnswer: '36960', creditAccAnswer: '仕入', creditAmtAnswer: '36960' },
        ],
      },
      {
        kind: 'table',
        title: '問2 決算整理後残高試算表',
        unitNote: '単位：円',
        headers: ['借方科目', '金額', '貸方科目', '金額'],
        rows: [
          { id: 'tb1', cells: [{ value: '繰越商品' }, { isBlank: true, answer: '36960', align: 'right' }, { value: '売上' }, { value: '1,200,000', align: 'right' }] },
          { id: 'tb2', cells: [{ value: '仕入' }, { isBlank: true, answer: '842240', align: 'right' }, { value: '' }, { value: '' }] },
          { id: 'tb3', cells: [{ value: '営業費' }, { isBlank: true, answer: '244000', align: 'right' }, { value: '' }, { value: '' }] },
        ],
      },
      {
        kind: 'kv_list',
        title: '問3 総平均法の場合の期末仕入諸掛',
        items: [{ id: 'q3', prompt: '期末商品に対応する仕入諸掛の金額', suffix: '円', answer: '3168' }],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '問1 期末繰越商品（先入先出）', value: '送状 33,600 ＋ 諸掛 3,360 ＝ 36,960円' },
        { label: '問2 後T/B 仕入／営業費', value: '仕入 842,240円 ／ 営業費 244,000円' },
        { label: '問3 総平均法による期末諸掛', value: '3,168円' },
      ],
      steps: [
        {
          title: '先入先出法と総平均法の按分ベースの違い',
          formula: '先入先出法：76,000 × (33,600 ÷ 760,000) = 3,360円 ／ 総平均法：(3,200+76,000) × (32,000 ÷ (40,000+760,000)) = 3,168円',
          detail: '先入先出法は期末＝当期仕入分から残るので「当期諸掛÷当期送状」で按分。総平均法は期首と当期を混ぜるので「(期首諸掛+当期諸掛)÷(期首送状+当期送状)」で按分！',
        },
      ],
      tacPoint: '仕入諸掛の按分計算は「払出単価の計算方法（先入先出か総平均か）」と同じルールで行う！',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '引取運賃など仕入諸掛は「商品の取得原価に含める」ため、期中に営業費に入れていたら決算で（借）仕入/（貸）営業費 で戻し、期末残高にも諸掛を按分加算する！',
      ],
      commonTraps: ['先入先出法なのに期首諸掛3,200円を按分分子に混ぜてしまうミス。'],
      guideTopicIds: ['ch4-5'],
      companionIds: ['bk-ex-ch4-7', 'bk-ex-ch4-8'],
    },
  },
  {
    id: 'bk-wb-ch4-12',
    kind: 'workbook',
    chapter: 4,
    chapterTitle: '一般商品売買 3',
    problemNumber: '問題 4-12',
    title: '仕入・売上の計上基準(1)',
    difficulty: '基礎',
    rank: 'A',
    targetMinutes: 3,
    pageRef: '問題集 p.15 / 解答 p.89 / 答案 p.15-16',
    promptLead: '下記の【資料】に基づいて、(1)決算整理仕訳及び(2)決算整理後残高試算表を示しなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【資料】',
        items: [
          { id: 'm1-1', text: '(1) 前T/B（単位：円）：繰越商品 19,500 ／ 仕入 149,400 ／ 売上 183,750' },
          { id: 'm1-2', text: '(2) 売上の計上基準は「検収基準」だが、期中は出荷基準で会計処理している（すべて掛け）。' },
          { id: 'm1-3', text: '(3) 決算日直近に掛け売上として処理した商品 750円（原価 600円）について、未検収であることが判明した。' },
          { id: 'm1-4', text: '(4) 期末商品実地棚卸高 21,900円' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '(1) 決算整理仕訳',
        unitNote: '単位：円',
        rows: [
          { id: 'j1', label: '①売上の修正', debitAccAnswer: '売上', debitAmtAnswer: '750', creditAccAnswer: '売掛金', creditAmtAnswer: '750' },
          { id: 'j2', label: '②-1', debitAccAnswer: '仕入', debitAmtAnswer: '19500', creditAccAnswer: '繰越商品', creditAmtAnswer: '19500' },
          { id: 'j3', label: '②-2', debitAccAnswer: '繰越商品', debitAmtAnswer: '22500', creditAccAnswer: '仕入', creditAmtAnswer: '22500' },
        ],
      },
      {
        kind: 'table',
        title: '(2) 決算整理後残高試算表',
        unitNote: '単位：円',
        headers: ['借方科目', '金額', '貸方科目', '金額'],
        rows: [
          { id: 'tb1', cells: [{ value: '繰越商品' }, { isBlank: true, answer: '22500', align: 'right' }, { value: '売上' }, { isBlank: true, answer: '183000', align: 'right' }] },
          { id: 'tb2', cells: [{ value: '仕入' }, { isBlank: true, answer: '146400', align: 'right' }, { value: '' }, { value: '' }] },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '売上の取消', value: '売上 750 ／ 売掛金 750' },
        { label: '期末商品棚卸高', value: '実地 21,900 ＋ 未検収原価 600 ＝ 22,500円' },
      ],
      steps: [
        {
          title: '未検収品＝まだ売れていない自社在庫！',
          formula: '期末商品 = 倉庫実地 21,900 + 先方未検収 600 = 22,500円 ／ 売上原価 = 19,500 + 149,400 − 22,500 = 146,400円',
          detail: '出荷済みのため倉庫の実地棚卸21,900円に入っていないが、検収基準では支配移転前なので当社在庫(600円)に加算する！',
        },
      ],
      tacPoint: '検収基準で「出荷済・未検収」の商品は、売上を取り消すと同時に「原価を期末在庫へ戻す」セット処理を忘れない！',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '出荷基準→検収基準への修正では、売価750円を売上から引くだけでなく、「手許に無いから実地21,900に含まれていない原価600円」を期末商品に足すのを忘れる受験生が非常に多い！',
      ],
      commonTraps: ['期末商品を21,900円のままにして原価を600円過大計上してしまうミス。'],
      guideTopicIds: ['ch4-6'],
      companionIds: ['bk-ex-ch4-10', 'bk-wb-ch4-13'],
    },
  },
  {
    id: 'bk-wb-ch4-13',
    kind: 'workbook',
    chapter: 4,
    chapterTitle: '一般商品売買 3',
    problemNumber: '問題 4-13',
    title: '仕入・売上の計上基準(2)',
    difficulty: '基礎',
    rank: 'A',
    targetMinutes: 6,
    pageRef: '問題集 p.15 / 解答 p.90-91 / 答案 p.16',
    promptLead: '下記の【資料】に基づいて、必要な修正仕訳を示しなさい（当期：X1年4月1日〜X2年3月31日、すべて掛け）。',
    materials: [
      {
        id: 'm1',
        heading: '【資料】決算整理事項（すべて単位：千円）',
        items: [
          { id: 'm1-1', text: '(1) A品：X2年3月31日のA品（売価1,800円/個、原価1,080円/個）の出荷数量合計を1,000個とすべきところを100個としていた。' },
          { id: 'm1-2', text: '(2) B品：期末日に500個（売価2,250円/個、原価1,395円/個）が売上処理されていたが、運送の都合で実際の出荷は翌日（X2/4/1）だったため在庫計上されていた。' },
          { id: 'm1-3', text: '(3) C品：X2年3月28日に出荷され保税地に搬入されたC品 4,200千円が同日をもって掛け売上計上されていたが、船荷証券はX2年4月3日付けで発行されていた。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '修正仕訳',
        unitNote: '単位：千円',
        rows: [
          { id: 'j1', label: '(1) A品', debitAccAnswer: '売掛金', debitAmtAnswer: '1620', creditAccAnswer: '売上', creditAmtAnswer: '1620' },
          { id: 'j2', label: '(2) B品', debitAccAnswer: '売上', debitAmtAnswer: '1125', creditAccAnswer: '売掛金', creditAmtAnswer: '1125' },
          { id: 'j3', label: '(3) C品', debitAccAnswer: '売上', debitAmtAnswer: '4200', creditAccAnswer: '売掛金', creditAmtAnswer: '4200' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '(1) A品（追加計上）', value: '売掛金 1,620千円 ／ 売上 1,620千円（900個×@1,800円）' },
        { label: '(2) B品（翌期出荷の取消）', value: '売上 1,125千円 ／ 売掛金 1,125千円（500個×@2,250円）' },
        { label: '(3) C品（船積基準の取消）', value: '売上 4,200千円 ／ 売掛金 4,200千円' },
      ],
      steps: [
        {
          title: '輸出取引の計上時点は「船積日（船荷証券日付）」',
          detail: 'C品は3/28保税地搬入だが、実際の船積み（B/L日付）が4/3（翌期）のため当期売上にはならない！B品は「在庫計上されていた」ので在庫修正は不要、売上取消のみ。',
        },
      ],
      tacPoint: '「あるべき仕訳」と「実際に行った仕訳」を書き出して差額で修正仕訳を考える。輸出は船荷証券日付で判定。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        'B品は問題文に「商品は在庫計上されていた」とあるため、棚卸資産側の修正が不要。問題文の「既にどこまで処理されているか」を1語ずつ確認する癖をつけよう。',
        'C品は輸出取引：保税地に入れただけではダメで、本船に積み込んだ日（船荷証券＝B/Lの発行日）で売上計上する。',
      ],
      commonTraps: ['B品で在庫を増やしてしまったり、A品の原価1,080円を使って仕訳してしまうミス。'],
      guideTopicIds: ['ch4-6'],
      companionIds: ['bk-ex-ch4-10', 'bk-wb-ch4-12'],
    },
  },

  // =========================================================================
  // Chapter 5: 収益認識基準 1 (問1〜問2)
  // =========================================================================
  {
    id: 'bk-wb-ch5-1',
    kind: 'workbook',
    chapter: 5,
    chapterTitle: '収益認識基準 1',
    problemNumber: '問題 5-1',
    title: '収益認識基準（5ステップの適用）',
    difficulty: '基礎',
    rank: 'A',
    targetMinutes: 10,
    pageRef: '問題集 p.16 / 解答 p.92-93 / 答案 p.17',
    promptLead: '下記の【資料】に基づいて、収益認識の5ステップを適用した場合の空欄に入る適切な語句又は金額を答えなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【資料】',
        items: [
          { id: 'm1-1', text: '(1) 当社は、当期首にZ社（顧客）に対し、商品の販売と、商品に関する3年間の保守サービスの提供を1つとした契約を、商品甲と商品乙のそれぞれについて締結した。契約と同時に引き渡し、保守も当期首から行う。' },
          { id: 'm1-2', text: '(2) 契約書に記載された対価の金額：商品甲 5,800円 ／ 商品乙 7,200円' },
          { id: 'm1-3', text: '(3) 独立販売価格：商品甲（本体価格 4,600円・保守 400円/年）、商品乙（本体価格 6,000円・保守 1,000円/年）。商品乙はセット販売の値引きがあり独立販売価格の比で配分する。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'kv_list',
        title: '5ステップ 空欄補充',
        items: [
          { id: 's2a', prompt: 'ステップ2 商品甲・乙それぞれに識別される履行義務①', answer: '販売（引き渡し）', isTextAnswer: true },
          { id: 's2b', prompt: 'ステップ2 商品甲・乙それぞれに識別される履行義務②', answer: '保守サービスの提供', isTextAnswer: true },
          { id: 's3a', prompt: 'ステップ3 取引価格：商品甲', suffix: '円', answer: '5800' },
          { id: 's3b', prompt: 'ステップ3 取引価格：商品乙', suffix: '円', answer: '7200' },
          { id: 's4a', prompt: 'ステップ4 商品甲・販売（引き渡し）配分額', suffix: '円', answer: '4600' },
          { id: 's4b', prompt: 'ステップ4 商品甲・保守サービス配分額', suffix: '円', answer: '1200' },
          { id: 's4c', prompt: 'ステップ4 商品乙・販売（引き渡し）配分額', suffix: '円', answer: '4800' },
          { id: 's4d', prompt: 'ステップ4 商品乙・保守サービス配分額', suffix: '円', answer: '2400' },
          { id: 's5a', prompt: 'ステップ5 当期の収益計上額合計', suffix: '円', answer: '10600' },
          { id: 's5b', prompt: 'ステップ5 翌期の収益計上額合計', suffix: '円', answer: '1200' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '商品甲の配分', value: '販売 4,600円 ／ 保守 1,200円（400円×3年）' },
        { label: '商品乙の配分', value: '販売 4,800円 ／ 保守 2,400円（独立比 6,000 : 3,000 ＝ 2 : 1）' },
        { label: '当期・翌期の収益', value: '当期 10,600円 ／ 翌期 1,200円' },
      ],
      steps: [
        {
          title: 'ステップ4：独立販売価格の比で取引価格を配分',
          formula: '商品乙：保守3年 = 1,000×3 = 3,000 → 合計9,000。販売 = 7,200×(6,000÷9,000) = 4,800円、保守 = 7,200×(3,000÷9,000) = 2,400円',
          detail: '保守サービスは3年間（当期〜翌々期）にわたって均等に収益認識するため、甲は年400円、乙は年800円ずつ認識する。',
        },
        {
          title: 'ステップ5：当期・翌期の合計',
          formula: '当期 = 4,600(甲販売) + 4,800(乙販売) + 400(甲保守1年目) + 800(乙保守1年目) = 10,600円 ／ 翌期 = 400 + 800 = 1,200円',
          detail: '引渡し時に一時点で認識する履行義務と、3年間にわたり充足する履行義務を必ず分けて集計！',
        },
      ],
      tacPoint: '「保守サービスは1年あたり〇〇円」と書かれているとき、3年契約なら「×3年」してから独立販売価格比を出すこと！',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '2級では新収益認識基準の5ステップは浅くしか触れないが、税理士簿記論の土台！特にステップ4の「1年当たり独立価格×契約年数(3年)」に直してから比例配分するのが鉄則！',
      ],
      commonTraps: ['乙の保守サービスを1,000円（1年分）のまま6,000:1,000で按分してしまうミス。'],
      guideTopicIds: ['ch5-1'],
      companionIds: ['bk-ex-ch5-1', 'bk-wb-ch5-2'],
    },
  },
  {
    id: 'bk-wb-ch5-2',
    kind: 'workbook',
    chapter: 5,
    chapterTitle: '収益認識基準 1',
    problemNumber: '問題 5-2',
    title: '収益認識基準（収益を認識するための5ステップ）',
    difficulty: '基礎',
    rank: 'A',
    targetMinutes: 6,
    pageRef: '問題集 p.16 / 解答 p.94-95 / 答案 p.17',
    promptLead: '下記の【資料】に基づいて、A社が当期、翌期及び翌々期に計上する収益の金額を答えなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【資料】',
        items: [
          { id: 'm1-1', text: '1 A社は、当期首に顧客と標準的な商品Yの販売と、3年間の期間保証サービス（年1回、故障時に無料で修理を行うサービス）を提供する契約を締結し、契約書に記載された対価の総額は105,000円であった。' },
          { id: 'm1-2', text: '単独販売時の価格：商品Y 90,000円 ／ 期間保証 5,000円/年' },
          { id: 'm1-3', text: '2 A社は契約と同時に商品Yを顧客に引き渡し、3年間（当期首から翌々期末まで）の期間保証を行う。3 独立販売価格に基づき配分する。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'kv_list',
        title: '各期の収益計上額',
        items: [
          { id: 'y1', prompt: '当期の収益', suffix: '円', answer: '95000' },
          { id: 'y2', prompt: '翌期の収益', suffix: '円', answer: '5000' },
          { id: 'y3', prompt: '翌々期の収益', suffix: '円', answer: '5000' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '当期の収益', value: '95,000円（商品Y 90,000 ＋ 期間保証 5,000）' },
        { label: '翌期の収益 ／ 翌々期の収益', value: '各 5,000円' },
      ],
      steps: [
        {
          title: '5ステップの適用',
          formula: '独立販売価格合計 = 90,000 + (5,000×3) = 105,000円（契約対価と同額）。よって商品Y 90,000円(当期首)、保証年5,000円(3年間)。',
          detail: '保証サービスは「追加料金・修理サービス等の別個の履行義務」となるため取引価格を配分し、3年にわたり認識する（通常の製品品質保証は製品保証引当金）。',
        },
      ],
      tacPoint: '「別個の履行義務となる追加保証サービス」と「通常の製品保証（引当金）」の区別も重要。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '「105,000円を一括で受け取ったから当期売上105,000円！」としてはダメ。3年間の保証サービス分15,000円は前受け(契約負債)として翌期・翌々期に繰り延べるのが収益認識基準のキモ！',
      ],
      commonTraps: ['当期の収益を90,000円（1年目の保証5,000円を足し忘れる）にしてしまうミス。'],
      guideTopicIds: ['ch5-1'],
      companionIds: ['bk-ex-ch5-1', 'bk-wb-ch5-1'],
    },
  },
];

import { BookkeepingCalcDetail } from './bookkeepingProfitLossTypes';

export const BOOKKEEPING_WB_CH4A: BookkeepingCalcDetail[] = [
  {
    id: 'bk-wb-ch4-1',
    kind: 'workbook',
    chapter: 4,
    chapterTitle: '一般商品売買 3',
    problemNumber: '問題 4-1',
    title: '払出単価の決定方法（先入先出法）',
    difficulty: '基礎',
    rank: 'A',
    targetMinutes: 6,
    pageRef: '問題集 p.8 / 解答 p.62-65 / 答案 p.8',
    promptLead: '当社の商品売買取引に関する【資料】に基づいて、問1〜問3に答えなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【資料】商品売買条件・取引（発生順）',
        items: [
          { id: 'm1-1', text: '1〜3：商品は1種類（すべて掛け）、三分法、払出単価は先入先出法。' },
          { id: 'm1-2', text: '4：前期の商品繰越高は 1,960,000円（原価@800円、2,450個）であった。' },
          { id: 'm1-3', text: '5 ① 当期仕入高 6,250個（原価@800円） → 5,000,000円' },
          { id: 'm1-4', text: '5 ② 当期仕入分に対する返品 300個（@800円＝240,000円）' },
          { id: 'm1-5', text: '5 ③ 当期仕入分に対する値引 162,000円' },
          { id: 'm1-6', text: '5 ④ 当期仕入分に対する割戻し 76,000円' },
          { id: 'm1-7', text: '5 ⑤ 売上 3,200個（売価@1,400円）' },
          { id: 'm1-8', text: '5 ⑥ 売上 2,500個（売価@1,200円）' },
          { id: 'm1-9', text: '6：期末商品帳簿棚卸数量について、棚卸減耗・品質低下はない。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 't_account',
        title: '問1 繰越商品勘定（三分法・単位：円／「諸口」不使用）',
        accountName: '繰越商品',
        unitNote: '単位：円',
        debitRows: [
          { id: 'kr-d1', dateOrLabel: '前期繰越', prefilledAmount: '', isAmountBlank: true, amountAnswer: '1960000' },
          { id: 'kr-d2', dateOrLabel: '', isAccountBlank: true, accountAnswer: '仕入', isAmountBlank: true, amountAnswer: '2052000' },
          { id: 'kr-dtot', dateOrLabel: '合計', isAmountBlank: true, amountAnswer: '4012000' },
        ],
        creditRows: [
          { id: 'kr-c1', dateOrLabel: '', isAccountBlank: true, accountAnswer: '仕入', isAmountBlank: true, amountAnswer: '1960000' },
          { id: 'kr-c2', dateOrLabel: '次期繰越', isAmountBlank: true, amountAnswer: '2052000' },
          { id: 'kr-ctot', dateOrLabel: '合計', isAmountBlank: true, amountAnswer: '4012000' },
        ],
      },
      {
        kind: 't_account',
        title: '問1 仕入勘定（三分法・単位：円／「諸口」不使用）',
        accountName: '仕入',
        unitNote: '単位：円',
        debitRows: [
          { id: 'si-d1', dateOrLabel: '買掛金', isAmountBlank: true, amountAnswer: '5000000' },
          { id: 'si-d2', dateOrLabel: '', isAccountBlank: true, accountAnswer: '繰越商品', isAmountBlank: true, amountAnswer: '1960000' },
          { id: 'si-dtot', dateOrLabel: '合計', isAmountBlank: true, amountAnswer: '6960000' },
        ],
        creditRows: [
          { id: 'si-c1', dateOrLabel: '返品', isAccountBlank: true, accountAnswer: '買掛金', isAmountBlank: true, amountAnswer: '240000' },
          { id: 'si-c2', dateOrLabel: '値引', isAccountBlank: true, accountAnswer: '買掛金', isAmountBlank: true, amountAnswer: '162000' },
          { id: 'si-c3', dateOrLabel: '割戻', isAccountBlank: true, accountAnswer: '買掛金', isAmountBlank: true, amountAnswer: '76000' },
          { id: 'si-c4', dateOrLabel: '期末', isAccountBlank: true, accountAnswer: '繰越商品', isAmountBlank: true, amountAnswer: '2052000' },
          { id: 'si-c5', dateOrLabel: '損益', isAmountBlank: true, amountAnswer: '4430000' },
          { id: 'si-ctot', dateOrLabel: '合計', isAmountBlank: true, amountAnswer: '6960000' },
        ],
      },
      {
        kind: 'journal',
        title: '問2 売上原価対立法を採用した場合の⑤・⑥販売時仕訳',
        unitNote: '単位：円',
        rows: [
          { id: 'j5-a', label: '⑤売上', debitAccAnswer: '売掛金', debitAmtAnswer: '4480000', creditAccAnswer: '売上', creditAmtAnswer: '4480000' },
          { id: 'j5-b', label: '⑤原価', debitAccAnswer: '売上原価', debitAmtAnswer: '2530000', creditAccAnswer: '商品', creditAmtAnswer: '2530000' },
          { id: 'j6-a', label: '⑥売上', debitAccAnswer: '売掛金', debitAmtAnswer: '3000000', creditAccAnswer: '売上', creditAmtAnswer: '3000000' },
          { id: 'j6-b', label: '⑥原価', debitAccAnswer: '売上原価', debitAmtAnswer: '1900000', creditAccAnswer: '商品', creditAmtAnswer: '1900000' },
        ],
      },
      {
        kind: 'kv_list',
        title: '問3',
        items: [
          { id: 'q3-1', prompt: '(1) 純仕入高', suffix: '円', answer: '4522000' },
          { id: 'q3-2', prompt: '(2) 売上総利益', suffix: '円', answer: '3050000' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '期末商品棚卸高', value: '2,052,000円（2,700個 × @760円）' },
        { label: '問3 (1) 純仕入高', value: '4,522,000円' },
        { label: '問3 (2) 売上総利益', value: '3,050,000円（売上 7,480,000 − 売上原価 4,430,000）' },
      ],
      steps: [
        {
          title: '1. 仕入値引・割戻後の払出単価の再計算（最重要）',
          formula: '(5,000,000 − 240,000 − 162,000 − 76,000) ÷ (6,250 − 300) = 4,522,000 ÷ 5,950個 = @760円',
          detail: '仕入値引・割戻は数量が減らずに取得原価だけが下がるため、当期仕入分の実質単価は@800円から@760円へ引き直される！',
        },
        {
          title: '2. 先入先出法による原価と期末在庫',
          formula: '期末数量 = 2,450 + 5,950 − 3,200 − 2,500 = 2,700個 → 2,700 × @760 = 2,052,000円',
          detail: '問2の⑤売上3,200個は期首2,450個(@800=1,960,000)＋当期750個(@760=570,000)＝2,530,000円。⑥は2,500×@760＝1,900,000円。',
        },
      ],
      tacPoint: '仕入返品等が行われた場合は、払出単価を再計算するため、元の@800円をそのまま使わないこと。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '「値引・割戻＝単価を下げる」という感覚が超重要！5,000,000円から返品240,000・値引162,000・割戻76,000を引いた「純仕入4,522,000円」を正味仕入数5,950個で割り直すから@760円になる。',
      ],
      commonTraps: ['期末2,700個を元の@800円で掛けて2,160,000円にしてしまうミス。'],
      guideTopicIds: ['ch4-1'],
      companionIds: ['bk-ex-ch4-1'],
    },
  },
  {
    id: 'bk-wb-ch4-2',
    kind: 'workbook',
    chapter: 4,
    chapterTitle: '一般商品売買 3',
    problemNumber: '問題 4-2',
    title: '期末商品の評価(1)',
    difficulty: '基礎',
    rank: 'A',
    targetMinutes: 8,
    pageRef: '問題集 p.8-9 / 解答 p.66-67 / 答案 p.9-10',
    promptLead: '下記の【資料】に基づいて、問1（決算整理仕訳）、問2（勘定記入）、問3（後T/B）、問4（翌期首振戻）に答えなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【資料】(1) 決算整理前残高試算表',
        tables: [
          {
            unitNote: '単位：円',
            headers: ['借方科目', '金額', '貸方科目', '金額'],
            rows: [
              ['繰越商品', '100,000', '売上', '530,000'],
              ['仕入', '300,000', '', ''],
            ],
          },
        ],
      },
      {
        id: 'm2',
        heading: '【資料】(2) 期末商品棚卸高',
        items: [
          { id: 'm2-1', text: '① 帳簿棚卸高：120個 @1,000円（原価）' },
          { id: 'm2-2', text: '② 実地棚卸高：110個 @980円（正味売却価額）' },
          { id: 'm2-3', text: '③ 実地棚卸高のうち5個は品質低下品であり、正味売却価額は1個あたり280円である。' },
          { id: 'm2-4', text: '④ 品質低下品に係る評価損は切放法、残りの商品(105個)に係る評価損は洗替法により処理する。前期末の収益性低下はなかった。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '問1 決算整理仕訳',
        unitNote: '単位：円',
        rows: [
          { id: 'j1', label: '①', debitAccAnswer: '仕入', debitAmtAnswer: '100000', creditAccAnswer: '繰越商品', creditAmtAnswer: '100000' },
          { id: 'j2', label: '②', debitAccAnswer: '繰越商品', debitAmtAnswer: '120000', creditAccAnswer: '仕入', creditAmtAnswer: '120000' },
          { id: 'j3', label: '③減耗・評価', debitAccAnswer: '棚卸減耗費/商品評価損益', debitAmtAnswer: '10000/5700', creditAccAnswer: '繰越商品', creditAmtAnswer: '15700', rowHint: '借方：棚卸減耗費 10,000・商品評価損益 5,700／貸方：繰越商品 15,700' },
        ],
      },
      {
        kind: 't_account',
        title: '問2 繰越商品勘定',
        accountName: '繰越商品',
        unitNote: '単位：円',
        debitRows: [
          { id: 'k-d1', dateOrLabel: '前期繰越', isAmountBlank: true, amountAnswer: '100000' },
          { id: 'k-d2', dateOrLabel: '', isAccountBlank: true, accountAnswer: '仕入', isAmountBlank: true, amountAnswer: '120000' },
          { id: 'k-dt', dateOrLabel: '合計', isAmountBlank: true, amountAnswer: '220000' },
        ],
        creditRows: [
          { id: 'k-c1', dateOrLabel: '', isAccountBlank: true, accountAnswer: '仕入', isAmountBlank: true, amountAnswer: '100000' },
          { id: 'k-c2', dateOrLabel: '', isAccountBlank: true, accountAnswer: '棚卸減耗費', isAmountBlank: true, amountAnswer: '10000' },
          { id: 'k-c3', dateOrLabel: '', isAccountBlank: true, accountAnswer: '商品評価損益', isAmountBlank: true, amountAnswer: '5700' },
          { id: 'k-c4', dateOrLabel: '次期繰越', isAmountBlank: true, amountAnswer: '104300' },
          { id: 'k-ct', dateOrLabel: '合計', isAmountBlank: true, amountAnswer: '220000' },
        ],
      },
      {
        kind: 'table',
        title: '問3 決算整理後残高試算表',
        unitNote: '単位：円',
        headers: ['借方科目', '金額', '貸方科目', '金額'],
        rows: [
          { id: 'tb1', cells: [{ value: '繰越商品' }, { isBlank: true, answer: '104300', align: 'right' }, { value: '売上' }, { value: '530,000', align: 'right' }] },
          { id: 'tb2', cells: [{ value: '仕入' }, { isBlank: true, answer: '280000', align: 'right' }, { value: '' }, { value: '' }] },
          { id: 'tb3', cells: [{ value: '商品評価損益' }, { isBlank: true, answer: '5700', align: 'right' }, { value: '' }, { value: '' }] },
          { id: 'tb4', cells: [{ value: '棚卸減耗費' }, { isBlank: true, answer: '10000', align: 'right' }, { value: '' }, { value: '' }] },
        ],
      },
      {
        kind: 'journal',
        title: '問4 翌期首の振戻処理',
        unitNote: '単位：円',
        rows: [
          { id: 'j4', label: '翌期首', debitAccAnswer: '繰越商品', debitAmtAnswer: '2100', creditAccAnswer: '商品評価損益', creditAmtAnswer: '2100' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '棚卸減耗費', value: '10,000円（@1,000 × (120−110)個）' },
        { label: '商品評価損益', value: '5,700円（劣化5個 3,600円 + 良品105個 2,100円）' },
        { label: '次期繰越（期末商品）', value: '104,300円' },
        { label: '問4 翌期首振戻', value: '繰越商品 2,100 ／ 商品評価損益 2,100（洗替法の良品分のみ！）' },
      ],
      steps: [
        {
          title: 'ボックス図で3エリアに分解する',
          formula: '減耗 = @1,000 × 10個 = 10,000 ／ 評価損(劣化5個) = (1,000−280)×5 = 3,600 ／ 評価損(良品105個) = (1,000−980)×105 = 2,100',
          detail: '次期繰越 = @980×105 + @280×5 = 102,900 + 1,400 = 104,300円。翌期首は洗替法適用部分(2,100円)だけ振り戻す。',
        },
      ],
      tacPoint: '評価損の原因（品質低下か一般時価下落か）で洗替法・切放法の適用が分かれる指示を正確に読み取る。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '2級では「商品評価損」勘定のみだったが、税理士簿記論では洗替法の翌期首振戻(貸方)も同じ勘定に集めるため「商品評価損益」という勘定名を使うことが多い！',
        '品質低下(切放法3,600)と一般時価下落(洗替法2,100)を分けておかないと、問4の翌期首振戻(2,100)を間違える！',
      ],
      commonTraps: ['問4で5,700円全額を振り戻してしまうミス。切放法分の3,600円は戻さない！'],
      guideTopicIds: ['ch4-2'],
      companionIds: ['bk-ex-ch4-2', 'bk-wb-ch4-3', 'bk-wb-ch4-7'],
    },
  },
  {
    id: 'bk-wb-ch4-3',
    kind: 'workbook',
    chapter: 4,
    chapterTitle: '一般商品売買 3',
    problemNumber: '問題 4-3',
    title: '期末商品の評価(2)',
    difficulty: '応用',
    rank: 'A',
    targetMinutes: 8,
    pageRef: '問題集 p.9 / 解答 p.68-70 / 答案 p.10',
    promptLead: '下記の【資料】に基づいて、問1（洗替法）と問2（切放法）の比較に答えなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【資料】(1) 前T/B と (2) 期首・(3) 期末',
        items: [
          { id: 'm1-1', text: '前T/B（単位：円）：繰越商品 73,200 ／ 仕入 225,000 ／ 売上 397,500' },
          { id: 'm1-2', text: '(2) 期首商品棚卸高：前T/Bの繰越商品は、前期末に計上された商品評価損1,800円が控除されている（元の原価は75,000円）。' },
          { id: 'm1-3', text: '(3) 期末：帳簿棚卸高 120個 @750円（原価）／ 実地棚卸高 110個 @735円（正味売却価額）' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '問1 洗替法 ①期首振戻に関する修正仕訳',
        unitNote: '単位：円',
        rows: [
          { id: 'j1', label: '修正', debitAccAnswer: '繰越商品', debitAmtAnswer: '1800', creditAccAnswer: '商品評価損益', creditAmtAnswer: '1800' },
        ],
      },
      {
        kind: 'table',
        title: '問1 ② 洗替法・決算整理後残高試算表',
        unitNote: '単位：円',
        headers: ['借方科目', '金額', '貸方科目', '金額'],
        rows: [
          { id: 'w1', cells: [{ value: '繰越商品' }, { isBlank: true, answer: '80850', align: 'right' }, { value: '売上' }, { value: '397,500', align: 'right' }] },
          { id: 'w2', cells: [{ value: '仕入' }, { isBlank: true, answer: '210000', align: 'right' }, { value: '商品評価損益' }, { isBlank: true, answer: '150', align: 'right' }] },
          { id: 'w3', cells: [{ value: '棚卸減耗費' }, { isBlank: true, answer: '7500', align: 'right' }, { value: '' }, { value: '' }] },
        ],
      },
      {
        kind: 'table',
        title: '問2 切放法・決算整理後残高試算表',
        unitNote: '単位：円',
        headers: ['借方科目', '金額', '貸方科目', '金額'],
        rows: [
          { id: 'k1', cells: [{ value: '繰越商品' }, { isBlank: true, answer: '80850', align: 'right' }, { value: '売上' }, { value: '397,500', align: 'right' }] },
          { id: 'k2', cells: [{ value: '仕入' }, { isBlank: true, answer: '208200', align: 'right' }, { value: '' }, { value: '' }] },
          { id: 'k3', cells: [{ value: '棚卸減耗費' }, { isBlank: true, answer: '7500', align: 'right' }, { value: '' }, { value: '' }] },
          { id: 'k4', cells: [{ value: '商品評価損益' }, { isBlank: true, answer: '1650', align: 'right' }, { value: '' }, { value: '' }] },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '問1 洗替法 後T/B', value: '仕入 210,000 ／ 棚卸減耗費 7,500 ／ (貸)商品評価損益 150' },
        { label: '問2 切放法 後T/B', value: '仕入 208,200 ／ 棚卸減耗費 7,500 ／ (借)商品評価損益 1,650' },
      ],
      steps: [
        {
          title: '問1 洗替法は前期評価損1,800を戻す→仕入が+1,800、評価損益が貸方150',
          formula: '振戻後・期首 = 73,200 + 1,800 = 75,000 → 売上原価 = 75,000 + 225,000 − 90,000 = 210,000円。商品評価損益 = 貸方1,800 − 借方1,650 = 貸方150円。',
          detail: 'P/Lへの利益影響：洗替法は仕入210,000−評価益150＝209,850。切放法は仕入208,200＋評価損1,650＝209,850。トータル損益は同額！',
        },
      ],
      tacPoint: '前T/Bに前期評価損の振戻しが未処理なら、洗替法ではまず振戻仕訳をして期首を原価(75,000)に戻す。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '洗替法＝「翌期首に評価損を戻して元の取得原価(75,000円)で売上原価を計算し直す」方法。だから商品評価損益の貸方に1,800円が立ち、当期末1,650円と相殺されて貸方残150円(利益)になる！',
      ],
      commonTraps: ['洗替法なのに仕入から208,200円を使ってしまうミス（73,200円のまま計算してしまう）。'],
      guideTopicIds: ['ch4-2'],
      companionIds: ['bk-wb-ch4-2', 'bk-wb-ch4-5'],
    },
  },
  {
    id: 'bk-wb-ch4-4',
    kind: 'workbook',
    chapter: 4,
    chapterTitle: '一般商品売買 3',
    problemNumber: '問題 4-4',
    title: '期末商品の評価(3)・商品有高帳',
    difficulty: '基礎',
    rank: 'A',
    targetMinutes: 12,
    pageRef: '問題集 p.10 / 解答 p.70-72 / 答案 p.10-11',
    promptLead: '下記の【資料】に基づいて、問1（先入先出法の仕訳・後T/B）及び問2（総平均法・移動平均法）に答えなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【資料】取引明細（すべて掛け）',
        tables: [
          {
            unitNote: '日付順',
            headers: ['取引', '摘要', '数量', '単価（原価/売価）'],
            rows: [
              ['①', '期首商品', '100個', '@400円（原価）'],
              ['②', '仕入', '100個', '@800円（原価）'],
              ['③', '売上', '150個', '@1,800円（売価）'],
              ['④', '仕入', '100個', '@1,200円（原価）'],
              ['⑤', '売上', '130個', '@2,000円（売価）'],
              ['⑥', '仕入', '100個', '@1,600円（原価）'],
              ['⑦', '期末実地棚卸高', '110個', '―'],
            ],
          },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '問1 決算整理仕訳（先入先出法・試算表勘定）',
        unitNote: '単位：円',
        rows: [
          { id: 'j1', label: '①', debitAccAnswer: '仕入', debitAmtAnswer: '40000', creditAccAnswer: '繰越商品', creditAmtAnswer: '40000' },
          { id: 'j2', label: '②', debitAccAnswer: '繰越商品', debitAmtAnswer: '184000', creditAccAnswer: '仕入', creditAmtAnswer: '184000' },
          { id: 'j3', label: '③', debitAccAnswer: '棚卸減耗費', debitAmtAnswer: '12000', creditAccAnswer: '繰越商品', creditAmtAnswer: '12000' },
        ],
      },
      {
        kind: 'table',
        title: '問1 決算整理後残高試算表',
        unitNote: '単位：円',
        headers: ['借方科目', '金額', '貸方科目', '金額'],
        rows: [
          { id: 'tb1', cells: [{ value: '繰越商品' }, { isBlank: true, answer: '172000', align: 'right' }, { value: '売上' }, { isBlank: true, answer: '530000', align: 'right' }] },
          { id: 'tb2', cells: [{ value: '仕入' }, { isBlank: true, answer: '216000', align: 'right' }, { value: '' }, { value: '' }] },
          { id: 'tb3', cells: [{ value: '棚卸減耗費' }, { isBlank: true, answer: '12000', align: 'right' }, { value: '' }, { value: '' }] },
        ],
      },
      {
        kind: 'table',
        title: '問2 総平均法・移動平均法（単位：円）',
        unitNote: '単位：円',
        headers: ['方法', '期末商品帳簿棚卸高', '売上原価', '棚卸減耗費'],
        rows: [
          { id: 'm-avg1', cells: [{ value: '(1) 総平均法' }, { isBlank: true, answer: '120000', align: 'right' }, { isBlank: true, answer: '280000', align: 'right' }, { isBlank: true, answer: '10000', align: 'right' }] },
          { id: 'm-avg2', cells: [{ value: '(2) 移動平均法' }, { isBlank: true, answer: '180000', align: 'right' }, { isBlank: true, answer: '220000', align: 'right' }, { isBlank: true, answer: '15000', align: 'right' }] },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '問1 先入先出法', value: '期末帳簿 184,000 ／ 減耗 12,000（先に仕入れた@1,200から減耗！）／ 後繰越 172,000' },
        { label: '問2 (1) 総平均法', value: '単価 @1,000 ／ 期末帳簿 120,000 ／ 売上原価 280,000 ／ 減耗 10,000' },
        { label: '問2 (2) 移動平均法', value: '期末単価 @1,500 ／ 期末帳簿 180,000 ／ 売上原価 220,000 ／ 減耗 15,000' },
      ],
      steps: [
        {
          title: '先入先出法で単価が2層あるときの棚卸減耗費（超頻出ひっかけ！）',
          formula: '期末帳簿120個の内訳：④@1,200×20個 ＋ ⑥@1,600×100個 ＝ 184,000円。減耗10個は「古い層(@1,200)」から無くなったとみなす ⇒ @1,200×10個 ＝ 12,000円！',
          detail: '移動平均法は仕入のつど単価更新：①②後 @600(200個)→③後 残50個(@600)＋④100個(@1,200)＝@1,000(150個)→⑤後 残20個(@1,000)＋⑥100個(@1,600)＝@1,500(120個)。',
        },
      ],
      tacPoint: '先入先出法で期末在庫に異なる単価が残るとき、棚卸減耗は「先に仕入れた分」から発生したものと考える！',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '2級までは単価が1種類だけだったが、税理士簿記論では「④@1,200×20個と⑥@1,600×100個が残った」状態で10個減耗が出ることがある！先入先出の原則通り「古い方(@1,200)から10個消えた」と処理する。',
      ],
      commonTraps: ['減耗10個を新しい@1,600円や加重平均で計算してしまうミス。'],
      guideTopicIds: ['ch4-1'],
      companionIds: ['bk-ex-ch4-1'],
    },
  },
  {
    id: 'bk-wb-ch4-5',
    kind: 'workbook',
    chapter: 4,
    chapterTitle: '一般商品売買 3',
    problemNumber: '問題 4-5',
    title: '期末商品の評価(4)',
    difficulty: '応用',
    rank: 'A',
    targetMinutes: 6,
    pageRef: '問題集 p.10-11 / 解答 p.73-75 / 答案 p.11',
    promptLead: '下記の【資料】に基づいて、決算整理後残高試算表を示しなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【資料1】決算整理前残高試算表',
        tables: [
          {
            unitNote: '単位：千円',
            headers: ['借方科目', '金額', '貸方科目', '金額'],
            rows: [
              ['繰越商品', '(各自推定)', '売上', '384,250'],
              ['仕入', '247,385', '商品評価損益', '(各自推定)'],
            ],
          },
        ],
      },
      {
        id: 'm2',
        heading: '【資料2】前期末・当期末の商品データ',
        tables: [
          {
            title: '(1) 前期末の商品',
            headers: ['商品', '帳簿数量', '実地数量', '帳簿原価', '正味売却価額'],
            rows: [
              ['A商品', '1,200個', '1,150個', '@900円', '@1,520円'],
              ['B商品', '4,000個', '4,000個', '@1,255円', '@1,235円'],
              ['C商品', '2,450個', '2,450個', '@2,600円', '@2,945円'],
            ],
          },
          {
            title: '(2) 当期末の商品',
            headers: ['商品', '帳簿数量', '実地数量', '帳簿原価', '正味売却価額'],
            rows: [
              ['A商品', '2,200個', '2,120個', '@900円', '@1,615円'],
              ['B商品', '3,640個', '3,440個', '@1,250円', '@1,330円'],
              ['C商品', '3,500個', '3,400個', '@2,680円', '@2,565円'],
            ],
          },
        ],
        items: [
          { id: 'm2-n1', text: '(注) 帳簿数量と実地数量との差異を調べたところ、決算直前に返品処理したB商品200個（売価@1,400円）が、期末現在でまだ倉庫に到着していなかった。' },
          { id: 'm2-n2', text: '(3) 当社は収益性の低下に基づく評価損の計上を行っている（正味売却価額は表のとおり。洗替法を採用）。' },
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
          { id: 'tb1', cells: [{ value: '繰越商品' }, { isBlank: true, answer: '15179', align: 'right' }, { value: '売上' }, { value: '384,250', align: 'right' }] },
          { id: 'tb2', cells: [{ value: '仕入' }, { isBlank: true, answer: '243900', align: 'right' }, { value: '' }, { value: '' }] },
          { id: 'tb3', cells: [{ value: '商品評価損益' }, { isBlank: true, answer: '311', align: 'right' }, { value: '' }, { value: '' }] },
          { id: 'tb4', cells: [{ value: '棚卸減耗費' }, { isBlank: true, answer: '340', align: 'right' }, { value: '' }, { value: '' }] },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '繰越商品（後T/B）', value: '15,179千円' },
        { label: '仕入（売上原価）', value: '243,900千円' },
        { label: '商品評価損益', value: '311千円（当期391 − 期首振戻80）' },
        { label: '棚卸減耗費', value: '340千円' },
      ],
      steps: [
        {
          title: '1. 前T/B商品評価損益（洗替法のため貸方80千円＝期首振戻）と期首繰越商品',
          formula: '前期末B評価損 = (@1,255−@1,235)×4,000 = 80千円。前T/B繰越 = A(1,035)+B(4,940)+C(6,370) = 12,345千円？注意：期首に洗替法で80戻しているので前T/B繰越は 12,345+80 = 12,425千円！',
          detail: '前T/Bにすでに「商品評価損益（貸方）80」が立っている＝期首振戻済みで繰越商品も原価12,425千円に戻っている！',
        },
        {
          title: '2. B商品200個の未着＝実地に加算→B商品の減耗はゼロ！',
          formula: 'B実地 = 3,440 + 未着200 = 3,640個（帳簿と同数）。A減耗 = @900×80 = 72千円、C減耗 = @2,680×100 = 268千円 → 計 340千円。',
          detail: '当期末帳簿棚卸高 = A(1,980)+B(4,550)+C(9,380) = 15,910千円 → 売上原価 = 12,425 + 247,385 − 15,910 = 243,900千円。',
        },
        {
          title: '3. 当期末商品評価損と後T/B残高',
          formula: 'C評価損 = (@2,680−@2,565)×3,400 = 391千円 → 後T/B商品評価損益 = 借方391 − 貸方80 = 311千円。後T/B繰越 = 15,910 − 340 − 391 = 15,179千円。',
          detail: 'A・Bは正味売却価額＞帳簿原価なので評価損なし。',
        },
      ],
      tacPoint: '洗替法で前T/Bに「商品評価損益」があるときは期首振戻処理済み。また、決算時すでに返品処理済で倉庫未着の商品は「実地棚卸数量」に加算する！',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '【重要トラップ】前T/Bの貸方に「商品評価損益(推定)」がある時点で「洗替法＋期首振戻済」と確定する！だから前期末Aの実地は1,150個を使い、Bは原価1,255円（4,940+80=5,020千円）を使う！',
        '返品処理された商品は会計上すでに自社所有に戻っているので、物理的に倉庫に未着でも実地棚卸200個を足してあげないと二重で減耗扱いになってしまう！',
      ],
      commonTraps: ['B商品200個を減耗扱い(250千円)してしまうミス。', '前T/B貸方「商品評価損益80千円」を当期評価損391千円から引き忘れるミス。'],
      guideTopicIds: ['ch4-2'],
      companionIds: ['bk-wb-ch4-3', 'bk-wb-ch4-6'],
    },
  },
  {
    id: 'bk-wb-ch4-6',
    kind: 'workbook',
    chapter: 4,
    chapterTitle: '一般商品売買 3',
    problemNumber: '問題 4-6',
    title: '期末商品の評価(5)・他勘定振替',
    difficulty: '応用',
    rank: 'A',
    targetMinutes: 6,
    pageRef: '問題集 p.11 / 解答 p.76-78 / 答案 p.11-12',
    promptLead: '下記の【資料】に基づいて、(1)決算整理後残高試算表及び(2)損益計算書（一部）を示しなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【資料1】決算整理前残高試算表',
        tables: [
          {
            unitNote: '単位：千円',
            headers: ['借方科目', '金額', '貸方科目', '金額'],
            rows: [
              ['繰越商品', '17,640', '売上', '316,160'],
              ['仕入', '236,360', '', ''],
            ],
          },
        ],
      },
      {
        id: 'm2',
        heading: '【資料2】未処理・棚卸差異事項',
        items: [
          { id: 'm2-1', text: '(1) 得意先が期末日直前に返品した商品 3,200千円（原価 2,400千円）が未着であったため、当社では未記帳であることが判明した。' },
          { id: 'm2-2', text: '(2) 期末帳簿棚卸高 18,200千円 ／ 期末実地棚卸高 15,480千円' },
          { id: 'm2-3', text: '差異調査：うち 1,320千円は期中に見本品として得意先に送付したものが未記帳。残りの差額は棚卸減耗であり、うち 40%は原価性あり。また、返品された商品は汚損品であり、正味売却価額 1,000千円で評価し、商品評価損は原価処理する。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'table',
        title: '(1) 決算整理後残高試算表',
        unitNote: '単位：千円',
        headers: ['借方科目', '金額', '貸方科目', '金額'],
        rows: [
          { id: 'tb1', cells: [{ value: '繰越商品' }, { isBlank: true, answer: '16480', align: 'right' }, { value: '売上' }, { isBlank: true, answer: '312960', align: 'right' }] },
          { id: 'tb2', cells: [{ value: '仕入' }, { isBlank: true, answer: '235360', align: 'right' }, { value: '' }, { value: '' }] },
          { id: 'tb3', cells: [{ value: '見本品費' }, { isBlank: true, answer: '1320', align: 'right' }, { value: '' }, { value: '' }] },
          { id: 'tb4', cells: [{ value: '棚卸減耗費' }, { isBlank: true, answer: '840', align: 'right' }, { value: '' }, { value: '' }] },
        ],
      },
      {
        kind: 'table',
        title: '(2) 損益計算書（一部）',
        unitNote: '単位：千円',
        headers: ['項目', '金額(内訳)', '金額(合計)'],
        rows: [
          { id: 'pl1', cells: [{ value: 'Ⅰ 売上高' }, { value: '' }, { isBlank: true, answer: '312960', align: 'right' }] },
          { id: 'pl2', cells: [{ value: 'Ⅱ 売上原価：期首商品棚卸高' }, { isBlank: true, answer: '17640', align: 'right' }, { value: '' }] },
          { id: 'pl3', cells: [{ value: '　当期商品仕入高' }, { isBlank: true, answer: '236360', align: 'right' }, { value: '' }] },
          { id: 'pl4', cells: [{ value: '　合計' }, { isBlank: true, answer: '254000', align: 'right' }, { value: '' }] },
          { id: 'pl5', cells: [{ value: '　見本品費振替高（控除）' }, { isBlank: true, answer: '1320', align: 'right' }, { value: '' }] },
          { id: 'pl6', cells: [{ value: '　期末商品棚卸高（控除）' }, { isBlank: true, answer: '19280', align: 'right' }, { value: '' }] },
          { id: 'pl7', cells: [{ value: '　差引' }, { isBlank: true, answer: '233400', align: 'right' }, { value: '' }] },
          { id: 'pl8', cells: [{ value: '　商品評価損（原価処理）' }, { isBlank: true, answer: '1400', align: 'right' }, { value: '' }] },
          { id: 'pl9', cells: [{ value: '　棚卸減耗費（原価性40%）' }, { isBlank: true, answer: '560', align: 'right' }, { isBlank: true, answer: '235360', align: 'right' }] },
          { id: 'pl10', cells: [{ value: '売上総利益' }, { value: '' }, { isBlank: true, answer: '77600', align: 'right' }] },
          { id: 'pl11', cells: [{ value: 'Ⅲ 販管費：見本品費' }, { isBlank: true, answer: '1320', align: 'right' }, { value: '' }] },
          { id: 'pl12', cells: [{ value: 'Ⅴ 営業外費用：棚卸減耗費' }, { isBlank: true, answer: '840', align: 'right' }, { value: '' }] },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '修正後帳簿棚卸高／実地棚卸高', value: '帳簿 19,280千円 ／ 実地 17,880千円' },
        { label: '棚卸減耗費（計1,400）', value: '原価性あり 560（仕入へ） ／ なし 840（営業外費用へ）' },
        { label: '商品評価損（汚損品）', value: '2,400 − 1,000 = 1,400千円（原価処理のため仕入へ）' },
        { label: '後T/B 繰越商品／仕入', value: '繰越商品 16,480千円 ／ 仕入 235,360千円' },
      ],
      steps: [
        {
          title: '1. 帳簿・実地それぞれの修正からスタート',
          formula: '修正帳簿 = 18,200 + 返品2,400 − 見本品1,320 = 19,280千円 ／ 修正実地 = 15,480 + 返品2,400 = 17,880千円',
          detail: '見本品は「手許に無いのに帳簿に残っていた」ため帳簿を減らす。返品は「手許に届いていないが自社在庫に戻った」ため帳簿も実地も両方増やす！',
        },
        {
          title: '2. 原価処理した評価損・減耗費は後T/Bで「仕入」に含まれる',
          formula: '仕入 = (17,640 + 236,360 − 1,320 − 19,280) + 減耗原価性560 + 評価損1,400 = 235,360千円',
          detail: '原価処理は仕訳で（借）仕入 / （貸）繰越商品 と処理するため、後T/Bの「棚卸減耗費」には営業外費用の840千円だけが残る。',
        },
      ],
      tacPoint: '未記帳事項の「売上返品」と「見本品費」が、帳簿数量・実地数量・T/Bのどこに影響するかを切り分ける。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '【神整理術】棚卸差異が出たらまず「修正後帳簿＝元の帳簿18,200＋未記帳返品2,400−未記帳見本品1,320」「修正後実地＝元の実地15,480＋未着返品2,400」を作って差額1,400千円を出すと一発で迷わなくなる！',
        '原価性ありの減耗(560)や原価処理の評価損(1,400)は、後T/Bでは独立科目に出ず「仕入」に合算され、損益計算書(P/L)では独立行で内訳表示される点に注意！',
      ],
      commonTraps: ['原価処理なのに後T/Bに「商品評価損」や「棚卸減耗費1,400」を書いてしまうミス。'],
      guideTopicIds: ['ch4-3', 'ch2-4'],
      companionIds: ['bk-ex-ch4-3', 'bk-wb-ch4-7'],
    },
  },
  {
    id: 'bk-wb-ch4-7',
    kind: 'workbook',
    chapter: 4,
    chapterTitle: '一般商品売買 3',
    problemNumber: '問題 4-7',
    title: '期末商品の評価(6)',
    difficulty: '応用',
    rank: 'A',
    targetMinutes: 6,
    pageRef: '問題集 p.11-12 / 解答 p.79-80 / 答案 p.12-13',
    promptLead: '下記の【資料】に基づいて、問1（決算整理仕訳）、問2（後T/B）、問3（翌期首振戻）に答えなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【資料】(1) 前T/B と (2) 期末商品データ',
        items: [
          { id: 'm1-1', text: '前T/B（単位：円）：繰越商品 100,000 ／ 仕入 300,000 ／ 売上 530,000' },
          { id: 'm1-2', text: '① 帳簿棚卸高：120個 @1,000円（原価） ／ ② 実地棚卸高：110個 @980円（正味売却価額）' },
          { id: 'm1-3', text: '③ 実地棚卸高のうち5個は品質低下品（正味売却価額@280円）。' },
          { id: 'm1-4', text: '④ 品質低下品(5個)は切放法、残り(105個)は洗替法。前期末の収益性低下はなかった。' },
          { id: 'm1-5', text: '⑤ 棚卸減耗費のうち20%と収益性の低下に基づく評価損については原価処理を行う（80%の減耗は独立科目「棚卸減耗費」）。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '問1 決算整理仕訳',
        unitNote: '単位：円',
        rows: [
          { id: 'j1', label: '①', debitAccAnswer: '仕入', debitAmtAnswer: '100000', creditAccAnswer: '繰越商品', creditAmtAnswer: '100000' },
          { id: 'j2', label: '②', debitAccAnswer: '繰越商品', debitAmtAnswer: '120000', creditAccAnswer: '仕入', creditAmtAnswer: '120000' },
          { id: 'j3', label: '③減耗・評価', debitAccAnswer: '仕入/棚卸減耗費', debitAmtAnswer: '7700/8000', creditAccAnswer: '繰越商品', creditAmtAnswer: '15700', rowHint: '借方：仕入 7,700・棚卸減耗費 8,000 ／ 貸方：繰越商品 15,700' },
        ],
      },
      {
        kind: 'table',
        title: '問2 決算整理後残高試算表',
        unitNote: '単位：円',
        headers: ['借方科目', '金額', '貸方科目', '金額'],
        rows: [
          { id: 'tb1', cells: [{ value: '繰越商品' }, { isBlank: true, answer: '104300', align: 'right' }, { value: '売上' }, { value: '530,000', align: 'right' }] },
          { id: 'tb2', cells: [{ value: '仕入' }, { isBlank: true, answer: '287700', align: 'right' }, { value: '' }, { value: '' }] },
          { id: 'tb3', cells: [{ value: '棚卸減耗費' }, { isBlank: true, answer: '8000', align: 'right' }, { value: '' }, { value: '' }] },
        ],
      },
      {
        kind: 'journal',
        title: '問3 翌期首における振戻処理',
        unitNote: '単位：円',
        rows: [
          { id: 'j4', label: '翌期首', debitAccAnswer: '繰越商品', debitAmtAnswer: '2100', creditAccAnswer: '仕入', creditAmtAnswer: '2100' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '原価処理額（仕入へ）', value: '7,700円（減耗20% 2,000 ＋ 評価損全額 5,700）' },
        { label: '営業外等の棚卸減耗費（80%）', value: '8,000円' },
        { label: '問3 翌期首振戻', value: '繰越商品 2,100 ／ 仕入 2,100（原価処理したので相手は「仕入」！）' },
      ],
      steps: [
        {
          title: '問題4-2との違いに注目！',
          formula: '原価処理する評価損 5,700 ＋ 原価性ある減耗 2,000 ＝ 7,700円を（借）仕入 として処理する。',
          detail: '当期に（借）仕入 / （貸）繰越商品 で評価損処理した場合、翌期首の洗替法振戻しもその逆仕訳（借）繰越商品 2,100 / （貸）仕入 2,100 になる！',
        },
      ],
      tacPoint: '問題4-2と同じ数値を使いながら「原価処理」に変わったときの勘定科目（商品評価損益→仕入）の変換を確認。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '問3が最大の落とし穴！「評価損を当期は『仕入』で処理したなら、翌期首の洗替振戻も相手科目は『仕入』になる」。いつもと同じ感覚で「商品評価損益」と書かないよう注意！',
      ],
      commonTraps: ['問3の貸方を「商品評価損益 2,100」と書いてしまうミス（当期原価処理なので「仕入」）。'],
      guideTopicIds: ['ch4-3'],
      companionIds: ['bk-ex-ch4-3', 'bk-wb-ch4-2'],
    },
  },
];

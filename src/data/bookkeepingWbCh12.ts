import { BookkeepingCalcDetail } from './bookkeepingProfitLossTypes';

export const BOOKKEEPING_WB_CH12: BookkeepingCalcDetail[] = [
  {
    id: 'bk-wb-ch12-1',
    kind: 'workbook',
    chapter: 12,
    chapterTitle: '税効果会計',
    problemNumber: '問題 12-1',
    title: '税務調整',
    difficulty: '基礎',
    rank: 'B',
    targetMinutes: 2,
    pageRef: '問題集 p.38 / 解答 p.158-159 / 答案 p.43',
    promptLead: '下記の【資料】に基づいて、当期の法人税等の金額を算定しなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【資料】',
        items: [
          { id: 'm1-1', text: '(1) 会計上の収益は 15,000千円、費用は 13,500千円である。' },
          { id: 'm1-2', text: '(2) 税務上、商品評価損 750千円について損金不算入とされる。' },
          { id: 'm1-3', text: '(3) 税務上、貸倒引当金繰入限度超過額 390千円について損金不算入とされる。' },
          { id: 'm1-4', text: '(4) 税務上、前期に損金に算入されなかった貸倒引当金繰入限度超過額 270千円については、全額認容処理を行った。' },
          { id: 'm1-5', text: '(5) 上記の他に、受取配当金等の益金不算入額が 360千円ある。 (6) 税率は 30% とする。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'kv_list',
        title: '解答欄',
        items: [{ id: 'tax', prompt: '法人税等の金額', suffix: '千円', answer: '603' }],
      },
    ],
    solution: {
      summaryAnswers: [{ label: '法人税等', value: '603千円（課税所得 2,010千円 × 30%）' }],
      steps: [
        {
          title: '会計上の利益 → 税務上の所得金額の算定',
          formula: '会計利益 1,500 ＋ 加算(評価損 750 ＋ 貸引超過 390) − 減算(前期貸引認容 270 ＋ 受配益金不算入 360) ＝ 所得金額 2,010千円 → × 30% ＝ 603千円',
          detail: '損金不算入(当期の否認)＝利益に加算！損金算入(前期否認の認容)＆益金不算入＝利益から減算！',
        },
      ],
      tacPoint: '「損金不算入＝加算」「益金不算入・前期否認の認容＝減算」の4パターンを理屈で押さえる。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        'なぜ損金不算入を足すの？ → 会計上すでに費用(−750)を引いた後の利益が1,500。税務は「750を費用として認めない」ので、引いた分を+750で戻すから加算になる！',
      ],
      commonTraps: ['前期貸引認容270や益金不算入360を足してしまう符号ミス。'],
      guideTopicIds: ['ch12-1'],
      companionIds: ['bk-wb-ch12-2'],
    },
  },
  {
    id: 'bk-wb-ch12-2',
    kind: 'workbook',
    chapter: 12,
    chapterTitle: '税効果会計',
    problemNumber: '問題 12-2',
    title: '税効果会計(1)',
    difficulty: '基礎',
    rank: 'A',
    targetMinutes: 2,
    pageRef: '問題集 p.38 / 解答 p.159-160 / 答案 p.43',
    promptLead: '下記の【資料】に基づいて、問1（前T/B一部）及び問2（後T/B一部）を作成しなさい（法定実効税率 30%）。',
    materials: [
      {
        id: 'm1',
        heading: '【資料】将来減算一時差異（単位：千円）',
        tables: [
          {
            headers: ['一時差異項目', '前期末', '当期末'],
            rows: [
              ['貸倒引当金繰入限度超過額', '6,400', '12,000'],
              ['賞与引当金繰入限度超過額', '12,000', '10,800'],
              ['商品評価損否認額', '10,000', '8,000'],
              ['未払事業税否認額', '16,000', '18,000'],
            ],
          },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'table',
        title: '問1 決算整理前残高試算表（一部）',
        unitNote: '単位：千円',
        headers: ['借方科目', '金額'],
        rows: [{ id: 'q1', cells: [{ value: '繰延税金資産' }, { isBlank: true, answer: '13320', align: 'right' }] }],
      },
      {
        kind: 'table',
        title: '問2 決算整理後残高試算表（一部）',
        unitNote: '単位：千円',
        headers: ['借方科目', '金額', '貸方科目', '金額'],
        rows: [{ id: 'q2', cells: [{ value: '繰延税金資産' }, { isBlank: true, answer: '14640', align: 'right' }, { value: '法人税等調整額' }, { isBlank: true, answer: '1320', align: 'right' }] }],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '問1 前T/B 繰延税金資産', value: '13,320千円（44,400 × 30%）' },
        { label: '問2 後T/B 繰延税金資産／法人税等調整額(貸方)', value: '14,640千円 ／ 1,320千円' },
      ],
      steps: [
        {
          title: '前期末と当期末の繰延税金資産の差額＝法人税等調整額',
          formula: '前期末 = (6,400+12,000+10,000+16,000)×30% = 13,320 ／ 当期末 = (12,000+10,800+8,000+18,000)×30% = 14,640 → 増加 1,320千円（借:繰延税金資産 / 貸:法人税等調整額）',
          detail: '一時差異ごとに別仕訳を切っても、合計差額で切っても後T/Bは同じ！',
        },
      ],
      tacPoint: '「前期末繰延税金資産」と「当期末繰延税金資産」の差額が法人税等調整額になる（その他有価証券等がない場合）。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '2級で税効果会計が苦手だった人はこのやり方でOK！①前期末の将来減算一時差異合計×税率＝前T/B繰延税金資産、②当期末の合計×税率＝後T/B繰延税金資産、③増えたら貸方に「法人税等調整額」（税金のマイナス）、減ったら借方！',
      ],
      commonTraps: ['法人税等調整額の借方・貸方を逆にしてしまうミス。繰延税金資産(資産)が増えたら借方なので調整額は貸方！'],
      guideTopicIds: ['ch12-2'],
      companionIds: ['bk-ex-ch12-5', 'bk-wb-ch12-3'],
    },
  },
  {
    id: 'bk-wb-ch12-3',
    kind: 'workbook',
    chapter: 12,
    chapterTitle: '税効果会計',
    problemNumber: '問題 12-3',
    title: '税効果会計(2)',
    difficulty: '基礎',
    rank: 'A',
    targetMinutes: 8,
    pageRef: '問題集 p.39 / 解答 p.161-164 / 答案 p.43-44',
    promptLead: '下記の【資料】に基づいて、問1（税効果会計の決算整理仕訳）及び問2（決算整理後残高試算表）を示しなさい（法定実効税率 30%）。',
    materials: [
      {
        id: 'm1',
        heading: '【資料1】決算整理前残高試算表（単位：千円）',
        tables: [
          {
            headers: ['借方科目', '金額', '貸方科目', '金額'],
            rows: [
              ['売掛金', '120,000', '貸倒引当金', '2,160'],
              ['繰越商品', '27,000', '減価償却累計額', '1,800,000'],
              ['建物', '3,000,000', '', ''],
              ['繰延税金資産', '70,980', '', ''],
              ['仕入', '1,500,000', '', ''],
            ],
          },
        ],
      },
      {
        id: 'm2',
        heading: '【資料2】決算整理事項等',
        items: [
          { id: 'm2-1', text: '1 期末帳簿棚卸高 36,000千円、正味売却価額 30,000千円（商品評価損は原価処理・税務上否認）。' },
          { id: 'm2-2', text: '2 一般債権 120,000千円に対し 2%の貸倒引当金を設定（税務上の繰入限度額 2,000千円）。' },
          { id: 'm2-3', text: '3 賞与引当金 60,000千円を計上（税務上全額否認）。' },
          { id: 'm2-4', text: '4 建物減価償却費 60,000千円（税務上の限度額 54,000千円、期首超過累計 1,620,000千円との比較）。' },
          { id: 'm2-5', text: '5 前期末の繰延税金資産 70,980千円内訳：商品評価損 1,200 ／ 貸引超過 180 ／ 賞与引当金 15,600 ／ 償却超過累計 54,000。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '問1 税効果会計の決算整理仕訳（4項目）',
        unitNote: '単位：千円',
        rows: [
          { id: 'j1', label: '1.商品評価損', debitAccAnswer: '繰延税金資産', debitAmtAnswer: '600', creditAccAnswer: '法人税等調整額', creditAmtAnswer: '600' },
          { id: 'j2', label: '2.貸倒引当金', debitAccAnswer: '法人税等調整額', debitAmtAnswer: '60', creditAccAnswer: '繰延税金資産', creditAmtAnswer: '60' },
          { id: 'j3', label: '3.賞与引当金', debitAccAnswer: '繰延税金資産', debitAmtAnswer: '2400', creditAccAnswer: '法人税等調整額', creditAmtAnswer: '2400' },
          { id: 'j4', label: '4.減価償却費', debitAccAnswer: '繰延税金資産', debitAmtAnswer: '1800', creditAccAnswer: '法人税等調整額', creditAmtAnswer: '1800' },
        ],
      },
      {
        kind: 'table',
        title: '問2 決算整理後残高試算表',
        unitNote: '単位：千円',
        headers: ['借方科目', '金額', '貸方科目', '金額'],
        rows: [
          { id: 'tb1', cells: [{ value: '売掛金' }, { value: '120,000', align: 'right' }, { value: '貸倒引当金' }, { isBlank: true, answer: '2400', align: 'right' }] },
          { id: 'tb2', cells: [{ value: '繰越商品' }, { isBlank: true, answer: '30000', align: 'right' }, { value: '賞与引当金' }, { isBlank: true, answer: '60000', align: 'right' }] },
          { id: 'tb3', cells: [{ value: '建物' }, { value: '3,000,000', align: 'right' }, { value: '減価償却累計額' }, { isBlank: true, answer: '1860000', align: 'right' }] },
          { id: 'tb4', cells: [{ value: '繰延税金資産' }, { isBlank: true, answer: '75720', align: 'right' }, { value: '法人税等調整額' }, { isBlank: true, answer: '4740', align: 'right' }] },
          { id: 'tb5', cells: [{ value: '仕入' }, { isBlank: true, answer: '1497000', align: 'right' }, { value: '' }, { value: '' }] },
          { id: 'tb6', cells: [{ value: '貸倒引当金繰入' }, { isBlank: true, answer: '240', align: 'right' }, { value: '' }, { value: '' }] },
          { id: 'tb7', cells: [{ value: '賞与引当金繰入' }, { isBlank: true, answer: '60000', align: 'right' }, { value: '' }, { value: '' }] },
          { id: 'tb8', cells: [{ value: '減価償却費' }, { isBlank: true, answer: '60000', align: 'right' }, { value: '' }, { value: '' }] },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '問1 各項目税効果（当期−前期）', value: '商品+600 / 貸引△60 / 賞与+2,400 / 償却+1,800 → 計 +4,740千円' },
        { label: '問2 後T/B 繰延税金資産／仕入', value: '75,720千円 ／ 1,497,000千円（原価処理のため評価損6,000込み）' },
      ],
      steps: [
        {
          title: '「繰入超過額」は『残高ベース（貸引2,400−限度2,000＝400）』で一時差異をとる！',
          formula: '1. 商品：6,000×30% = 1,800 − 1,200 = +600。2. 貸引：(2,400−2,000)×30% = 120 − 180 = △60。3. 賞与：60,000×30% = 18,000 − 15,600 = +2,400。4. 償却：(60,000−54,000)×30% = +1,800。',
          detail: '貸倒引当金や減価償却費は「全額否認」ではなく「限度額との差額（超過額）」だけに税効果を適用する点に注意！',
        },
      ],
      tacPoint: '貸倒引当金（設定残高 vs 繰入限度額）と減価償却費（累計額・当期償却 vs 限度額）は超過部分のみが一時差異！',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '最大のミスポイントは「貸倒引当金2,400円」と「貸倒引当金繰入240円」の区別！税効果は必ず【B/S残高2,400 − 税務限度2,000 ＝ 400千円】を使う（差額補充の繰入額240円と限度2,000を比べない！）。',
        '建物減価償却も「期末累計額1,860,000 − 限度累計(1,620,000+54,000＝1,674,000) ＝ 186,000 × 30% ＝ 55,800」と「当期超過6,000×30%＝1,800」がピッタリ一致する！',
      ],
      commonTraps: ['貸倒引当金繰入240円と限度2,000円を比較して一時差異ゼロと勘違いしてしまうミス。'],
      guideTopicIds: ['ch12-2'],
      companionIds: ['bk-ex-ch12-1', 'bk-ex-ch12-2', 'bk-ex-ch12-3', 'bk-ex-ch12-4', 'bk-wb-ch12-4'],
    },
  },
  {
    id: 'bk-wb-ch12-4',
    kind: 'workbook',
    chapter: 12,
    chapterTitle: '税効果会計',
    problemNumber: '問題 12-4',
    title: '税効果会計(3)',
    difficulty: '応用',
    rank: 'A',
    targetMinutes: 10,
    pageRef: '問題集 p.40 / 解答 p.165-167 / 答案 p.44',
    promptLead: '下記の【資料】に基づいて、決算整理後残高試算表を作成しなさい（当期 X8/4/1〜X9/3/31、法定実効税率 40%）。',
    materials: [
      {
        id: 'm1',
        heading: '【資料1】決算整理前残高試算表（単位：千円）',
        tables: [
          {
            headers: ['借方科目', '金額', '貸方科目', '金額'],
            rows: [
              ['電子記録債権', '190,000', '貸倒引当金', '6,500'],
              ['売掛金', '232,500', '賞与引当金', '28,500'],
              ['繰延税金資産', '(各自推定)', '', ''],
              ['仮払法人税等', '52,500', '', ''],
              ['営業費', '589,000', '', ''],
            ],
          },
        ],
      },
      {
        id: 'm2',
        heading: '【資料2】決算整理事項（すべて税率40%）',
        items: [
          { id: 'm2-1', text: '1(1) X社破産により売掛金 6,750千円・電子記録債権 3,250千円を破産更生債権等に振り替え、100%貸引設定（税務限度 50%）。' },
          { id: 'm2-2', text: '1(2) X社以外の一般債権に対し 2%の貸引設定（差額補充法。税務上の繰入限度額 7,425千円）。' },
          { id: 'm2-3', text: '2 賞与対象期間6〜11月・12〜5月、支給日12/10・6/10。X9/6/10支給見込総額 40,500千円（うち12〜3月＝4か月分を引当計上）。期中支給賞与 68,750千円は全額営業費処理されている。前期末繰延税金資産は賞与引当金分のみ。' },
          { id: 'm2-4', text: '3 「法人税等＋法人税等調整額」が税引前当期純利益の 40%となるように法人税等を逆算計上。上記1・2を含む費用総額 4,625,000千円、収益総額 5,000,000千円。' },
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
          { id: 'tb1', cells: [{ value: '電子記録債権' }, { isBlank: true, answer: '186750', align: 'right' }, { value: '未払法人税等' }, { isBlank: true, answer: '99230', align: 'right' }] },
          { id: 'tb2', cells: [{ value: '売掛金' }, { isBlank: true, answer: '225750', align: 'right' }, { value: '貸倒引当金' }, { isBlank: true, answer: '18250', align: 'right' }] },
          { id: 'tb3', cells: [{ value: '繰延税金資産' }, { isBlank: true, answer: '13130', align: 'right' }, { value: '賞与引当金' }, { isBlank: true, answer: '27000', align: 'right' }] },
          { id: 'tb4', cells: [{ value: '破産更生債権等' }, { isBlank: true, answer: '10000', align: 'right' }, { value: '法人税等調整額' }, { isBlank: true, answer: '1730', align: 'right' }] },
          { id: 'tb5', cells: [{ value: '貸倒引当金繰入額' }, { isBlank: true, answer: '11750', align: 'right' }, { value: '' }, { value: '' }] },
          { id: 'tb6', cells: [{ value: '賞与引当金繰入額' }, { isBlank: true, answer: '27000', align: 'right' }, { value: '' }, { value: '' }] },
          { id: 'tb7', cells: [{ value: '営業費' }, { isBlank: true, answer: '560500', align: 'right' }, { value: '' }, { value: '' }] },
          { id: 'tb8', cells: [{ value: '法人税等' }, { isBlank: true, answer: '151730', align: 'right' }, { value: '' }, { value: '' }] },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '繰延税金資産（後T/B）', value: '13,130千円（一般330 + 破産2,000 + 賞与10,800）' },
        { label: '法人税等調整額（貸方）', value: '1,730千円（13,130 − 前期賞与11,400）' },
        { label: '法人税等 ／ 未払法人税等', value: '151,730千円 ／ 99,230千円（151,730 − 仮払52,500）' },
      ],
      steps: [
        {
          title: '1. 一般債権の貸引と税効果（差額補充1,750ではなく設定額8,250と限度7,425を比較！）',
          formula: '一般債権 = 186,750+225,750 = 412,500 × 2% = 8,250（繰入 8,250−6,500 = 1,750）。限度超過 = 8,250 − 7,425 = 825 × 40% = 330千円。破産 = 10,000 − 5,000 = 5,000 × 40% = 2,000千円。',
          detail: 'ここが最重要！一般貸引繰入1,750＜限度7,425だから超過ゼロと思うのは誤り。税効果はB/S設定残高8,250と限度7,425を比べる！',
        },
        {
          title: '2. 賞与引当金の期中支給分修正＆当期設定',
          formula: '前T/B賞与28,500が取崩未処理なので（借）賞与引当金 28,500 / （貸）営業費 28,500 → 営業費 560,500。新賞与 = 40,500 × 4/6 = 27,000 × 40% = 10,800（前期11,400 → 調整額+600借方）。',
          detail: '前期末繰延税金資産＝28,500×40%＝11,400。当期末＝330+2,000+10,800＝13,130。差額1,730（貸方）。',
        },
        {
          title: '3. 税引前利益の40%から法人税等を逆算！',
          formula: '税引前利益 = 5,000,000 − 4,625,000 = 375,000 × 40% = 150,000（法人税等＋法人税等調整額）。法人税等調整額が貸方(マイナス)1,730なので、法人税等 = 150,000 + 1,730 = 151,730千円！',
          detail: '「法人税等(借方) ＋ 法人税等調整額(借方+/貸方−) ＝ 150,000」という方程式を立てれば符号ミスしない！',
        },
      ],
      tacPoint: '「繰入額1,750」ではなく「設定額8,250」と税務限度7,425を比較する点、及び「税引前利益×40%＝法人税等＋調整額」の逆算式を押さえる。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '【本試験実戦テクニック】法人税等の逆算式：税効果のあと「法人税等 − 調整額(貸方) ＝ 150,000」なので、法人税等＝150,000＋1,730＝151,730！調整額が貸方なら法人税等は150,000より大きくなるのが検算ポイント！',
        '前T/Bに賞与引当金28,500がそのまま残っている＝期中に賞与を払ったとき全額「営業費」に突っ込んで取り崩しをサボっているサイン！必ず28,500を営業費から抜く！',
      ],
      commonTraps: ['一般貸引の限度超過をゼロにしてしまうミス。', '法人税等を150,000−1,730＝148,270にしてしまう逆算符号ミス。'],
      guideTopicIds: ['ch12-2', 'ch12-3'],
      companionIds: ['bk-ex-ch12-5', 'bk-wb-ch12-3'],
    },
  },
];

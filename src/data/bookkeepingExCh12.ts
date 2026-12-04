import { BookkeepingCalcDetail } from './bookkeepingProfitLossTypes';

export const BOOKKEEPING_EX_CH12: BookkeepingCalcDetail[] = [
  {
    id: 'bk-ex-ch12-1',
    kind: 'example',
    chapter: 12,
    chapterTitle: '税効果会計',
    problemNumber: '例題 12-1',
    title: '税効果会計―棚卸資産（商品評価損）',
    difficulty: '例題',
    targetMinutes: 3,
    pageRef: '教科書 p.270〜271',
    promptLead: '次の各取引の仕訳を示しなさい。なお、法定実効税率は 30%である。',
    materials: [
      {
        id: 'm1',
        heading: '【取引】',
        items: [
          { id: 'm1-1', text: '(1) X1年度において、税務上、商品評価損 50円が否認され、加算調整が行われた。' },
          { id: 'm1-2', text: '(2) X2年度において、商品の販売にともない、税務上、X1年度に加算調整された商品評価損 50円が認容され、減算調整が行われた。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '仕訳欄',
        rows: [
          { id: 'j1', label: '(1) X1年度(発生)', debitAccAnswer: '繰延税金資産', debitAmtAnswer: '15', creditAccAnswer: '法人税等調整額', creditAmtAnswer: '15' },
          { id: 'j2', label: '(2) X2年度(解消)', debitAccAnswer: '法人税等調整額', debitAmtAnswer: '15', creditAccAnswer: '繰延税金資産', creditAmtAnswer: '15' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '(1) X1／(2) X2', value: 'X1：繰延税金資産 15 / 法調 15 ／ X2：法調 15 / 繰延税金資産 15' },
      ],
      steps: [{ title: '将来減算一時差異 50 × 30% ＝ 15円', detail: 'X1は税金を前払いしたのと同じ状態なので「繰延税金資産」、X2に解消したら逆仕訳で取り崩す。' }],
      tacPoint: '「加算（将来減算）→ 繰延税金資産」「解消 → 逆仕訳」。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '2級でも習った税効果だが「なぜ加算＝将来減算一時差異＝繰延税金資産なのか」をセットで暗記！X1で否認＝今年多く納税＝来年その分減税される＝税金の前払い（資産）！',
      ],
      commonTraps: ['借り方・貸方を逆にしてしまうミス。'],
      guideTopicIds: ['ch12-2'],
      companionIds: ['bk-wb-ch12-1', 'bk-wb-ch12-2'],
    },
  },
  {
    id: 'bk-ex-ch12-2',
    kind: 'example',
    chapter: 12,
    chapterTitle: '税効果会計',
    problemNumber: '例題 12-2',
    title: '税効果会計―貸倒引当金繰入限度超過額',
    difficulty: '例題',
    targetMinutes: 3,
    pageRef: '教科書 p.272',
    promptLead: '次の各取引の仕訳を示しなさい（法定実効税率 30%）。',
    materials: [
      {
        id: 'm1',
        heading: '【取引】',
        items: [
          { id: 'm1-1', text: '(1) X1年度において税務上、貸倒引当金繰入限度超過額 300円（貸倒引当金繰入額 900円、限度額 600円）が否認され、加算調整が行われた。' },
          { id: 'm1-2', text: '(2) X2年度において貸倒引当金の取崩処理にともない、X1年度の超過額 300円が認容され、減算調整が行われた。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '仕訳欄',
        rows: [
          { id: 'j1', label: '(1) X1年度', debitAccAnswer: '繰延税金資産', debitAmtAnswer: '90', creditAccAnswer: '法人税等調整額', creditAmtAnswer: '90' },
          { id: 'j2', label: '(2) X2年度', debitAccAnswer: '法人税等調整額', debitAmtAnswer: '90', creditAccAnswer: '繰延税金資産', creditAmtAnswer: '90' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [{ label: 'X1／X2', value: '300 × 30% ＝ 90円（発生・解消）' }],
      steps: [{ title: '一時差異は「会計上B/S貸引900 − 税務上B/S貸引600 ＝ 300円」', detail: '資産負債法では「期末B/Sの貸倒引当金残高（設定額）と税務上の繰入限度額との差額」が一時差異になる点に注意！' }],
      tacPoint: '貸引の一時差異は「繰入額の差」ではなく「期末残高（設定額）の差」で見る！',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: ['前期から繰り越された貸引がある差額補充法では、必ず「期末設定額 vs 税務限度額」を比較すること（12-5で実践！）。'],
      commonTraps: ['差額補充法の「繰入額」だけを見て一時差異を出してしまうミス。'],
      guideTopicIds: ['ch12-2'],
      companionIds: ['bk-ex-ch12-5', 'bk-wb-ch12-2'],
    },
  },
  {
    id: 'bk-ex-ch12-3',
    kind: 'example',
    chapter: 12,
    chapterTitle: '税効果会計',
    problemNumber: '例題 12-3',
    title: '税効果会計―賞与引当金繰入限度超過額',
    difficulty: '例題',
    targetMinutes: 3,
    pageRef: '教科書 p.273',
    promptLead: '次の各取引の仕訳を示しなさい（法定実効税率 30%）。',
    materials: [
      {
        id: 'm1',
        heading: '【取引】',
        items: [
          { id: 'm1-1', text: '(1) X1年度において税務上、賞与引当金繰入限度超過額 150円（繰入額 150円、限度額ゼロ）が否認され、加算調整が行われた。' },
          { id: 'm1-2', text: '(2) X2年度において賞与の支給・取崩処理にともない、X1年度の超過額 150円が認容され、減算調整が行われた。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '仕訳欄',
        rows: [
          { id: 'j1', label: '(1) X1年度', debitAccAnswer: '繰延税金資産', debitAmtAnswer: '45', creditAccAnswer: '法人税等調整額', creditAmtAnswer: '45' },
          { id: 'j2', label: '(2) X2年度', debitAccAnswer: '法人税等調整額', debitAmtAnswer: '45', creditAccAnswer: '繰延税金資産', creditAmtAnswer: '45' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [{ label: 'X1／X2', value: '150 × 30% ＝ 45円' }],
      steps: [{ title: '税務上は賞与引当金が一切認められない（税務上残高＝0）', detail: 'よって期末賞与引当金の全額 150円がそのまま将来減算一時差異になる！' }],
      tacPoint: '賞与引当金は「期末残高全額 × 実効税率」＝期末繰延税金資産。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: ['税務上の限度額は常にゼロ。よって翌年度になっても新しい賞与引当金が積まれたら「期末残高×税率」と「期首繰延税金資産」の差額を洗替調整すれば一発！'],
      commonTraps: ['洗替時に期首の戻入れを忘れて全額追加計上してしまうミス。'],
      guideTopicIds: ['ch12-2'],
      companionIds: ['bk-ex-ch12-5', 'bk-wb-ch12-2'],
    },
  },
  {
    id: 'bk-ex-ch12-4',
    kind: 'example',
    chapter: 12,
    chapterTitle: '税効果会計',
    problemNumber: '例題 12-4',
    title: '税効果会計―減価償却限度超過額',
    difficulty: '例題',
    targetMinutes: 4,
    pageRef: '教科書 p.274〜275',
    promptLead: '次の各取引の仕訳を示しなさい（法定実効税率 30%）。',
    materials: [
      {
        id: 'm1',
        heading: '【取引】',
        items: [
          { id: 'm1-1', text: '(1) X1年度：税務上、減価償却限度超過額 300円（償却費 900円、限度額 600円）が否認され、加算調整が行われた。' },
          { id: 'm1-2', text: '(2) X2年度：X1年度と同様に減価償却を行っている（当期償却 900円、限度額 600円）。' },
          { id: 'm1-3', text: '(3) X3年度：有形固定資産の売却にともない、X1・X2年度に加算調整された減価償却限度超過額 600円が認容され、減算調整が行われた。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '仕訳欄',
        rows: [
          { id: 'j1', label: '(1) X1年度', debitAccAnswer: '繰延税金資産', debitAmtAnswer: '90', creditAccAnswer: '法人税等調整額', creditAmtAnswer: '90' },
          { id: 'j2', label: '(2) X2年度', debitAccAnswer: '繰延税金資産', debitAmtAnswer: '90', creditAccAnswer: '法人税等調整額', creditAmtAnswer: '90' },
          { id: 'j3', label: '(3) X3年度', debitAccAnswer: '法人税等調整額', debitAmtAnswer: '180', creditAccAnswer: '繰延税金資産', creditAmtAnswer: '180' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [{ label: 'X1／X2／X3', value: '＋90円 ／ ＋90円（累計180） ／ △180円' }],
      steps: [
        {
          title: 'X2末は「累計超過額 600 × 30% ＝ 180」から前期末 90 を引いて ＋90円追加',
          detail: '「X2期末残高 − X1期末残高＝当期調整額」というストック比較が最も安全でミスしない！',
        },
      ],
      tacPoint: '減価償却超過は「累計額の差」で毎期末のあるべき繰延税金資産を出し、前期末と比べる！',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: ['X2年度末はすでに90円が繰延税金資産にあるため、累計600×30%＝180円を仕訳してしまうと270円になってしまう！必ず「あるべき期末残 − 前期末残」で出すこと。'],
      commonTraps: ['X2で180円を丸ごと計上してしまうミス。'],
      guideTopicIds: ['ch12-2'],
      companionIds: ['bk-ex-ch12-5', 'bk-wb-ch12-2'],
    },
  },
  {
    id: 'bk-ex-ch12-5',
    kind: 'example',
    chapter: 12,
    chapterTitle: '税効果会計',
    problemNumber: '例題 12-5',
    title: '将来減算一時差異のまとめ（後T/B作成）',
    difficulty: '例題',
    targetMinutes: 8,
    pageRef: '教科書 p.276〜278',
    promptLead: '次の資料に基づいて、決算整理後残高試算表を作成しなさい（法定実効税率 30%）。',
    materials: [
      {
        id: 'm1',
        heading: '【資料1】決算整理前残高試算表（単位：円）',
        items: [
          { id: 'm1-1', text: '借方：売掛金 90,000 ／ 繰越商品 15,000 ／ 建物 600,000 ／ 繰延税金資産 15,690 ／ 仕入 300,000' },
          { id: 'm1-2', text: '貸方：貸倒引当金 300 ／ 建物減価償却累計額 54,000' },
        ],
      },
      {
        id: 'm2',
        heading: '【資料2】決算整理事項＆前期末繰延税金資産内訳',
        items: [
          { id: 'm2-1', text: '(1) 期末商品棚卸高 18,000円（簿価）、商品評価損 1,600円（税務上否認・税効果適用）。' },
          { id: 'm2-2', text: '(2) 差額補充法による貸倒引当金繰入額 2,400円（設定額 2,700円）。税務上限度額は 900円。' },
          { id: 'm2-3', text: '(3) 賞与引当金繰入額 25,800円（税務上は支払時損金算入）。' },
          { id: 'm2-4', text: '(4) 建物減価償却費 18,000円。税務上限度額 10,000円（当期首の税務上限度額累計は 30,000円）。' },
          { id: 'm2-5', text: '前期末繰延税金資産（計 15,690円）：商品評価損 270 ／ 貸引超過 420 ／ 賞与引当 7,800 ／ 減価償却超過 7,200' },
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
          { id: 'r1', cells: [{ value: '売掛金' }, { isBlank: true, answer: '90000', align: 'right' }, { value: '貸倒引当金' }, { isBlank: true, answer: '2700', align: 'right' }] },
          { id: 'r2', cells: [{ value: '繰越商品' }, { isBlank: true, answer: '16400', align: 'right' }, { value: '賞与引当金' }, { isBlank: true, answer: '25800', align: 'right' }] },
          { id: 'r3', cells: [{ value: '建物' }, { isBlank: true, answer: '600000', align: 'right' }, { value: '建物減価償却累計額' }, { isBlank: true, answer: '72000', align: 'right' }] },
          { id: 'r4', cells: [{ value: '繰延税金資産' }, { isBlank: true, answer: '18360', align: 'right' }, { value: '法人税等調整額' }, { isBlank: true, answer: '2670', align: 'right' }] },
          { id: 'r5', cells: [{ value: '仕入' }, { isBlank: true, answer: '297000', align: 'right' }, { value: '' }, { value: '' }] },
          { id: 'r6', cells: [{ value: '商品評価損' }, { isBlank: true, answer: '1600', align: 'right' }, { value: '' }, { value: '' }] },
          { id: 'r7', cells: [{ value: '貸倒引当金繰入額' }, { isBlank: true, answer: '2400', align: 'right' }, { value: '' }, { value: '' }] },
          { id: 'r8', cells: [{ value: '賞与引当金繰入額' }, { isBlank: true, answer: '25800', align: 'right' }, { value: '' }, { value: '' }] },
          { id: 'r9', cells: [{ value: '建物減価償却費' }, { isBlank: true, answer: '18000', align: 'right' }, { value: '' }, { value: '' }] },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '繰延税金資産 期末残高', value: '18,360円（前期末15,690 ＋ 増加2,670）' },
        { label: '法人税等調整額', value: '貸方 2,670円' },
      ],
      steps: [
        {
          title: '項目別「前期末 DTA vs 当期末 DTA」差額表で一括集計！',
          formula: '①商品評価損：前期270 → 当期1,600×30%＝480（＋210）\n②貸引超過：前期420 → 当期(設定2,700−限度900)×30%＝540（＋120）\n③賞与引当金：前期7,800 → 当期25,800×30%＝7,740（△60）\n④減価償却超過：前期7,200 → 当期(累計72,000−税務累計40,000)×30%＝9,600（＋2,400）\n合計：前期15,690 → 当期18,360（純増加＋2,670 → 借：繰延税金資産2,670／貸：法人税等調整額2,670）',
          detail: '貸倒引当金の一時差異は「繰入額2,400−限度900＝1,500」ではなく「期末設定額2,700−限度900＝1,800」である点と、建物の累計差額「72,000−(30,000+10,000)＝32,000」がポイント！',
        },
      ],
      tacPoint: '「①前期末DTA → ②当期末DTA → ③差額(②−①)」の3列メモを作れば、純増減もそのまま正確に出る！',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: ['まさに税理士試験の本試験そのままの計算テーブル！前期末の資料があるときは「当期末あるべき残高」を4つ出して合計差額で仕訳すれば時短＆満点。'],
      commonTraps: ['貸引で繰入額2,400から900を引いてしまうミス、または賞与の△60円の向きを逆にするミス。'],
      guideTopicIds: ['ch12-2'],
      companionIds: ['bk-wb-ch12-2', 'bk-wb-ch12-3'],
    },
  },
  {
    id: 'bk-ex-ch12-6',
    kind: 'example',
    chapter: 12,
    chapterTitle: '税効果会計',
    problemNumber: '例題 12-6',
    title: '税効果会計―税率の変更',
    difficulty: '例題',
    targetMinutes: 4,
    pageRef: '教科書 p.282',
    promptLead: '次の資料に基づいて、X2年度末の税効果会計に関する仕訳および決算整理後残高試算表の金額を示しなさい（X1年度実効税率 40%、X2年度に 30%へ税率変更）。',
    materials: [
      {
        id: 'm1',
        heading: '【資料】一時差異の内容（単位：円）',
        tables: [
          {
            headers: ['将来減算一時差異', 'X1年度', 'X2年度'],
            rows: [
              ['① 棚卸資産評価損', '18,000', '6,000'],
              ['② 貸倒引当金繰入限度超過額', '15,000', '20,000'],
            ],
          },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: 'X2年度末の仕訳',
        rows: [{ id: 'j1', label: 'X2年度末', debitAccAnswer: '法人税等調整額', debitAmtAnswer: '5400', creditAccAnswer: '繰延税金資産', creditAmtAnswer: '5400' }],
      },
      {
        kind: 'kv_list',
        title: 'X2年度 後T/B',
        items: [
          { id: 'dta', prompt: '繰延税金資産', suffix: '円', answer: '7800' },
          { id: 'adj', prompt: '法人税等調整額（借方）', suffix: '円', answer: '5400' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: 'X2末 仕訳', value: '法人税等調整額 5,400 ／ 繰延税金資産 5,400' },
        { label: 'X2末 後T/B', value: '繰延税金資産 7,800 ／ 法人税等調整額(借) 5,400' },
      ],
      steps: [
        {
          title: 'X1末は40%、X2末は新税率30%でそれぞれDTAを算定し差額を取る',
          formula: 'X1末DTA＝(18,000＋15,000)×40%＝13,200円\nX2末DTA＝(6,000＋20,000)×30%＝7,800円\nX2年度増減＝7,800 − 13,200 ＝ △5,400円（繰延税金資産を5,400減額）',
          detail: '税率変更の修正差額も（その他有価証券を除き）すべて「法人税等調整額」で処理するため、難しく考えず「期末一時差異×新税率 − 前期末DTA」で一発計算！',
        },
      ],
      tacPoint: '「X2期末の一時差異26,000 × 変更後新税率30% ＝ 7,800」−「X1末13,200」＝△5,400。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: ['「税率変更差額と当期発生増減を別々に計算しなきゃ」と混乱しやすいが、仕訳の相手科目は両方「法人税等調整額」なので差額一発でOK（注記以外）！'],
      commonTraps: ['X2年度の計算にも旧税率40%を掛けてしまうミス。'],
      guideTopicIds: ['ch12-3'],
      companionIds: ['bk-wb-ch12-3', 'bk-wb-ch12-4'],
    },
  },
];

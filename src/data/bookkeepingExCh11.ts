import { BookkeepingCalcDetail } from './bookkeepingProfitLossTypes';

export const BOOKKEEPING_EX_CH11: BookkeepingCalcDetail[] = [
  {
    id: 'bk-ex-ch11-1',
    kind: 'example',
    chapter: 11,
    chapterTitle: '税金',
    problemNumber: '例題 11-1',
    title: '租税公課（固定資産税・収入印紙と切手）',
    difficulty: '例題',
    targetMinutes: 3,
    pageRef: '教科書 p.238',
    promptLead: '次の各取引の仕訳を示しなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【取引】',
        items: [
          { id: 'm1-1', text: '(1) 固定資産税 7,500円を現金で納付した。' },
          { id: 'm1-2', text: '(2) 収入印紙 975円及び切手 30円を現金で購入したが未処理である。なお、期末において収入印紙 225円及び切手 15円が未使用であることが判明した。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '仕訳欄',
        rows: [
          { id: 'j1', label: '(1) 固定資産税', debitAccAnswer: '租税公課', debitAmtAnswer: '7500', creditAccAnswer: '現金', creditAmtAnswer: '7500' },
          { id: 'j2', label: '(2)①購入時', debitAccAnswer: '租税公課', debitAmtAnswer: '975', creditAccAnswer: '現金', creditAmtAnswer: '1005', rowHint: '借方2行:租税公課975・通信費30' },
          { id: 'j3', label: '(2)①切手分', debitAccAnswer: '通信費', debitAmtAnswer: '30', creditAccAnswer: '', creditAmtAnswer: '' },
          { id: 'j4', label: '(2)②未使用振替', debitAccAnswer: '貯蔵品', debitAmtAnswer: '240', creditAccAnswer: '租税公課', creditAmtAnswer: '225', rowHint: '貸方2行:租税公課225／通信費15' },
          { id: 'j5', label: '(2)②切手戻入', debitAccAnswer: '', debitAmtAnswer: '', creditAccAnswer: '通信費', creditAmtAnswer: '15' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [{ label: '未使用振替', value: '貯蔵品 240 ／ 租税公課 225・通信費 15' }],
      steps: [{ title: '印紙＝「租税公課」、切手＝「通信費」、期末未使用＝まとめて「貯蔵品」', detail: '未使用の収入印紙と切手はどちらも資産科目「貯蔵品」へ振り替える。' }],
      tacPoint: '印紙と切手を合算して「貯蔵品」に（問題によっては消耗品費と区別）。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: ['3級の復習論点だが、本試験の総合問題第1行目などにさらっと混ざる！購入時の「未処理」と期末の「未使用」の2段階を落とさない。'],
      commonTraps: ['切手まで租税公課にしてしまうミス。'],
      guideTopicIds: ['ch11-1'],
      companionIds: ['bk-wb-ch11-1'],
    },
  },
  {
    id: 'bk-ex-ch11-2',
    kind: 'example',
    chapter: 11,
    chapterTitle: '税金',
    problemNumber: '例題 11-2',
    title: '税抜方式の会計処理',
    difficulty: '例題',
    targetMinutes: 5,
    pageRef: '教科書 p.242〜243',
    promptLead: '次の各取引の仕訳を示しなさい。消費税等の税率は10%であり、税抜方式を採用している。',
    materials: [
      {
        id: 'm1',
        heading: '【取引】',
        items: [
          { id: 'm1-1', text: '(1) 商品 3,300円（税込み）を掛けで仕入れた。' },
          { id: 'm1-2', text: '(2) 商品 8,800円（売価。税込み）を掛けで売り上げた。' },
          { id: 'm1-3', text: '(3) 営業費 990円（税込み）を現金で支払った。' },
          { id: 'm1-4', text: '(4) 機械 1,100円（税込み）を購入し、現金で支払った。' },
          { id: 'm1-5', text: '(5) 消費税等 150円について現金で中間納付を行った。' },
          { id: 'm1-6', text: '(6) 決算日を迎えた。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '税抜方式の仕訳（全6問）',
        rows: [
          { id: 'j1a', label: '(1) 仕入時', debitAccAnswer: '仕入', debitAmtAnswer: '3000', creditAccAnswer: '買掛金', creditAmtAnswer: '3300', rowHint: '借方2行:仕入3,000・仮払消費税等300' },
          { id: 'j1b', label: '(1) 仮払税', debitAccAnswer: '仮払消費税等', debitAmtAnswer: '300', creditAccAnswer: '', creditAmtAnswer: '' },
          { id: 'j2a', label: '(2) 売上時', debitAccAnswer: '売掛金', debitAmtAnswer: '8800', creditAccAnswer: '売上', creditAmtAnswer: '8000', rowHint: '貸方2行:売上8,000・仮受消費税等800' },
          { id: 'j2b', label: '(2) 仮受税', debitAccAnswer: '', debitAmtAnswer: '', creditAccAnswer: '仮受消費税等', creditAmtAnswer: '800' },
          { id: 'j3a', label: '(3) 営業費', debitAccAnswer: '営業費', debitAmtAnswer: '900', creditAccAnswer: '現金', creditAmtAnswer: '990', rowHint: '借方2行:営業費900・仮払消費税等90' },
          { id: 'j3b', label: '(3) 仮払税', debitAccAnswer: '仮払消費税等', debitAmtAnswer: '90', creditAccAnswer: '', creditAmtAnswer: '' },
          { id: 'j4a', label: '(4) 機械購入', debitAccAnswer: '機械', debitAmtAnswer: '1000', creditAccAnswer: '現金', creditAmtAnswer: '1100', rowHint: '借方2行:機械1,000・仮払消費税等100' },
          { id: 'j4b', label: '(4) 仮払税', debitAccAnswer: '仮払消費税等', debitAmtAnswer: '100', creditAccAnswer: '', creditAmtAnswer: '' },
          { id: 'j5', label: '(5) 中間納付', debitAccAnswer: '仮払消費税等', debitAmtAnswer: '150', creditAccAnswer: '現金', creditAmtAnswer: '150' },
          { id: 'j6a', label: '(6) 決算時', debitAccAnswer: '仮受消費税等', debitAmtAnswer: '800', creditAccAnswer: '仮払消費税等', creditAmtAnswer: '640', rowHint: '貸方2行:仮払消費税等640・未払消費税等160' },
          { id: 'j6b', label: '(6) 未払税', debitAccAnswer: '', debitAmtAnswer: '', creditAccAnswer: '未払消費税等', creditAmtAnswer: '160' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [{ label: '(6) 決算整理', value: '仮受消費税等 800 ／ 仮払消費税等 640・未払消費税等 160' }],
      steps: [
        {
          title: '税込金額 ÷ 1.1 ＝ 税抜本体、× (0.1 / 1.1) ＝ 消費税等',
          formula: '仮払合計＝300＋90＋100＋中間150＝640円 ／ 仮受＝800円 → 未払＝800−640＝160円',
          detail: '機械の購入（固定資産）も、中間納付も、税抜方式ならすべて「仮払消費税等」に入れるのがポイント！',
        },
      ],
      tacPoint: '「中間納付」も仮払消費税等に入れる（＝決算で仮受と一括相殺できる）。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '3級では「消費税（8%or10%）」をそのまま掛けていたが、本試験では「税込 8,800円」を「÷1.1」で割り戻して税抜を出す処理が当たり前！',
      ],
      commonTraps: ['中間納付150円を「未払消費税等」や「租税公課」にしてしまい、決算相殺の640円から漏れるミス。'],
      guideTopicIds: ['ch11-2'],
      companionIds: ['bk-wb-ch11-2', 'bk-ex-ch11-8'],
    },
  },
  {
    id: 'bk-ex-ch11-3',
    kind: 'example',
    chapter: 11,
    chapterTitle: '税金',
    problemNumber: '例題 11-3',
    title: '返品等（消費税・税抜方式）',
    difficulty: '例題',
    targetMinutes: 3,
    pageRef: '教科書 p.244',
    promptLead: '消費税率10%・税抜方式により、(1)・(2)の仕訳を示しなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【取引】',
        items: [
          { id: 'm1-1', text: '(1) 商品 11,000円（売価。税込み）が返品され、代金については売掛金から差し引いた。' },
          { id: 'm1-2', text: '(2) 商品について 5,500円（税込み）の値引きがあり、代金については買掛金から差し引いた。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '仕訳欄',
        rows: [
          { id: 'j1a', label: '(1) 売上戻り', debitAccAnswer: '売上', debitAmtAnswer: '10000', creditAccAnswer: '売掛金', creditAmtAnswer: '11000', rowHint: '借方2行:売上10,000・仮受消費税等1,000' },
          { id: 'j1b', label: '(1) 仮受減', debitAccAnswer: '仮受消費税等', debitAmtAnswer: '1000', creditAccAnswer: '', creditAmtAnswer: '' },
          { id: 'j2a', label: '(2) 仕入値引', debitAccAnswer: '買掛金', debitAmtAnswer: '5500', creditAccAnswer: '仕入', creditAmtAnswer: '5000', rowHint: '貸方2行:仕入5,000・仮払消費税等500' },
          { id: 'j2b', label: '(2) 仮払減', debitAccAnswer: '', debitAmtAnswer: '', creditAccAnswer: '仮払消費税等', creditAmtAnswer: '500' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '(1) 売上戻り', value: '売上 10,000・仮受消費税等 1,000 ／ 売掛金 11,000' },
        { label: '(2) 仕入値引', value: '買掛金 5,500 ／ 仕入 5,000・仮払消費税等 500' },
      ],
      steps: [{ title: '売上・仕入時の完全な逆仕訳（消費税も比例して減額）', detail: '税込11,000円のうち1,000円は仮受消費税等なので、返品時も同じ割合で仮受を減らす。' }],
      tacPoint: '返品・値引は販売時／仕入時のそのまま逆仕訳。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: ['11,000円の返品だからといって全額を「売上 11,000」としない！税抜10,000と仮受1,000に分ける。'],
      commonTraps: ['11,000×0.1＝1,100円と計算してしまう内税・外税の混同ミス。'],
      guideTopicIds: ['ch11-2'],
      companionIds: ['bk-wb-ch11-3'],
    },
  },
  {
    id: 'bk-ex-ch11-4',
    kind: 'example',
    chapter: 11,
    chapterTitle: '税金',
    problemNumber: '例題 11-4',
    title: '貸倒れ（消費税・税抜方式）',
    difficulty: '例題',
    targetMinutes: 3,
    pageRef: '教科書 p.245',
    promptLead: '消費税率10%・税抜方式により、(1)・(2)の貸倒時の仕訳を示しなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【取引】',
        items: [
          { id: 'm1-1', text: '(1) 前期売掛金 4,400円（税込み）が貸し倒れた（一般債権として貸倒引当金が設定されている。取崩は税抜金額で処理する）。' },
          { id: 'm1-2', text: '(2) 当期に発生した売掛金 2,200円（税込み）が貸し倒れた。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '仕訳欄',
        rows: [
          { id: 'j1a', label: '(1) 前期貸倒', debitAccAnswer: '貸倒引当金', debitAmtAnswer: '4000', creditAccAnswer: '売掛金', creditAmtAnswer: '4400', rowHint: '借方2行:貸倒引当金4,000・仮受消費税等400' },
          { id: 'j1b', label: '(1) 仮受減額', debitAccAnswer: '仮受消費税等', debitAmtAnswer: '400', creditAccAnswer: '', creditAmtAnswer: '' },
          { id: 'j2a', label: '(2) 当期貸倒', debitAccAnswer: '貸倒損失', debitAmtAnswer: '2000', creditAccAnswer: '売掛金', creditAmtAnswer: '2200', rowHint: '借方2行:貸倒損失2,000・仮受消費税等200' },
          { id: 'j2b', label: '(2) 仮受減額', debitAccAnswer: '仮受消費税等', debitAmtAnswer: '200', creditAccAnswer: '', creditAmtAnswer: '' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [{ label: '貸倒時の消費税調整', value: '売掛金中の消費税相当額は「仮受消費税等」を減額する' }],
      steps: [{ title: '回収できなかった消費税は国に納めなくてよい（貸倒税額控除）', detail: 'よって貸倒引当金(または貸倒損失)を取り崩すのは本体税抜額4,000(2,000)のみ、消費税400(200)は「借方：仮受消費税等」で消す！' }],
      tacPoint: '貸倒れが起きたら「売掛金に含まれる仮受消費税等」を取り消す。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: ['3級では「貸倒引当金 4,400 / 売掛金 4,400」だったが、消費税が絡む簿記論では仮受消費税等400を抜く点に要注意！'],
      commonTraps: ['(1)で貸倒引当金を全額4,400取り崩してしまうミス。'],
      guideTopicIds: ['ch11-2'],
      companionIds: ['bk-wb-ch11-4'],
    },
  },
  {
    id: 'bk-ex-ch11-5',
    kind: 'example',
    chapter: 11,
    chapterTitle: '税金',
    problemNumber: '例題 11-5',
    title: '有形固定資産の買換え（消費税・税抜方式）',
    difficulty: '例題',
    targetMinutes: 5,
    pageRef: '教科書 p.246〜247',
    promptLead: '消費税率10%・税抜方式により、次の買換え取引の仕訳を示しなさい（直接法でなく間接法・減価償却累計額を使用）。',
    materials: [
      {
        id: 'm1',
        heading: '【取引】',
        items: [
          { id: 'm1-1', text: 'X1年4月1日に車両 22,000円（税込み）を購入した（耐用年数4年、残存価額ゼロ、定額法で減価償却）。' },
          { id: 'm1-2', text: '当期首（X4年4月1日、3年経過）に車両の買換えを行い、新車両 33,000円（税込み）を購入した。' },
          { id: 'm1-3', text: '旧車両の適正評価額及び下取価額は 4,400円（税込み）であり、差額代金は現金で支払った。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '買換え時の仕訳（借方4行／貸方3行）',
        rows: [
          { id: 'j1', label: '①累計額・旧車両', debitAccAnswer: '減価償却累計額', debitAmtAnswer: '15000', creditAccAnswer: '車両', creditAmtAnswer: '20000' },
          { id: 'j2', label: '②売却損・現金払', debitAccAnswer: '車両売却損', debitAmtAnswer: '1000', creditAccAnswer: '現金', creditAmtAnswer: '28600' },
          { id: 'j3', label: '③新車両・仮受税', debitAccAnswer: '車両', debitAmtAnswer: '30000', creditAccAnswer: '仮受消費税等', creditAmtAnswer: '400' },
          { id: 'j4', label: '④新車仮払消費税', debitAccAnswer: '仮払消費税等', debitAmtAnswer: '3000', creditAccAnswer: '', creditAmtAnswer: '' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [{ label: '車両売却損', value: '1,000円（税抜簿価5,000 − 税抜下取価額4,000）' }],
      steps: [
        {
          title: '「旧車両の売却（仮受400）」と「新車両の購入（仮払3,000）」を分解して合体',
          formula: '旧車両税抜取得＝22,000÷1.1＝20,000 → 3年償却累計＝20,000×3/4＝15,000（帳簿5,000）\n下取税抜＝4,400÷1.1＝4,000（仮受400） → 売却損＝5,000−4,000＝1,000\n新車両税抜＝33,000÷1.1＝30,000（仮払3,000） → 現金支払＝33,000−4,400＝28,600',
          detail: '一つの仕訳の中に「仮払3,000（借方）」と「仮受400（貸方）」の両方が同時に出るのが買換えの特徴（相殺しない！）。',
        },
      ],
      tacPoint: '買換えは「仮払」と「仮受」を相殺せず両建てで記録する！',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '2級で買換え自体は習ったが、そこに消費税が乗ると難化しやすい。コツは「①旧車両の売却仕訳」「②新車両の購入仕訳」を別々に書いて最後に現金(33,000−4,400)をまとめるだけ！',
      ],
      commonTraps: ['仮払3,000と仮受400を勝手に相殺して「仮払2,600」にしてしまうミス。'],
      guideTopicIds: ['ch11-2'],
      companionIds: ['bk-wb-ch11-5'],
    },
  },
  {
    id: 'bk-ex-ch11-6',
    kind: 'example',
    chapter: 11,
    chapterTitle: '税金',
    problemNumber: '例題 11-6',
    title: '法人税等（一勘定制・二勘定制）',
    difficulty: '例題',
    targetMinutes: 4,
    pageRef: '教科書 p.250〜251',
    promptLead: '次の取引について、問1（一勘定制）および問2（二勘定制）の(1)〜(3)の仕訳を示しなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【取引】',
        items: [
          { id: 'm1-1', text: '(1) 法人税等の中間申告を行い 5,100円を現金で納付した。' },
          { id: 'm1-2', text: '(2) 決算を迎え、法人税等の年税額は 12,000円と算定された。' },
          { id: 'm1-3', text: '(3) 翌期に確定申告を行い、確定法人税等を現金で納付した。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '問1：一勘定制 ／ 問2：二勘定制',
        rows: [
          { id: 'q1-1', label: '問1 (1)中間', debitAccAnswer: '法人税等', debitAmtAnswer: '5100', creditAccAnswer: '現金', creditAmtAnswer: '5100' },
          { id: 'q1-2', label: '問1 (2)決算', debitAccAnswer: '法人税等', debitAmtAnswer: '6900', creditAccAnswer: '未払法人税等', creditAmtAnswer: '6900' },
          { id: 'q1-3', label: '問1 (3)確定', debitAccAnswer: '未払法人税等', debitAmtAnswer: '6900', creditAccAnswer: '現金', creditAmtAnswer: '6900' },
          { id: 'q2-1', label: '問2 (1)中間', debitAccAnswer: '仮払法人税等', debitAmtAnswer: '5100', creditAccAnswer: '現金', creditAmtAnswer: '5100' },
          { id: 'q2-2', label: '問2 (2)決算', debitAccAnswer: '法人税等', debitAmtAnswer: '12000', creditAccAnswer: '仮払法人税等', creditAmtAnswer: '5100', rowHint: '貸方2行:仮払法人税等5,100・未払法人税等6,900' },
          { id: 'q2-3', label: '問2 (2)未払', debitAccAnswer: '', debitAmtAnswer: '', creditAccAnswer: '未払法人税等', creditAmtAnswer: '6900' },
          { id: 'q2-4', label: '問2 (3)確定', debitAccAnswer: '未払法人税等', debitAmtAnswer: '6900', creditAccAnswer: '現金', creditAmtAnswer: '6900' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [{ label: 'P/L法人税等 ／ B/S未払法人税等', value: 'どちらも 12,000円 ／ 6,900円' }],
      steps: [{ title: '中間納付時に「法人税等」か「仮払法人税等」かの違いだけ', detail: '問1(一勘定制)は前T/Bにすでに「法人税等 5,100」が載っているので決算で差額6,900だけ足す。問2(二勘定制)は「仮払法人税等 5,100」が載っているので年税額12,000を借方に立てつつ仮払5,100を消す！' }],
      tacPoint: '総合問題の前T/Bを見て「仮払法人税等」があれば二勘定制、「法人税等」があれば一勘定制！',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: ['これがわかると本試験の決算整理が一気にラクになる！前T/Bの科目名を見た瞬間に12,000円を引くかそのまま入れるか決まる。'],
      commonTraps: ['一勘定制なのに決算で12,000円を法人税等に仕訳してしまい、年税額が17,100円になるミス。'],
      guideTopicIds: ['ch11-3'],
      companionIds: ['bk-wb-ch11-6', 'bk-wb-ch11-7'],
    },
  },
  {
    id: 'bk-ex-ch11-7',
    kind: 'example',
    chapter: 11,
    chapterTitle: '税金',
    problemNumber: '例題 11-7',
    title: '源泉所得税等',
    difficulty: '例題',
    targetMinutes: 3,
    pageRef: '教科書 p.253',
    promptLead: '次の取引の仕訳を示しなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【取引】',
        items: [
          { id: 'm1-1', text: '(1) 法人税等の中間申告を行い 5,100円を現金で納付した（二勘定制で処理）。' },
          { id: 'm1-2', text: '(2) 当社は配当金 3,000円（源泉所得税 750円控除後）を現金で受け取った。なお、源泉所得税は全額当期の法人税等から控除できるものである。' },
          { id: 'm1-3', text: '(3) 法人税等の年税額は 12,000円である。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '仕訳欄',
        rows: [
          { id: 'j1', label: '(1) 中間納付', debitAccAnswer: '仮払法人税等', debitAmtAnswer: '5100', creditAccAnswer: '現金', creditAmtAnswer: '5100' },
          { id: 'j2a', label: '(2) 配当受取', debitAccAnswer: '仮払法人税等', debitAmtAnswer: '750', creditAccAnswer: '受取配当金', creditAmtAnswer: '3750', rowHint: '借方2行:仮払法人税等750・現金3,000' },
          { id: 'j2b', label: '(2) 現金受取', debitAccAnswer: '現金', debitAmtAnswer: '3000', creditAccAnswer: '', creditAmtAnswer: '' },
          { id: 'j3a', label: '(3) 決算時', debitAccAnswer: '法人税等', debitAmtAnswer: '12000', creditAccAnswer: '仮払法人税等', creditAmtAnswer: '5850', rowHint: '貸方2行:仮払法人税等5,850・未払法人税等6,150' },
          { id: 'j3b', label: '(3) 未払計上', debitAccAnswer: '', debitAmtAnswer: '', creditAccAnswer: '未払法人税等', creditAmtAnswer: '6150' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [{ label: '(2) 配当／(3) 未払法人税等', value: '受取配当金 3,750 ／ 未払法人税等 6,150' }],
      steps: [
        {
          title: '天引きされた源泉税750円＝「法人税等の前払い」なので仮払法人税等に！',
          formula: '配当総額＝3,000＋750＝3,750 ／ 仮払合計＝5,100＋750＝5,850 ／ 未払＝12,000−5,850＝6,150円',
          detail: '「受取配当金3,000」のままにせず、必ず源泉税750を足し戻して総額3,750にするのが鉄則！',
        },
      ],
      tacPoint: '天引き750は「仮払法人税等」＆受取配当金は「総額3,750」。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: ['手取額3,000円が現金で振り込まれると「受取配当金 3,000 / 現金 3,000」で済ませた企業の手直し仕訳が本試験の頻出問題！'],
      commonTraps: ['手取3,000をそのまま受取配当金にしてしまうミス。'],
      guideTopicIds: ['ch11-3'],
      companionIds: ['bk-wb-ch11-7', 'bk-wb-ch11-8'],
    },
  },
  {
    id: 'bk-ex-ch11-8',
    kind: 'example',
    chapter: 11,
    chapterTitle: '税金',
    problemNumber: '例題 11-8',
    title: '税込方式の会計処理（参考）',
    difficulty: '例題',
    targetMinutes: 4,
    pageRef: '教科書 p.255',
    promptLead: '例題11-2と同じ取引について、税込方式を採用している場合の(1)〜(6)の仕訳を示しなさい（税率10%）。',
    materials: [
      {
        id: 'm1',
        heading: '【取引】',
        items: [
          { id: 'm1-1', text: '(1) 商品 3,300円(税込)掛仕入 ／ (2) 商品 8,800円(税込)掛売上 ／ (3) 営業費 990円(税込)現金払 ／ (4) 機械 1,100円(税込)現金購入 ／ (5) 消費税等 150円現金中間納付 ／ (6) 決算日を迎えた。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '税込方式の仕訳（全6問）',
        rows: [
          { id: 'j1', label: '(1) 仕入時', debitAccAnswer: '仕入', debitAmtAnswer: '3300', creditAccAnswer: '買掛金', creditAmtAnswer: '3300' },
          { id: 'j2', label: '(2) 売上時', debitAccAnswer: '売掛金', debitAmtAnswer: '8800', creditAccAnswer: '売上', creditAmtAnswer: '8800' },
          { id: 'j3', label: '(3) 営業費', debitAccAnswer: '営業費', debitAmtAnswer: '990', creditAccAnswer: '現金', creditAmtAnswer: '990' },
          { id: 'j4', label: '(4) 機械購入', debitAccAnswer: '機械', debitAmtAnswer: '1100', creditAccAnswer: '現金', creditAmtAnswer: '1100' },
          { id: 'j5', label: '(5) 中間納付', debitAccAnswer: '租税公課', debitAmtAnswer: '150', creditAccAnswer: '現金', creditAmtAnswer: '150' },
          { id: 'j6', label: '(6) 決算時', debitAccAnswer: '租税公課', debitAmtAnswer: '160', creditAccAnswer: '未払消費税等', creditAmtAnswer: '160' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [{ label: '(6) 決算納付額', value: '租税公課 160 ／ 未払消費税等 160' }],
      steps: [
        {
          title: '税込金額の純売上−純課税仕入から税額を逆算し、中間納付を引く',
          formula: '(8,800 − 3,300 − 990 − 1,100) × (0.1÷1.1) − 150 ＝ 3,410 × 0.1/1.1 − 150 ＝ 310 − 150 ＝ 160円',
          detail: '税込方式では仮払・仮受が登場しない代わりに、中間納付も決算追加納付も「租税公課」で処理する（注：収益認識基準適用企業は原則税込不可）。',
        },
      ],
      tacPoint: '税込方式の中間納付・決算計上科目は「租税公課」。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: ['税率は10%なので「税込課税売上−税込課税仕入（機械含む！）」に「10/110」を掛ければ確定税額310円が出る。'],
      commonTraps: ['機械1,100円を課税仕入から引き忘れて税額を多く出してしまうミス。'],
      guideTopicIds: ['ch11-2'],
      companionIds: ['bk-ex-ch11-2'],
    },
  },
];

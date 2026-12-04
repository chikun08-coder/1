import { BookkeepingCalcDetail } from './bookkeepingProfitLossTypes';

export const BOOKKEEPING_WB_CH10_11: BookkeepingCalcDetail[] = [
  // =========================================================================
  // Chapter 10: 工事契約 (問1〜問3)
  // =========================================================================
  {
    id: 'bk-wb-ch10-1',
    kind: 'workbook',
    chapter: 10,
    chapterTitle: '工事契約',
    problemNumber: '問題 10-1',
    title: '工事契約(1)',
    difficulty: '基礎',
    rank: 'A',
    targetMinutes: 10,
    pageRef: '問題集 p.32 / 解答 p.141-144 / 答案 p.35-37',
    promptLead: '下記の【資料】に基づいて、問1（進捗度見積可能）及び問2（進捗度見積不可＝原価回収基準）の工事原価・工事収益及び仕訳を示しなさい（収支は現金預金、0円は「0」と記入）。',
    materials: [
      {
        id: 'm1',
        heading: '【資料】工事データ（請負金額 48,000千円・工期3年・総原価回収見込あり）',
        items: [
          { id: 'm1-1', text: '問1：見積総工事原価 24,000千円（原価比例法で進捗度を算定）。問2：X1・X2年度末は進捗度を合理的に見積もることができない。' },
          { id: 'm1-2', text: '各年度発生原価：X1年度 7,200千円 ／ X2年度 11,520千円 ／ X3年度 5,280千円（完成引渡完了・合計24,000千円）。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'table',
        title: '問1 (1) 各年度の工事原価及び工事収益（進捗度に基づき認識）',
        unitNote: '単位：千円',
        headers: ['年度', '完成工事原価', '完成工事高'],
        rows: [
          { id: 'q1-1', cells: [{ value: 'X1年度' }, { isBlank: true, answer: '7200', align: 'right' }, { isBlank: true, answer: '14400', align: 'right' }] },
          { id: 'q1-2', cells: [{ value: 'X2年度' }, { isBlank: true, answer: '11520', align: 'right' }, { isBlank: true, answer: '23040', align: 'right' }] },
          { id: 'q1-3', cells: [{ value: 'X3年度' }, { isBlank: true, answer: '5280', align: 'right' }, { isBlank: true, answer: '10560', align: 'right' }] },
          { id: 'q1-tot', cells: [{ value: '合計' }, { isBlank: true, answer: '24000', align: 'right' }, { isBlank: true, answer: '48000', align: 'right' }] },
        ],
      },
      {
        kind: 'journal',
        title: '問1 (2)〜(4) 各年度の仕訳',
        unitNote: '単位：千円',
        rows: [
          { id: 'q1-j1a', label: 'X1原価', debitAccAnswer: '未成工事支出金', debitAmtAnswer: '7200', creditAccAnswer: '現金預金', creditAmtAnswer: '7200' },
          { id: 'q1-j1b', label: 'X1原価振替', debitAccAnswer: '完成工事原価', debitAmtAnswer: '7200', creditAccAnswer: '未成工事支出金', creditAmtAnswer: '7200' },
          { id: 'q1-j1c', label: 'X1収益', debitAccAnswer: '契約資産', debitAmtAnswer: '14400', creditAccAnswer: '完成工事高', creditAmtAnswer: '14400' },
          { id: 'q1-j2a', label: 'X2収益', debitAccAnswer: '契約資産', debitAmtAnswer: '23040', creditAccAnswer: '完成工事高', creditAmtAnswer: '23040', rowHint: 'X2発生原価・振替(11,520)に加えて収益仕訳' },
          { id: 'q1-j3a', label: 'X3収益', debitAccAnswer: '契約資産', debitAmtAnswer: '10560', creditAccAnswer: '完成工事高', creditAmtAnswer: '10560' },
          { id: 'q1-j3b', label: 'X3引渡債権', debitAccAnswer: '完成工事未収入金', debitAmtAnswer: '48000', creditAccAnswer: '契約資産', creditAmtAnswer: '48000' },
        ],
      },
      {
        kind: 'table',
        title: '問2 (1) 各年度の工事原価及び工事収益（原価回収基準）',
        unitNote: '単位：千円',
        headers: ['年度', '完成工事原価', '完成工事高'],
        rows: [
          { id: 'q2-1', cells: [{ value: 'X1年度' }, { isBlank: true, answer: '7200', align: 'right' }, { isBlank: true, answer: '7200', align: 'right' }] },
          { id: 'q2-2', cells: [{ value: 'X2年度' }, { isBlank: true, answer: '11520', align: 'right' }, { isBlank: true, answer: '11520', align: 'right' }] },
          { id: 'q2-3', cells: [{ value: 'X3年度' }, { isBlank: true, answer: '5280', align: 'right' }, { isBlank: true, answer: '29280', align: 'right' }] },
          { id: 'q2-tot', cells: [{ value: '合計' }, { isBlank: true, answer: '24000', align: 'right' }, { isBlank: true, answer: '48000', align: 'right' }] },
        ],
      },
      {
        kind: 'journal',
        title: '問2 (4) X3年度(完成引渡)の収益・債権仕訳',
        unitNote: '単位：千円',
        rows: [
          { id: 'q2-j3a', label: 'X3収益', debitAccAnswer: '契約資産', debitAmtAnswer: '29280', creditAccAnswer: '完成工事高', creditAmtAnswer: '29280' },
          { id: 'q2-j3b', label: 'X3引渡債権', debitAccAnswer: '完成工事未収入金', debitAmtAnswer: '48000', creditAccAnswer: '契約資産', creditAmtAnswer: '48000' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '問1（原価比例法）', value: '完成工事高：X1 14,400 ／ X2 23,040 ／ X3 10,560（契約資産→引渡時 完成工事未収入金48,000）' },
        { label: '問2（原価回収基準）', value: '完成工事高：X1 7,200 ／ X2 11,520 ／ X3 29,280（利益はX3完成時に一括計上！）' },
      ],
      steps: [
        {
          title: '建設業特有の勘定科目と「契約資産→完成工事未収入金」の切替え',
          formula: '工事進行中の収益相手科目＝「契約資産」。X3完成引渡時＝（借）完成工事未収入金 48,000 ／（貸）契約資産 48,000',
          detail: '進捗度を見積れない間(X1・X2)は発生原価と同額だけを「完成工事高」にする原価回収基準（工事進行基準ではなく一定期間だが利益ゼロ）。',
        },
      ],
      tacPoint: '「工事収益＝請負金額×累計進捗度−過年度計上済完成工事高」。完成引渡時に契約資産から完成工事未収入金へ振り替える。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '2級までは工事収益の相手科目を「完成工事未収入金」にしていたが、税理士簿記論(新収益認識基準)では完成引渡前は必ず『契約資産』を使い、完成引渡時に『完成工事未収入金』に振り替える！',
      ],
      commonTraps: ['工事中から「完成工事未収入金」を使ってしまう旧2級知識ミス。'],
      guideTopicIds: ['ch10-1', 'ch10-2'],
      companionIds: ['bk-ex-ch10-2', 'bk-ex-ch10-4'],
    },
  },
  {
    id: 'bk-wb-ch10-2',
    kind: 'workbook',
    chapter: 10,
    chapterTitle: '工事契約',
    problemNumber: '問題 10-2',
    title: '工事契約(2)',
    difficulty: '基礎',
    rank: 'A',
    targetMinutes: 5,
    pageRef: '問題集 p.32-33 / 解答 p.144-145 / 答案 p.37',
    promptLead: 'X2年度において見積総工事原価を変更した場合の、(1)X2年度及び(2)X3年度の完成工事高・完成工事原価を求めなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【資料1〜3】',
        items: [
          { id: 'm1-1', text: '工事請負金額 1,540,000千円 ／ 当初見積総工事原価 1,155,000千円（X2年度に 1,201,200千円に変更）。' },
          { id: 'm1-2', text: '実際発生原価：X1年度 88,200千円 ／ X2年度 632,520千円 ／ X3年度 483,280千円（X3完成引渡）。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'kv_list',
        title: '解答欄',
        items: [
          { id: 'x2-rev', prompt: '(1) X2年度 完成工事高', suffix: '千円', answer: '806400' },
          { id: 'x2-cost', prompt: '(1) X2年度 完成工事原価', suffix: '千円', answer: '632520' },
          { id: 'x3-rev', prompt: '(2) X3年度 完成工事高', suffix: '千円', answer: '616000' },
          { id: 'x3-cost', prompt: '(2) X3年度 完成工事原価', suffix: '千円', answer: '483280' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: 'X2年度', value: '完成工事高 806,400千円 ／ 完成工事原価 632,520千円' },
        { label: 'X3年度', value: '完成工事高 616,000千円 ／ 完成工事原価 483,280千円' },
      ],
      steps: [
        {
          title: '変更後の見積総原価(1,201,200)を使って累計完成工事高を算出',
          formula: 'X1完了 = 1,540,000×(88,200÷1,155,000) = 117,600。X2末累計 = 1,540,000×((88,200+632,520)÷1,201,200) = 1,540,000×0.6 = 924,000 → X2 = 924,000 − 117,600 = 806,400千円',
          detail: 'X3完成時＝1,540,000 − 924,000 = 616,000千円。原価は各年度実際発生額(632,520と483,280)をそのまま計上！',
        },
      ],
      tacPoint: '見積変更は遡及修正せず「変更後の最新見積総原価」で当期末累計収益を計算し、過年度計上済額を引いて当期へ反映する（キャッチアップ方式）。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '進捗度の公式で一番やりがちなミスは、X2の分子に「X2発生原価632,520だけ」を入れてしまうこと！分子は必ず「X1+X2の累計原価720,720」を入れること！',
      ],
      commonTraps: ['分子に当期原価だけを入れてしまいX1分が抜けるミス。'],
      guideTopicIds: ['ch10-3'],
      companionIds: ['bk-ex-ch10-6', 'bk-wb-ch10-3'],
    },
  },
  {
    id: 'bk-wb-ch10-3',
    kind: 'workbook',
    chapter: 10,
    chapterTitle: '工事契約',
    problemNumber: '問題 10-3',
    title: '工事損失引当金',
    difficulty: '基礎',
    rank: 'A',
    targetMinutes: 6,
    pageRef: '問題集 p.33 / 解答 p.145-146 / 答案 p.37',
    promptLead: '工事Aに係るX2年度における工事損失引当金の金額を求めなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【資料1〜3】',
        items: [
          { id: 'm1-1', text: '工事収益総額 50,000千円 ／ 当初見積総工事原価 45,000千円（X2年度に 55,000千円へ増加）。' },
          { id: 'm1-2', text: '各年度原価：X1実績 13,500千円 ／ X2実績 26,100千円 ／ X3見積 15,400千円（合計 55,000千円）。' },
          { id: 'm1-3', text: '原価比例法（コストに基づくインプット法）を適用。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'kv_list',
        title: '解答欄',
        items: [{ id: 'prov', prompt: '工事損失引当金', suffix: '千円', answer: '1400' }],
      },
    ],
    solution: {
      summaryAnswers: [{ label: '工事損失引当金（X2年度末）', value: '1,400千円' }],
      steps: [
        {
          title: '工事全体が赤字なら、来期(X3)に出る予定の赤字分をX2末に引当計上！',
          formula: '工事全体損失 = 50,000 − 55,000 = △5,000。X1収益 = 50,000×(13,500/45,000) = 15,000（X1利益+1,500）。X2末累計収益 = 50,000×(39,600/55,000) = 36,000 → X2収益 = 21,000（X2損失△5,100）。X2末累計損益 = +1,500−5,100 = △3,600。今後見込まれる損失 = 5,000 − 3,600 = 1,400千円！',
          detail: '超検算法：来期(X3)の未計上収益(50,000−36,000＝14,000) − 来期(X3)の見積原価(15,400) ＝ △1,400 → 引当金 1,400千円！',
        },
      ],
      tacPoint: '「工事損失引当金＝工事総損失額−当期末までに計上済の累積損失（＋なら加算）」、別解＝「残期間の収益−残期間の見積原価」！',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '【爆速検算ワザ】来期X3の数字だけで一発確認できる！X3収益＝50,000−36,000＝14,000、X3原価＝15,400 → 14,000−15,400＝1,400の赤字。これを前倒しで計上するから工事損失引当金は1,400千円！',
      ],
      commonTraps: ['X1の利益1,500を考慮せず、工事総損失5,000からX2損失5,100を引いてしまうミス。'],
      guideTopicIds: ['ch10-3'],
      companionIds: ['bk-ex-ch10-7'],
    },
  },

  // =========================================================================
  // Chapter 11: 税金 (問1〜問8)
  // =========================================================================
  {
    id: 'bk-wb-ch11-1',
    kind: 'workbook',
    chapter: 11,
    chapterTitle: '税金',
    problemNumber: '問題 11-1',
    title: '租税公課',
    difficulty: '基礎',
    rank: 'A',
    targetMinutes: 4,
    pageRef: '問題集 p.34 / 解答 p.147-148 / 答案 p.38',
    promptLead: '下記の【資料】に基づいて、決算整理後残高試算表を示しなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【資料1・2】',
        items: [
          { id: 'm1-1', text: '前T/B（単位：千円）：現金預金 536,760 ／ 貯蔵品 14,520（前期末残高）／ 営業費 5,533,800' },
          { id: 'm1-2', text: '1 期末に金庫内で郵便切手 930千円、収入印紙 1,500千円を発見（購入時に営業費へ計上済）。' },
          { id: 'm1-3', text: '2 貯蔵品の実地棚卸高は 15,960千円（切手・印紙は含まれていない）。未使用分は資産計上する。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'table',
        title: '決算整理後残高試算表',
        unitNote: '単位：千円',
        headers: ['勘定科目', '金額'],
        rows: [
          { id: 'tb1', cells: [{ value: '現金預金' }, { isBlank: true, answer: '536760', align: 'right' }] },
          { id: 'tb2', cells: [{ value: '貯蔵品' }, { isBlank: true, answer: '18390', align: 'right' }] },
          { id: 'tb3', cells: [{ value: '営業費' }, { isBlank: true, answer: '5529930', align: 'right' }] },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '貯蔵品（後T/B）', value: '18,390千円（15,960 + 930 + 1,500）' },
        { label: '営業費（後T/B）', value: '5,529,930千円（5,533,800 + 14,520 − 18,390）' },
      ],
      steps: [
        {
          title: '切手・印紙は通貨代用証券ではない→現金ではなく「貯蔵品」！',
          formula: '仕訳：営業費 14,520 / 貯蔵品 14,520、貯蔵品 18,390 / 営業費 18,390',
          detail: '三分法のし・く・り・く・しと全く同じ処理！租税公課勘定がない問題では営業費勘定で処理する。',
        },
      ],
      tacPoint: '切手・収入印紙は金庫にあっても「現金」に含めず、未使用分を「貯蔵品」に振り替える！',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '「金庫から切手や収入印紙が見つかった」→ 3級で習った通貨代用証券(他人振出小切手・配当金領収証等)と絶対に混ぜない！切手・印紙は貯蔵品なので「現金預金536,760」は動かさない！',
      ],
      commonTraps: ['収入印紙・切手を現金預金に足してしまうミス。'],
      guideTopicIds: ['ch11-1'],
      companionIds: ['bk-ex-ch11-1'],
    },
  },
  {
    id: 'bk-wb-ch11-2',
    kind: 'workbook',
    chapter: 11,
    chapterTitle: '税金',
    problemNumber: '問題 11-2',
    title: '消費税等(1)',
    difficulty: '基礎',
    rank: 'A',
    targetMinutes: 6,
    pageRef: '問題集 p.34 / 解答 p.148-149 / 答案 p.38',
    promptLead: '下記の【資料】に基づいて仕訳を示しなさい（税抜方式・税率10%）。',
    materials: [
      {
        id: 'm1',
        heading: '【資料】',
        items: [
          { id: 'm1-1', text: '(1) 商品 18,000円（税抜価格）を掛けで売り上げた。' },
          { id: 'm1-2', text: '(2) 商品 12,000円（税抜価格）を掛けで仕入れた。' },
          { id: 'm1-3', text: '(3) 営業費 3,600円（税抜価格）を現金で支払った。' },
          { id: 'm1-4', text: '(4) 上記(1)〜(3)に基づいて、決算で未払消費税等を計上した。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '仕訳',
        unitNote: '単位：円',
        rows: [
          { id: 'j1', label: '(1)', debitAccAnswer: '売掛金', debitAmtAnswer: '19800', creditAccAnswer: '売上/仮受消費税等', creditAmtAnswer: '18000/1800', rowHint: '貸方：売上 18,000 / 仮受消費税等 1,800' },
          { id: 'j2', label: '(2)', debitAccAnswer: '仕入/仮払消費税等', debitAmtAnswer: '12000/1200', creditAccAnswer: '買掛金', creditAmtAnswer: '13200', rowHint: '借方：仕入 12,000 / 仮払消費税等 1,200' },
          { id: 'j3', label: '(3)', debitAccAnswer: '営業費/仮払消費税等', debitAmtAnswer: '3600/360', creditAccAnswer: '現金', creditAmtAnswer: '3960', rowHint: '借方：営業費 3,600 / 仮払消費税等 360' },
          { id: 'j4', label: '(4)', debitAccAnswer: '仮受消費税等', debitAmtAnswer: '1800', creditAccAnswer: '仮払消費税等/未払消費税等', creditAmtAnswer: '1560/240', rowHint: '貸方：仮払消費税等 1,560 / 未払消費税等 240' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [{ label: '(4) 決算相殺', value: '仮受消費税等 1,800 ／ 仮払消費税等 1,560・未払消費税等 240' }],
      steps: [
        {
          title: '税抜方式の基本：仮受・仮払を別建てし決算で差額を未払（又は未収）へ',
          detail: '仮払消費税等＝1,200+360＝1,560、仮受消費税等＝1,800。預かった分が多いので差額240円を「未払消費税等」にする。',
        },
      ],
      tacPoint: '税抜方式では「仮払消費税等」「仮受消費税等」を決算で必ず相殺ゼロにする。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '税込方式(問題11-5)と比較！税抜方式はP/Lの売上・仕入・営業費に消費税を入れない(18,000 / 12,000 / 3,600)。',
      ],
      commonTraps: ['(3)で営業費にまで消費税を掛け忘れて現金3,600にしてしまうミス。'],
      guideTopicIds: ['ch11-2'],
      companionIds: ['bk-ex-ch11-2', 'bk-wb-ch11-5'],
    },
  },
  {
    id: 'bk-wb-ch11-3',
    kind: 'workbook',
    chapter: 11,
    chapterTitle: '税金',
    problemNumber: '問題 11-3',
    title: '消費税等(2)',
    difficulty: '基礎',
    rank: 'A',
    targetMinutes: 4,
    pageRef: '問題集 p.35 / 解答 p.149-150 / 答案 p.39',
    promptLead: '下記の【資料】に基づいて仕訳を示しなさい（税抜方式・税率10%・すべて税込価格）。',
    materials: [
      {
        id: 'm1',
        heading: '【資料】',
        items: [
          { id: 'm1-1', text: '(1) 商品 3,520円（税込）を返品した（代金未払）。' },
          { id: 'm1-2', text: '(2) 売上について 880円（税込）の値引きを行った（代金未収）。' },
          { id: 'm1-3', text: '(3) 前期発生売掛金 17,600円（税込）が貸し倒れた（貸倒引当金に不足なし）。' },
          { id: 'm1-4', text: '(4) 当期発生売掛金 4,400円（税込）が貸し倒れた。' },
          { id: 'm1-5', text: '(5) 当期の仮受消費税等は 24,000円、仮払消費税等は 30,400円と計算された。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '仕訳',
        unitNote: '単位：円',
        rows: [
          { id: 'j1', label: '(1)返品', debitAccAnswer: '買掛金', debitAmtAnswer: '3520', creditAccAnswer: '仕入/仮払消費税等', creditAmtAnswer: '3200/320', rowHint: '貸方：仕入 3,200 / 仮払消費税等 320' },
          { id: 'j2', label: '(2)値引', debitAccAnswer: '売上/仮受消費税等', debitAmtAnswer: '800/80', creditAccAnswer: '売掛金', creditAmtAnswer: '880', rowHint: '借方：売上 800 / 仮受消費税等 80' },
          { id: 'j3', label: '(3)前期貸倒', debitAccAnswer: '仮受消費税等/貸倒引当金', debitAmtAnswer: '1600/16000', creditAccAnswer: '売掛金', creditAmtAnswer: '17600', rowHint: '借方：仮受消費税等 1,600・貸倒引当金 16,000' },
          { id: 'j4', label: '(4)当期貸倒', debitAccAnswer: '仮受消費税等/貸倒損失', debitAmtAnswer: '400/4000', creditAccAnswer: '売掛金', creditAmtAnswer: '4400', rowHint: '借方：仮受消費税等 400・貸倒損失 4,000' },
          { id: 'j5', label: '(5)還付決算', debitAccAnswer: '仮受消費税等/未収消費税等', debitAmtAnswer: '24000/6400', creditAccAnswer: '仮払消費税等', creditAmtAnswer: '30400', rowHint: '借方：仮受消費税等 24,000・未収消費税等 6,400' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '貸倒れのポイント', value: '消費税分(1/11)は「仮受消費税等」を取り崩し、税抜本体だけ貸倒引当金・貸倒損失！' },
        { label: '還付時', value: '仮払＞仮受なら借方に「未収消費税等 6,400」' },
      ],
      steps: [
        {
          title: '税込から消費税の抜出し式：税込 × 0.1 ÷ 1.1（＝÷11）',
          formula: '17,600 ÷ 11 = 1,600円（仮受消費税等） → 残 16,000円（貸倒引当金）',
          detail: '貸し倒れて回収できなかった消費税は国に納めなくてよい（貸倒税額控除）ため、「仮受消費税等」を減額し、貸倒引当金も税抜16,000円しか使わない！',
        },
      ],
      tacPoint: '税抜方式の貸倒時は、売掛金の10/110（1/11）の「仮受消費税等」を減らす点を超確実に覚える。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '税込金額の消費税＝「÷1.1 × 0.1」＝電卓なら「÷ 11」！また、貸倒引当金は最初から税抜売掛金(16,000)に対して設定されているわけではない場合でも、貸倒時は仮受1,600を取り崩す！',
      ],
      commonTraps: ['(3)で貸倒引当金17,600全額を取り崩して仮受消費税等を取り崩し忘れるミス。'],
      guideTopicIds: ['ch11-2'],
      companionIds: ['bk-ex-ch11-3', 'bk-ex-ch11-4'],
    },
  },
  {
    id: 'bk-wb-ch11-4',
    kind: 'workbook',
    chapter: 11,
    chapterTitle: '税金',
    problemNumber: '問題 11-4',
    title: '消費税等(3)',
    difficulty: '基礎',
    rank: 'A',
    targetMinutes: 6,
    pageRef: '問題集 p.35 / 解答 p.151-152 / 答案 p.40',
    promptLead: '下記の(1)（車両売却）及び(2)（備品買換え）に関する仕訳を示しなさい（税抜方式・税率10%・会計期間4/1〜3/31・直接控除法は減価償却累計額を使う※問題指示は「記帳方法は間接控除法」）。',
    materials: [
      {
        id: 'm1',
        heading: '【資料】取引データ',
        items: [
          { id: 'm1-1', text: '(1) 車両（取得原価 30,000千円 税抜・期首減価償却累計額 14,400千円・耐用5年定額法・残存価額10%・間接控除法）を当期7/20（4か月経過）に 16,170千円（税込）で現金売却。' },
          { id: 'm1-2', text: '(2) 備品（取得原価 48,000千円 税抜・期首帳簿価額 27,000千円・償却率0.25定率法・直接控除法）を当期9/10（6か月経過）に下取りに出し、定価 60,000千円（税抜）の新備品を取得。下取価額 23,430千円（税込）、差額は現金預金から振込。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '仕訳',
        unitNote: '単位：千円',
        rows: [
          { id: 'j1a', label: '(1)売却借方', debitAccAnswer: '減価償却累計額/減価償却費/現金預金', debitAmtAnswer: '14400/1800/16170', creditAccAnswer: '車両/仮受消費税等/固定資産売却益', creditAmtAnswer: '30000/1470/900', rowHint: '借方：累計14,400・償却費1,800・現金16,170 ／ 貸方：車両30,000・仮受1,470・売却益900' },
          { id: 'j2a', label: '(2)買換借方', debitAccAnswer: '減価償却費/固定資産売却損/仮払消費税等/備品', debitAmtAnswer: '3375/2325/6000/60000', creditAccAnswer: '備品/仮受消費税等/現金預金', creditAmtAnswer: '27000/2130/42570', rowHint: '借方：償却3,375・売却損2,325・仮払6,000・備品60,000 ／ 貸方：備品27,000・仮受2,130・現金42,570' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '(1) 車両売却益（税抜）', value: '税抜売却額 14,700 − 帳簿 (30,000−14,400−1,800=13,800) ＝ 900千円' },
        { label: '(2) 備品買換え', value: '償却費 3,375 ／ 売却損 2,325 ／ 仮払 6,000 ／ 仮受 2,130 ／ 支払 42,570' },
      ],
      steps: [
        {
          title: '固定資産の買換え＝「旧資産の売却」と「新資産の購入」の2取引に分解！',
          formula: '旧備品売却：税抜下取 23,430÷1.1 = 21,300（仮受 2,130）。期中償却 = 27,000×0.25×6/12 = 3,375 → 売却直前帳簿 = 23,625 → 売却損 2,325。新備品購入：本体60,000 ＋ 仮払6,000 ＝ 税込66,000 − 税込下取23,430 ＝ 支払 42,570！',
          detail: '仮払消費税等(6,000)と仮受消費税等(2,130)を相殺せず「両建て」で仕訳する点に注意！',
        },
      ],
      tacPoint: '買換えの消費税計算は「新購入(仮払)」と「旧売却(仮受)」を相殺せずに分けて計上する！',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '「売却益(900)や売却損(2,325)」に消費税はかからない！消費税は「売却収入(16,170の1/11=1,470)」と「購入価額(60,000の10%=6,000)」にかかる！',
      ],
      commonTraps: ['仮払6,000と仮受2,130を勝手に相殺して仮払3,870としてしまうミス。'],
      guideTopicIds: ['ch11-2'],
      companionIds: ['bk-ex-ch11-5'],
    },
  },
  {
    id: 'bk-wb-ch11-5',
    kind: 'workbook',
    chapter: 11,
    chapterTitle: '税金',
    problemNumber: '問題 11-5',
    title: '消費税等(4)',
    difficulty: '応用',
    rank: 'B',
    targetMinutes: 6,
    pageRef: '問題集 p.36 / 解答 p.152-153 / 答案 p.40',
    promptLead: '下記の【資料】に基づいて仕訳を示しなさい（税込方式・税率10%）。',
    materials: [
      {
        id: 'm1',
        heading: '【資料】',
        items: [
          { id: 'm1-1', text: '(1) 商品 18,000円（税抜）を掛けで売り上げた。 (2) 商品 12,000円（税抜）を掛けで仕入れた。' },
          { id: 'm1-2', text: '(3) 営業費 3,600円（税抜）を現金で支払った。 (4) 決算で未払消費税等 240円を計上した。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '仕訳（税込方式）',
        unitNote: '単位：円',
        rows: [
          { id: 'j1', label: '(1)', debitAccAnswer: '売掛金', debitAmtAnswer: '19800', creditAccAnswer: '売上', creditAmtAnswer: '19800' },
          { id: 'j2', label: '(2)', debitAccAnswer: '仕入', debitAmtAnswer: '13200', creditAccAnswer: '買掛金', creditAmtAnswer: '13200' },
          { id: 'j3', label: '(3)', debitAccAnswer: '営業費', debitAmtAnswer: '3960', creditAccAnswer: '現金', creditAmtAnswer: '3960' },
          { id: 'j4', label: '(4)', debitAccAnswer: '租税公課', debitAmtAnswer: '240', creditAccAnswer: '未払消費税等', creditAmtAnswer: '240' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [{ label: '税込方式の決算', value: '租税公課 240 ／ 未払消費税等 240' }],
      steps: [
        {
          title: '税込方式はすべて税込金額で記帳し、決算は「租税公課／未払消費税等」',
          detail: '問題文の金額が「税抜価格」で与えられていても、税込方式なら×1.1して仕訳する（収益認識基準適用企業は税込不可）。',
        },
      ],
      tacPoint: '税込方式では仮払消費税等と仮受消費税等は一切登場しない。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '問題11-2(税抜)とまったく同じ取引だが、資料が「18,000円(税抜)」と書かれているので、税込方式では×1.1の19,800円で売上を立てる点に引っかからないように！',
      ],
      commonTraps: ['18,000のまま仕訳したり、決算で仮受・仮払を出してしまうミス。'],
      guideTopicIds: ['ch11-2'],
      companionIds: ['bk-ex-ch11-8', 'bk-wb-ch11-2'],
    },
  },
  {
    id: 'bk-wb-ch11-6',
    kind: 'workbook',
    chapter: 11,
    chapterTitle: '税金',
    problemNumber: '問題 11-6',
    title: '法人税等',
    difficulty: '基礎',
    rank: 'A',
    targetMinutes: 4,
    pageRef: '問題集 p.36 / 解答 p.153-155 / 答案 p.41',
    promptLead: '問1（一勘定制）及び問2（二勘定制）について、各時点の仕訳を示しなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【資料】',
        items: [
          { id: 'm1-1', text: '(1) X1/11/20：中間申告を行い、法人税等 4,500千円を現金預金で納付。' },
          { id: 'm1-2', text: '(2) X2/3/31：当期の法人税等の年税額は 15,000千円である。' },
          { id: 'm1-3', text: '(3) X2/5/25：前期分の法人税等について確定申告・納付を現金預金で行った。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '問1 一勘定制（単位：千円）',
        unitNote: '単位：千円',
        rows: [
          { id: 'q1-1', label: '(1) X1/11/20', debitAccAnswer: '法人税等', debitAmtAnswer: '4500', creditAccAnswer: '現金預金', creditAmtAnswer: '4500' },
          { id: 'q1-2', label: '(2) X2/3/31', debitAccAnswer: '法人税等', debitAmtAnswer: '10500', creditAccAnswer: '未払法人税等', creditAmtAnswer: '10500' },
          { id: 'q1-3', label: '(3) X2/5/25', debitAccAnswer: '未払法人税等', debitAmtAnswer: '10500', creditAccAnswer: '現金預金', creditAmtAnswer: '10500' },
        ],
      },
      {
        kind: 'journal',
        title: '問2 二勘定制（単位：千円）',
        unitNote: '単位：千円',
        rows: [
          { id: 'q2-1', label: '(1) X1/11/20', debitAccAnswer: '仮払法人税等', debitAmtAnswer: '4500', creditAccAnswer: '現金預金', creditAmtAnswer: '4500' },
          { id: 'q2-2', label: '(2) X2/3/31', debitAccAnswer: '法人税等', debitAmtAnswer: '15000', creditAccAnswer: '仮払法人税等/未払法人税等', creditAmtAnswer: '4500/10500', rowHint: '貸方：仮払法人税等 4,500 / 未払法人税等 10,500' },
          { id: 'q2-3', label: '(3) X2/5/25', debitAccAnswer: '未払法人税等', debitAmtAnswer: '10500', creditAccAnswer: '現金預金', creditAmtAnswer: '10500' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '一勘定制 vs 二勘定制', value: 'どちらもP/L法人税等は15,000千円、B/S未払法人税等は10,500千円で一致！' },
      ],
      steps: [
        {
          title: '中間納付時に何を使うかの違い',
          detail: '一勘定制は中間から「法人税等 4,500」を使うので決算は差額10,500のみ計上。二勘定制は中間を「仮払法人税等 4,500」にし決算で年税額15,000全額を計上する。',
        },
      ],
      tacPoint: '前T/Bを見て「仮払法人税等」があれば二勘定制、なければ（または法人税等があれば）一勘定制！',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '3級・2級は主に「二勘定制（仮払法人税等）」だが、簿記論の本試験では「一勘定制」も頻出！決算時の計上額(10,500 vs 15,000)を取り違えると一発アウトなので注意！',
      ],
      commonTraps: ['一勘定制なのに決算で15,000円計上してしまうミス（合計19,500になってしまう）。'],
      guideTopicIds: ['ch11-3'],
      companionIds: ['bk-ex-ch11-6', 'bk-wb-ch11-7'],
    },
  },
  {
    id: 'bk-wb-ch11-7',
    kind: 'workbook',
    chapter: 11,
    chapterTitle: '税金',
    problemNumber: '問題 11-7',
    title: '源泉所得税等(1)',
    difficulty: '基礎',
    rank: 'A',
    targetMinutes: 3,
    pageRef: '問題集 p.36 / 解答 p.155-156 / 答案 p.42',
    promptLead: '次の取引の仕訳を示しなさい（仮払法人税等勘定を用いること）。',
    materials: [
      {
        id: 'm1',
        heading: '取引資料',
        items: [
          { id: 'm1-1', text: '(1) 法人税等の中間納付として 1,250千円を現金で支払った。' },
          { id: 'm1-2', text: '(2) 所有する株式に対して配当金領収証 200千円（源泉所得税 50千円控除後）を受け取った。' },
          { id: 'm1-3', text: '(3) 当期の法人税等の年税額が 2,000千円となった（源泉所得税は全額法人税等から控除できる）。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '仕訳',
        unitNote: '単位：千円',
        rows: [
          { id: 'j1', label: '(1)', debitAccAnswer: '仮払法人税等', debitAmtAnswer: '1250', creditAccAnswer: '現金', creditAmtAnswer: '1250' },
          { id: 'j2', label: '(2)', debitAccAnswer: '現金/仮払法人税等', debitAmtAnswer: '200/50', creditAccAnswer: '受取配当金', creditAmtAnswer: '250', rowHint: '借方：現金 200・仮払法人税等 50' },
          { id: 'j3', label: '(3)', debitAccAnswer: '法人税等', debitAmtAnswer: '2000', creditAccAnswer: '仮払法人税等/未払法人税等', creditAmtAnswer: '1300/700', rowHint: '貸方：仮払法人税等 1,300 / 未払法人税等 700' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [{ label: '(3) 決算整理', value: '法人税等 2,000 ／ 仮払法人税等 1,300・未払法人税等 700' }],
      steps: [
        {
          title: '配当の源泉所得税＝法人税の前払い＝「仮払法人税等」！',
          detail: '配当金領収証は「現金 200」。天引きされた50は法人税の前払いなので「仮払法人税等 50」とし、受取配当金は税引前総額の250にする！',
        },
      ],
      tacPoint: '受取配当金は必ず「源泉徴収前の総額(250)」で計上し、源泉税50は仮払法人税等へ。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '「仮払金」や「租税公課」ではなく『仮払法人税等』！だから決算では中間納付1,250＋源泉税50＝1,300をまとめて法人税等から引く！',
      ],
      commonTraps: ['(2)で受取配当金を200にしてしまったり、未払法人税等を750にしてしまうミス。'],
      guideTopicIds: ['ch11-3'],
      companionIds: ['bk-ex-ch11-7', 'bk-wb-ch11-8'],
    },
  },
  {
    id: 'bk-wb-ch11-8',
    kind: 'workbook',
    chapter: 11,
    chapterTitle: '税金',
    problemNumber: '問題 11-8',
    title: '源泉所得税等(2)',
    difficulty: '基礎',
    rank: 'A',
    targetMinutes: 3,
    pageRef: '問題集 p.37 / 解答 p.156-157 / 答案 p.42',
    promptLead: '下記の【資料】に基づいて、決算整理後残高試算表を示しなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【資料1・2】',
        items: [
          { id: 'm1-1', text: '前T/B（単位：千円）：仮払金 335 ／ 受取利息配当金 200' },
          { id: 'm1-2', text: '(1) 仮払金 335千円は、法人税等の中間申告納付額である。' },
          { id: 'm1-3', text: '(2) 受取利息配当金 200千円は、源泉所得税 50千円控除後の金額で計上されているが、税引前の金額に修正する（全額法人税等から控除可）。' },
          { id: 'm1-4', text: '(3) 法人税等の額が 750千円となるように確定申告納付額を未払計上する。' },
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
          { id: 'tb1', cells: [{ value: '法人税等' }, { isBlank: true, answer: '750', align: 'right' }, { value: '未払法人税等' }, { isBlank: true, answer: '365', align: 'right' }] },
          { id: 'tb2', cells: [{ value: '' }, { value: '' }, { value: '受取利息配当金' }, { isBlank: true, answer: '250', align: 'right' }] },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '法人税等 ／ 未払法人税等 ／ 受取利息配当金', value: '750千円 ／ 365千円 ／ 250千円' },
      ],
      steps: [
        {
          title: '仮払金335＋源泉税50＝385を控除して未払額365',
          formula: '未払法人税等 = 年税額 750 − 中間335 − 源泉50 = 365千円。受取利息配当金 = 200 + 50 = 250千円。',
          detail: '前T/Bの仮払金は全額法人税等へ振り替えられるため後T/Bには残らない。',
        },
      ],
      tacPoint: '受取利息配当金が税引後で計上されていたら（借）仮払法人税等 50 / （貸）受取利息配当金 50 で税引前へ戻す！',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '総合問題で超定番の形！受取利息配当金の横に「源泉所得税控除後」と書かれていたら、手取り80%（または84.685%）等から割り戻して税引前に直し、差額の源泉税を法人税の前払いから引く！',
      ],
      commonTraps: ['未払法人税等から源泉税50を引き忘れて415千円にしてしまうミス。'],
      guideTopicIds: ['ch11-3'],
      companionIds: ['bk-ex-ch11-7', 'bk-wb-ch11-7'],
    },
  },
];

import { BookkeepingCalcDetail } from './bookkeepingProfitLossTypes';

export const BOOKKEEPING_EX_CH10: BookkeepingCalcDetail[] = [
  {
    id: 'bk-ex-ch10-1',
    kind: 'example',
    chapter: 10,
    chapterTitle: '工事契約',
    problemNumber: '例題 10-1',
    title: '工事原価の会計処理（未成工事支出金T勘定）',
    difficulty: '例題',
    targetMinutes: 6,
    pageRef: '教科書 p.206〜207',
    promptLead: '次の資料に基づいて「未成工事支出金」勘定を作成し、(1)期首・(2)期中・(3)決算の仕訳も確認しなさい（単位：千円）。',
    materials: [
      {
        id: 'm1',
        heading: '【資料】（単位：千円）',
        items: [
          { id: 'm1-1', text: '期首試算表：材料貯蔵品 1,500 ／ 前払保険料 1,000 ／ 未払賃金 3,500' },
          { id: 'm1-2', text: '1. 材料貯蔵品・前払保険料・未払賃金の期首振戻処理を行う。' },
          { id: 'm1-3', text: '2. 材料 14,300千円を掛け（工事未払金）で購入した。' },
          { id: 'm1-4', text: '3. 賃金 82,500千円を現金で支払った。' },
          { id: 'm1-5', text: '4. 保険料 13,500千円を現金で支払った。' },
          { id: 'm1-6', text: '5. 決算整理：①未使用材料 1,000千円、②未払賃金 4,500千円、③前払保険料 2,500千円、④減価償却費 4,500千円（すべて工事関係）。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 't_account',
        title: '未成工事支出金勘定',
        accountName: '未成工事支出金',
        unitNote: '単位：千円',
        debitRows: [
          { id: 'd1', dateOrLabel: '期首', prefilledAccount: '材料貯蔵品', isAmountBlank: true, amountAnswer: '1500' },
          { id: 'd2', dateOrLabel: '期首', prefilledAccount: '前払保険料', isAmountBlank: true, amountAnswer: '1000' },
          { id: 'd3', dateOrLabel: '期中', prefilledAccount: '工事未払金', isAmountBlank: true, amountAnswer: '14300' },
          { id: 'd4', dateOrLabel: '期中', prefilledAccount: '現 金', isAmountBlank: true, amountAnswer: '96000' },
          { id: 'd5', dateOrLabel: '決算', prefilledAccount: '未払賃金', isAmountBlank: true, amountAnswer: '4500' },
          { id: 'd6', dateOrLabel: '決算', prefilledAccount: '減価償却累計額', isAmountBlank: true, amountAnswer: '4500' },
        ],
        creditRows: [
          { id: 'c1', dateOrLabel: '期首', prefilledAccount: '未払賃金', isAmountBlank: true, amountAnswer: '3500' },
          { id: 'c2', dateOrLabel: '決算', prefilledAccount: '材料貯蔵品', isAmountBlank: true, amountAnswer: '1000' },
          { id: 'c3', dateOrLabel: '決算', prefilledAccount: '前払保険料', isAmountBlank: true, amountAnswer: '2500' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [{ label: '当期発生工事原価（借方−貸方）', value: '121,800 − 7,000 ＝ 114,800千円' }],
      journals: [
        {
          subLabel: '(1)期首／(2)期中／(3)決算',
          lines: [
            { debitAcc: '未成工事支出金', debitAmt: '1,500', creditAcc: '材料貯蔵品', creditAmt: '1,500' },
            { debitAcc: '未払賃金', debitAmt: '3,500', creditAcc: '未成工事支出金', creditAmt: '3,500' },
            { debitAcc: '未成工事支出金', debitAmt: '1,000', creditAcc: '前払保険料', creditAmt: '1,000' },
            { debitAcc: '未成工事支出金', debitAmt: '14,300', creditAcc: '工事未払金', creditAmt: '14,300' },
            { debitAcc: '未成工事支出金', debitAmt: '96,000', creditAcc: '現金', creditAmt: '96,000' },
            { debitAcc: '材料貯蔵品', debitAmt: '1,000', creditAcc: '未成工事支出金', creditAmt: '1,000' },
            { debitAcc: '未成工事支出金', debitAmt: '4,500', creditAcc: '未払賃金', creditAmt: '4,500' },
            { debitAcc: '前払保険料', debitAmt: '2,500', creditAcc: '未成工事支出金', creditAmt: '2,500' },
            { debitAcc: '未成工事支出金', debitAmt: '4,500', creditAcc: '減価償却累計額', creditAmt: '4,500' },
          ],
        },
      ],
      steps: [
        {
          title: '建設業では材料費・労務費・経費をすべていったん「未成工事支出金」に集約する',
          formula: '現金合算：82,500＋13,500＝96,000千円 ／ 借方合計121,800 − 貸方合計7,000 ＝ 114,800千円',
          detail: '「期首T/Bに載っている勘定はすべて期首振戻しして、決算でまた期末残を引き出す」ため、借方と貸方の両方に材料・保険料・未払賃金が現れる！',
        },
      ],
      tacPoint: '買掛金→「工事未払金」、仕掛品→「未成工事支出金」、売掛金→「完成工事未収入金」。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '2級工業簿記の「仕掛品」が建設業では「未成工事支出金」。しかも2級工業と違って「材料・賃金・経費」を直接未成工事支出金に放り込むやり方が主流！',
      ],
      commonTraps: ['現金支払82,500と13,500の相手を「賃金・支払保険料」としてしまい、未成工事支出金に集約し忘れるミス。'],
      guideTopicIds: ['ch10-1'],
      companionIds: ['bk-ex-ch10-2'],
    },
  },
  {
    id: 'bk-ex-ch10-2',
    kind: 'example',
    chapter: 10,
    chapterTitle: '工事契約',
    problemNumber: '例題 10-2',
    title: '進捗度に基づき収益を認識する方法',
    difficulty: '例題',
    targetMinutes: 5,
    pageRef: '教科書 p.213〜215',
    promptLead: '次の資料に基づいて、X1年度・X2年度・X3年度（完成・引渡時）の仕訳を示しなさい（単位：千円）。',
    materials: [
      {
        id: 'm1',
        heading: '【資料】（単位：千円）',
        items: [
          { id: 'm1-1', text: '契約収益総額 50,000千円 ／ 当初見積工事原価総額 25,000千円（原価比例法で進捗度を見積もる）。契約時に前受金（未成工事受入金）12,500千円を受領。' },
          { id: 'm1-2', text: '発生原価（現金払い）：X1年度 7,500千円 ／ X2年度 12,000千円 ／ X3年度 5,500千円（X3年度に完成・引渡完了）。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '各年度の主要仕訳（単位：千円）',
        rows: [
          { id: 'x1-1', label: 'X1 前受', debitAccAnswer: '現金預金', debitAmtAnswer: '12500', creditAccAnswer: '未成工事受入金', creditAmtAnswer: '12500' },
          { id: 'x1-2', label: 'X1 原価支払', debitAccAnswer: '未成工事支出金', debitAmtAnswer: '7500', creditAccAnswer: '現金預金', creditAmtAnswer: '7500' },
          { id: 'x1-3', label: 'X1 決算原価', debitAccAnswer: '完成工事原価', debitAmtAnswer: '7500', creditAccAnswer: '未成工事支出金', creditAmtAnswer: '7500' },
          { id: 'x1-4', label: 'X1 決算収益', debitAccAnswer: '未成工事受入金', debitAmtAnswer: '12500', creditAccAnswer: '完成工事高', creditAmtAnswer: '15000', rowHint: '借方2行:未成工事受入金12,500・契約資産2,500' },
          { id: 'x1-5', label: 'X1 契約資産', debitAccAnswer: '契約資産', debitAmtAnswer: '2500', creditAccAnswer: '', creditAmtAnswer: '' },
          { id: 'x2-1', label: 'X2 支払/原価', debitAccAnswer: '完成工事原価', debitAmtAnswer: '12000', creditAccAnswer: '未成工事支出金', creditAmtAnswer: '12000' },
          { id: 'x2-2', label: 'X2 決算収益', debitAccAnswer: '契約資産', debitAmtAnswer: '24000', creditAccAnswer: '完成工事高', creditAmtAnswer: '24000' },
          { id: 'x3-1', label: 'X3 完成収益', debitAccAnswer: '契約資産', debitAmtAnswer: '11000', creditAccAnswer: '完成工事高', creditAmtAnswer: '11000' },
          { id: 'x3-2', label: 'X3 債権確定', debitAccAnswer: '完成工事未収入金', debitAmtAnswer: '37500', creditAccAnswer: '契約資産', creditAmtAnswer: '37500' },
          { id: 'x3-3', label: 'X3 完成原価', debitAccAnswer: '完成工事原価', debitAmtAnswer: '5500', creditAccAnswer: '未成工事支出金', creditAmtAnswer: '5500' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '完成工事高（X1／X2／X3）', value: '15,000千円 ／ 24,000千円 ／ 11,000千円' },
      ],
      steps: [
        {
          title: '原価比例法：累計進捗度×収益総額 − 過年度収益累計',
          formula: 'X1：7,500/25,000＝0.3 → 50,000×0.3＝15,000（前受12,500充当＋契約資産2,500）\nX2：(7,500+12,000)/25,000＝0.78 → 50,000×0.78−15,000＝24,000（契約資産累計26,500）\nX3：50,000−39,000＝11,000 → 引渡時に契約資産累計37,500を「完成工事未収入金」へ振替',
          detail: '完成引渡前までは「契約資産」、完成引渡で無条件請求権が確定したら「完成工事未収入金」に振り替える！',
        },
      ],
      tacPoint: '未成工事受入金（前受）があるときは先に全額充当し、超過分を「契約資産」にする。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: ['昔は最初から「完成工事未収入金」にしていたが、今は工事途中の分は「契約資産」を使い、引き渡した瞬間に「完成工事未収入金」に振り替える点が新しい！'],
      commonTraps: ['X2で累計率0.78を掛けた39,000円をそのまま仕訳し、X1分の15,000円を引き忘れるミス。'],
      guideTopicIds: ['ch10-2'],
      companionIds: ['bk-ex-ch10-3', 'bk-wb-ch10-1'],
    },
  },
  {
    id: 'bk-ex-ch10-3',
    kind: 'example',
    chapter: 10,
    chapterTitle: '工事契約',
    problemNumber: '例題 10-3',
    title: '完全に履行義務を充足した時点で収益を認識する方法',
    difficulty: '例題',
    targetMinutes: 3,
    pageRef: '教科書 p.217〜218',
    promptLead: '取引開始日から完全に履行義務を充足すると見込まれる時点までの期間がごく短い（引渡時点で一括認識する）場合、X1年度・X2年度の仕訳を示しなさい（単位：千円）。',
    materials: [
      {
        id: 'm1',
        heading: '【資料】（単位：千円）',
        items: [
          { id: 'm1-1', text: '工事収益総額 50,000千円 ／ 見積工事原価総額 25,000千円 ／ 契約時前受金 12,500千円' },
          { id: 'm1-2', text: 'X1年度発生原価：7,500千円（未完成） ／ X2年度発生原価：17,500千円（完成・引渡完了）' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '仕訳欄（単位：千円）',
        rows: [
          { id: 'x1-1', label: 'X1 前受金', debitAccAnswer: '現金預金', debitAmtAnswer: '12500', creditAccAnswer: '未成工事受入金', creditAmtAnswer: '12500' },
          { id: 'x1-2', label: 'X1 原価支払', debitAccAnswer: '未成工事支出金', debitAmtAnswer: '7500', creditAccAnswer: '現金預金', creditAmtAnswer: '7500' },
          { id: 'x1-3', label: 'X1 決算時', debitAccAnswer: '仕訳なし', debitAmtAnswer: '0', creditAccAnswer: '仕訳なし', creditAmtAnswer: '0' },
          { id: 'x2-1', label: 'X2 原価支払', debitAccAnswer: '未成工事支出金', debitAmtAnswer: '17500', creditAccAnswer: '現金預金', creditAmtAnswer: '17500' },
          { id: 'x2-2', label: 'X2 完成収益', debitAccAnswer: '未成工事受入金', debitAmtAnswer: '12500', creditAccAnswer: '完成工事高', creditAmtAnswer: '50000', rowHint: '借方2行:未成工事受入金12,500・完成工事未収入金37,500' },
          { id: 'x2-3', label: 'X2 売掛計上', debitAccAnswer: '完成工事未収入金', debitAmtAnswer: '37500', creditAccAnswer: '', creditAmtAnswer: '' },
          { id: 'x2-4', label: 'X2 完成原価', debitAccAnswer: '完成工事原価', debitAmtAnswer: '25000', creditAccAnswer: '未成工事支出金', creditAmtAnswer: '25000' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [{ label: 'X1決算／X2完成', value: 'X1収益0（未成工事支出金7,500のまま） ／ X2一括50,000・原価25,000' }],
      steps: [{ title: '期間がごく短い容認処理＝昔の工事完成基準と同じ', detail: 'X1期末は「未成工事支出金7,500」がB/Sに残り、完成したX2にまとめて全額を完成工事原価・完成工事高へ振り替える。' }],
      tacPoint: '完成・引渡時一括計上では「契約資産」は登場しない（いきなり完成工事未収入金）。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: ['X1期末の「未成工事支出金 7,500」は、一般商業でいう「繰越商品（棚卸資産）」と同じ役割。'],
      commonTraps: ['X1決算でも完成工事原価7,500に振り替えてしまうミス。'],
      guideTopicIds: ['ch10-2'],
      companionIds: ['bk-wb-ch10-1'],
    },
  },
  {
    id: 'bk-ex-ch10-4',
    kind: 'example',
    chapter: 10,
    chapterTitle: '工事契約',
    problemNumber: '例題 10-4',
    title: '原価回収基準',
    difficulty: '例題',
    targetMinutes: 3,
    pageRef: '教科書 p.219〜221',
    promptLead: '次の資料に基づいて、X1年度〜X3年度の各年度の完成工事高を求めなさい（単位：千円）。',
    materials: [
      {
        id: 'm1',
        heading: '【資料】（単位：千円）',
        items: [
          { id: 'm1-1', text: '請負金額 50,000千円（工期3年、一定の期間にわたり充足される履行義務）。' },
          { id: 'm1-2', text: '実際発生工事原価：X1年度 7,500千円 ／ X2年度 12,000千円 ／ X3年度 5,500千円（発生原価は全額回収見込み）。' },
          { id: 'm1-3', text: 'X1年度およびX2年度は進捗度を合理的に見積もることができないが、X3年度に完成・引渡しが完了した。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'kv_list',
        title: '各年度の完成工事高（単位：千円）',
        items: [
          { id: 'x1', prompt: 'X1年度', suffix: '千円', answer: '7500' },
          { id: 'x2', prompt: 'X2年度', suffix: '千円', answer: '12000' },
          { id: 'x3', prompt: 'X3年度', suffix: '千円', answer: '30500' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [{ label: 'X1／X2／X3 完成工事高', value: '7,500千円 ／ 12,000千円 ／ 30,500千円' }],
      steps: [
        {
          title: '原価回収基準＝「発生した原価のうち回収見込額だけを収益にする」',
          formula: 'X1＝7,500 ／ X2＝12,000（利益ゼロ）／ X3＝50,000 − (7,500＋12,000) ＝ 30,500（利益25,000がすべてX3に出る）',
          detail: '進捗率が分からないときは、せめて損益トントン（費用＝収益）として原価額だけを売上にするルール。',
        },
      ],
      tacPoint: '原価回収基準は「利益ゼロ・かかった原価同額を売上に」、完成年度に残りを一括認識！',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: ['2級までの「進捗度が分からない→全部工事完成基準(売上0)」は廃止され、今は「原価回収基準」か「容認(初期だけ0)」に変わった重要論点！'],
      commonTraps: ['X1・X2の完成工事高を0円にしてしまう昔の工事完成基準との混同。'],
      guideTopicIds: ['ch10-2'],
      companionIds: ['bk-wb-ch10-1'],
    },
  },
  {
    id: 'bk-ex-ch10-5',
    kind: 'example',
    chapter: 10,
    chapterTitle: '工事契約',
    problemNumber: '例題 10-5',
    title: '工事収益総額の変更',
    difficulty: '例題',
    targetMinutes: 4,
    pageRef: '教科書 p.223〜224',
    promptLead: '次の資料に基づいて、X1〜X3年度の各年度の完成工事高を求めなさい（単位：千円）。',
    materials: [
      {
        id: 'm1',
        heading: '【資料】（単位：千円）',
        items: [
          { id: 'm1-1', text: '当初契約：工事収益総額 50,000千円 ／ 見積工事原価総額 25,000千円（原価比例法）。' },
          { id: 'm1-2', text: '実際発生原価：X1年度 7,500千円 ／ X2年度 12,000千円（X2年度末に工事収益総額を 52,500千円に変更）／ X3年度 7,000千円（完成・引渡完了）。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'kv_list',
        title: '各年度の完成工事高（単位：千円）',
        items: [
          { id: 'x1', prompt: 'X1年度', suffix: '千円', answer: '15000' },
          { id: 'x2', prompt: 'X2年度', suffix: '千円', answer: '25950' },
          { id: 'x3', prompt: 'X3年度', suffix: '千円', answer: '11550' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [{ label: 'X1／X2／X3', value: '15,000千円 ／ 25,950千円 ／ 11,550千円' }],
      steps: [
        {
          title: 'X2以降は「変更後の工事収益総額 52,500千円」×累計進捗度 − 過年度収益',
          formula: 'X1＝50,000×(7,500/25,000)＝15,000\nX2＝52,500×(19,500/25,000)−15,000＝40,950−15,000＝25,950\nX3＝52,500−40,950＝11,550',
          detail: '見積変更は「過年度を遡及修正せず、当期にキャッチアップ（当期末累計−過年度累計）」で一発調整する！',
        },
      ],
      tacPoint: '必ず「変更後の収益総額×累計進捗度 − 前期までの累計額」。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: ['X3年度の実際発生原価7,000千円と足すと26,500千円（当初見積25,000と違う）になるが、完成引渡年度は進捗度100%なので「収益総額52,500 − 過年度40,950」だけでOK！'],
      commonTraps: ['X2だけの原価増分12,000/25,000を52,500に掛けてX1の増額分2,500×0.3＝750を落とし忘れるミス。'],
      guideTopicIds: ['ch10-3'],
      companionIds: ['bk-ex-ch10-6', 'bk-wb-ch10-2'],
    },
  },
  {
    id: 'bk-ex-ch10-6',
    kind: 'example',
    chapter: 10,
    chapterTitle: '工事契約',
    problemNumber: '例題 10-6',
    title: '見積工事原価総額の変更',
    difficulty: '例題',
    targetMinutes: 4,
    pageRef: '教科書 p.225〜226',
    promptLead: '次の資料に基づいて、X1〜X3年度の各年度の完成工事高を求めなさい（単位：千円）。',
    materials: [
      {
        id: 'm1',
        heading: '【資料】（単位：千円）',
        items: [
          { id: 'm1-1', text: '工事収益総額 50,000千円 ／ 当初見積工事原価総額 25,000千円（原価比例法）。' },
          { id: 'm1-2', text: '実際発生原価：X1年度 7,500千円 ／ X2年度 12,000千円（X2年度末に見積工事原価総額を 26,000千円に変更）／ X3年度 7,000千円（完成・引渡）。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'kv_list',
        title: '各年度の完成工事高（単位：千円）',
        items: [
          { id: 'x1', prompt: 'X1年度', suffix: '千円', answer: '15000' },
          { id: 'x2', prompt: 'X2年度', suffix: '千円', answer: '22500' },
          { id: 'x3', prompt: 'X3年度', suffix: '千円', answer: '12500' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [{ label: 'X1／X2／X3', value: '15,000千円 ／ 22,500千円 ／ 12,500千円' }],
      steps: [
        {
          title: '分母（見積工事原価総額）を26,000に入れ替えて累計進捗度を計算',
          formula: 'X1＝50,000×(7,500/25,000)＝15,000\nX2＝50,000×(19,500/26,000)−15,000＝37,500−15,000＝22,500\nX3＝50,000−37,500＝12,500',
          detail: 'X3完成時は見積原価が26,000でも実際総原価が26,500でも関係なく、未認識の残り12,500千円がすべて完成工事高になる！',
        },
      ],
      tacPoint: '「分子＝実際発生累計額」「分母＝最新の見積原価総額」。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: ['X3年度の計算で分母を「実際総原価26,500」に直して逆算しようとする受験生がいるが、完成引渡時は100%なので引き算一発が最速＆正確。'],
      commonTraps: ['X2でX1の7,500を割る分母は25,000のままにしてX2単年だけ12,000/26,000にしてしまうミス。'],
      guideTopicIds: ['ch10-3'],
      companionIds: ['bk-wb-ch10-2'],
    },
  },
  {
    id: 'bk-ex-ch10-7',
    kind: 'example',
    chapter: 10,
    chapterTitle: '工事契約',
    problemNumber: '例題 10-7',
    title: '工事損失引当金',
    difficulty: '例題',
    targetMinutes: 5,
    pageRef: '教科書 p.228〜229',
    promptLead: '次の資料に基づいて、X1〜X3年度の各年度の仕訳（原価支払時の仕訳は除く）を示しなさい（単位：千円）。',
    materials: [
      {
        id: 'm1',
        heading: '【資料】（単位：千円）',
        items: [
          { id: 'm1-1', text: '工事収益総額 15,000千円 ／ 当初見積工事原価総額 14,700千円（原価比例法）。' },
          { id: 'm1-2', text: '実際発生原価：X1年度 4,410千円 ／ X2年度 8,190千円（X2年度に見積工事原価総額が 15,750千円へ増加、請負金額据置）／ X3年度 3,150千円（完成・引渡）。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '各年度の仕訳（単位：千円）',
        rows: [
          { id: 'x1-1', label: 'X1 原価振替', debitAccAnswer: '完成工事原価', debitAmtAnswer: '4410', creditAccAnswer: '未成工事支出金', creditAmtAnswer: '4410' },
          { id: 'x1-2', label: 'X1 収益計上', debitAccAnswer: '契約資産', debitAmtAnswer: '4500', creditAccAnswer: '完成工事高', creditAmtAnswer: '4500' },
          { id: 'x2-1', label: 'X2 原価振替', debitAccAnswer: '完成工事原価', debitAmtAnswer: '8190', creditAccAnswer: '未成工事支出金', creditAmtAnswer: '8190' },
          { id: 'x2-2', label: 'X2 収益計上', debitAccAnswer: '契約資産', debitAmtAnswer: '7500', creditAccAnswer: '完成工事高', creditAmtAnswer: '7500' },
          { id: 'x2-3', label: 'X2 損失引当', debitAccAnswer: '完成工事原価', debitAmtAnswer: '150', creditAccAnswer: '工事損失引当金', creditAmtAnswer: '150' },
          { id: 'x3-1', label: 'X3 原価振替', debitAccAnswer: '完成工事原価', debitAmtAnswer: '3150', creditAccAnswer: '未成工事支出金', creditAmtAnswer: '3150' },
          { id: 'x3-2', label: 'X3 収益計上', debitAccAnswer: '契約資産', debitAmtAnswer: '3000', creditAccAnswer: '完成工事高', creditAmtAnswer: '3000' },
          { id: 'x3-3', label: 'X3 債権確定', debitAccAnswer: '完成工事未収入金', debitAmtAnswer: '15000', creditAccAnswer: '契約資産', creditAmtAnswer: '15000' },
          { id: 'x3-4', label: 'X3 引当取崩', debitAccAnswer: '工事損失引当金', debitAmtAnswer: '150', creditAccAnswer: '完成工事原価', creditAmtAnswer: '150' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [{ label: 'X2末 工事損失引当金繰入額', value: '150千円（借方：完成工事原価）' }],
      steps: [
        {
          title: '公式：工事損失引当金 ＝ 全体見込赤字 − 当期末までにすでに計上済みの赤字',
          formula: '①全体見込赤字：15,000 − 15,750 ＝ △750\n②X1損益＝4,500−4,410＝＋90 ／ X2損益＝7,500−8,190＝△690 → X2末累計損益＝△600\n③今後見込まれる残りの損失 ＝ 750 − 600 ＝ 150千円！',
          detail: 'X2の繰入もX3の取崩しも相手勘定は「完成工事原価」（売上原価に含める）である点が超重要！',
        },
      ],
      tacPoint: '「工事全体の損失750」をそのまま引当金にしない！すでに当期までに認識した△600を必ず引く。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '「工事全体の赤字750」と「X2末時点で将来のX3に残っている赤字150（=売上3,000−原価3,150）」の意味が一致する！未来のX3で出る赤字150だけを先取り計上するのが工事損失引当金。',
      ],
      commonTraps: ['引当金を全体損失の750円にしてしまうミス、または借方を「工事損失引当金繰入」としてしまうミス（本問のTAC解答は「完成工事原価」）。'],
      guideTopicIds: ['ch10-3'],
      companionIds: ['bk-wb-ch10-3'],
    },
  },
];

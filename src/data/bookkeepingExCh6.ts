import { BookkeepingCalcDetail } from './bookkeepingProfitLossTypes';

export const BOOKKEEPING_EX_CH6: BookkeepingCalcDetail[] = [
  {
    id: 'bk-ex-ch6-1',
    kind: 'example',
    chapter: 6,
    chapterTitle: '収益認識基準の会計処理',
    problemNumber: '例題 6-1',
    title: '変動対価（数量値引き・割戻し）',
    difficulty: '例題',
    targetMinutes: 3,
    pageRef: '教科書 p.109',
    promptLead: '次の取引について、X1年6月30日の仕訳を示しなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【取引】',
        items: [
          { id: 'm1-1', text: '当社はA社と商品（単価＠200円）の販売契約を締結。X2年3月31日までに累計1,000個を超えて販売した場合、1個あたり10円を遡及して割り戻す（値引きする）取り決めである。' },
          { id: 'm1-2', text: 'X1年6月30日に500個を掛けで販売した。なお、当期末までに累計1,000個を超える販売となる可能性が高いと見込まれている。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: 'X1年6月30日の仕訳',
        rows: [
          { id: 'j1', label: '売上計上', debitAccAnswer: '売掛金', debitAmtAnswer: '100000', creditAccAnswer: '売上', creditAmtAnswer: '95000', rowHint: '貸方2行:売上95,000／返金負債5,000' },
          { id: 'j2', label: '返金負債', debitAccAnswer: '', debitAmtAnswer: '', creditAccAnswer: '返金負債', creditAmtAnswer: '5000' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [{ label: 'X1/6/30', value: '売掛金 100,000 ／ 売上 95,000・返金負債 5,000' }],
      journals: [
        {
          lines: [
            { debitAcc: '売掛金', debitAmt: '100,000', creditAcc: '売上', creditAmt: '95,000' },
            { debitAcc: '', debitAmt: '', creditAcc: '返金負債', creditAmt: '5,000' },
          ],
        },
      ],
      steps: [
        {
          title: '請求額100,000円と予想割戻額5,000円を分ける',
          formula: '500個 × ＠200円 ＝ 100,000円（売掛金）／ 500個 × ＠10円 ＝ 5,000円（返金負債）→ 売上＝95,000円',
          detail: '権利を得ると見込まれない対価（割戻見込分）は収益に含めず「返金負債」とする。',
        },
      ],
      tacPoint: '変動対価で見込まれる割戻し分は、販売時に最初から売上から控除して「返金負債」に計上。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: ['3級では「実際に割戻した時に売上割戻（売上減少）」だったが、新基準では将来割戻す見込が高いなら販売時にあらかじめ「返金負債」を立てる！'],
      commonTraps: ['100,000円全額を売上にしてしまうミス。'],
      guideTopicIds: ['ch6-1'],
      companionIds: ['bk-wb-ch6-1'],
    },
  },
  {
    id: 'bk-ex-ch6-2',
    kind: 'example',
    chapter: 6,
    chapterTitle: '収益認識基準の会計処理',
    problemNumber: '例題 6-2',
    title: '収益認識基準（返品権付きの販売）',
    difficulty: '例題',
    targetMinutes: 4,
    pageRef: '教科書 p.110〜111',
    promptLead: '次の取引について、販売時の仕訳および売上総利益を求めなさい（売上原価対立法による）。',
    materials: [
      {
        id: 'm1',
        heading: '【取引】',
        items: [
          { id: 'm1-1', text: '当社は商品A（原価＠90円、売価＠150円）100個を現金 15,000円で販売した。' },
          { id: 'm1-2', text: '顧客は14日以内であれば返品し全額返金を受ける権利を有している。過去の経験等から、80個は返品されないと見込まれている（残り20個は返品見込み）。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '販売時の仕訳',
        rows: [
          { id: 'j1', label: '売上側', debitAccAnswer: '現金', debitAmtAnswer: '15000', creditAccAnswer: '売上', creditAmtAnswer: '12000', rowHint: '貸方2行:売上12,000／返金負債3,000' },
          { id: 'j2', label: '返金負債', debitAccAnswer: '', debitAmtAnswer: '', creditAccAnswer: '返金負債', creditAmtAnswer: '3000' },
          { id: 'j3', label: '原価側', debitAccAnswer: '売上原価', debitAmtAnswer: '7200', creditAccAnswer: '商品', creditAmtAnswer: '9000', rowHint: '借方2行:売上原価7,200／返品資産1,800' },
          { id: 'j4', label: '返品資産', debitAccAnswer: '返品資産', debitAmtAnswer: '1800', creditAccAnswer: '', creditAmtAnswer: '' },
        ],
      },
      {
        kind: 'kv_list',
        title: '売上総利益',
        items: [{ id: 'gp', prompt: '売上総利益', suffix: '円', answer: '4800' }],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '売上 ／ 返金負債', value: '12,000円 ／ 3,000円' },
        { label: '売上原価 ／ 返品資産 ／ 粗利', value: '7,200円 ／ 1,800円 ／ 4,800円' },
      ],
      journals: [
        {
          lines: [
            { debitAcc: '現金', debitAmt: '15,000', creditAcc: '売上', creditAmt: '12,000' },
            { debitAcc: '', debitAmt: '', creditAcc: '返金負債', creditAmt: '3,000' },
            { debitAcc: '売上原価', debitAmt: '7,200', creditAcc: '商品', creditAmt: '9,000' },
            { debitAcc: '返品資産', debitAmt: '1,800', creditAcc: '', creditAmt: '' },
          ],
        },
      ],
      steps: [
        {
          title: '返品されない80個だけ売上・売上原価にし、返品20個は資産・負債へ',
          formula: '売上＝80×150＝12,000 ／ 返金負債＝20×150＝3,000 ／ 売上原価＝80×90＝7,200 ／ 返品資産＝20×90＝1,800 ／ 売上総利益＝12,000−7,200＝4,800',
          detail: '「返金負債」は売価で、「返品資産」は原価で認識するのが鉄則！',
        },
      ],
      tacPoint: '返品資産（借方）は原価、返金負債（貸方）は売価。両建て処理が絶対ルール。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '返金負債3,000円（売価）と返品資産1,800円（原価）は絶対に相殺して「1,200円の純額」にしてはならない！',
      ],
      commonTraps: ['返品資産に売価3,000円を入れてしまうミス、または20個分の商品勘定9,000円から1,800円を抜き忘れるミス。'],
      guideTopicIds: ['ch6-1'],
      companionIds: ['bk-wb-ch6-2'],
    },
  },
  {
    id: 'bk-ex-ch6-3',
    kind: 'example',
    chapter: 6,
    chapterTitle: '収益認識基準の会計処理',
    problemNumber: '例題 6-3',
    title: '重要な金融要素（原則処理）',
    difficulty: '例題',
    targetMinutes: 4,
    pageRef: '教科書 p.113〜114',
    promptLead: '次の取引について、原則的な処理による(1)販売時、(2)X1年9月30日（満期日）回収時、(3)X1年6月30日（期日前・早期回収時）の仕訳を示しなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【取引】',
        items: [
          { id: 'm1-1', text: '(1) X1年4月1日：商品 42,000円を掛け販売した（支払期日：X1年9月30日）。なお、現金販売価格は 40,000円であり、差額 2,000円は6カ月分の金利相当額である。' },
          { id: 'm1-2', text: '(2) X1年9月30日：期日通りに現金 42,000円を回収した。' },
          { id: 'm1-3', text: '(3) （(2)の代わりに）X1年6月30日に早期回収したため、未経過利息 1,000円を割引（免除）し、現金 41,000円を受け取った。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '原則処理（金利部分を区分する）',
        rows: [
          { id: 'j1', label: '(1) X1/4/1', debitAccAnswer: '売掛金', debitAmtAnswer: '40000', creditAccAnswer: '売上', creditAmtAnswer: '40000' },
          { id: 'j2', label: '(2) X1/9/30 利息', debitAccAnswer: '売掛金', debitAmtAnswer: '2000', creditAccAnswer: '受取利息', creditAmtAnswer: '2000' },
          { id: 'j3', label: '(2) X1/9/30 回収', debitAccAnswer: '現金預金', debitAmtAnswer: '42000', creditAccAnswer: '売掛金', creditAmtAnswer: '42000' },
          { id: 'j4', label: '(3) X1/6/30 利息', debitAccAnswer: '売掛金', debitAmtAnswer: '1000', creditAccAnswer: '受取利息', creditAmtAnswer: '1000' },
          { id: 'j5', label: '(3) X1/6/30 回収', debitAccAnswer: '現金預金', debitAmtAnswer: '41000', creditAccAnswer: '売掛金', creditAmtAnswer: '41000' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '(1) 販売時', value: '売掛金 40,000 ／ 売上 40,000' },
        { label: '(2) 満期回収', value: '売掛金2,000/受取利息2,000 ＆ 現金預金42,000/売掛金42,000' },
        { label: '(3) 早期回収', value: '売掛金1,000/受取利息1,000 ＆ 現金預金41,000/売掛金41,000' },
      ],
      steps: [
        {
          title: '現金販売価格で売上を立て、経過期間に応じた利息を「受取利息」に',
          detail: '原則処理では売上高から金融要素（金利）を切り離す。早期回収なら「経過した3カ月分1,000円だけ受取利息」にするため売上割引という費用科目は登場しない！',
        },
      ],
      tacPoint: '原則処理では「売上割引」は出ない！現金価格40,000＋経過利息＝回収額。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '昔の2級では「売上割引（営業外費用）」があったが、現在は原則「売上と受取利息に分ける」、または「売上高の減額（容認）」に統一されている！',
      ],
      commonTraps: ['(3)で旧基準の「売上割引 1,000円」を使ってしまうミス。'],
      guideTopicIds: ['ch6-2'],
      companionIds: ['bk-ex-ch6-4', 'bk-wb-ch6-3', 'bk-wb-ch6-4'],
    },
  },
  {
    id: 'bk-ex-ch6-4',
    kind: 'example',
    chapter: 6,
    chapterTitle: '収益認識基準の会計処理',
    problemNumber: '例題 6-4',
    title: '重要な金融要素（容認処理：1年以内）',
    difficulty: '例題',
    targetMinutes: 3,
    pageRef: '教科書 p.114〜115',
    promptLead: '例題6-3と同じ資料について、回収期間が1年以内であるため重要な金融要素の調整を行わない容認処理による(1)〜(3)の仕訳を示しなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【取引】',
        items: [
          { id: 'm1-1', text: '(1) X1年4月1日：掛売価 42,000円（現金価格40,000円、期日6カ月後）で販売。' },
          { id: 'm1-2', text: '(2) X1年9月30日：42,000円を回収。' },
          { id: 'm1-3', text: '(3) X1年6月30日：1,000円を割り引いて 41,000円を早期回収。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '容認処理（金利調整しない）',
        rows: [
          { id: 'j1', label: '(1) X1/4/1', debitAccAnswer: '売掛金', debitAmtAnswer: '42000', creditAccAnswer: '売上', creditAmtAnswer: '42000' },
          { id: 'j2', label: '(2) X1/9/30', debitAccAnswer: '現金預金', debitAmtAnswer: '42000', creditAccAnswer: '売掛金', creditAmtAnswer: '42000' },
          { id: 'j3', label: '(3) X1/6/30', debitAccAnswer: '現金預金', debitAmtAnswer: '41000', creditAccAnswer: '売掛金', creditAmtAnswer: '42000', rowHint: '借方2行:現金預金41,000・売上1,000' },
          { id: 'j4', label: '(3) 割引分', debitAccAnswer: '売上', debitAmtAnswer: '1000', creditAccAnswer: '', creditAmtAnswer: '' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '(1) 販売時', value: '売掛金 42,000 ／ 売上 42,000' },
        { label: '(3) 早期回収', value: '現金預金 41,000・売上 1,000 ／ 売掛金 42,000' },
      ],
      steps: [
        {
          title: '容認処理では42,000円全額を売上にし、早期割引は「売上の直接減額」',
          detail: 'ここでも「売上割引」勘定ではなく「売上」を直接減額する点に注意。',
        },
      ],
      tacPoint: '1年以内は容認処理OK。ただし早期割引は営業外費用の売上割引ではなく「売上の減額」。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: ['簿記3級・旧2級の「売上割引」との最大の違いがここ！必ず「借方：売上 1,000」にすること。'],
      commonTraps: ['(3)の借方に「売上割引 1,000」や「支払利息 1,000」を書いてしまうミス。'],
      guideTopicIds: ['ch6-2'],
      companionIds: ['bk-wb-ch6-3', 'bk-wb-ch6-5'],
    },
  },
  {
    id: 'bk-ex-ch6-5',
    kind: 'example',
    chapter: 6,
    chapterTitle: '収益認識基準の会計処理',
    problemNumber: '例題 6-5',
    title: '顧客に支払われる対価',
    difficulty: '例題',
    targetMinutes: 4,
    pageRef: '教科書 p.117〜118',
    promptLead: '次の取引について、X4年4月1日およびX4年4月20日の仕訳を示しなさい（X社＝メーカー、Y社＝小売店）。',
    materials: [
      {
        id: 'm1',
        heading: '【取引】',
        items: [
          { id: 'm1-1', text: 'X4年4月1日：X社はY社と、今後1年間に最低 180,000円の商品を購入してもらう契約を結び、Y社の陳列棚変更に対する補償金 9,000円を現金預金で支払った（取引額に対する実質的な値引率は 5%＝9,000÷180,000）。' },
          { id: 'm1-2', text: 'X4年4月20日：Y社に商品Q 6,000円を掛けで販売した。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '仕訳欄',
        rows: [
          { id: 'j1', label: 'X4/4/1 支払時', debitAccAnswer: '前渡金', debitAmtAnswer: '9000', creditAccAnswer: '現金預金', creditAmtAnswer: '9000' },
          { id: 'j2', label: 'X4/4/20 販売', debitAccAnswer: '売掛金', debitAmtAnswer: '6000', creditAccAnswer: '売上', creditAmtAnswer: '6000' },
          { id: 'j3', label: 'X4/4/20 相殺', debitAccAnswer: '売上', debitAmtAnswer: '300', creditAccAnswer: '前渡金', creditAmtAnswer: '300' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: 'X4/4/1', value: '前渡金 9,000 ／ 現金預金 9,000' },
        { label: 'X4/4/20', value: '売掛金 6,000 ／ 売上 6,000 ＆ 売上 300 ／ 前渡金 300' },
      ],
      steps: [
        {
          title: '顧客への補償金は「費用」ではなく「売上の減額（＝値引きの先払い）」',
          formula: '値引率＝9,000÷180,000＝5% → 4/20売上6,000円に対応する値引＝6,000×5%＝300円',
          detail: '別個の財・サービスを受け取る対価でない限り、支払時は「前渡金」（資産）とし、売上が立つたびに5%ずつ取り崩して売上から差し引く！',
        },
      ],
      tacPoint: '陳列棚補償やリベートなど「顧客への支払い＝原則は売上の減額」。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: ['つい「販売費（広告宣伝費など）」で落としたくなるが、別個のサービスを受けていないなら値引きとみなして「前渡金→売上減額」にする。'],
      commonTraps: ['4/1に「広告宣伝費 9,000」などで費用処理してしまうミス。'],
      guideTopicIds: ['ch6-3'],
      companionIds: ['bk-wb-ch6-6'],
    },
  },
  {
    id: 'bk-ex-ch6-6',
    kind: 'example',
    chapter: 6,
    chapterTitle: '収益認識基準の会計処理',
    problemNumber: '例題 6-6',
    title: '履行義務全体に値引きを配分する場合',
    difficulty: '例題',
    targetMinutes: 4,
    pageRef: '教科書 p.121',
    promptLead: '次の契約について、当期に製品X・製品Yを納品し引き渡した時点の仕訳を示しなさい（代金はすべての引渡完了後に受け取るが、無条件の債権は納品ごとに行使でき売掛金とする）。',
    materials: [
      {
        id: 'm1',
        heading: '【資料】',
        items: [
          { id: 'm1-1', text: '当社は製品X・Y・Zの3点をセット価格 108,000円で販売する契約を締結した。' },
          { id: 'm1-2', text: '各製品の独立販売価格：製品X 48,000円 ／ 製品Y 45,000円 ／ 製品Z 27,000円（合計 120,000円、値引き 12,000円）' },
          { id: 'm1-3', text: '当期中に製品X・製品Yを納品し、製品Zは翌期納品予定である。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '当期（X・Y納品時）の仕訳',
        rows: [
          { id: 'j1', label: 'X・Y売上', debitAccAnswer: '売掛金', debitAmtAnswer: '83700', creditAccAnswer: '売上（製品X）', creditAmtAnswer: '43200', rowHint: '貸方2行:売上(製品X)43,200／売上(製品Y)40,500' },
          { id: 'j2', label: '製品Y分', debitAccAnswer: '', debitAmtAnswer: '', creditAccAnswer: '売上（製品Y）', creditAmtAnswer: '40500' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [{ label: 'X・Yの配分価格', value: '製品X 43,200円 ／ 製品Y 40,500円（計 83,700円）' }],
      steps: [
        {
          title: '独立販売価格の割合（108,000 ÷ 120,000 ＝ 0.9）で全体に配分',
          formula: 'X：48,000×0.9＝43,200円 ／ Y：45,000×0.9＝40,500円 ／ Z：27,000×0.9＝24,300円',
          detail: '値引き12,000円（10%引き）をX・Y・Zすべてに均等割合で割り振る。',
        },
      ],
      tacPoint: '取引価格÷独立販売価格合計（108,000/120,000＝0.9）を掛け算すると速い。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: ['「XとYだけ引渡済、Zは翌期」のとき、独立販売価格のまま48,000＋45,000＝93,000を売上にすると利益の先取りになるため、値引きも比例配分する！'],
      commonTraps: ['値引き12,000円をZ（未納品）から全額引いてX+Y=93,000と答えてしまうミス。'],
      guideTopicIds: ['ch6-4'],
      companionIds: ['bk-ex-ch6-7', 'bk-wb-ch6-7'],
    },
  },
  {
    id: 'bk-ex-ch6-7',
    kind: 'example',
    chapter: 6,
    chapterTitle: '収益認識基準の会計処理',
    problemNumber: '例題 6-7',
    title: '特定の履行義務に値引きを配分する場合',
    difficulty: '例題',
    targetMinutes: 4,
    pageRef: '教科書 p.122〜123',
    promptLead: '例題6-6と同じ資料において、当社が通常「製品Yと製品Zの組合せ」を60,000円（値引き12,000円はYとZのみから生じる）で販売していることが観察できる場合、X・Yを当期に納品したときの仕訳を示しなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【資料】',
        items: [
          { id: 'm1-1', text: 'セット契約価格 108,000円（X:48,000、Y:45,000、Z:27,000、計120,000円 → 値引き 12,000円）' },
          { id: 'm1-2', text: '製品Yと製品Zをセットで買う通常価格は 60,000円（45,000＋27,000＝72,000円からの値引き12,000円と一致）。' },
          { id: 'm1-3', text: '当期は製品Xと製品Yを納品・引渡した。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '当期（X・Y納品時）の仕訳',
        rows: [
          { id: 'j1', label: 'X・Y売上', debitAccAnswer: '売掛金', debitAmtAnswer: '85500', creditAccAnswer: '売上（製品X）', creditAmtAnswer: '48000', rowHint: '貸方2行:売上(製品X)48,000／売上(製品Y)37,500' },
          { id: 'j2', label: '製品Y分', debitAccAnswer: '', debitAmtAnswer: '', creditAccAnswer: '売上（製品Y）', creditAmtAnswer: '37500' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [{ label: 'X・Yの配分価格', value: '製品X 48,000円 ／ 製品Y 37,500円（計 85,500円）' }],
      steps: [
        {
          title: '値引き12,000円をYとZ（45,000 : 27,000 ＝ 5 : 3）だけに配分',
          formula: 'X＝48,000円（値引きなし） ／ Yの値引＝12,000 × 45,000 ÷ 72,000 ＝ 7,500円 → Y＝45,000−7,500＝37,500円 ／ Z＝27,000−4,500＝22,500円',
          detail: '「YとZの組合せセット60,000円（値引12,000円）」が観察可能なので、Xは定価48,000円のまま！',
        },
      ],
      tacPoint: '特定の組合せに値引きが紐づく証拠があれば、その対象だけに値引きを配分する。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: ['例題6-6との違いは「YとZのバンドル価格60,000円という情報があるかどうか」。これによりYの値引額が4,500→7,500円に変わる。'],
      commonTraps: ['値引き対象外のXまで割引率を掛けてしまうミス。'],
      guideTopicIds: ['ch6-4'],
      companionIds: ['bk-ex-ch6-8', 'bk-wb-ch6-7', 'bk-wb-ch6-8'],
    },
  },
  {
    id: 'bk-ex-ch6-8',
    kind: 'example',
    chapter: 6,
    chapterTitle: '収益認識基準の会計処理',
    problemNumber: '例題 6-8',
    title: '残余アプローチ',
    difficulty: '例題',
    targetMinutes: 4,
    pageRef: '教科書 p.124〜125',
    promptLead: '例題6-7のセット（X・Y・Z）に新製品Wを加えた4製品を合計 140,000円で契約した。当期に製品Zと製品Wを納品・引渡したときの仕訳を示しなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【資料】',
        items: [
          { id: 'm1-1', text: '契約総額：140,000円（製品X・Y・Z・Wの4点）' },
          { id: 'm1-2', text: 'X(48,000)、Y(45,000)、Z(27,000)。なおYとZの組合せ値引き12,000円は例題6-7と同じ（よってX=48,000、Y=37,500、Z=22,500、3点合計108,000円）。' },
          { id: 'm1-3', text: '製品Wは過去に幅広い価格（15,000円〜45,000円）で販売されており独立販売価格が著しく変動するため、残余アプローチを適用する。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '当期（Z・W納品時）の仕訳',
        rows: [
          { id: 'j1', label: 'Z・W売上', debitAccAnswer: '売掛金', debitAmtAnswer: '54500', creditAccAnswer: '売上（製品Z）', creditAmtAnswer: '22500', rowHint: '貸方2行:売上(製品Z)22,500／売上(製品W)32,000' },
          { id: 'j2', label: '製品W分', debitAccAnswer: '', debitAmtAnswer: '', creditAccAnswer: '売上（製品W）', creditAmtAnswer: '32000' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [{ label: 'Z・Wの配分価格', value: '製品Z 22,500円 ／ 製品W 32,000円（計 54,500円）' }],
      steps: [
        {
          title: '残余アプローチは「全体の取引価格 − 他の製品の配分額（値引き考慮後）」',
          formula: 'W ＝ 140,000 − (48,000 ＋ 37,500 ＋ 22,500) ＝ 140,000 − 108,000 ＝ 32,000円（15,000〜45,000の範囲内なのでOK）',
          detail: 'ここでの順番が超重要！「①まずY・Zへの値引き配分を適用（3製品合計108,000円を出す） → ②そのあと残余でWを32,000円と算定」。',
        },
      ],
      tacPoint: '値引き配分があるときは「先に値引きを配分してから残余アプローチ」を使う！',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: ['独立販売価格が定まらない商品（W）は引き算（残余）で出すが、他の商品にセット値引きがあるなら「値引き後の金額108,000」を引くのが鉄則。'],
      commonTraps: ['140,000から値引き前の120,000を引いてW=20,000にしてしまうミス。'],
      guideTopicIds: ['ch6-4'],
      companionIds: ['bk-wb-ch6-8'],
    },
  },
  {
    id: 'bk-ex-ch6-9',
    kind: 'example',
    chapter: 6,
    chapterTitle: '収益認識基準の会計処理',
    problemNumber: '例題 6-9',
    title: '一定期間にわたり充足される履行義務（月額保守契約）',
    difficulty: '例題',
    targetMinutes: 4,
    pageRef: '教科書 p.128',
    promptLead: '次の取引について、(1)X3/3/31、(2)X4/3/31、(3)X4/9/30、(4)X4/10/31の各時点の仕訳を示しなさい（単位：千円）。',
    materials: [
      {
        id: 'm1',
        heading: '【取引】',
        items: [
          { id: 'm1-1', text: '当社（3月31日決算）はX2年10月1日〜X4年9月30日の2年間にわたり月額50千円で定期点検サービスを提供する契約を締結。' },
          { id: 'm1-2', text: '代金 1,200千円はサービス完了後のX4年10月31日に一括入金される（無条件の請求権あり：売掛金を使用、重要な金融要素なし）。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '各時点の仕訳（単位：千円）',
        rows: [
          { id: 'j1', label: '(1) X3/3/31 (6M)', debitAccAnswer: '売掛金', debitAmtAnswer: '300', creditAccAnswer: '売上', creditAmtAnswer: '300' },
          { id: 'j2', label: '(2) X4/3/31 (12M)', debitAccAnswer: '売掛金', debitAmtAnswer: '600', creditAccAnswer: '売上', creditAmtAnswer: '600' },
          { id: 'j3', label: '(3) X4/9/30 (6M)', debitAccAnswer: '売掛金', debitAmtAnswer: '300', creditAccAnswer: '売上', creditAmtAnswer: '300' },
          { id: 'j4', label: '(4) X4/10/31 入金', debitAccAnswer: '普通預金', debitAmtAnswer: '1200', creditAccAnswer: '売掛金', creditAmtAnswer: '1200' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: 'X3/3/31 ／ X4/3/31 ／ X4/9/30', value: '300千円(6月) ／ 600千円(12月) ／ 300千円(6月)' },
      ],
      steps: [
        {
          title: '各会計期間に属する月数×50千円を計上',
          formula: 'X2/10〜X3/3＝6カ月(300千円) ／ X3/4〜X4/3＝12カ月(600千円) ／ X4/4〜X4/9＝6カ月(300千円)',
          detail: '月割で時間の経過に応じて一定期間にわたり収益を認識する。',
        },
      ],
      tacPoint: '開始日（10/1）から決算日（3/31）の月数カウントを正確に。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: ['3級では「役務収益・未収収益」で処理していた保守サービスも、現在は「売上・売掛金（条件付なら契約資産）」として扱う問題が標準。'],
      commonTraps: ['10/1〜3/31を7カ月と数えて350千円にしてしまう指折りミス。'],
      guideTopicIds: ['ch6-5'],
      companionIds: [],
    },
  },
];

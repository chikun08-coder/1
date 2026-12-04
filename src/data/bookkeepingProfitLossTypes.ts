export type BookkeepingCalcKind = 'workbook' | 'example';

export interface BookkeepingTableBlock {
  title?: string;
  unitNote?: string;
  headers: string[];
  rows: string[][];
}

export interface BookkeepingMaterialItem {
  id: string;
  text: string;
  subNotes?: string[];
  hint?: string;
}

export interface BookkeepingMaterialSection {
  id: string;
  heading?: string;
  body?: string;
  items?: BookkeepingMaterialItem[];
  tables?: BookkeepingTableBlock[];
}

export interface BookkeepingJournalBlankRow {
  id: string;
  label?: string;
  /** Pre-printed account/amount if partially given in the answer sheet */
  prefilledDebitAcc?: string;
  prefilledDebitAmt?: string;
  prefilledCreditAcc?: string;
  prefilledCreditAmt?: string;
  /** Official answers for checking */
  debitAccAnswer: string;
  debitAmtAnswer: string;
  creditAccAnswer: string;
  creditAmtAnswer: string;
  /** When TAC answer sheet has blank lines and a single line may accept 2-line compound entry */
  rowHint?: string;
}

export interface BookkeepingAnswerSheetJournalBlock {
  kind: 'journal';
  title?: string;
  unitNote?: string;
  note?: string;
  rows: BookkeepingJournalBlankRow[];
}

export interface BookkeepingAnswerSheetTableCell {
  value?: string;
  isBlank?: boolean;
  answer?: string;
  placeholder?: string;
  align?: 'left' | 'right' | 'center';
  colSpan?: number;
}

export interface BookkeepingAnswerSheetTableBlock {
  kind: 'table';
  title?: string;
  unitNote?: string;
  note?: string;
  headers: string[];
  rows: Array<{
    id: string;
    cells: BookkeepingAnswerSheetTableCell[];
  }>;
}

export interface BookkeepingTAccountSideRow {
  id: string;
  dateOrLabel: string;
  prefilledAccount?: string;
  prefilledAmount?: string;
  accountAnswer?: string;
  amountAnswer?: string;
  isAccountBlank?: boolean;
  isAmountBlank?: boolean;
}

export interface BookkeepingAnswerSheetTAccountBlock {
  kind: 't_account';
  title?: string;
  accountName: string;
  unitNote?: string;
  note?: string;
  debitRows: BookkeepingTAccountSideRow[];
  creditRows: BookkeepingTAccountSideRow[];
}

export interface BookkeepingAnswerSheetKVItem {
  id: string;
  prompt: string;
  prefix?: string;
  suffix?: string;
  answer: string;
  placeholder?: string;
  isTextAnswer?: boolean;
}

export interface BookkeepingAnswerSheetKVBlock {
  kind: 'kv_list';
  title?: string;
  unitNote?: string;
  note?: string;
  items: BookkeepingAnswerSheetKVItem[];
}

export type BookkeepingAnswerSheetBlock =
  | BookkeepingAnswerSheetJournalBlock
  | BookkeepingAnswerSheetTableBlock
  | BookkeepingAnswerSheetTAccountBlock
  | BookkeepingAnswerSheetKVBlock;

export interface BookkeepingJournalSolutionGroup {
  subLabel?: string;
  lines: Array<{
    debitAcc: string;
    debitAmt: string;
    creditAcc: string;
    creditAmt: string;
  }>;
  note?: string;
}

export interface BookkeepingSolutionSection {
  summaryAnswers: Array<{
    label: string;
    value: string;
    note?: string;
  }>;
  journals?: BookkeepingJournalSolutionGroup[];
  tables?: BookkeepingTableBlock[];
  steps: Array<{
    title: string;
    formula?: string;
    detail: string;
  }>;
  diagrams?: Array<{
    title: string;
    content: string;
  }>;
  tacPoint: string;
}

export interface BookkeepingPedagogy {
  bridgeTitle: string;
  bridgePoints: string[];
  commonTraps: string[];
  guideTopicIds: string[];
  companionIds?: string[];
}

export interface BookkeepingCalcDetail {
  id: string;
  kind: BookkeepingCalcKind;
  chapter: number;
  chapterTitle: string;
  problemNumber: string;
  title: string;
  difficulty: '基礎' | '応用' | '例題';
  rank?: 'A' | 'B';
  targetMinutes: number;
  pageRef: string;
  promptLead: string;
  materials: BookkeepingMaterialSection[];
  answerSheetNote?: string;
  answerSheet: BookkeepingAnswerSheetBlock[];
  solution: BookkeepingSolutionSection;
  pedagogy: BookkeepingPedagogy;
}

export interface BookkeepingGuideTopic {
  id: string;
  chapter: number;
  sectionCode: string;
  title: string;
  rank: 'A' | 'B' | '参考';
  pageRef: string;
  financialLink?: string;
  summaryCore: string;
  bridge3to2Explanation: string[];
  keyRules: Array<{
    label: string;
    content: string;
    note?: string;
  }>;
  journalPatterns?: Array<{
    scene: string;
    debit: string;
    credit: string;
    note?: string;
  }>;
  visualBox?: string;
  memoryChecklist: string[];
  relatedExampleIds: string[];
  relatedWorkbookIds: string[];
}

export interface BookkeepingTextbookChapterGuide {
  chapter: number;
  title: string;
  subtitle: string;
  pageRange: string;
  overview: string;
  topics: BookkeepingGuideTopic[];
}

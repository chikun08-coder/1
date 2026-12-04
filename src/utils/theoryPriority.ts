import { AnkiCard, TheoryItem, TheorySRSData } from '../types';
import { getJSTDateString } from './date';

export const RESIDENT_CH1_MAINTENANCE_IDS = new Set<string>([
  'res-th-1-1',
  'res-th-1-2',
  'res-th-1-2-genmen',
]);

export const RESIDENT_CH1_MAINTENANCE_NUMBERS = new Set<string>([
  '1-1',
  '1-2',
  '1-2(減免)',
]);

export function isResidentCh1MaintenanceTheory(
  theory: Pick<TheoryItem, 'id' | 'subjectId' | 'theoryNumber'> | undefined | null
): boolean {
  if (!theory || theory.subjectId !== 'resident') return false;
  return (
    RESIDENT_CH1_MAINTENANCE_IDS.has(theory.id) ||
    RESIDENT_CH1_MAINTENANCE_NUMBERS.has(theory.theoryNumber) ||
    theory.theoryNumber.startsWith('1-')
  );
}

export function isResidentCh3MainTheory(
  theory: Pick<TheoryItem, 'id' | 'subjectId' | 'theoryNumber' | 'priorityRank'> | undefined | null
): boolean {
  if (!theory || theory.subjectId !== 'resident') return false;
  if (theory.priorityRank === 'D') return false;
  return theory.theoryNumber.startsWith('3-') || theory.id.startsWith('res-th-3-');
}

export type TheoryStudyTier = 'main_ch3' | 'maintenance_ch1' | 'standard' | 'd_rank';

export function getTheoryStudyTier(
  theory: Pick<TheoryItem, 'id' | 'subjectId' | 'theoryNumber' | 'priorityRank'> | undefined | null
): TheoryStudyTier {
  if (!theory) return 'standard';
  if (theory.priorityRank === 'D') return 'd_rank';
  if (isResidentCh3MainTheory(theory)) return 'main_ch3';
  if (isResidentCh1MaintenanceTheory(theory)) return 'maintenance_ch1';
  return 'standard';
}

/**
 * 第1章（納税義務者・非課税・減免）の「維持復習」期日判定。
 * - FSRSデータがある場合はその nextDueDate <= today をそのまま尊重（忘却曲線に従う）
 * - まだFSRS履歴が未登録の場合も、毎日「新規」として連日出題せず、
 *   10日サイクルで各論点（1-1 / 1-2 / 1-2(減免)）を分散配置して記憶維持頻度に組み込む。
 */
export function isCh1MaintenanceDueToday(
  theory: Pick<TheoryItem, 'id' | 'subjectId' | 'theoryNumber'>,
  srs: TheorySRSData | undefined,
  todayStr: string = getJSTDateString()
): boolean {
  if (!isResidentCh1MaintenanceTheory(theory)) return false;

  if (srs?.nextDueDate) {
    return srs.nextDueDate <= todayStr;
  }

  // Deterministic 10-day staggered maintenance rotation across 1-1 / 1-2 / 1-2(減免)
  const [y, m, d] = todayStr.split('-').map((n) => parseInt(n, 10));
  if (!y || !m || !d) return false;
  const epochDays = Math.floor(Date.UTC(y, m - 1, d) / 86_400_000);
  const slotOffset =
    theory.theoryNumber === '1-1'
      ? 0
      : theory.theoryNumber === '1-2'
      ? 3
      : 7;

  return ((epochDays - slotOffset) % 10 + 10) % 10 === 0;
}

/**
 * 住民税フォルダ（中分類）の優先攻略順スコア
 * 3系メイン(1) -> 5系(2) -> 6系(3) -> 4系(4) -> 1系維持復習(5) -> 2系/その他(6)
 */
export function getResidentCategoryPriorityRank(categoryName: string): number {
  if (categoryName.startsWith('3.')) return 1;
  if (categoryName.startsWith('5.')) return 2;
  if (categoryName.startsWith('6.')) return 3;
  if (categoryName.startsWith('4.')) return 4;
  if (categoryName.startsWith('1.')) return 5;
  if (categoryName.startsWith('2.')) return 6;
  return 7;
}

export function isResidentCh1AnkiCard(card: AnkiCard, linkedTheory?: TheoryItem): boolean {
  if (linkedTheory) return isResidentCh1MaintenanceTheory(linkedTheory);
  if (card.subjectId !== 'resident') return false;
  if (card.theoryId && RESIDENT_CH1_MAINTENANCE_IDS.has(card.theoryId)) return true;
  const deck = card.deckName || '';
  return /第1章|1-1|1-2|納税義務者|非課税|条例減免/.test(deck) && !/3-|第3章|所得控除|人的控除|税額控除/.test(deck);
}

export function isResidentCh3AnkiCard(card: AnkiCard, linkedTheory?: TheoryItem): boolean {
  if (linkedTheory) return isResidentCh3MainTheory(linkedTheory);
  if (card.subjectId !== 'resident') return false;
  if (card.theoryId && card.theoryId.startsWith('res-th-3-')) return true;
  const deck = card.deckName || '';
  return /第3章|3-1|3-4|3-5/.test(deck);
}

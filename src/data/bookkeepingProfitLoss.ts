import { BookkeepingCalcDetail } from './bookkeepingProfitLossTypes';
import {
  BOOKKEEPING_PL_INDEX,
  BOOKKEEPING_PL_INDEX_MAP,
  BOOKKEEPING_PL_CALC_ITEMS,
  BOOKKEEPING_PL_CHAPTER_META,
  BookkeepingModuleKey,
  getBookkeepingIndexEntry,
  isBookkeepingProfitLossId,
} from './bookkeepingProfitLossIndex';

export {
  BOOKKEEPING_PL_INDEX,
  BOOKKEEPING_PL_INDEX_MAP,
  BOOKKEEPING_PL_CALC_ITEMS,
  BOOKKEEPING_PL_CHAPTER_META,
  getBookkeepingIndexEntry,
  isBookkeepingProfitLossId,
};
export type { BookkeepingIndexEntry, BookkeepingModuleKey } from './bookkeepingProfitLossIndex';

const DETAIL_CACHE = new Map<string, BookkeepingCalcDetail>();
const MODULE_LOADERS: Record<BookkeepingModuleKey, () => Promise<BookkeepingCalcDetail[]>> = {
  wb_ch2_3: () => import('./bookkeepingWbCh2_3').then((m) => m.BOOKKEEPING_WB_CH2_3),
  wb_ch4a: () => import('./bookkeepingWbCh4a').then((m) => m.BOOKKEEPING_WB_CH4A),
  wb_ch4b_5: () => import('./bookkeepingWbCh4b_5').then((m) => m.BOOKKEEPING_WB_CH4B_5),
  wb_ch6_7: () => import('./bookkeepingWbCh6_7').then((m) => m.BOOKKEEPING_WB_CH6_7),
  wb_ch8_9: () => import('./bookkeepingWbCh8_9').then((m) => m.BOOKKEEPING_WB_CH8_9),
  wb_ch10_11: () => import('./bookkeepingWbCh10_11').then((m) => m.BOOKKEEPING_WB_CH10_11),
  wb_ch12: () => import('./bookkeepingWbCh12').then((m) => m.BOOKKEEPING_WB_CH12),
  ex_ch2_3: () => import('./bookkeepingExCh2_3').then((m) => m.BOOKKEEPING_EX_CH2_3),
  ex_ch4_5: () => import('./bookkeepingExCh4_5').then((m) => m.BOOKKEEPING_EX_CH4_5),
  ex_ch6: () => import('./bookkeepingExCh6').then((m) => m.BOOKKEEPING_EX_CH6),
  ex_ch7_8: () => import('./bookkeepingExCh7_8').then((m) => m.BOOKKEEPING_EX_CH7_8),
  ex_ch9: () => import('./bookkeepingExCh9').then((m) => m.BOOKKEEPING_EX_CH9),
  ex_ch10: () => import('./bookkeepingExCh10').then((m) => m.BOOKKEEPING_EX_CH10),
  ex_ch11: () => import('./bookkeepingExCh11').then((m) => m.BOOKKEEPING_EX_CH11),
  ex_ch12: () => import('./bookkeepingExCh12').then((m) => m.BOOKKEEPING_EX_CH12),
};

const INFLIGHT_MODULES = new Map<BookkeepingModuleKey, Promise<void>>();

async function ensureModuleLoaded(moduleKey: BookkeepingModuleKey): Promise<void> {
  const existing = INFLIGHT_MODULES.get(moduleKey);
  if (existing) return existing;

  const p = MODULE_LOADERS[moduleKey]()
    .then((items) => {
      for (let i = 0; i < items.length; i++) {
        DETAIL_CACHE.set(items[i].id, items[i]);
      }
    })
    .catch((err) => {
      INFLIGHT_MODULES.delete(moduleKey);
      throw err;
    });

  INFLIGHT_MODULES.set(moduleKey, p);
  return p;
}

export function getBookkeepingCalcDetail(
  id: string | undefined
): BookkeepingCalcDetail | undefined {
  if (!id) return undefined;
  return DETAIL_CACHE.get(id);
}

export async function loadBookkeepingCalcDetail(
  id: string | undefined
): Promise<BookkeepingCalcDetail | undefined> {
  if (!id) return undefined;
  const cached = DETAIL_CACHE.get(id);
  if (cached) return cached;

  const entry = getBookkeepingIndexEntry(id);
  if (!entry) return undefined;

  await ensureModuleLoaded(entry.moduleKey);
  return DETAIL_CACHE.get(id);
}

export function prefetchBookkeepingCalcDetails(ids: Array<string | undefined>): void {
  const keys = new Set<BookkeepingModuleKey>();
  for (let i = 0; i < ids.length; i++) {
    const id = ids[i];
    if (!id || DETAIL_CACHE.has(id)) continue;
    const entry = getBookkeepingIndexEntry(id);
    if (entry) keys.add(entry.moduleKey);
  }
  keys.forEach((k) => {
    ensureModuleLoaded(k).catch(() => {});
  });
}

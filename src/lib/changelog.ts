import raw from '@/data/changelog.json';

export type ReleaseLevel = 'major' | 'minor' | 'patch';

/** 條列分類：新增功能、改善體驗、問題修正 */
export type ItemType = 'added' | 'improved' | 'fixed';

export interface ReleaseItem {
  type: ItemType;
  text: string;
}

export interface Release {
  version: string;
  date: string;
  level: ReleaseLevel;
  title: string;
  items: ReleaseItem[];
  commits: Array<{ hash: string; subject: string }>;
}

export interface MonthActivity {
  /** YYYY-MM */
  month: string;
  counts: Record<ItemType, number>;
}

export const ITEM_TYPES: readonly ItemType[] = ['added', 'improved', 'fixed'];

/** 圖表最多顯示幾個月，再多手機上就點不到了 */
const CHART_MONTHS = 12;

/* ---------- 讀取日誌 ---------- */

const isString = (value: unknown): value is string => typeof value === 'string';
const isLevel = (value: unknown): value is ReleaseLevel => value === 'major' || value === 'minor' || value === 'patch';
const isItemType = (value: unknown): value is ItemType => ITEM_TYPES.some(type => type === value);

/**
 * 匯入 JSON 時 TypeScript 只推得出 string，所以逐項檢查再收窄型別；
 * 歷史檔是手動整理的，萬一某筆打錯就只略過那一筆，不讓整頁壞掉。
 */
function parseReleases(versions: typeof raw.versions): Release[] {
  return versions.flatMap((version): Release[] => {
    const { level } = version;
    if (!isLevel(level) || !isString(version.version) || !isString(version.date)) return [];

    const items = version.items.flatMap((item): ReleaseItem[] => (
      isItemType(item.type) ? [{ type: item.type, text: item.text }] : []
    ));
    return [{ ...version, level, items }];
  });
}

/** 由新到舊 */
export const RELEASES: Release[] = parseReleases(raw.versions);

/* ---------- 篩選與統計 ---------- */

/** 依分類與月份篩選；選了分類時只留下那一類的條列 */
export function filterReleases(releases: Release[], type: ItemType | 'all', month: string | null): Release[] {
  return releases
    .filter(release => month === null || release.date.startsWith(month))
    .map(release => (type === 'all' ? release : { ...release, items: release.items.filter(item => item.type === type) }))
    .filter(release => release.items.length > 0);
}

/** 統計每個月更新了幾項，舊到新；中間沒有更新的月份也補 0，不然圖上看不出停了多久 */
export function monthlyActivity(releases: Release[]): MonthActivity[] {
  if (releases.length === 0) return [];
  const months = releases.map(release => release.date.slice(0, 7)).sort();
  const [firstYear, firstMonth] = months[0].split('-').map(Number);
  const [lastYear, lastMonth] = months[months.length - 1].split('-').map(Number);
  const total = (lastYear - firstYear) * 12 + (lastMonth - firstMonth) + 1;

  const activity = Array.from({ length: total }, (_, index): MonthActivity => {
    const offset = firstMonth - 1 + index;
    const month = String((offset % 12) + 1).padStart(2, '0');
    return {
      month: `${firstYear + Math.floor(offset / 12)}-${month}`,
      counts: { added: 0, improved: 0, fixed: 0 },
    };
  });

  const byMonth = new Map(activity.map(entry => [entry.month, entry]));
  for (const release of releases) {
    const entry = byMonth.get(release.date.slice(0, 7));
    if (!entry) continue;
    for (const item of release.items) entry.counts[item.type] += 1;
  }
  return activity.slice(-CHART_MONTHS);
}

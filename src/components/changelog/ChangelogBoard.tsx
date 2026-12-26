'use client';

import { useMemo, useState } from 'react';
import { SearchX, X } from 'lucide-react';
import Button from '@/components/ui/Button';
import Chip from '@/components/ui/Chip';
import ChipRow from '@/components/ui/ChipRow';
import EmptyState from '@/components/ui/EmptyState';
import MobileFold from '@/components/ui/MobileFold';
import { filterReleases, ITEM_TYPES, monthlyActivity, RELEASES, type ItemType } from '@/lib/changelog';
import ActivityChart from './ActivityChart';
import { ITEM_TYPE_META } from './item-types';
import ReleaseTimeline from './ReleaseTimeline';

type TypeFilter = ItemType | 'all';

/** 版本多時一次全畫手機會卡，先顯示這麼多再按鈕載入 */
const PAGE_SIZE = 10;

const TYPE_OPTIONS: Array<{ value: TypeFilter; label: string }> = [
  { value: 'all', label: '全部' },
  ...ITEM_TYPES.map(type => ({ value: type, label: ITEM_TYPE_META[type].shortLabel })),
];

/** 日誌頁主體：分類與月份篩選、每月更新量、版本時間軸 */
export default function ChangelogBoard() {
  const [type, setType] = useState<TypeFilter>('all');
  const [month, setMonth] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const activity = useMemo(() => monthlyActivity(RELEASES), []);
  const releases = useMemo(() => filterReleases(RELEASES, type, month), [type, month]);
  const hiddenCount = Math.max(0, releases.length - visibleCount);

  // 換條件就從頭開始看，不沿用上一次展開的數量
  const changeType = (next: TypeFilter) => {
    setType(next);
    setVisibleCount(PAGE_SIZE);
  };
  const changeMonth = (next: string | null) => {
    setMonth(next);
    setVisibleCount(PAGE_SIZE);
  };

  return (
    <div className="flex flex-col gap-4 md:gap-5">
      <ChipRow aria-label="篩選更新類型">
        {TYPE_OPTIONS.map(option => (
          <Chip key={option.value} selected={type === option.value} onClick={() => changeType(option.value)}>
            {option.label}
          </Chip>
        ))}
        {month && (
          <Button variant="ghost" aria-label="取消月份篩選" onClick={() => changeMonth(null)}>
            {Number(month.slice(5))}月
            <X size={16} aria-hidden="true" />
          </Button>
        )}
      </ChipRow>

      <MobileFold label="每月更新量">
        <ActivityChart activity={activity} type={type} selectedMonth={month} onSelectMonth={changeMonth} />
      </MobileFold>

      {/* key 跟著條件換，切換篩選時整條時間軸重新量測捲動範圍 */}
      {releases.length === 0 ? (
        <EmptyState key="empty" icon={SearchX} title="沒有符合條件的更新" description="試試其他類型，或取消月份篩選。" />
      ) : (
        <ReleaseTimeline
          key={`${type}-${month}`}
          releases={releases.slice(0, visibleCount)}
          latestVersion={RELEASES[0]?.version}
        />
      )}

      {hiddenCount > 0 && (
        <Button className="self-center" onClick={() => setVisibleCount(count => count + PAGE_SIZE)}>
          顯示更早的版本（還有 {hiddenCount} 個）
        </Button>
      )}
    </div>
  );
}

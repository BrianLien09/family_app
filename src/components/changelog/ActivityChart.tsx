'use client';

import { useState } from 'react';
import clsx from 'clsx';
import { m } from 'motion/react';
import { ITEM_TYPES, type ItemType, type MonthActivity } from '@/lib/changelog';
import { SPRING_SOFT } from '@/lib/motion';
import { ITEM_TYPE_META } from './item-types';

interface ActivityChartProps {
  activity: MonthActivity[];
  type: ItemType | 'all';
  selectedMonth: string | null;
  onSelectMonth: (month: string | null) => void;
}

/** 最高的長條佔繪圖區幾 %，上面留給數字 */
const MAX_BAR_PERCENT = 86;

function formatMonth(month: string): string {
  const [year, value] = month.split('-').map(Number);
  return `${year}年${value}月`;
}

/**
 * 每月更新量的堆疊長條圖。長條本身就是按鈕，點了只看那個月；
 * 明細固定顯示在圖下方，手機沒有 hover 也看得到。
 */
export default function ActivityChart({ activity, type, selectedMonth, onSelectMonth }: ActivityChartProps) {
  const [hoveredMonth, setHoveredMonth] = useState<string | null>(null);

  // 高度依目前顯示的分類計算，只看單一分類時長條才不會矮到看不出差別
  const types = type === 'all' ? ITEM_TYPES : [type];
  const totalOf = (entry: MonthActivity) => types.reduce((sum, itemType) => sum + entry.counts[itemType], 0);
  const max = Math.max(1, ...activity.map(totalOf));

  // 沒有指到任何月份時，明細顯示最近一個月
  const focusedMonth = hoveredMonth ?? selectedMonth;
  const detail = activity.find(entry => entry.month === focusedMonth) ?? activity[activity.length - 1];
  if (!detail) return null;

  return (
    <section aria-label="每月更新量" className="glass-card flex flex-col gap-4 max-md:p-4">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-bold">每月更新量</h2>
        <span className="text-xs text-[#5f6368]">點長條只看該月</span>
      </div>

      {/* 長條 */}
      <div className="grid auto-cols-fr grid-flow-col" onPointerLeave={() => setHoveredMonth(null)}>
        {activity.map(entry => {
          const total = totalOf(entry);
          const isSelected = entry.month === selectedMonth;
          return (
            <button
              key={entry.month}
              type="button"
              disabled={total === 0}
              aria-pressed={isSelected}
              aria-label={`${formatMonth(entry.month)}，共 ${total} 項更新`}
              onPointerEnter={() => setHoveredMonth(entry.month)}
              onFocus={() => setHoveredMonth(entry.month)}
              onBlur={() => setHoveredMonth(null)}
              onClick={() => onSelectMonth(isSelected ? null : entry.month)}
              className={clsx(
                'grid gap-1.5 py-1 transition-opacity duration-fast disabled:cursor-default',
                selectedMonth !== null && !isSelected && 'opacity-40',
              )}
            >
              <span className="flex h-32 flex-col items-center justify-end border-b border-[#dcd0c2] md:h-36">
                {total > 0 && <span className="mb-1 text-xs font-bold tabular-nums">{total}</span>}
                {/* 新增在最下面，段與段之間露出 2px 底色分隔 */}
                <m.span
                  className="flex min-h-[3px] w-[min(24px,64%)] flex-col-reverse gap-0.5"
                  initial={false}
                  animate={{ height: `${(total / max) * MAX_BAR_PERCENT}%` }}
                  transition={SPRING_SOFT}
                >
                  {types.filter(itemType => entry.counts[itemType] > 0).map(itemType => (
                    <span
                      key={itemType}
                      className="min-h-px basis-0 last:rounded-t"
                      style={{ flexGrow: entry.counts[itemType], backgroundColor: ITEM_TYPE_META[itemType].color }}
                    />
                  ))}
                </m.span>
              </span>
              <span className="whitespace-nowrap text-[11px] text-[#5f6368]">{Number(entry.month.slice(5))}月</span>
            </button>
          );
        })}
      </div>

      {/* 圖例兼明細 */}
      <dl className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm">
        <dt className="min-w-24 font-bold tabular-nums">{formatMonth(detail.month)}</dt>
        {types.map(itemType => (
          <dd key={itemType} className="flex items-center gap-1.5 text-[#5f6368]">
            <span
              aria-hidden="true"
              className="size-2.5 rounded-[3px]"
              style={{ backgroundColor: ITEM_TYPE_META[itemType].color }}
            />
            {ITEM_TYPE_META[itemType].shortLabel}
            <strong className="tabular-nums text-[#3d3a36]">{detail.counts[itemType]}</strong>
          </dd>
        ))}
      </dl>
    </section>
  );
}

'use client';

import { ArrowRight, X } from 'lucide-react';
import FadeSwap from '@/components/ui/FadeSwap';
import QuickChip from '@/components/ui/QuickChip';
import TimeWheel from '@/components/ui/TimeWheel';
import type { TimeField } from '@/components/ui/TimeRangePicker';
import { fromMinutes, getNowString, toMinutes } from '@/lib/time';

interface TimePanelProps {
  field: TimeField;
  startTime: string;
  endTime: string;
  onStartChange: (value: string) => void;
  onEndChange: (value: string) => void;
  /** null 代表按下「完成」 */
  onFieldChange: (field: TimeField | null) => void;
}

// 開始時間尚未設定時的起點：家庭行程多在白天，從 9 點開始比從 0 點少滾很多格
const DEFAULT_START = '09:00';
const DEFAULT_END = '10:00';
// 滾輪適合大範圍移動，小幅前後挪用按鈕更快
const NUDGES = [
  { label: '-30 分', minutes: -30 },
  { label: '+30 分', minutes: 30 },
  { label: '+1 小時', minutes: 60 },
];
const TEXT_BUTTON_CLASS = 'inline-flex min-h-11 items-center gap-1 rounded-xl px-3 text-sm font-bold transition-colors duration-fast ease-out-expo';

/** 時間滾輪面板：一次編輯開始或結束其中一個，時、分滑到即選定 */
export default function TimePanel({ field, startTime, endTime, onStartChange, onEndChange, onFieldChange }: TimePanelProps) {
  const isEnd = field === 'end';
  const label = isEnd ? '結束時間' : '開始時間';
  const value = isEnd ? endTime : startTime;
  const onChange = isEnd ? onEndChange : onStartChange;
  const minutes = toMinutes(value);
  const startMinutes = toMinutes(startTime);

  // 結束時間預設接在開始後一小時：多數行程長度接近一小時，滾輪從這裡微調最省力
  const endDefault = startMinutes === null ? DEFAULT_END : fromMinutes(startMinutes + 60);

  return (
    <div className="flex h-full flex-col gap-3">
      <div className="flex min-h-9 flex-wrap items-center gap-1.5">
        <h4 className="mr-auto text-sm font-bold text-[#3d3a36]">{label}</h4>
        {!isEnd && minutes === null && <QuickChip onClick={() => onStartChange(getNowString())}>現在</QuickChip>}
        {minutes !== null && NUDGES.map(nudge => (
          <QuickChip key={nudge.label} className="!px-2" aria-label={`${label}${nudge.label}`} onClick={() => onChange(fromMinutes(minutes + nudge.minutes))}>
            {nudge.label}
          </QuickChip>
        ))}
      </div>

      {/* 切換開始／結束時重建滾輪，讓它直接定位到新欄位的值，而不是從上一個值捲過去 */}
      <FadeSwap swapKey={`${field}-${value ? 'set' : 'empty'}`} className="flex flex-1 flex-col justify-center">
        {value ? (
          <TimeWheel ariaLabel={label} value={value} onChange={onChange} />
        ) : (
          // 選填的結束時間不能因為打開面板就被自動填入，所以空值時先讓使用者明確選擇要不要設定
          <div className="flex flex-col items-center gap-3 py-6 text-center">
            <p className="text-sm text-[#5f6368]">尚未設定{label}</p>
            <button
              type="button"
              onClick={() => onChange(isEnd ? endDefault : DEFAULT_START)}
              className="min-h-11 rounded-xl bg-[#5f7186] px-5 text-sm font-bold text-[#f0ece1] transition-colors duration-fast ease-out-expo hover:bg-[#47576b]"
            >
              設定{label}
            </button>
          </div>
        )}
      </FadeSwap>

      <div className="flex items-center justify-between gap-2 border-t border-dashed border-[#dcd0c2] pt-3">
        {isEnd && endTime ? (
          <button type="button" onClick={() => onEndChange('')} className={`${TEXT_BUTTON_CLASS} text-[#9b4436] hover:bg-[#9b4436]/10`}>
            <X size={16} aria-hidden="true" />清除
          </button>
        ) : !isEnd && startTime ? (
          // 設好開始後最常接著設結束，直接提供下一步，不必先收合再點另一個欄位
          <button type="button" onClick={() => onFieldChange('end')} className={`${TEXT_BUTTON_CLASS} text-[#5f7186] hover:bg-[#5f7186]/10`}>
            設定結束<ArrowRight size={16} aria-hidden="true" />
          </button>
        ) : <span />}
        <button
          type="button"
          onClick={() => onFieldChange(null)}
          className="min-h-11 rounded-xl bg-[#b87e6b] px-6 text-sm font-bold text-[#f0ece1] transition-colors duration-fast ease-out-expo hover:bg-[#a66a58]"
        >
          完成
        </button>
      </div>
    </div>
  );
}

'use client';

import { Clock } from 'lucide-react';
import Collapsible from '@/components/ui/Collapsible';
import PickerTrigger from '@/components/ui/PickerTrigger';
import QuickChip from '@/components/ui/QuickChip';
import { fromMinutes, getDurationLabel, getPeriod, toMinutes } from '@/lib/time';

export type TimeField = 'start' | 'end';

interface TimeRangePickerProps {
  /** 群組名稱，供螢幕閱讀器辨識是哪一組時間 */
  ariaLabel: string;
  startTime: string;
  endTime: string;
  onEndChange: (value: string) => void;
  activeField: TimeField | null;
  onActiveFieldChange: (field: TimeField | null) => void;
  /** 滾輪面板（TimePanel）所在容器的 id */
  panelId: string;
}

// 結束時間＝開始時間＋時長：常駐在時間欄位下方，不必打開面板就能一鍵設定
const DURATION_PRESETS = [
  { label: '30 分', minutes: 30 },
  { label: '1 小時', minutes: 60 },
  { label: '1.5 小時', minutes: 90 },
  { label: '2 小時', minutes: 120 },
];

// 時段文字跟在數字後面而不是另佔一欄，手機並排兩個欄位時才放得下
function renderValue(value: string) {
  if (!value) return '';
  const period = getPeriod(value);
  return <>{value}{period && <span className="ml-1.5 text-xs font-bold text-[#5f6368]">{period}</span>}</>;
}

/**
 * 開始／結束時間欄位與時長快速鍵。
 * 滾輪面板拆到 TimePanel：桌面要和月曆放同一格輪流顯示，欄位本身就不綁定面板位置。
 */
export default function TimeRangePicker({
  ariaLabel, startTime, endTime, onEndChange, activeField, onActiveFieldChange, panelId,
}: TimeRangePickerProps) {
  const startMinutes = toMinutes(startTime);
  const presetEnds = startMinutes === null ? [] : DURATION_PRESETS.map(preset => ({ ...preset, value: fromMinutes(startMinutes + preset.minutes) }));
  // 時長剛好是快速鍵之一時，亮起的膠囊已經說明了，不重複寫一次
  const durationLabel = presetEnds.some(preset => preset.value === endTime) ? null : getDurationLabel(startTime, endTime);
  const toggleField = (field: TimeField) => onActiveFieldChange(activeField === field ? null : field);

  return (
    <div role="group" aria-label={ariaLabel} className="min-w-0">
      <div className="grid grid-cols-2 gap-2.5">
        <PickerTrigger label="開始時間" icon={<Clock size={18} />} value={renderValue(startTime)} isOpen={activeField === 'start'} panelId={panelId} onClick={() => toggleField('start')} />
        <PickerTrigger label="結束（選填）" icon={<Clock size={18} />} value={renderValue(endTime)} isOpen={activeField === 'end'} panelId={panelId} onClick={() => toggleField('end')} />
      </div>

      <Collapsible>{startMinutes !== null && (
        <div className="flex flex-wrap items-center gap-2 pt-2" role="group" aria-label="快速設定時長">
          {presetEnds.map(preset => (
            <QuickChip key={preset.label} isActive={endTime === preset.value} aria-pressed={endTime === preset.value}
              aria-label={`結束時間設為開始後 ${preset.label}`} onClick={() => onEndChange(preset.value)}>
              {preset.label}
            </QuickChip>
          ))}
          {durationLabel && <span className="ml-auto text-xs font-bold text-[#5f7186]">{durationLabel}</span>}
        </div>
      )}</Collapsible>
    </div>
  );
}

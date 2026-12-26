'use client';

import { useState } from 'react';
import clsx from 'clsx';
import {
  addDays, addMonths, format,
  isSameDay, isSameMonth, isToday, isValid, parseISO, startOfMonth, startOfWeek, subMonths,
} from 'date-fns';
import { zhTW } from 'date-fns/locale';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { AnimatePresence, m } from 'motion/react';
import { slideX } from '@/lib/motion';
import IconButton from '@/components/ui/IconButton';
import QuickChip from '@/components/ui/QuickChip';

const WEEK_DAYS = ['一', '二', '三', '四', '五', '六', '日'];
// 面板內格子小，位移距離比首頁月曆（24px）短，避免看起來在晃動
const monthVariants = slideX(16);

// 固定畫六週：每個月的列數不同，翻月時面板才不會忽高忽低
const VISIBLE_DAYS = 42;

interface CalendarPanelProps {
  /** yyyy-MM-dd */
  value: string;
  onSelect: (value: string) => void;
}

const toDateString = (date: Date) => format(date, 'yyyy-MM-dd');

/**
 * 月曆面板，只負責選日期；要直接攤開還是收合，由放它的地方決定。
 * 高度有多的時候由日期格平均吸收，沒有的話維持好按的最小高度。
 */
export default function CalendarPanel({ value, onSelect }: CalendarPanelProps) {
  const parsed = parseISO(value);
  const selected = isValid(parsed) ? parsed : null;
  const [viewMonth, setViewMonth] = useState(() => startOfMonth(selected ?? new Date()));
  const [direction, setDirection] = useState<1 | -1>(1);

  const firstDay = startOfWeek(viewMonth, { weekStartsOn: 1 });
  const days = Array.from({ length: VISIBLE_DAYS }, (_, index) => addDays(firstDay, index));
  const today = new Date();
  const quickOptions = [
    { label: '今天', date: today },
    { label: '明天', date: addDays(today, 1) },
    { label: '下週同天', date: addDays(today, 7) },
  ];

  const changeMonth = (next: Date) => {
    setDirection(next > viewMonth ? 1 : -1);
    setViewMonth(startOfMonth(next));
  };

  // 點到前後月份或快速鍵時跟著翻頁，選完才看得到自己選了哪天
  const handleSelect = (date: Date) => {
    if (!isSameMonth(date, viewMonth)) changeMonth(date);
    onSelect(toDateString(date));
  };

  return (
    <div className="flex h-full flex-col">
      <div className="mb-1 flex items-center justify-between gap-2">
        <IconButton aria-label="上個月" onClick={() => changeMonth(subMonths(viewMonth, 1))}><ChevronLeft size={20} /></IconButton>
        <span className="text-base font-bold text-[#3d3a36]" aria-live="polite">{format(viewMonth, 'yyyy年 M月')}</span>
        <IconButton aria-label="下個月" onClick={() => changeMonth(addMonths(viewMonth, 1))}><ChevronRight size={20} /></IconButton>
      </div>

      <div className="mb-2 flex flex-wrap justify-center gap-2">
        {quickOptions.map(option => {
          const isActive = selected !== null && isSameDay(option.date, selected);
          return (
            <QuickChip key={option.label} isActive={isActive} aria-pressed={isActive} onClick={() => handleSelect(option.date)}>
              {option.label}
            </QuickChip>
          );
        })}
      </div>

      <div className="grid grid-cols-7 pb-1 text-center text-xs font-bold text-[#5f6368]">
        {WEEK_DAYS.map(day => <span key={day}>{day}</span>)}
      </div>

      {/* 新舊月份以 grid 疊放交錯滑動，高度不會在切換瞬間跳動 */}
      <div className="grid flex-1 overflow-hidden">
        <AnimatePresence initial={false} custom={direction}>
          <m.div
            key={format(viewMonth, 'yyyy-MM')}
            custom={direction}
            variants={monthVariants}
            initial="enter"
            animate="center"
            exit="leave"
            className="col-start-1 row-start-1 grid auto-rows-fr grid-cols-7 gap-x-1 gap-y-0.5"
          >
            {days.map(day => {
              const isSelected = selected !== null && isSameDay(day, selected);
              const isTodayDate = isToday(day);
              const isOutside = !isSameMonth(day, viewMonth);
              return (
                <button
                  key={toDateString(day)}
                  type="button"
                  onClick={() => handleSelect(day)}
                  aria-pressed={isSelected}
                  aria-current={isTodayDate ? 'date' : undefined}
                  aria-label={`${isTodayDate ? '今天，' : ''}${format(day, 'M月d日 EEEE', { locale: zhTW })}`}
                  className={clsx(
                    'relative flex min-h-11 items-center lg:min-h-9 lg:[@media(max-height:720px)]:min-h-8 justify-center rounded-xl text-sm tabular-nums transition-colors duration-fast ease-out-expo',
                    isSelected
                      ? 'bg-[#b87e6b] font-bold text-[#f0ece1] shadow-[0_4px_12px_rgba(184,126,107,0.25)]'
                      : isTodayDate
                        ? 'font-bold text-[#5f7186] ring-2 ring-inset ring-[#5f7186]/50 hover:bg-[#5f7186]/10'
                        : 'text-[#3d3a36] hover:bg-[#dcd0c2]/40',
                    isOutside && !isSelected && 'opacity-40',
                  )}
                >
                  {format(day, 'd')}
                  {/* 今天的小圓點與首頁月曆的石板藍呼應，被選取時改用淺色維持辨識 */}
                  {isTodayDate && (
                    <span aria-hidden="true" className={clsx('absolute bottom-1.5 h-1 w-1 rounded-full', isSelected ? 'bg-[#f0ece1]' : 'bg-[#5f7186]')} />
                  )}
                </button>
              );
            })}
          </m.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

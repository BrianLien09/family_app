import type { ReactNode } from 'react';
import clsx from 'clsx';

/** 欄位色塊的外觀；自訂選單的按鈕也用同一組，並排時才會長得一樣 */
export const FIELD_TILE_CLASS = 'relative flex min-h-14 w-full min-w-0 items-center gap-2.5 rounded-xl border-2 border-transparent bg-[#dcd0c2]/35 px-3 py-1.5 text-left transition-colors duration-fast ease-out-expo hover:bg-[#dcd0c2]/55 md:min-h-[3.125rem] md:py-1';
export const FIELD_LABEL_CLASS = 'block truncate text-xs font-medium leading-4 text-[#5f6368]';
/** 焦點框畫在整個色塊上，所以裡面的輸入框不再畫自己的外框 */
export const FIELD_INPUT_CLASS = 'block w-full min-w-0 border-0 bg-transparent p-0 text-base font-semibold leading-6 text-[#3d3a36] outline-none placeholder:font-normal placeholder:text-[#78716c]/80 focus:ring-0 focus-visible:outline-none';

const FOCUS_CLASS = 'focus-within:border-[#b87e6b] focus-within:bg-[#f0ece1] focus-within:ring-2 focus-within:ring-[#b87e6b]/20';

interface FieldTileProps {
  label: string;
  icon: ReactNode;
  children: ReactNode;
  className?: string;
}

/**
 * 標籤在框內的輸入欄位。
 * 為什麼不把標籤放在框外：每個欄位少一行高度，表單能塞進一個畫面，
 * 也不會出現「標籤、框、標籤、框」交錯的零碎感。
 */
export default function FieldTile({ label, icon, children, className }: FieldTileProps) {
  return (
    <label className={clsx(FIELD_TILE_CLASS, FOCUS_CLASS, 'cursor-text', className)}>
      <span aria-hidden="true" className="flex shrink-0 items-center justify-center text-[#5f7186]">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className={FIELD_LABEL_CLASS}>{label}</span>
        {children}
      </span>
    </label>
  );
}

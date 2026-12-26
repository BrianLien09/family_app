import type { ReactNode } from 'react';

interface ChipRowProps {
  'aria-label': string;
  children: ReactNode;
}

/**
 * 篩選膠囊列：手機排成一行左右滑動，桌面照常換行。
 * 為什麼手機不換行：膠囊一多就佔掉兩三行，會把真正的內容擠出第一屏。
 * 左右負邊距讓膠囊滑到螢幕邊緣才消失，看得出後面還有；上下留 4px 才不會裁掉焦點外框。
 */
export default function ChipRow({ 'aria-label': ariaLabel, children }: ChipRowProps) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className="no-scrollbar -mx-4 -my-1 flex gap-2 overflow-x-auto px-4 py-1 md:m-0 md:flex-wrap md:overflow-visible md:p-0 max-md:[&>*]:shrink-0"
    >
      {children}
    </div>
  );
}

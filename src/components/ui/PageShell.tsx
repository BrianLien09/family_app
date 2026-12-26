import clsx from 'clsx';
import type { ReactNode } from 'react';

interface PageShellProps {
  /** wide 用於總覽與月曆（需要橫向空間）；narrow 用於清單型頁面 */
  width?: 'wide' | 'narrow' | 'medium';
  children: ReactNode;
}

const WIDTH_CLASS = {
  wide: 'max-w-[80rem] sm:px-8 lg:px-12',
  medium: 'max-w-5xl sm:px-8',
  narrow: 'max-w-3xl',
} as const;

/**
 * 頁面外框：統一最大寬度與頂部間距。
 * 手機在導覽列下只留 12px，把第一屏讓給內容；桌面 pt-24 = 70px 導覽列 + 約 26px 呼吸空間。
 */
export default function PageShell({ width = 'narrow', children }: PageShellProps) {
  return <div className={clsx('mx-auto w-full px-4 pb-6 pt-[calc(var(--app-bar-space)+0.75rem)] md:pb-10 md:pt-24', WIDTH_CLASS[width])}>{children}</div>;
}

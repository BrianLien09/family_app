'use client';

import type { ReactNode } from 'react';
import clsx from 'clsx';
import FadeSwap from '@/components/ui/FadeSwap';

interface PickerStageProps {
  /** 給欄位的 aria-controls 對應 */
  id: string;
  /** 窄螢幕是否展開；寬螢幕一律攤開 */
  isOpen: boolean;
  /** 目前內容的身分，改變時淡入淡出 */
  viewKey: string;
  children: ReactNode;
  className?: string;
}

/**
 * 三欄表單的選擇面板：寬螢幕固定在右欄、平常就是攤開的月曆；窄螢幕點了欄位才展開。
 * 為什麼用 CSS 切換而不是判斷寬度：首次載入才不會先閃過另一種版面。
 */
export default function PickerStage({ id, isOpen, viewKey, children, className }: PickerStageProps) {
  return (
    <div
      className={clsx(
        'grid min-w-0 transition-[grid-template-rows,margin,visibility] duration-base ease-out-expo md:max-lg:col-start-2 lg:!visible lg:!mt-0 lg:!grid-rows-[minmax(0,1fr)]',
        isOpen ? 'grid-rows-[1fr] md:mt-6' : 'invisible grid-rows-[0fr] max-md:-mt-2.5',
        className,
      )}
    >
      <div id={id} className="min-h-0 overflow-hidden">
        <FadeSwap swapKey={viewKey} className="h-full rounded-2xl border-2 border-dashed border-[#dcd0c2] bg-[#dcd0c2]/15 p-3">
          {children}
        </FadeSwap>
      </div>
    </div>
  );
}

'use client';

import { useId, useState, type ReactNode } from 'react';
import clsx from 'clsx';
import { ChevronDown } from 'lucide-react';

interface MobileFoldProps {
  label: string;
  children: ReactNode;
}

/**
 * 手機預設收合、桌面永遠展開的區塊（統計圖表）。
 * 為什麼用 CSS 隱藏而不是條件渲染：桌面與手機共用同一份 HTML，
 * 不必等 JS 判斷螢幕寬度，手機第一次載入就不會閃過桌面版。
 */
export default function MobileFold({ label, children }: MobileFoldProps) {
  const contentId = useId();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div>
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={contentId}
        onClick={() => setIsOpen(previous => !previous)}
        className="flex min-h-11 w-full items-center justify-between rounded-xl bg-[#dcd0c2]/30 px-4 text-sm font-bold text-[#3d3a36] md:hidden"
      >
        {label}
        <ChevronDown
          size={18}
          aria-hidden="true"
          className={clsx('text-[#5f6368] transition-transform duration-base ease-out-expo', isOpen && 'rotate-180')}
        />
      </button>
      <div id={contentId} className={isOpen ? 'max-md:animate-fade-up max-md:pt-3' : 'max-md:hidden'}>
        {children}
      </div>
    </div>
  );
}

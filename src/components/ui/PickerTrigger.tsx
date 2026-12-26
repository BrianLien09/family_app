'use client';

import type { ReactNode } from 'react';
import clsx from 'clsx';
import { FIELD_LABEL_CLASS, FIELD_TILE_CLASS } from '@/components/ui/FieldTile';

interface PickerTriggerProps {
  label: string;
  icon: ReactNode;
  /** 已選取的值；空字串時顯示 placeholder */
  value: ReactNode;
  placeholder?: string;
  /** 值右側的輔助標籤，例如「今天」 */
  hint?: ReactNode;
  isOpen: boolean;
  panelId: string;
  onClick: () => void;
}

/**
 * 日期、時間欄位的觸發按鈕，外觀和文字欄位（FieldTile）同一組。
 * 為什麼不用原生 input：原生 date／time 在 iOS、Android、桌面各長得不一樣，
 * 字級與大地色系也無法統一；改成按鈕＋選擇面板，外觀與 44px 觸控高度都由我們掌控。
 */
export default function PickerTrigger({ label, icon, value, placeholder = '未設定', hint, isOpen, panelId, onClick }: PickerTriggerProps) {
  const isEmpty = value === '';

  return (
    <button
      type="button"
      onClick={onClick}
      aria-expanded={isOpen}
      aria-controls={panelId}
      className={clsx(FIELD_TILE_CLASS, isOpen && '!border-[#b87e6b] !bg-[#f0ece1] ring-2 ring-[#b87e6b]/20')}
    >
      <span aria-hidden="true" className={clsx('flex shrink-0 transition-colors duration-fast', isOpen ? 'text-[#b87e6b]' : 'text-[#5f7186]')}>
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className={FIELD_LABEL_CLASS}>{label}</span>
        <span className={clsx('block truncate text-base leading-6 tabular-nums', isEmpty ? 'text-[#78716c]/80' : 'font-semibold text-[#3d3a36]')}>
          {isEmpty ? placeholder : value}
        </span>
      </span>
      {hint}
    </button>
  );
}

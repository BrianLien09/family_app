'use client';

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import clsx from 'clsx';
import { Check, ChevronDown } from 'lucide-react';
import { AnimatePresence, m } from 'motion/react';
import { FIELD_LABEL_CLASS, FIELD_TILE_CLASS } from '@/components/ui/FieldTile';
import { useBackToClose } from '@/hooks/useBackToClose';
import { popIn } from '@/lib/motion';

export interface SelectOption {
  value: string;
  label: string;
  /** 選項前的圖示或色點 */
  icon?: ReactNode;
  /** 與上方選項用虛線隔開，例如「自行輸入…」 */
  isSeparated?: boolean;
}

interface SelectProps {
  label: string;
  icon?: ReactNode;
  options: readonly SelectOption[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
  /** 掛載後直接取得焦點，用於從其他輸入方式切換回選單 */
  shouldAutoFocus?: boolean;
  /** 三個並排、每格很窄時縮小間距，文字才不會被截斷 */
  isCompact?: boolean;
  /** 桌面顯示在右側的補充說明，例如保固換算後的到期日 */
  hint?: string;
}

interface MenuPosition {
  left: number;
  width: number;
  maxHeight: number;
  top?: number;
  bottom?: number;
}

const MENU_GAP = 6;
const SCREEN_MARGIN = 12;
const MENU_MIN_WIDTH = 168;
const MENU_MAX_HEIGHT = 320;

function getMenuPosition(trigger: HTMLElement): MenuPosition {
  const rect = trigger.getBoundingClientRect();
  const width = Math.max(rect.width, MENU_MIN_WIDTH);
  const left = Math.max(SCREEN_MARGIN, Math.min(rect.left, window.innerWidth - width - SCREEN_MARGIN));
  const below = window.innerHeight - rect.bottom - MENU_GAP - SCREEN_MARGIN;
  const above = rect.top - MENU_GAP - SCREEN_MARGIN;

  // 下方放得下就往下開；放不下時選空間比較大的那一邊
  return below >= MENU_MAX_HEIGHT || below >= above
    ? { left, width, top: rect.bottom + MENU_GAP, maxHeight: Math.min(MENU_MAX_HEIGHT, below) }
    : { left, width, bottom: window.innerHeight - rect.top + MENU_GAP, maxHeight: Math.min(MENU_MAX_HEIGHT, above) };
}

/**
 * 自訂下拉選單，取代各平台長相不同的原生 select。
 * - 選單掛到 body：彈窗內容區會捲動並裁切，留在裡面會被切掉。
 * - 焦點一直留在按鈕上，用 aria-activedescendant 指出目前選項，彈窗的 Tab 焦點管理才不會被打斷。
 */
export default function Select({ label, icon, options, value, onChange, className, shouldAutoFocus = false, isCompact = false, hint }: SelectProps) {
  const listId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [position, setPosition] = useState<MenuPosition | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const isOpen = position !== null;
  const selected = options.find(option => option.value === value);
  const optionId = (index: number) => `${listId}-${index}`;

  const close = useCallback(() => setPosition(null), []);
  useBackToClose(isOpen, close);

  const open = () => {
    if (!triggerRef.current) return;
    setActiveIndex(Math.max(0, options.findIndex(option => option.value === value)));
    setPosition(getMenuPosition(triggerRef.current));
  };

  const choose = (index: number) => {
    const option = options[index];
    close();
    if (option && option.value !== value) onChange(option.value);
  };

  useEffect(() => {
    if (shouldAutoFocus) triggerRef.current?.focus();
  }, [shouldAutoFocus]);

  // 轉向、鍵盤收合或內容捲動時跟著按鈕走，選單不會留在原地
  useEffect(() => {
    if (!isOpen) return;
    const update = (event: Event) => {
      if (event.target instanceof Node && listRef.current?.contains(event.target)) return;
      if (triggerRef.current) setPosition(getMenuPosition(triggerRef.current));
    };
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
    };
  }, [isOpen]);

  // 選項多到要捲動時，目前的選項保持在看得見的位置
  useLayoutEffect(() => {
    if (isOpen) listRef.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [isOpen, activeIndex]);

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (!isOpen) {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); open(); }
      return;
    }
    if (event.key === 'Tab') { close(); return; }

    const lastIndex = options.length - 1;
    const actions: Record<string, () => void> = {
      ArrowDown: () => setActiveIndex(index => Math.min(lastIndex, index + 1)),
      ArrowUp: () => setActiveIndex(index => Math.max(0, index - 1)),
      Home: () => setActiveIndex(0),
      End: () => setActiveIndex(lastIndex),
      Enter: () => choose(activeIndex),
      ' ': () => choose(activeIndex),
      Escape: close,
    };
    const action = actions[event.key];
    if (!action) return;
    // 擋掉預設行為，Enter 不會送出表單、ESC 也只關選單不關彈窗
    event.preventDefault();
    action();
  };

  return (
    <div className={clsx('min-w-0', className)}>
      <button
        ref={triggerRef}
        type="button"
        role="combobox"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={isOpen ? listId : undefined}
        aria-activedescendant={isOpen ? optionId(activeIndex) : undefined}
        onClick={() => (isOpen ? close() : open())}
        onKeyDown={handleKeyDown}
        className={clsx(FIELD_TILE_CLASS, 'h-full', isCompact && 'max-md:!gap-1 max-md:!px-2.5', isOpen && '!border-[#b87e6b] !bg-[#f0ece1] ring-2 ring-[#b87e6b]/20')}
      >
        {(selected?.icon ?? icon) && <span aria-hidden="true" className="flex w-[18px] shrink-0 items-center justify-center text-[#5f7186]">{selected?.icon ?? icon}</span>}
        <span className="min-w-0 flex-1">
          <span className={FIELD_LABEL_CLASS}>{label}</span>
          <span className={clsx('block truncate text-base leading-6', value ? 'font-semibold text-[#3d3a36]' : 'text-[#78716c]')}>{selected?.label ?? value}</span>
        </span>
        {hint && <span className="shrink-0 text-sm tabular-nums text-[#5f6368] max-md:hidden">{hint}</span>}
        <ChevronDown size={16} aria-hidden="true" className={clsx('shrink-0 text-[#5f6368] transition-transform duration-base ease-out-expo', isOpen && 'rotate-180')} />
      </button>

      {typeof document !== 'undefined' && createPortal(
        <AnimatePresence>
          {position && (
            // 透明底層接住外面的點擊：只收起選單，不會連彈窗一起關掉
            <div key="select-menu" className="fixed inset-0 z-[110]" onMouseDown={event => event.preventDefault()} onClick={close}>
              <m.ul
                ref={listRef}
                id={listId}
                role="listbox"
                aria-label={label}
                variants={popIn}
                initial="hidden"
                animate="visible"
                exit="exit"
                onClick={event => event.stopPropagation()}
                className="custom-scrollbar fixed overflow-y-auto overscroll-contain rounded-2xl border border-[#dcd0c2] bg-[#f0ece1] p-1.5 text-[#3d3a36] shadow-[0_16px_40px_rgba(61,58,54,0.18)]"
                style={{ ...position, transformOrigin: position.top === undefined ? 'bottom' : 'top' }}
              >
                {options.map((option, index) => {
                  const isSelected = option.value === value;
                  return (
                    <li
                      key={option.value}
                      id={optionId(index)}
                      role="option"
                      aria-selected={isSelected}
                      data-active={index === activeIndex}
                      onMouseMove={() => { if (index !== activeIndex) setActiveIndex(index); }}
                      onClick={() => choose(index)}
                      className={clsx(option.isSeparated && 'mt-1.5 border-t border-dashed border-[#dcd0c2] pt-1.5')}
                    >
                      <span className={clsx(
                        'flex min-h-11 md:min-h-10 cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-base transition-colors duration-fast',
                        isSelected ? 'font-bold text-[#5f7186]' : 'font-medium',
                        index === activeIndex && (isSelected ? 'bg-[#5f7186]/15' : 'bg-[#dcd0c2]/45'),
                        isSelected && index !== activeIndex && 'bg-[#5f7186]/10',
                      )}>
                        {option.icon && <span aria-hidden="true" className="flex w-[18px] shrink-0 items-center justify-center">{option.icon}</span>}
                        <span className="min-w-0 flex-1 truncate">{option.label}</span>
                        {isSelected && <Check size={17} aria-hidden="true" className="shrink-0" />}
                      </span>
                    </li>
                  );
                })}
              </m.ul>
            </div>
          )}
        </AnimatePresence>, document.body,
      )}
    </div>
  );
}

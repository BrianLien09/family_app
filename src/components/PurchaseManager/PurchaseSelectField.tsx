'use client';

import { useRef, useState, type ReactNode } from 'react';
import clsx from 'clsx';
import { List, PencilLine } from 'lucide-react';
import FieldTile, { FIELD_INPUT_CLASS } from '@/components/ui/FieldTile';
import Select, { type SelectOption } from '@/components/ui/Select';

interface PurchaseSelectFieldProps {
  label: string;
  icon?: ReactNode;
  options: readonly SelectOption[];
  value: string;
  onChange: (value: string) => void;
  /** 沒有選擇時顯示的文字 */
  emptyLabel: string;
  customLabel: string;
  customPlaceholder?: string;
  customType?: 'text' | 'date';
  min?: string;
  maxLength?: number;
  className?: string;
  isCompact?: boolean;
  hint?: string;
}

// 選單裡的特殊值，只用來切換成自行輸入，不會存進紀錄
const CUSTOM_VALUE = '__custom__';

/** 可自行輸入的下拉選單：選「自行輸入」後在同一格切換成輸入框，表單高度不變 */
export default function PurchaseSelectField({
  label, icon, options, value, onChange, emptyLabel, customLabel, customPlaceholder,
  customType = 'text', min, maxLength, className, isCompact, hint,
}: PurchaseSelectFieldProps) {
  const [isCustom, setIsCustom] = useState(() => Boolean(value) && !options.some(option => option.value === value));
  // 只有使用者剛切換時才搬焦點，開啟編輯表單時不搶
  const [hasSwitched, setHasSwitched] = useState(false);
  const hasFocusedInput = useRef(false);

  const switchMode = (nextIsCustom: boolean) => {
    hasFocusedInput.current = false;
    setHasSwitched(true);
    setIsCustom(nextIsCustom);
    onChange('');
  };

  if (!isCustom) {
    return (
      <Select
        className={className}
        label={label}
        icon={icon}
        shouldAutoFocus={hasSwitched}
        isCompact={isCompact}
        hint={hint}
        value={value}
        options={[
          { value: '', label: emptyLabel },
          ...options,
          { value: CUSTOM_VALUE, label: customLabel, icon: <PencilLine size={16} />, isSeparated: true },
        ]}
        onChange={next => {
          if (next === CUSTOM_VALUE) switchMode(true);
          else onChange(next);
        }}
      />
    );
  }

  return (
    <div className={clsx('relative', className)}>
      <FieldTile label={label} icon={icon} className="h-full animate-fade-up !pr-11">
        <input
          ref={element => {
            if (!element || !hasSwitched || hasFocusedInput.current) return;
            hasFocusedInput.current = true;
            element.focus();
          }}
          type={customType}
          min={min}
          maxLength={maxLength}
          className={clsx(FIELD_INPUT_CLASS, customType === 'date' && 'date-tile-input')}
          value={value}
          onChange={event => onChange(event.target.value)}
          placeholder={customPlaceholder}
        />
      </FieldTile>
      <button
        type="button"
        aria-label={`${label}改用選單`}
        onClick={() => switchMode(false)}
        className="absolute inset-y-0 right-0 z-10 flex w-11 items-center justify-center rounded-xl text-[#5f6368] transition-colors duration-fast hover:text-[#b87e6b]"
      >
        <List size={18} aria-hidden="true" />
      </button>
    </div>
  );
}

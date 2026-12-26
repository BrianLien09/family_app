'use client';

import { useRef, type ReactNode } from 'react';
import clsx from 'clsx';
import type { LucideIcon } from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import Modal from '@/components/Modal';

export interface SheetAction {
  label: string;
  icon: LucideIcon;
  onSelect: () => void;
  /** 刪除這類破壞性操作使用警示色 */
  isDanger?: boolean;
}

interface ActionSheetProps {
  isOpen: boolean;
  title: string;
  actions: readonly SheetAction[];
  onClose: () => void;
  /** 操作上方的補充內容，例如清單上被截斷的備註 */
  children?: ReactNode;
}

/**
 * 手機點整列後的操作選單，取代每列常駐的一排小按鈕。
 * 選到的動作等抽屜收完才執行，否則接著開的編輯視窗會和離場動畫疊在一起。
 */
export default function ActionSheet({ isOpen, title, actions, onClose, children }: ActionSheetProps) {
  const pendingAction = useRef<(() => void) | null>(null);

  const handleExitComplete = () => {
    const action = pendingAction.current;
    pendingAction.current = null;
    action?.();
  };

  return (
    <AnimatePresence onExitComplete={handleExitComplete}>
      {isOpen && (
        <Modal title={title} onClose={onClose} closeOnBackdrop>
          {children && <div className="mb-4 break-words text-sm leading-6 text-[#5f6368]">{children}</div>}
          <ul className="space-y-2">
            {actions.map(({ label, icon: Icon, onSelect, isDanger }) => (
              <li key={label}>
                <button
                  type="button"
                  onClick={() => {
                    pendingAction.current = onSelect;
                    onClose();
                  }}
                  className={clsx(
                    'flex min-h-12 w-full items-center gap-3 rounded-xl px-4 text-left text-base font-bold transition-colors duration-fast ease-out-expo',
                    isDanger
                      ? 'bg-[#9b4436]/10 text-[#9b4436] active:bg-[#9b4436]/20'
                      : 'bg-[#dcd0c2]/30 text-[#3d3a36] active:bg-[#dcd0c2]/60',
                  )}
                >
                  <Icon size={20} aria-hidden="true" />
                  {label}
                </button>
              </li>
            ))}
          </ul>
        </Modal>
      )}
    </AnimatePresence>
  );
}

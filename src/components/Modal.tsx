'use client';

import { useEffect, useId, useRef, useState, type FormEventHandler, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { m, useIsPresent, useReducedMotionConfig } from 'motion/react';
import { modalBackdrop, modalFadePanel, modalFloatPanel, modalSheetPanel } from '@/lib/motion';
import { useBackToClose } from '@/hooks/useBackToClose';
import { useImmersiveMode } from '@/hooks/useImmersiveMode';
import { useModalViewport } from '@/hooks/useModalViewport';
import { useSheetDrag } from '@/hooks/useSheetDrag';
import SaveButton from '@/components/SaveButton';

interface ModalProps {
  isOpen?: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  headerActions?: ReactNode;
  /** 手機除了 compact（確認對話框）維持置中，其餘都是貼齊底部的抽屜；尺寸只影響桌面寬度 */
  size?: 'compact' | 'regular' | 'wide' | 'workspace' | 'tall' | 'sheet';
  isBusy?: boolean;
  closeOnBackdrop?: boolean;
  onSubmit?: FormEventHandler<HTMLFormElement>;
}

export default function Modal({ isOpen = true, title, onClose, children, footer, headerActions,
  size = 'regular', isBusy = false, closeOnBackdrop = false, onSubmit }: ModalProps) {
  const titleId = useId();
  // 動效選擇：手機抽屜從底部整片滑上，確認對話框與桌面置中浮起；開啟當下決定一次，避免轉向時換掉動畫設定
  const shouldReduceMotion = useReducedMotionConfig();
  const [isSheetLayout] = useState(() => size !== 'compact'
    && typeof window !== 'undefined'
    && !window.matchMedia('(min-width: 768px)').matches);
  const panelVariants = shouldReduceMotion
    ? modalFadePanel
    : isSheetLayout ? modalSheetPanel : modalFloatPanel;

  const viewportRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  // 離場動畫播放期間視為已關閉：忽略鍵盤與點擊，避免使用者對正在消失的彈窗重複操作
  const isPresent = useIsPresent();
  const current = useRef({ onClose, isBusy, isPresent });
  useEffect(() => { current.current = { onClose, isBusy, isPresent }; }, [onClose, isBusy, isPresent]);
  useImmersiveMode(isOpen);
  useModalViewport(viewportRef, isOpen);

  const close = () => { if (!current.current.isBusy && current.current.isPresent) current.current.onClose(); };
  useBackToClose(isOpen && isPresent, close);
  const dragHandlers = useSheetDrag(panelRef, close, size !== 'compact' && isPresent && !isBusy);

  useEffect(() => {
    if (!isOpen) return;
    const previous = document.activeElement;
    const panel = panelRef.current;
    // 手機不自動叫出鍵盤；桌面直接從第一個可填寫欄位開始。
    const firstInput = window.matchMedia('(min-width: 768px)').matches
      ? panel?.querySelector<HTMLElement>('input:not([type="range"]):not(:disabled), textarea:not(:disabled), select:not(:disabled)')
      : null;
    (firstInput ?? panel)?.focus({ preventScroll: true });
    const handleKey = (event: KeyboardEvent) => {
      if (event.isComposing || event.defaultPrevented || !current.current.isPresent) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        if (!current.current.isBusy) current.current.onClose();
      }
      if (event.key !== 'Tab' || !panel) return;
      const targets = Array.from(panel.querySelectorAll<HTMLElement>(
        'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex="0"]',
      )).filter(element => !element.matches(':disabled') && element.getClientRects().length > 0);
      const first = targets[0];
      const last = targets[targets.length - 1];
      if (!first) { event.preventDefault(); panel.focus(); return; }
      if (event.shiftKey && (document.activeElement === first || document.activeElement === panel)) {
        event.preventDefault(); last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || document.activeElement === panel)) {
        event.preventDefault(); first.focus();
      }
    };
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('keydown', handleKey);
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus({ preventScroll: true });
    };
  }, [isOpen]);

  if (!isOpen || typeof document === 'undefined') return null;
  return createPortal(
    <div ref={viewportRef} className={`modal-viewport ${size === 'compact' ? 'modal-viewport-compact' : 'modal-viewport-sheet'}`}
      style={{ pointerEvents: isPresent ? undefined : 'none' }}>
      <m.div className="modal-backdrop" variants={modalBackdrop} initial="hidden" animate="visible" exit="exit"
        onClick={closeOnBackdrop ? close : undefined} aria-hidden="true" />
      <m.div ref={panelRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={titleId}
        aria-busy={isBusy} className={`modal-panel modal-${size}`}
        variants={panelVariants} initial="hidden" animate="visible" exit="exit">
        <header className="modal-header" {...dragHandlers}>
          <h2 id={titleId} className="min-w-0 flex-1 break-words text-lg font-bold leading-snug sm:text-xl">{title}</h2>
          <div className="flex shrink-0 items-center gap-1">
            {headerActions}
            <button type="button" disabled={isBusy} onClick={close} className="modal-icon-button" aria-label="關閉對話框"><X size={22} /></button>
          </div>
        </header>
        <form className="modal-form" onSubmit={onSubmit ?? (event => event.preventDefault())}>
          <div className="modal-body custom-scrollbar">{children}</div>
          {footer && <footer className="modal-footer">{footer}</footer>}
        </form>
      </m.div>
    </div>, document.body,
  );
}

interface ModalActionsProps {
  onClose: () => void;
  isSubmitting: boolean;
  children: ReactNode;
}

export function ModalActions({ onClose, isSubmitting, children }: ModalActionsProps) {
  return <>
    <button type="button" className="modal-secondary" disabled={isSubmitting} onClick={onClose}>取消</button>
    <SaveButton type="submit" isSubmitting={isSubmitting} className="modal-primary">{children}</SaveButton>
  </>;
}

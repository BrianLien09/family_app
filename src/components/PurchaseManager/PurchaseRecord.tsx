'use client';

import clsx from 'clsx';
import { Pencil, ShieldCheck, Trash2 } from 'lucide-react';
import { getTodayDateString } from '@/lib/date';
import { PHONE_CATEGORY, PurchaseItem, formatPurchasePrice, getWarrantyStatus } from '@/lib/purchases';
import { m } from 'motion/react';
import { MEMBER_COLORS } from '@/types';
import PurchaseCategoryIcon from '@/components/PurchaseManager/PurchaseCategoryIcon';
import IconButton from '@/components/ui/IconButton';
import { listItem } from '@/lib/motion';

interface PurchaseRecordProps {
  item: PurchaseItem;
  isDeleting: boolean;
  onEdit: (item: PurchaseItem) => void;
  onDelete: (item: PurchaseItem) => void;
  /** 手機點整張卡片時開啟操作選單 */
  onOpenMenu: (item: PurchaseItem) => void;
}

export default function PurchaseRecord({ item, isDeleting, onEdit, onDelete, onOpenMenu }: PurchaseRecordProps) {
  const warrantyStatus = getWarrantyStatus(item.warrantyUntil, getTodayDateString());
  // 沒填的規格直接略過，卡片只留有用的資訊
  const specs = [
    item.spec,
    item.category === PHONE_CATEGORY && item.memory ? `記憶體 ${item.memory}` : '',
    item.category === PHONE_CATEGORY && item.storage ? `儲存空間 ${item.storage}` : '',
  ].filter(Boolean).join('／');

  return <m.article layout="position" variants={listItem} initial="hidden" animate="visible" exit="exit" className="glass-card relative min-w-0 p-4 sm:p-5">
    {/* 手機整張卡片都是按鈕，編輯與刪除收進操作選單；備註以 z-10 疊在上面，仍可單獨展開 */}
    <button type="button" aria-haspopup="dialog" aria-label={`${item.name}，開啟操作選單`} onClick={() => onOpenMenu(item)}
      className="absolute inset-0 rounded-2xl transition-colors duration-fast active:bg-[#dcd0c2]/40 md:hidden" />
    <div className="flex items-start gap-3 sm:gap-4">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#f0ece1]" style={{ backgroundColor: MEMBER_COLORS[item.beneficiary] }}><PurchaseCategoryIcon category={item.category} size={19} /></div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-2">
          <h3 className="min-w-0 break-words font-bold">{item.name}{item.quantity > 1 && <span className="ml-1.5 font-semibold tabular-nums text-[#5f6368]">×{item.quantity}</span>}</h3>
          <span className="max-w-full break-words rounded-md bg-[#dcd0c2]/30 px-2 py-0.5 text-xs text-[#5f6368]">{item.category}</span>
          <span className="max-w-full md:ml-3 break-words rounded-md px-2.5 py-1 text-xs font-medium text-[#3d3a36]" style={{ backgroundColor: `${MEMBER_COLORS[item.beneficiary]}26` }}><span className="max-md:hidden">使用對象：</span>{item.beneficiary}<span className="md:hidden"> 使用</span></span>
        </div>
        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs md:gap-x-4 md:gap-y-1.5 leading-5 text-[#5f6368] sm:text-sm">
          <span><span className="max-md:hidden">日期：</span><time dateTime={item.date}>{item.date}</time></span>
          {item.platform && <span className="min-w-0 break-words md:hidden">{item.platform}</span>}
          <span className="md:hidden">{item.purchaser} 購買</span>
          {specs && <span className="min-w-0 break-words text-[#5f7186]">規格：{specs}</span>}
          {item.platform && <span className="min-w-0 break-words max-md:hidden">購買平台：{item.platform}</span>}
        </div>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 break-words text-lg font-bold text-[#b87e6b]">{item.price === null && item.priceCny === null && <span className="text-xs font-normal text-[#5f6368]">未填價格</span>}{item.price !== null && <span>{formatPurchasePrice(item.price)}</span>}{item.priceCny !== null && <span>{formatPurchasePrice(item.priceCny, 'CNY')}</span>}</div>
        {warrantyStatus && <div className={clsx('mt-2 flex items-center gap-1.5 text-xs leading-5 sm:text-sm',
          warrantyStatus === 'active' && 'text-[#5f7186]',
          warrantyStatus === 'expiring' && 'font-semibold text-[#9b4436]',
          warrantyStatus === 'expired' && 'text-[#5f6368]')}>
          <ShieldCheck size={15} className="shrink-0" aria-hidden="true" />
          <span>{warrantyStatus === 'expired' ? '已過保' : warrantyStatus === 'expiring' ? '保固即將到期' : '保固至'} <time dateTime={item.warrantyUntil ?? undefined}>{item.warrantyUntil}</time></span>
        </div>}
        <div className="mt-2 text-xs leading-5 text-[#5f6368] max-md:hidden sm:text-sm">購買人：<strong className="font-semibold text-[#3d3a36]">{item.purchaser}</strong></div>
      </div>
      <div className="hidden shrink-0 md:flex">
        <IconButton tone="accent" onClick={() => onEdit(item)} aria-label={`編輯 ${item.name}`}><Pencil size={17} /></IconButton>
        <IconButton tone="danger" disabled={isDeleting} onClick={() => onDelete(item)} aria-label={`刪除 ${item.name}`}><Trash2 size={17} /></IconButton>
      </div>
    </div>
    {item.note && <details className="relative z-10 mt-3 border-t border-dashed border-[#dcd0c2] text-sm md:pt-3 text-[#5f6368]"><summary className="cursor-pointer hover:text-[#5f7186] max-md:-mb-3 max-md:min-h-11 max-md:py-3 md:w-fit">備註</summary><p className="mt-2 select-text whitespace-pre-wrap break-words leading-6">{item.note}</p></details>}
  </m.article>;
}

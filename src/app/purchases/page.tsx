'use client';

import { useRef, useState } from 'react';
import { CalendarDays, Pencil, Plus, RefreshCw, ShoppingBag, Trash2 } from 'lucide-react';
import { AnimatePresence, m } from 'motion/react';
import clsx from 'clsx';
import MemberFilter from '@/components/ExpenseManager/MemberFilter';
import PurchaseModal from '@/components/PurchaseManager/PurchaseModal';
import PurchaseRecord from '@/components/PurchaseManager/PurchaseRecord';
import PurchaseSummary from '@/components/PurchaseManager/PurchaseSummary';
import ConfirmDialog from '@/components/ConfirmDialog';
import Button from '@/components/ui/Button';
import ActionSheet from '@/components/ui/ActionSheet';
import Chip from '@/components/ui/Chip';
import ChipRow from '@/components/ui/ChipRow';
import SearchInput from '@/components/ui/SearchInput';
import EmptyState from '@/components/ui/EmptyState';
import PageShell from '@/components/ui/PageShell';
import PageHeader from '@/components/ui/PageHeader';
import LoadingGate from '@/components/ui/LoadingGate';
import { usePurchases } from '@/hooks/usePurchases';
import { PurchaseItem } from '@/lib/purchases';
import { FamilyMember } from '@/types';
import { hasSession } from '@/lib/session';
import Collapsible from '@/components/ui/Collapsible';
import AnimatedNumber from '@/components/ui/AnimatedNumber';
import { collapse, popIn } from '@/lib/motion';

const formatCount = (value: number) => `${Math.round(value)} 筆`;

export default function PurchasesPage() {
  const { items, categories, choiceOptions, savePurchase, deletePurchase, hasSyncError, isLoaded, isRefreshing, refresh } = usePurchases();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [member, setMember] = useState<FamilyMember | '全體'>('全體');
  const [editing, setEditing] = useState<PurchaseItem | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  // 手機點整張卡片後開啟的操作選單
  const [menuItem, setMenuItem] = useState<PurchaseItem | null>(null);
  const [deleting, setDeleting] = useState<PurchaseItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const deletePending = useRef(false);
  // 只列出有紀錄的分類，空的預設分類不佔篩選列；篩選中的分類保留，刪掉最後一筆時才看得出目前的條件
  const usedCategories = categories.filter(value => value === category || items.some(item => item.category === value));
  const filtered = items.filter(item => (!category || item.category === category)
    && (member === '全體' || item.beneficiary === member)
    && `${item.name} ${item.spec} ${item.platform} ${item.note} ${item.purchaser}`.toLowerCase().includes(search.trim().toLowerCase()));
  const years = [...new Set(filtered.map(item => item.date.slice(0, 4)))].sort((a, b) => b.localeCompare(a));
  const hasFilters = Boolean(category || member !== '全體' || search);
  const openEditModal = (item: PurchaseItem) => { setEditing(item); setIsOpen(true); };
  const showData = !hasSyncError || items.length > 0;

  return (
    <LoadingGate isLoaded={isLoaded} label="正在整理家庭購買紀錄…">
      <PageShell>
        <PageHeader
          title="家庭購買紀錄"
          description="記下全家的重要添購。"
          actions={<>
            <Button onClick={refresh} disabled={isRefreshing} aria-label="重新整理購買紀錄">
              <RefreshCw size={16} className={clsx(isRefreshing && 'motion-safe:animate-spin')} aria-hidden="true" />
              <span className="max-md:hidden">重新整理</span>
            </Button>
            <Button variant="secondary" onClick={() => { setEditing(null); setIsOpen(true); }}>
              <Plus size={16} aria-hidden="true" />新增
            </Button>
          </>}
        />

        <div className="space-y-4 md:space-y-5">
          <section aria-label="篩選使用對象"><MemberFilter selectedMember={member} onChange={setMember} /></section>
          <Collapsible>{!hasSession() && <p className="rounded-xl bg-[#dcd0c2]/30 px-4 py-3 text-sm text-[#5f6368]">登入後即可查看與儲存全家共用的購買紀錄。</p>}</Collapsible>
          <Collapsible>{hasSyncError && <p role="alert" className="rounded-xl border border-[#b87e6b] bg-[#f0ece1] p-4 text-sm">購買紀錄同步失敗。請確認網路與存取權限後，按重新整理；目前顯示已載入的資料。</p>}</Collapsible>
          {showData && <PurchaseSummary items={filtered} categoryNames={categories} />}

          <section aria-label="搜尋與分類篩選" className="space-y-3">
            <div className="flex items-center gap-2">
              <SearchInput className="flex-1" aria-label="搜尋購買紀錄" placeholder="搜尋品名、規格、平台或備註" value={search} onChange={setSearch} />
              <AnimatePresence initial={false}>
                {hasFilters && (
                  <m.div key="clear-filters" variants={popIn} initial="hidden" animate="visible" exit="exit">
                    <Button variant="ghost" onClick={() => { setSearch(''); setCategory(''); setMember('全體'); }}>清除</Button>
                  </m.div>
                )}
              </AnimatePresence>
            </div>
            <ChipRow aria-label="篩選分類">
              {['', ...usedCategories].map(value => <Chip key={value} selected={category === value} onClick={() => setCategory(value)}>{value || '所有分類'}</Chip>)}
            </ChipRow>
          </section>

          <section aria-label="購買時間軸" className="space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold">購買紀錄</h2>
              {showData && <AnimatedNumber value={filtered.length} format={formatCount} className="text-sm tabular-nums text-[#5f6368]" />}
            </div>
            <Collapsible>{!filtered.length && showData && (
              <EmptyState
                icon={ShoppingBag}
                title={hasFilters ? '找不到符合條件的紀錄' : '還沒有購買紀錄'}
                description={hasFilters ? '試試其他關鍵字或清除篩選。' : '點擊「新增」，留下家庭的重要添購。'}
              />
            )}</Collapsible>
            {/* 篩選後整年沒有紀錄時，年份標題隨卡片一起收合，而不是瞬間消失 */}
            <AnimatePresence initial={false}>
            {years.map(year => <m.div key={year} layout="position" variants={collapse} initial="hidden" animate="visible" exit="exit" className="space-y-3">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-[#5f7186]"><CalendarDays size={16} />{year} 年</h3>
              <AnimatePresence initial={false} mode="popLayout">
                {filtered.filter(item => item.date.slice(0, 4) === year).map(item => <PurchaseRecord key={item.id} item={item} isDeleting={isDeleting} onEdit={openEditModal} onDelete={setDeleting} onOpenMenu={setMenuItem} />)}
              </AnimatePresence>
            </m.div>)}
            </AnimatePresence>
          </section>
        </div>

        <AnimatePresence>
          {isOpen && <PurchaseModal key={editing?.id ?? 'new'} item={editing} categories={categories} choiceOptions={choiceOptions} onClose={() => setIsOpen(false)} onSave={data => savePurchase(data, editing?.id)} />}
        </AnimatePresence>
        <ActionSheet
          isOpen={menuItem !== null}
          title={menuItem?.name ?? ''}
          onClose={() => setMenuItem(null)}
          actions={menuItem ? [
            { label: '編輯', icon: Pencil, onSelect: () => openEditModal(menuItem) },
            { label: '刪除', icon: Trash2, isDanger: true, onSelect: () => setDeleting(menuItem) },
          ] : []}
        />
        <ConfirmDialog danger isOpen={Boolean(deleting)} isBusy={isDeleting} title="刪除購買紀錄？" description={`「${deleting?.name ?? ''}」將永久刪除。`} confirmLabel={isDeleting ? '刪除中…' : '刪除紀錄'} onClose={() => { if (!deletePending.current) setDeleting(null); }} onConfirm={async () => {
          if (!deleting || deletePending.current) return;
          deletePending.current = true; setIsDeleting(true);
          try { if (await deletePurchase(deleting.id)) setDeleting(null); }
          finally { deletePending.current = false; setIsDeleting(false); }
        }} />
      </PageShell>
    </LoadingGate>
  );
}

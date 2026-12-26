'use client';

import { useState, useMemo, useEffect } from 'react';
import { useExpenses } from '@/hooks/useExpenses';
import { FamilyMember, ExpenseItem } from '@/types';
import { Plus, ChevronLeft, ChevronRight, CheckSquare, Edit2, ReceiptText, Trash2 } from 'lucide-react';
import { AnimatePresence, m } from 'motion/react';
import toast from 'react-hot-toast';
import { hasSession } from '@/lib/session';
import MemberFilter from '@/components/ExpenseManager/MemberFilter';
import ExpenseSummary from '@/components/ExpenseManager/ExpenseSummary';
import ExpenseCard from '@/components/ExpenseManager/ExpenseCard';
import AddExpenseModal from '@/components/ExpenseManager/AddExpenseModal';
import ConfirmDialog from '@/components/ConfirmDialog';
import Button from '@/components/ui/Button';
import IconButton from '@/components/ui/IconButton';
import ActionSheet from '@/components/ui/ActionSheet';
import BatchToolbar from '@/components/ui/BatchToolbar';
import EmptyState from '@/components/ui/EmptyState';
import PageShell from '@/components/ui/PageShell';
import PageHeader from '@/components/ui/PageHeader';
import LoadingGate from '@/components/ui/LoadingGate';
import FadeSwap from '@/components/ui/FadeSwap';
import { slideX } from '@/lib/motion';

// 月份文字只滑 16px：標籤寬度小，位移過大會像被甩出框外
const monthVariants = slideX(16);

export default function ExpensesPage() {
  const { expenses, addExpense, updateExpense, deleteExpense, deleteExpenses, isLoaded } = useExpenses();
  const [selectedMember, setSelectedMember] = useState<FamilyMember | '全體'>('全體');

  // 月份切換；direction 記錄方向，讓月份文字依前進／後退滑動
  const [currentDate, setCurrentDate] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [direction, setDirection] = useState<1 | -1>(1);

  // 批次操作
  const [batchMode, setBatchMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<ExpenseItem | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  // 手機點整列後開啟的操作選單
  const [menuExpense, setMenuExpense] = useState<ExpenseItem | null>(null);

  // 篩選當月且符合成員的資料
  const filteredExpenses = useMemo(() => {
    const targetYear = currentDate.getFullYear();
    const targetMonth = currentDate.getMonth() + 1;

    return expenses.filter(item => {
      // 1. 月份篩選
      const itemDate = new Date(item.date);
      const isSameMonth = itemDate.getFullYear() === targetYear && (itemDate.getMonth() + 1) === targetMonth;
      if (!isSameMonth) return false;

      // 2. 成員篩選
      if (selectedMember !== '全體' && item.member !== selectedMember) return false;

      return true;
    });
  }, [expenses, currentDate, selectedMember]);

  const prevMonth = () => {
    setDirection(-1);
    setCurrentDate(prev => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };
  const nextMonth = () => {
    setDirection(1);
    setCurrentDate(prev => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  // 未登入提示
  useEffect(() => {
    if (isLoaded && !hasSession()) {
      toast('歡迎！請先登入以使用帳本功能 🔒', { icon: '👋', duration: 5000 });
    }
  }, [isLoaded]);

  // 批次操作處理
  const toggleSelectAll = () => {
    if (selectedIds.length === filteredExpenses.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredExpenses.map(d => d.id));
    }
  };

  const handleBatchDelete = () => {
    if (selectedIds.length === 0) return;
    setIsDeleteDialogOpen(true);
  };

  const openAddModal = () => {
    setEditingExpense(null);
    setIsModalOpen(true);
  };

  const openEditModal = (expense: ExpenseItem) => {
    setEditingExpense(expense);
    setIsModalOpen(true);
  };

  const monthLabel = `${currentDate.getFullYear()} 年 ${currentDate.getMonth() + 1} 月`;

  return (
    <LoadingGate isLoaded={isLoaded} label="正在整理家庭帳本...">
      <PageShell>
        <PageHeader title="家庭帳本" visuallyHidden />

        {/* 頂部月份切換與操作 */}
        <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center md:mb-6 md:gap-4">
          <div className="flex items-center justify-between gap-1 rounded-2xl border-2 border-dashed border-[#dcd0c2]/50 bg-[#dcd0c2]/30 p-1">
            <IconButton aria-label="上個月" onClick={prevMonth}>
              <ChevronLeft size={20} />
            </IconButton>
            <div className="relative flex h-11 min-w-[8.5rem] items-center justify-center overflow-hidden" aria-live="polite">
              <AnimatePresence mode="popLayout" initial={false} custom={direction}>
                <m.span
                  key={monthLabel}
                  custom={direction}
                  variants={monthVariants}
                  initial="enter"
                  animate="center"
                  exit="leave"
                  className="text-lg font-bold"
                >
                  {monthLabel}
                </m.span>
              </AnimatePresence>
            </div>
            <IconButton aria-label="下個月" onClick={nextMonth}>
              <ChevronRight size={20} />
            </IconButton>
          </div>

          <div className="flex w-full gap-2 sm:w-auto">
            <Button
              variant={batchMode ? 'secondary' : 'soft'}
              aria-pressed={batchMode}
              className="flex-1 sm:flex-none"
              onClick={() => {
                setBatchMode(!batchMode);
                setSelectedIds([]);
              }}
            >
              <CheckSquare size={16} aria-hidden="true" />
              <FadeSwap as="span" swapKey={batchMode ? 'done' : 'select'}>{batchMode ? '完成' : '批次選取'}</FadeSwap>
            </Button>
            <Button variant="secondary" className="flex-1 sm:flex-none" onClick={openAddModal}>
              <Plus size={16} aria-hidden="true" />
              記一筆
            </Button>
          </div>
        </div>

        {/* 成員篩選 */}
        <MemberFilter selectedMember={selectedMember} onChange={setSelectedMember} />

        {/* 批次操作工具列 */}
        <AnimatePresence initial={false}>
          {batchMode && (
            <div key="batch-toolbar" className="mb-6">
              <BatchToolbar
                selectedCount={selectedIds.length}
                totalCount={filteredExpenses.length}
                onToggleAll={toggleSelectAll}
                onDelete={handleBatchDelete}
              />
            </div>
          )}
        </AnimatePresence>

        {/* 統計圖表區 */}
        <ExpenseSummary expenses={filteredExpenses} selectedMember={selectedMember} />

        {/* 紀錄列表：新增、刪除與復原都會有進出場，initial={false} 避免首次進頁面時整排播放 */}
        {/* 清單與空狀態交叉淡入；切到沒有紀錄的月份時不會瞬間換成空白 */}
        <FadeSwap swapKey={filteredExpenses.length > 0 ? 'list' : 'empty'}>
        {filteredExpenses.length > 0 ? (
          <ul className="relative space-y-2 md:space-y-3">
            <AnimatePresence initial={false} mode="popLayout">
              {filteredExpenses.map(item => (
                <ExpenseCard
                  key={item.id}
                  item={item}
                  onDelete={deleteExpense}
                  onEdit={openEditModal}
                  onOpenMenu={setMenuExpense}
                  isSelected={selectedIds.includes(item.id)}
                  onToggleSelect={(id) => setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])}
                  batchMode={batchMode}
                />
              ))}
            </AnimatePresence>
          </ul>
        ) : (
          <EmptyState
            icon={ReceiptText}
            title="本月尚無紀錄"
            description="點擊上方「記一筆」開始記錄。"
          />
        )}
        </FadeSwap>

        {/* 新增/編輯 Modal */}
        <AnimatePresence>
          {isModalOpen && (
            <AddExpenseModal
              key={editingExpense?.id ?? 'new'}
              isOpen
              onClose={() => {
                setIsModalOpen(false);
                setEditingExpense(null);
              }}
              initialData={editingExpense}
              defaultMember={selectedMember === '全體' ? '共同' : selectedMember}
              onSubmit={async (data) => {
                return editingExpense ? updateExpense(editingExpense.id, data) : addExpense(data);
              }}
            />
          )}
        </AnimatePresence>

        <ActionSheet
          isOpen={menuExpense !== null}
          title={menuExpense ? `${menuExpense.category}　${menuExpense.type === 'income' ? '+' : '-'}$${menuExpense.amount.toLocaleString()}` : ''}
          onClose={() => setMenuExpense(null)}
          actions={menuExpense ? [
            { label: '編輯', icon: Edit2, onSelect: () => openEditModal(menuExpense) },
            { label: '刪除', icon: Trash2, isDanger: true, onSelect: () => deleteExpense(menuExpense.id) },
          ] : []}
        >
          {menuExpense && <>
            <p>{menuExpense.date}・{menuExpense.member}</p>
            {menuExpense.description && <p className="text-[#3d3a36]">{menuExpense.description}</p>}
          </>}
        </ActionSheet>

        <ConfirmDialog
          danger
          isOpen={isDeleteDialogOpen}
          title="刪除選取的記錄？"
          description={`將刪除 ${selectedIds.length} 筆帳本記錄，此操作可在完成後透過提示訊息復原。`}
          confirmLabel="刪除記錄"
          onClose={() => setIsDeleteDialogOpen(false)}
          onConfirm={() => {
            deleteExpenses(selectedIds);
            setSelectedIds([]);
            setBatchMode(false);
            setIsDeleteDialogOpen(false);
          }}
        />
      </PageShell>
    </LoadingGate>
  );
}

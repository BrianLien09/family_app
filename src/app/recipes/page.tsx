'use client';

import { useState } from 'react';
import { useRecipes } from '@/hooks/useRecipes';
import RecipeCalculator from '@/components/RecipeManager/RecipeCalculator';
import AddRecipeModal from '@/components/RecipeManager/AddRecipeModal';
import ConfirmDialog from '@/components/ConfirmDialog';
import { AnimatePresence, m } from 'motion/react';
import { ChefHat, Plus, RotateCw, CheckSquare, Square, ChevronLeft, ChevronRight } from 'lucide-react';
import { Recipe } from '@/types';
import clsx from 'clsx';
import Button from '@/components/ui/Button';
import IconButton from '@/components/ui/IconButton';
import SearchInput from '@/components/ui/SearchInput';
import SelectCheckbox from '@/components/ui/SelectCheckbox';
import BatchToolbar from '@/components/ui/BatchToolbar';
import EmptyState from '@/components/ui/EmptyState';
import PageShell from '@/components/ui/PageShell';
import PageHeader from '@/components/ui/PageHeader';
import LoadingGate from '@/components/ui/LoadingGate';
import { collapse, HOVER_GROW, HOVER_LIFT, listItem, slideX, TAP_SCALE } from '@/lib/motion';
import FadeSwap from '@/components/ui/FadeSwap';
import Collapsible from '@/components/ui/Collapsible';
import { hasSession } from '@/lib/session';
import toast from 'react-hot-toast';

// 換頁時整頁卡片依方向滑動，讓「上一頁／下一頁」有前後位置感
const pageVariants = slideX(24);

export default function RecipesPage() {
  const { recipes, addRecipe, updateRecipe, deleteRecipe, deleteRecipes, isLoaded, refresh, isRefreshing } = useRecipes();

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingRecipe, setEditingRecipe] = useState<Recipe | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  // 批次選擇狀態
  const [batchMode, setBatchMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // 分頁狀態
  const [currentPage, setCurrentPage] = useState(1);
  const [pageDirection, setPageDirection] = useState<1 | -1>(1);
  const itemsPerPage = 12;

  const filteredRecipes = recipes.filter(r =>
    r.title.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // 計算分頁
  const totalPages = Math.ceil(filteredRecipes.length / itemsPerPage);
  const paginatedRecipes = filteredRecipes.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const handleModalSubmit = async (recipeData: Recipe): Promise<boolean> => {
    if (editingRecipe) {
      const fieldsToUpdate = {
        title: recipeData.title,
        description: recipeData.description,
        baseServings: recipeData.baseServings,
        ingredients: recipeData.ingredients,
        cookingTime: recipeData.cookingTime,
      };
      return updateRecipe(editingRecipe.id, fieldsToUpdate);
    } else {
      return addRecipe(recipeData);
    }
  };

  // 沒登入就在開啟視窗前擋下，避免使用者填完表單才發現無法儲存
  const openAddModal = () => {
    if (!hasSession()) {
      toast.error("請先登入才能新增食譜喔！👨‍🍳");
      return;
    }

    setEditingRecipe(null);
    setIsAddModalOpen(true);
  };

  const openEditModal = (recipe: Recipe) => {
    if (!hasSession()) {
      toast.error("請先登入才能編輯食譜 🔒");
      return;
    }
    setSelectedRecipe(null);
    setEditingRecipe(recipe);
    setIsAddModalOpen(true);
  };

  // 批次操作函式
  const toggleSelectAll = () => {
    if (selectedIds.length === filteredRecipes.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredRecipes.map(r => r.id));
    }
  };

  const toggleSelectItem = (id: string) => {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const handleBatchDelete = () => {
    if (selectedIds.length === 0) {
      toast.error('請先選擇要刪除的食譜');
      return;
    }

    setIsDeleteDialogOpen(true);
  };

  return (
    <LoadingGate isLoaded={isLoaded} label="正在整理家庭食譜...">
      <PageShell width="medium">
        <PageHeader
          title="食譜轉換神器"
          description="輸入人數，自動換算每項食材的用量。"
          actions={<>
            <IconButton aria-label="重新整理食譜" onClick={refresh} disabled={isRefreshing}>
              <RotateCw size={20} className={clsx(isRefreshing && 'motion-safe:animate-spin')} />
            </IconButton>
            <Button
              variant={batchMode ? 'primary' : 'soft'}
              aria-pressed={batchMode}
              onClick={() => {
                setBatchMode(!batchMode);
                setSelectedIds([]);
              }}
            >
              {batchMode ? <CheckSquare size={16} aria-hidden="true" /> : <Square size={16} aria-hidden="true" />}
              {batchMode ? '離開批次模式' : '批次操作'}
            </Button>
          </>}
        />

        <SearchInput
          className="mb-4"
          aria-label="搜尋食譜"
          placeholder="搜尋食譜..."
          value={searchTerm}
          onChange={value => {
            setSearchTerm(value);
            // 回到第一頁視為往前翻，滑動方向才與頁碼變化一致
            setPageDirection(-1);
            setCurrentPage(1);
          }}
        />

        <AnimatePresence initial={false}>
          {batchMode && (
            <div key="batch-toolbar" className="mb-4">
              <BatchToolbar
                selectedCount={selectedIds.length}
                totalCount={filteredRecipes.length}
                onToggleAll={toggleSelectAll}
                onDelete={handleBatchDelete}
              />
            </div>
          )}
        </AnimatePresence>

        <FadeSwap swapKey={paginatedRecipes.length > 0 ? 'list' : 'empty'}>
        {paginatedRecipes.length > 0 ? (
          // 外層依頁碼切換做方向滑動；內層 initial={false} 讓首次進入與換頁由外層負責，只有新增／刪除／篩選才播放卡片進出場
          <AnimatePresence mode="wait" initial={false} custom={pageDirection}>
          <m.ul
            key={currentPage}
            custom={pageDirection}
            variants={pageVariants}
            initial="enter"
            animate="center"
            exit="leave"
            className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:gap-4 lg:grid-cols-3"
          >
            <AnimatePresence initial={false} mode="popLayout">
              {paginatedRecipes.map(recipe => {
                const isSelected = selectedIds.includes(recipe.id);
                return (
                  <m.li key={recipe.id} layout="position" variants={listItem} initial="hidden" animate="visible" exit="exit" className="list-none">
                    <m.button
                      type="button"
                      aria-pressed={batchMode ? isSelected : undefined}
                      onClick={() => {
                        if (batchMode) toggleSelectItem(recipe.id);
                        else setSelectedRecipe(recipe);
                      }}
                      whileHover={HOVER_LIFT}
                      whileTap={TAP_SCALE}
                      className={clsx(
                        // 手機改成橫向的精簡列，一屏看得到更多道菜；桌面維持直式卡片
                        'glass-card group grid h-full w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 p-4 text-left transition-colors duration-fast',
                        'md:flex md:flex-col md:items-stretch md:gap-0 md:p-6',
                        isSelected ? 'border-[#b87e6b] bg-[#b87e6b]/10' : 'hover:border-[#b87e6b]/60',
                      )}
                    >
                      {/* 進入批次模式時勾選框展開，卡片高度平順長高；用 span 是因為 button 內不能放 div */}
                      <AnimatePresence initial={false}>
                        {batchMode && (
                          <m.span key="batch-checkbox" variants={collapse} initial="hidden" animate="visible" exit="exit" className="block max-md:hidden">
                            <span className="mb-2 flex justify-end">
                              <SelectCheckbox checked={isSelected} />
                            </span>
                          </m.span>
                        )}
                      </AnimatePresence>
                      {/* 手機用 contents 拆掉這層外框，圖示與份數才能分別排到左右兩側 */}
                      <span className="contents md:mb-3 md:flex md:items-start md:justify-between">
                        {batchMode && (
                          <span className="row-span-3 flex w-12 justify-center md:hidden"><SelectCheckbox checked={isSelected} /></span>
                        )}
                        <span className={clsx(
                          'row-span-3 rounded-2xl bg-[#b87e6b]/20 p-3 text-[#b87e6b] transition-colors duration-fast group-hover:bg-[#b87e6b] group-hover:text-[#f0ece1]',
                          batchMode && 'max-md:hidden',
                        )}>
                          <ChefHat size={24} aria-hidden="true" />
                        </span>
                        <span className="rounded-md border-2 border-dashed border-[#dcd0c2]/50 bg-[#dcd0c2]/30 max-md:col-start-3 max-md:row-start-1 px-2 py-1 text-xs font-bold text-[#3d3a36]">
                          {recipe.baseServings} 人份
                        </span>
                      </span>
                      <h3 className="line-clamp-1 text-base font-bold max-md:col-start-2 max-md:row-start-1 md:mb-2 md:text-xl text-[#3d3a36] transition-colors duration-fast group-hover:text-[#b87e6b]">
                        {recipe.title}
                      </h3>
                      <p className={clsx(
                        'text-sm text-[#3d3a36] max-md:col-span-2 max-md:col-start-2 max-md:line-clamp-1 md:mb-4 md:line-clamp-2 md:flex-1 md:border-l-2 md:border-[#dcd0c2] md:pl-3',
                        !recipe.description && 'max-md:hidden',
                      )}>
                        {recipe.description || '無詳細說明'}
                      </p>
                      <span className="flex items-center justify-between border-dashed border-[#dcd0c2]/50 text-xs text-[#5f6368] max-md:col-span-2 max-md:col-start-2 md:border-t md:pt-3 md:text-[#3d3a36]">
                        <span>{recipe.ingredients.length} 項食材</span>
                        <span className="text-[10px] font-bold tracking-wider max-md:hidden text-[#b87e6b]/70 transition-colors duration-fast group-hover:text-[#b87e6b]">
                          <FadeSwap as="span" swapKey={batchMode ? 'select' : 'calculate'}>{batchMode ? '點擊選取' : '點擊換算'}</FadeSwap>
                        </span>
                      </span>
                    </m.button>
                  </m.li>
                );
              })}
            </AnimatePresence>
          </m.ul>
          </AnimatePresence>
        ) : (
          <EmptyState
            icon={ChefHat}
            title={searchTerm ? '找不到相關食譜' : '還沒有食譜'}
            description={searchTerm ? '試試其他關鍵字。' : '點擊右下角的「＋」新增第一份食譜。'}
          />
        )}
        </FadeSwap>

        <Collapsible>{totalPages > 1 && (
          <nav aria-label="食譜分頁" className="flex pt-6 items-center justify-between gap-2 md:justify-center md:gap-4 md:pt-8">
            <Button onClick={() => { setPageDirection(-1); setCurrentPage(prev => Math.max(1, prev - 1)); }} disabled={currentPage === 1} aria-label="上一頁">
              <ChevronLeft size={16} aria-hidden="true" />
              上一頁
            </Button>
            <span className="text-center text-sm text-[#3d3a36]">
              第 <span className="font-bold text-[#b87e6b]">{currentPage}</span> / {totalPages} 頁
              <span className="text-[#5f6368] max-md:block md:ml-2">({filteredRecipes.length} 個食譜)</span>
            </span>
            <Button onClick={() => { setPageDirection(1); setCurrentPage(prev => Math.min(totalPages, prev + 1)); }} disabled={currentPage === totalPages} aria-label="下一頁">
              下一頁
              <ChevronRight size={16} aria-hidden="true" />
            </Button>
          </nav>
        )}</Collapsible>

        {/* 手機留出浮動按鈕的高度，捲到底時才不會蓋住最後一筆或分頁 */}
        <div aria-hidden="true" className="h-12 md:hidden" />

        <m.button
          type="button"
          onClick={openAddModal}
          aria-label="新增食譜"
          whileHover={HOVER_GROW}
          whileTap={TAP_SCALE}
          className="fixed bottom-[var(--floating-bottom)] mr-[var(--scrollbar-gap,0px)] right-4 md:right-6 md:bottom-6 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-[#b87e6b] text-[#f0ece1] shadow-[0_8px_20px_rgba(184,126,107,0.35)] transition-colors duration-fast hover:bg-[#a66a58]"
        >
          <Plus size={28} strokeWidth={3} aria-hidden="true" />
        </m.button>

        <AnimatePresence>
          {selectedRecipe && (
            <RecipeCalculator
              key={selectedRecipe.id}
              recipe={selectedRecipe}
              onClose={() => setSelectedRecipe(null)}
              onDelete={(id) => {
                deleteRecipe(id);
                setSelectedRecipe(null);
              }}
              onAdd={addRecipe}
              onEdit={() => openEditModal(selectedRecipe)}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {isAddModalOpen && (
            <AddRecipeModal
              key={editingRecipe?.id ?? 'new'}
              isOpen
              onClose={() => setIsAddModalOpen(false)}
              onSubmit={handleModalSubmit}
              initialData={editingRecipe}
            />
          )}
        </AnimatePresence>

        <ConfirmDialog
          danger
          isOpen={isDeleteDialogOpen}
          title="刪除選取的食譜？"
          description={`將刪除 ${selectedIds.length} 個食譜，此操作可在完成後透過提示訊息復原。`}
          confirmLabel="刪除食譜"
          onClose={() => setIsDeleteDialogOpen(false)}
          onConfirm={() => {
            deleteRecipes(selectedIds);
            setSelectedIds([]);
            setBatchMode(false);
            setIsDeleteDialogOpen(false);
          }}
        />
      </PageShell>
    </LoadingGate>
  );
}

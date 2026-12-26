'use client';

import { useId, useState } from 'react';
import { CalendarDays, Check, PenLine, Plus, Settings2, StickyNote, Tag, Trash2 } from 'lucide-react';
import { DateItem, DateCategory } from '@/types';
import { formatDateLabel, getRelativeDayLabel, getTodayDateString } from '@/lib/date';
import { useCategories } from '@/hooks/useCategories';
import { useCategoryTimePresets } from '@/hooks/useCategoryTimePresets';
import clsx from 'clsx';
import toast from 'react-hot-toast';
import { useFormSubmission } from '@/hooks/useFormSubmission';
import { useRevealOnOpen } from '@/hooks/useRevealOnOpen';
import Modal, { ModalActions } from '@/components/Modal';
import { AnimatePresence, m } from 'motion/react';
import Collapsible from '@/components/ui/Collapsible';
import FadeSwap from '@/components/ui/FadeSwap';
import FieldTile, { FIELD_INPUT_CLASS } from '@/components/ui/FieldTile';
import PickerTrigger from '@/components/ui/PickerTrigger';
import { listItem } from '@/lib/motion';
import type { CategoryColorMap } from '@/lib/categoryColors';
import CalendarPanel from '@/components/ui/CalendarPanel';
import TimePanel from '@/components/ui/TimePanel';
import TimeRangePicker, { type TimeField } from '@/components/ui/TimeRangePicker';
import CategoryPicker, { CATEGORY_TILE_CLASS } from '@/components/DateManager/CategoryPicker';

interface AddDateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: Omit<DateItem, 'id'>) => Promise<boolean>;
  initialData?: DateItem | null;
  presetDate?: string | null; // 從月曆點擊傳入的預設日期 (YYYY-MM-DD)
  categoryColors: CategoryColorMap;
}

// 月曆、時間滾輪、子分類設定共用同一格，一次只顯示一個，彈窗高度才不會跟著變
type StageView = 'date' | TimeField | 'subCategories';

const ICON_SIZE = 18;
// 兩欄放得下的分類數，超過就加寬左欄改三欄
const MAX_TWO_COLUMN_CATEGORIES = 9;

/**
 * 取得四捨五入到整點的當前時間字串 (HH:mm)
 * 若分鐘 >= 30，則進位到下一個小時整點
 * 若分鐘 < 30，則捨去到當前小時整點
 */
function getRoundedHourString(): string {
  const now = new Date();
  const minutes = now.getMinutes();
  const hours = now.getHours();

  let roundedHours = hours;
  if (minutes >= 30) {
    roundedHours = (hours + 1) % 24;
  }

  return `${String(roundedHours).padStart(2, '0')}:00`;
}

// 子分類管理的 inline 表單狀態
interface SubCatFormState {
  name: string;
  startTime: string;
  endTime: string;
}

export default function AddDateModal({
  isOpen,
  onClose,
  onSubmit,
  initialData,
  presetDate,
  categoryColors,
}: AddDateModalProps) {
  const { categories: syncedCategories, addCategory } = useCategories();
  const categories = initialData?.category && !syncedCategories.includes(initialData.category)
    ? [...syncedCategories, initialData.category]
    : syncedCategories;
  const { getDefaultTime, saveDefaultTime, getSubCategories, saveSubCategory, deleteSubCategory } =
    useCategoryTimePresets();
  const initialCategory = initialData?.category
    ?? (typeof window === 'undefined' ? '其它' : localStorage.getItem('last_selected_category') || '其它');
  const resolvedInitialCategory = categories.includes(initialCategory) ? initialCategory : '其它';

  const { isSubmitting, submit, close } = useFormSubmission(onClose);

  const [title, setTitle] = useState(() => initialData?.title ?? resolvedInitialCategory);
  const [date, setDate] = useState(() => initialData?.date ?? presetDate ?? getTodayDateString());
  const [startTime, setStartTime] = useState(() => initialData?.startTime ?? (getDefaultTime(resolvedInitialCategory).startTime || getRoundedHourString()));
  const [endTime, setEndTime] = useState(() => initialData?.endTime ?? (getDefaultTime(resolvedInitialCategory).endTime || ''));
  const [category, setCategory] = useState<DateCategory>(() => resolvedInitialCategory);
  const [description, setDescription] = useState(() => initialData?.description ?? '');
  // null 是沒有在選：桌面照樣攤開月曆，手機則收起來
  const [stage, setStage] = useState<StageView | null>(null);
  // 重新點日期欄位時換 key，月曆會回到已選日期的月份
  const [calendarKey, setCalendarKey] = useState(0);
  const stageId = useId();

  // 自訂類別相關
  const [showAddCategory, setShowAddCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');

  // 子分類 inline 管理
  const [subCatForm, setSubCatForm] = useState<SubCatFormState>({
    name: '',
    startTime: '',
    endTime: '',
  });
  const [subCatActiveField, setSubCatActiveField] = useState<TimeField | null>(null);

  useRevealOnOpen(stageId, stage !== null);

  if (!isOpen) return null;

  const isManagingSubCats = stage === 'subCategories';
  const timeField = stage === 'start' || stage === 'end' ? stage : null;

  const closeSubCatManager = () => {
    setSubCatActiveField(null);
    setStage(previous => previous === 'subCategories' ? null : previous);
  };

  const toggleDate = () => {
    setCalendarKey(previous => previous + 1);
    setStage(stage === 'date' ? null : 'date');
  };

  // 選擇分類時，自動帶入該分類的預設時間，並將分類名稱導入行程標題
  const handleSelectCategory = (cat: string) => {
    setCategory(cat);
    closeSubCatManager();

    // 將大分類名稱導入行程標題
    setTitle(cat);

    const preset = getDefaultTime(cat);
    if (preset.startTime) setStartTime(preset.startTime);
    if (preset.endTime !== undefined) setEndTime(preset.endTime ?? '');
  };

  // 點選子分類時帶入對應時間，並將子分類名稱導入行程標題
  const handleSelectSubCategory = (name: string, startT: string, endT?: string) => {
    setTitle(name);
    setStartTime(startT);
    setEndTime(endT || '');
  };

  // 送出行程，同時記憶本次時間與分類
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      toast.error('請輸入行程標題！');
      return;
    }
    if (!date) {
      toast.error('請選擇日期！');
      return;
    }

    await submit(async () => {
      const saved = await onSubmit({ title, date, startTime, endTime, category, description });
      if (saved && !initialData) {
        try {
          localStorage.setItem('last_selected_category', category);
        } catch (error) {
          console.error('儲存上次分類失敗：', error);
        }
        if (startTime) await saveDefaultTime(category, startTime, endTime);
      }
      return saved;
    });
  };

  // 新增自訂類別
  const handleAddCategory = async () => {
    await submit(async () => {
      const saved = await addCategory(newCategoryName);
      if (!saved) return false;
      setCategory(newCategoryName.trim());
      setNewCategoryName('');
      setShowAddCategory(false);
      return true;
    }, false);
  };

  // 儲存子分類
  const handleSaveSubCat = async () => {
    if (!subCatForm.name.trim() || !subCatForm.startTime) return;
    await submit(async () => {
      const saved = await saveSubCategory(category, subCatForm.name, subCatForm.startTime, subCatForm.endTime);
      if (saved) {
        setSubCatForm({ name: '', startTime: '', endTime: '' });
        setSubCatActiveField(null);
      }
      return saved;
    }, false);
  };

  const handleAddCategoryToggle = () => {
    setShowAddCategory(previous => !previous);
    setNewCategoryName('');
  };

  const subCategories = getSubCategories(category);
  const hasManyCategories = categories.length > MAX_TWO_COLUMN_CATEGORIES;
  const relativeDay = getRelativeDayLabel(date);

  // 這一格目前要畫什麼；key 不同才會淡入淡出
  const renderStage = () => {
    if (timeField) {
      return {
        key: 'time',
        content: <TimePanel field={timeField} startTime={startTime} endTime={endTime} onStartChange={setStartTime} onEndChange={setEndTime} onFieldChange={setStage} />,
      };
    }

    if (isManagingSubCats && subCatActiveField) {
      return {
        key: 'sub-category-time',
        content: (
          <TimePanel
            field={subCatActiveField}
            startTime={subCatForm.startTime}
            endTime={subCatForm.endTime}
            onStartChange={value => setSubCatForm(form => ({ ...form, startTime: value }))}
            onEndChange={value => setSubCatForm(form => ({ ...form, endTime: value }))}
            onFieldChange={setSubCatActiveField}
          />
        ),
      };
    }

    if (isManagingSubCats) return { key: 'sub-categories', content: renderSubCatManager() };

    return {
      key: 'date',
      content: <CalendarPanel key={calendarKey} value={date} onSelect={value => { setDate(value); setStage(null); }} />,
    };
  };

  const renderSubCatManager = () => (
    <div className="flex h-full flex-col gap-2.5">
      <div className="flex items-center justify-between gap-2">
        <h4 className="min-w-0 truncate text-sm font-bold text-[#3d3a36]">「{category}」的子分類</h4>
        <button type="button" onClick={closeSubCatManager} className="min-h-11 shrink-0 rounded-xl px-3 text-sm font-bold text-[#5f7186] transition-colors duration-fast hover:bg-[#5f7186]/10 md:min-h-9">
          完成
        </button>
      </div>

      {/* 既有子分類：數量多時只捲這一段，下面的新增欄位固定看得到 */}
      <div className="min-h-0 flex-1 space-y-1 overflow-y-auto lg:max-h-none max-lg:max-h-40">
        {subCategories.length === 0 && (
          <p className="py-2 text-sm leading-6 text-[#5f6368]">設定常用的名稱與時間，之後點一下就會帶入。</p>
        )}
        {/* 刪除子分類後其他列順勢補位，initial={false} 避免開啟面板時整排播放 */}
        <AnimatePresence initial={false} mode="popLayout">
          {subCategories.map(sub => (
            <m.div
              key={sub.name}
              layout="position"
              variants={listItem}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="flex items-center gap-2 text-sm text-[#3d3a36]"
            >
              <span className="min-w-0 flex-1 truncate font-medium">{sub.name}</span>
              <span className="tabular-nums text-[#5f6368]">{sub.startTime}{sub.endTime ? `–${sub.endTime}` : ''}</span>
              <button
                type="button"
                onClick={() => submit(() => deleteSubCategory(category, sub.name), false)}
                className="modal-icon-button"
                aria-label={`刪除子分類 ${sub.name}`}
              >
                <Trash2 size={14} />
              </button>
            </m.div>
          ))}
        </AnimatePresence>
      </div>

      {/* 新增子分類 */}
      <FieldTile label="子分類名稱" icon={<Tag size={ICON_SIZE} />}>
        <input
          type="text"
          value={subCatForm.name}
          onChange={e => setSubCatForm(form => ({ ...form, name: e.target.value }))}
          onKeyDown={e => {
            // 子分類屬於局部設定，Enter 不應誤送出整份行程；組字中的 Enter 留給輸入法
            if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); handleSaveSubCat(); }
          }}
          placeholder="例如：週六班"
          className={FIELD_INPUT_CLASS}
          aria-label="子分類名稱"
        />
      </FieldTile>
      <TimeRangePicker
        ariaLabel="子分類時間"
        startTime={subCatForm.startTime}
        endTime={subCatForm.endTime}
        onEndChange={value => setSubCatForm(form => ({ ...form, endTime: value }))}
        activeField={subCatActiveField}
        onActiveFieldChange={setSubCatActiveField}
        panelId={stageId}
      />
      <button
        type="button"
        onClick={handleSaveSubCat}
        disabled={!subCatForm.name.trim() || !subCatForm.startTime}
        className="inline-flex min-h-11 w-full shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#5f7186] px-4 text-sm font-bold text-[#f0ece1] transition-colors duration-fast hover:bg-[#47576b] disabled:cursor-not-allowed disabled:opacity-40"
      >
        <Check size={16} aria-hidden="true" />
        儲存子分類
      </button>
    </div>
  );

  const stageView = renderStage();

  return (
    <Modal isOpen={isOpen} title={initialData ? '編輯行程' : '新增行程'} onClose={close} size="tall"
      isBusy={isSubmitting} onSubmit={handleSubmit}
      footer={<ModalActions onClose={close} isSubmitting={isSubmitting}>{initialData ? '確認修改' : '確認新增'}</ModalActions>}>
      <fieldset disabled={isSubmitting} className="contents">
        {/* 桌面三欄：選分類 → 寫內容 → 挑日期時間。
            手機是單欄，中間容器用 contents 攤平，選擇面板才能用 order 插到對應欄位的正下方 */}
        <div
          className={clsx(
            'flex min-w-0 shrink-0 flex-col gap-2.5 md:grid md:grow md:gap-x-6 md:gap-y-0',
            hasManyCategories
              ? 'md:grid-cols-[15rem_minmax(0,1fr)] lg:grid-cols-[15rem_minmax(0,1fr)_18rem]'
              : 'md:grid-cols-[13rem_minmax(0,1fr)] lg:grid-cols-[13rem_minmax(0,1fr)_18rem]',
          )}
        >

          {/* 分類：會帶入標題與預設時間，所以放最前面 */}
          <div className="flex min-w-0 flex-col max-md:mb-1.5 md:border-r md:border-dashed md:border-[#dcd0c2] md:pr-6">
            <CategoryPicker
              className="flex-1"
              isDense={hasManyCategories}
              categories={categories}
              value={category}
              onChange={handleSelectCategory}
              categoryColors={categoryColors}
              trailing={(
                <button
                  type="button"
                  onClick={handleAddCategoryToggle}
                  aria-expanded={showAddCategory}
                  aria-label="新增自訂類別"
                  className={clsx(
                    CATEGORY_TILE_CLASS,
                    'border-dashed font-semibold',
                    showAddCategory
                      ? 'border-[#5f7186] text-[#5f7186]'
                      : 'border-[#dcd0c2] text-[#5f6368] hover:border-[#5f7186]/50 hover:text-[#5f7186]',
                  )}
                >
                  <span aria-hidden="true" className="flex h-7 items-center">
                    <Plus size={20} className={clsx('transition-transform duration-base ease-out-expo', showAddCategory && 'rotate-45')} />
                  </span>
                  自訂
                </button>
              )}
            />

            <Collapsible>{showAddCategory && (
              <div className="flex min-w-0 items-stretch gap-2 pt-2.5">
                <FieldTile label="類別名稱" icon={<Tag size={ICON_SIZE} />}>
                  <input
                    type="text"
                    value={newCategoryName}
                    onChange={e => setNewCategoryName(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); handleAddCategory(); }
                    }}
                    placeholder="例如：旅遊"
                    className={FIELD_INPUT_CLASS}
                    aria-label="自訂類別名稱"
                  />
                </FieldTile>
                <button
                  type="button"
                  onClick={handleAddCategory}
                  aria-label="儲存自訂類別"
                  className="flex w-11 shrink-0 items-center justify-center rounded-xl bg-[#5f7186] text-[#f0ece1] transition-colors duration-fast hover:bg-[#47576b]"
                >
                  <Check size={18} />
                </button>
              </div>
            )}</Collapsible>
          </div>

          <div className="contents md:flex md:min-w-0 md:flex-col md:gap-5 lg:pl-3">
            {/* 標題是主角，桌面用較大的字級 */}
            <FieldTile label="行程標題" icon={<PenLine size={ICON_SIZE} />}>
              <input required className={clsx(FIELD_INPUT_CLASS, 'md:text-xl md:leading-7')} placeholder="例如：阿弟排班" value={title} onChange={e => setTitle(e.target.value)} />
            </FieldTile>

            {/* 子分類快速選擇：直接顯示時間，選之前就知道會帶入什麼。
                手機左右滑、設定鈕固定在右邊，班別再多也只佔一行 */}
            <div className="flex min-w-0 items-start gap-2">
              {subCategories.length > 0 && (
                <div className="no-scrollbar flex min-w-0 flex-1 gap-2 max-md:overflow-x-auto md:flex-wrap">
                  {subCategories.map(sub => {
                    const isSelected = title === sub.name;
                    return (
                      <button
                        key={sub.name}
                        type="button"
                        onClick={() => handleSelectSubCategory(sub.name, sub.startTime, sub.endTime)}
                        aria-pressed={isSelected}
                        className={clsx(
                          'inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-3.5 text-sm font-bold transition-colors duration-fast ease-out-expo md:min-h-9',
                          isSelected
                            ? 'border-[#5f7186] bg-[#5f7186] text-[#f0ece1]'
                            : 'border-dashed border-[#dcd0c2] bg-[#dcd0c2]/30 text-[#3d3a36] hover:bg-[#dcd0c2]/50',
                        )}
                      >
                        {sub.name}
                        <span className="text-xs font-medium tabular-nums opacity-80">
                          {sub.startTime}{sub.endTime ? `–${sub.endTime}` : ''}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
              <button
                type="button"
                onClick={() => isManagingSubCats ? closeSubCatManager() : setStage('subCategories')}
                className={clsx(
                  'inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-full px-3 text-xs font-bold transition-colors duration-fast ease-out-expo md:min-h-9',
                  isManagingSubCats ? 'bg-[#5f7186] text-[#f0ece1]' : 'text-[#5f7186] hover:bg-[#5f7186]/10',
                )}
                aria-label={`管理「${category}」的子分類`}
                aria-expanded={isManagingSubCats}
                aria-controls={stageId}
                title="設定此分類的子分類時間"
              >
                <Settings2 size={subCategories.length > 0 ? 18 : 14} aria-hidden="true" />
                {subCategories.length === 0 && '子分類時間'}
              </button>
            </div>

            <div className="max-md:order-2">
              <PickerTrigger
                label="日期"
                icon={<CalendarDays size={ICON_SIZE} />}
                value={formatDateLabel(date)}
                placeholder="選擇日期"
                hint={relativeDay && <span className="shrink-0 rounded-full bg-[#5f7186] px-2.5 py-1 text-xs font-bold text-[#f0ece1]">{relativeDay}</span>}
                isOpen={stage === 'date'}
                panelId={stageId}
                onClick={toggleDate}
              />
            </div>

            <div className="max-md:order-4">
              <TimeRangePicker
                ariaLabel="行程時間"
                startTime={startTime}
                endTime={endTime}
                onEndChange={setEndTime}
                activeField={timeField}
                onActiveFieldChange={setStage}
                panelId={stageId}
              />
            </div>

            {/* 備註吃掉桌面剩下的高度，其他欄位就不必跟著變大 */}
            <FieldTile label="備註（選填）" icon={<StickyNote size={ICON_SIZE} />} className="max-md:order-6 md:grow md:items-start">
              <textarea rows={1} className={clsx(FIELD_INPUT_CLASS, 'max-h-40 resize-none [field-sizing:content] md:font-normal')} value={description} onChange={e => setDescription(e.target.value)} placeholder="地點、要帶的東西…" />
            </FieldTile>
          </div>

          {/* 選擇面板：寬螢幕固定在右欄、平常就是攤開的月曆；窄螢幕點了欄位才展開 */}
          <div
            className={clsx(
              'grid min-w-0 transition-[grid-template-rows,margin,visibility] duration-base ease-out-expo md:max-lg:col-start-2 lg:!visible lg:!mt-0 lg:!grid-rows-[minmax(0,1fr)]',
              stage === null ? 'invisible grid-rows-[0fr] max-md:-mt-2.5' : 'grid-rows-[1fr] md:mt-6',
              isManagingSubCats && 'max-md:order-1',
              timeField ? 'max-md:order-5' : !isManagingSubCats && 'max-md:order-3',
            )}
          >
            <div id={stageId} className="min-h-0 overflow-hidden">
              <FadeSwap swapKey={stageView.key} className="h-full rounded-2xl border-2 border-dashed border-[#dcd0c2] bg-[#dcd0c2]/15 p-3">
                {stageView.content}
              </FadeSwap>
            </div>
          </div>
        </div>
      </fieldset>
    </Modal>
  );
}

'use client';

import { useId, useState } from 'react';
import clsx from 'clsx';
import { CalendarDays, StickyNote } from 'lucide-react';
import toast from 'react-hot-toast';
import Modal, { ModalActions } from '@/components/Modal';
import CalendarPanel from '@/components/ui/CalendarPanel';
import CategoryPicker from '@/components/ui/CategoryPicker';
import FieldTile, { FIELD_INPUT_CLASS } from '@/components/ui/FieldTile';
import PickerStage from '@/components/ui/PickerStage';
import PickerTrigger from '@/components/ui/PickerTrigger';
import SegmentedToggle, { type SegmentedOption } from '@/components/ui/SegmentedToggle';
import { useFormSubmission } from '@/hooks/useFormSubmission';
import { useRevealOnOpen } from '@/hooks/useRevealOnOpen';
import { createCategoryColorMap } from '@/lib/categoryColors';
import { formatDateLabel, getRelativeDayLabel, getTodayDateString } from '@/lib/date';
import { FamilyMember, FAMILY_MEMBERS, EXPENSE_CATEGORIES, INCOME_CATEGORIES, ExpenseItem, MEMBER_COLORS } from '@/types';

type ExpenseType = ExpenseItem['type'];

interface AddExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: Omit<ExpenseItem, 'id'>) => Promise<boolean>;
  initialData?: ExpenseItem | null;
  defaultMember?: FamilyMember;
}

// 支出用主色鐵鏽、收入用輔色石板藍，與帳本卡片與統計的配色一致
const TYPE_COLORS: Record<ExpenseType, string> = { expense: '#b87e6b', income: '#5f7186' };
const TYPE_OPTIONS: readonly SegmentedOption<ExpenseType>[] = [
  { value: 'expense', label: '支出', color: TYPE_COLORS.expense },
  { value: 'income', label: '收入', color: TYPE_COLORS.income },
];

const CATEGORIES: Record<ExpenseType, readonly string[]> = { expense: EXPENSE_CATEGORIES, income: INCOME_CATEGORIES };
const CATEGORY_COLORS = {
  expense: createCategoryColorMap(EXPENSE_CATEGORIES),
  income: createCategoryColorMap(INCOME_CATEGORIES),
};
const ICON_SIZE = 18;

export default function AddExpenseModal({ isOpen, onClose, onSubmit, initialData, defaultMember }: AddExpenseModalProps) {
  const { isSubmitting, submit, close } = useFormSubmission(onClose);

  const [type, setType] = useState<ExpenseType>(() => initialData?.type ?? 'expense');
  const [amount, setAmount] = useState(() => initialData?.amount.toString() ?? '');
  const [category, setCategory] = useState<string>(() => initialData?.category ?? EXPENSE_CATEGORIES[0]);
  const [member, setMember] = useState<FamilyMember>(() => initialData?.member ?? defaultMember ?? '共同');
  const [date, setDate] = useState(() => initialData?.date ?? getTodayDateString());
  const [description, setDescription] = useState(() => initialData?.description ?? '');

  // 月曆在寬螢幕一直攤開，這個狀態只影響窄螢幕；換 key 會讓月曆回到已選日期的月份
  const [isDateOpen, setIsDateOpen] = useState(false);
  const [calendarKey, setCalendarKey] = useState(0);
  const stageId = useId();
  useRevealOnOpen(stageId, isDateOpen);

  if (!isOpen) return null;

  // 舊紀錄的分類可能已不在清單裡，編輯時仍要看得到、選得到
  const defaultCategories = CATEGORIES[type];
  const categories = defaultCategories.includes(category) ? defaultCategories : [...defaultCategories, category];
  const relativeDay = getRelativeDayLabel(date);

  const handleTypeChange = (nextType: ExpenseType) => {
    setType(nextType);
    // 切換收支時分類清單不同，重設為該類型的第一個分類，避免送出不存在的分類
    setCategory(CATEGORIES[nextType][0]);
  };

  const toggleDate = () => {
    setCalendarKey(previous => previous + 1);
    setIsDateOpen(previous => !previous);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!amount || !Number.isFinite(Number(amount)) || Number(amount) <= 0) {
      toast.error('請輸入有效的金額');
      return;
    }
    // 日期是按鈕，瀏覽器的必填驗證管不到
    if (!date) {
      toast.error('請選擇日期');
      return;
    }

    await submit(() => onSubmit({
      type,
      amount: Number(amount),
      // 選到的分類就是儲存值，避免填寫收入分類後被固定文字覆蓋
      category,
      member,
      date,
      description: description.trim(),
    }));
  };

  return (
    <Modal isOpen={isOpen} title={initialData ? '編輯紀錄' : '新增紀錄'} onClose={close} size="tall" closeOnBackdrop
      isBusy={isSubmitting} onSubmit={handleSubmit}
      footer={<ModalActions onClose={close} isSubmitting={isSubmitting}>{initialData ? '儲存修改' : '儲存紀錄'}</ModalActions>}>
      <fieldset disabled={isSubmitting} className="contents">
        {/* 和行程彈窗同一套版面：桌面三欄（分類 → 內容 → 月曆），手機單欄；
            中間容器在手機用 contents 攤平，月曆才能用 order 插到日期欄位正下方 */}
        <div className="flex min-w-0 shrink-0 flex-col gap-2.5 md:grid md:grow md:grid-cols-[15rem_minmax(0,1fr)] md:gap-x-6 md:gap-y-0 lg:grid-cols-[15rem_minmax(0,1fr)_18rem]">

          {/* 收支類型決定有哪些分類，所以放在分類上面 */}
          <div className="flex min-w-0 flex-col gap-2.5 max-md:mb-1.5 md:gap-4 md:border-r md:border-dashed md:border-[#dcd0c2] md:pr-6">
            <SegmentedToggle ariaLabel="收支類型" options={TYPE_OPTIONS} value={type} onChange={handleTypeChange} />
            <CategoryPicker
              ariaLabel="帳目分類"
              // 收入分類比較少，固定列高才不會被拉成長條
              className="content-start md:auto-rows-[4.25rem]"
              isDense
              categories={categories}
              value={category}
              onChange={setCategory}
              categoryColors={CATEGORY_COLORS[type]}
            />
          </div>

          <div className="contents md:flex md:min-w-0 md:flex-col md:gap-5 lg:pl-3">
            {/* 金額是主角，桌面用較大的字級 */}
            <FieldTile label="金額" icon={<span className="text-sm font-bold" style={{ color: TYPE_COLORS[type] }}>NT$</span>}>
              <input
                type="number"
                inputMode="decimal"
                required
                min="1"
                className={clsx(FIELD_INPUT_CLASS, 'tabular-nums md:text-xl md:leading-7')}
                value={amount}
                onChange={event => setAmount(event.target.value)}
                placeholder="0"
              />
            </FieldTile>

            {/* 成員：頭像與代表色和帳目清單一致 */}
            <div role="group" aria-label="成員" className="grid grid-cols-5 gap-2">
              {FAMILY_MEMBERS.map(name => {
                const isSelected = member === name;
                const color = MEMBER_COLORS[name];
                return (
                  <button
                    key={name}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setMember(name)}
                    className={clsx(
                      'flex min-h-[3.75rem] min-w-0 flex-col items-center justify-center gap-1 rounded-xl border-2 px-1 py-1.5 text-xs leading-4 text-[#3d3a36] transition-colors duration-fast ease-out-expo',
                      isSelected ? 'font-bold' : 'border-transparent bg-[#dcd0c2]/30 font-semibold hover:bg-[#dcd0c2]/55',
                    )}
                    style={isSelected ? { backgroundColor: `${color}26`, borderColor: color } : undefined}
                  >
                    <span aria-hidden="true" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-bold text-[#f0ece1]" style={{ backgroundColor: color }}>
                      {name.slice(0, 1)}
                    </span>
                    <span className="w-full truncate text-center">{name}</span>
                  </button>
                );
              })}
            </div>

            <PickerTrigger
              label="日期"
              icon={<CalendarDays size={ICON_SIZE} />}
              value={formatDateLabel(date)}
              placeholder="選擇日期"
              hint={relativeDay && <span className="shrink-0 rounded-full bg-[#5f7186] px-2.5 py-1 text-xs font-bold text-[#f0ece1]">{relativeDay}</span>}
              isOpen={isDateOpen}
              panelId={stageId}
              onClick={toggleDate}
            />

            {/* 備註吃掉桌面剩下的高度，其他欄位就不必跟著變大 */}
            <FieldTile label="備註（選填）" icon={<StickyNote size={ICON_SIZE} />} className="max-md:order-2 md:grow md:items-start md:!py-2">
              <textarea rows={1} className={clsx(FIELD_INPUT_CLASS, 'max-h-40 resize-none [field-sizing:content] md:font-normal')} value={description} onChange={event => setDescription(event.target.value)} placeholder="例如：午餐買便當" />
            </FieldTile>
          </div>

          <PickerStage id={stageId} isOpen={isDateOpen} viewKey="date" className="max-md:order-1">
            <CalendarPanel key={calendarKey} value={date} onSelect={value => { setDate(value); setIsDateOpen(false); }} />
          </PickerStage>
        </div>
      </fieldset>
    </Modal>
  );
}

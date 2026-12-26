'use client';

import { useRef, useState, type FormEvent, type ReactNode } from 'react';
import clsx from 'clsx';
import { CalendarDays, Hash, Plus, Ruler, ShieldCheck, StickyNote, Store, Tag } from 'lucide-react';
import { m } from 'motion/react';
import { useFormSubmission } from '@/hooks/useFormSubmission';
import Modal, { ModalActions } from '@/components/Modal';
import PurchaseCategoryIcon from '@/components/PurchaseManager/PurchaseCategoryIcon';
import PurchaseSelectField from '@/components/PurchaseManager/PurchaseSelectField';
import Collapsible from '@/components/ui/Collapsible';
import FieldTile, { FIELD_INPUT_CLASS } from '@/components/ui/FieldTile';
import Select, { type SelectOption } from '@/components/ui/Select';
import { TAP_SCALE } from '@/lib/motion';
import { FAMILY_MEMBERS, FamilyMember, MEMBER_COLORS } from '@/types';
import { addYearsToDateString, getTodayDateString } from '@/lib/date';
import {
  MAX_QUANTITY, MAX_SPEC_LENGTH, PHONE_CATEGORY, PHONE_MEMORY, PHONE_STORAGE,
  PURCHASE_PLATFORMS, PurchaseItem, PurchaseInput, WARRANTY_YEARS,
} from '@/lib/purchases';

interface PurchaseModalProps {
  item: PurchaseItem | null;
  categories: string[];
  choiceOptions?: { platforms: string[]; memories: string[]; storages: string[] };
  onClose: () => void;
  onSave: (data: PurchaseInput) => Promise<boolean>;
}

interface CategoryTileProps {
  label: string;
  icon: ReactNode;
  isSelected: boolean;
  onSelect: () => void;
}

interface MemberSelectProps {
  label: string;
  value: FamilyMember;
  onChange: (value: FamilyMember) => void;
  className?: string;
}

interface CategoryExample {
  name: string;
  spec: string;
}

// 範例跟著分類走，一看就知道這格要填什麼
const CATEGORY_EXAMPLES = new Map<string, CategoryExample>([
  ['家具', { name: '三人座沙發', spec: '寬 210 公分、灰色' }],
  ['寢具', { name: '獨立筒床墊', spec: '雙人加大 6×6.2 尺' }],
  ['家電', { name: '變頻冰箱', spec: '500 公升' }],
  ['3C產品', { name: '筆記型電腦', spec: '14 吋、銀色' }],
  [PHONE_CATEGORY, { name: 'iPhone、Galaxy 型號', spec: '黑色、雙卡版' }],
  ['烹飪用品', { name: '不沾平底鍋', spec: '28 公分' }],
  ['衛浴用品', { name: '免治馬桶座', spec: '加長型、220V' }],
]);
const DEFAULT_EXAMPLE: CategoryExample = { name: '床墊、沙發、冰箱', spec: '尺寸、顏色' };

const WARRANTY_OPTIONS: readonly SelectOption[] = WARRANTY_YEARS.map(years => ({ value: String(years), label: `${years} 年` }));
const toOptions = (values: readonly string[]): SelectOption[] => values.map(value => ({ value, label: value }));

// 色點沿用成員代表色，和清單、帳本看到的顏色一致
const MEMBER_OPTIONS: readonly SelectOption[] = FAMILY_MEMBERS.map(member => ({
  value: member,
  label: member,
  icon: <span className="h-3 w-3 rounded-full" style={{ backgroundColor: MEMBER_COLORS[member] }} />,
}));
const ICON_SIZE = 18;

/** 編輯時把到期日換回「幾年」；不是整年的就當作自選日期 */
function getWarrantyChoice(item: PurchaseItem | null): string {
  if (!item?.warrantyUntil) return '';
  const years = WARRANTY_YEARS.find(value => addYearsToDateString(item.date, value) === item.warrantyUntil);
  return years ? String(years) : item.warrantyUntil;
}

function CategoryTile({ label, icon, isSelected, onSelect }: CategoryTileProps) {
  return (
    <m.button
      type="button"
      aria-pressed={isSelected}
      onClick={onSelect}
      whileTap={TAP_SCALE}
      className={clsx(
        'flex min-h-[3.75rem] min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-1 py-2 text-xs font-semibold leading-4 transition-colors duration-fast ease-out-expo',
        isSelected
          ? 'bg-[#5f7186] text-[#f0ece1] shadow-[0_6px_16px_rgba(95,113,134,0.28)]'
          : 'bg-[#dcd0c2]/35 text-[#3d3a36] hover:bg-[#dcd0c2]/60',
      )}
    >
      <span aria-hidden="true" className={isSelected ? undefined : 'text-[#5f7186]'}>{icon}</span>
      <span className="w-full truncate text-center">{label}</span>
    </m.button>
  );
}

/** 桌面才顯示的分組標題；手機要在一個畫面填完，省下這幾行高度 */
function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <h3 className="col-span-full hidden items-center gap-3 text-sm font-bold leading-5 text-[#5f7186] md:flex">
      {children}
      <span aria-hidden="true" className="flex-1 border-t border-dashed border-[#dcd0c2]" />
    </h3>
  );
}

function MemberSelect({ label, value, onChange, className }: MemberSelectProps) {
  return (
    <Select
      label={label}
      className={className}
      options={MEMBER_OPTIONS}
      value={value}
      onChange={next => {
        const member = FAMILY_MEMBERS.find(name => name === next);
        if (member) onChange(member);
      }}
    />
  );
}

export default function PurchaseModal({ item, categories, choiceOptions, onClose, onSave }: PurchaseModalProps) {
  const { isSubmitting, submit, close } = useFormSubmission(onClose);

  // 分類：null 是還沒選，空字串是正在自訂
  const [category, setCategory] = useState<string | null>(item?.category ?? null);
  const [customCategory, setCustomCategory] = useState('');
  const [hasCategoryError, setHasCategoryError] = useState(false);
  const categoryRef = useRef<HTMLDivElement>(null);

  // 每種物品共用的欄位
  const [name, setName] = useState(item?.name ?? '');
  const [price, setPrice] = useState(item?.price?.toString() ?? '');
  const [date, setDate] = useState(item?.date ?? getTodayDateString());
  const [beneficiary, setBeneficiary] = useState<FamilyMember>(item?.beneficiary ?? '共同');
  const [purchaser, setPurchaser] = useState<FamilyMember>(item?.purchaser ?? '孔呆');
  const [spec, setSpec] = useState(item?.spec ?? '');
  const [quantity, setQuantity] = useState((item?.quantity ?? 1).toString());
  const [platform, setPlatform] = useState(item?.platform ?? '');
  const [note, setNote] = useState(item?.note ?? '');
  // 存「幾年」而不是到期日，改購買日期時到期日自然跟著變；自選時才直接存日期
  const [warranty, setWarranty] = useState(() => getWarrantyChoice(item));

  // 手機專用；其他分類若已有人民幣金額（零元也算）仍要顯示，不會被偷偷丟掉或存進去
  const [memory, setMemory] = useState(item?.memory ?? '');
  const [storage, setStorage] = useState(item?.storage ?? '');
  const [priceCny, setPriceCny] = useState(item?.priceCny?.toString() ?? '');
  const [isCnyKept, setIsCnyKept] = useState(item?.priceCny != null);

  const selectedCategory = category === '' ? customCategory.trim() : category ?? '';
  const isPhone = selectedCategory === PHONE_CATEGORY;
  const example = CATEGORY_EXAMPLES.get(selectedCategory) ?? DEFAULT_EXAMPLE;
  const warrantyYears = WARRANTY_YEARS.find(years => String(years) === warranty);
  const warrantyUntil = warrantyYears ? addYearsToDateString(date, warrantyYears) : warranty;

  const handleCategoryChange = (value: string) => {
    setCategory(value);
    setHasCategoryError(false);
    // 切換當下決定要不要留，清空重打時欄位才不會突然消失
    setIsCnyKept(Boolean(priceCny.trim()));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // 分類是按鈕，瀏覽器的必填驗證管不到，要自己擋並把焦點帶回去
    if (!selectedCategory) {
      setHasCategoryError(true);
      categoryRef.current?.querySelector('button')?.focus();
      return;
    }

    await submit(() => onSave({
      name: name.trim(),
      category: selectedCategory,
      price: price.trim() ? Number(price) : null,
      priceCny: priceCny.trim() ? Number(priceCny) : null,
      date,
      beneficiary,
      purchaser,
      platform: platform.trim(),
      spec: spec.trim(),
      quantity: quantity.trim() ? Number(quantity) : 1,
      warrantyUntil: warrantyUntil || null,
      note: note.trim(),
      memory: isPhone ? memory.trim() || null : null,
      storage: isPhone ? storage.trim() || null : null,
    }));
  };

  return (
    <Modal
      title={item ? '編輯購買紀錄' : '新增購買紀錄'}
      onClose={close}
      size="tall"
      isBusy={isSubmitting}
      closeOnBackdrop
      onSubmit={handleSubmit}
      footer={<ModalActions onClose={close} isSubmitting={isSubmitting}>{item ? '儲存修改' : '儲存紀錄'}</ModalActions>}
    >
      {/* 手機是一張 6 欄的緊湊表單；桌面改成左邊選分類、右邊分組填寫。
          中間的容器在手機用 contents 攤平，兩種版面才能共用同一份欄位 */}
      <fieldset disabled={isSubmitting} className="contents">
        <div className="grid min-w-0 shrink-0 grid-cols-6 gap-2.5 md:grow md:grid-cols-[14rem_minmax(0,1fr)] md:gap-6">
          {/* 分類：決定後面的範例文字與手機欄位，所以放最前面 */}
          <div ref={categoryRef} className="col-span-full mb-1.5 flex min-w-0 flex-col md:col-span-1 md:mb-0 md:border-r md:border-dashed md:border-[#dcd0c2] md:pr-6">
            <div role="group" aria-label="選擇分類" className="grid flex-1 grid-cols-4 gap-2 md:grid-cols-2">
              {categories.map(value => (
                <CategoryTile key={value} label={value} icon={<PurchaseCategoryIcon category={value} size={20} />} isSelected={category === value} onSelect={() => handleCategoryChange(value)} />
              ))}
              <CategoryTile label="自訂" icon={<Plus size={20} />} isSelected={category === ''} onSelect={() => handleCategoryChange('')} />
            </div>
            <Collapsible>{hasCategoryError && <p role="alert" className="modal-error pt-2">請選擇分類</p>}</Collapsible>
            <Collapsible>{category === '' && (
              <div className="pt-2.5">
                <FieldTile label="自訂分類名稱" icon={<Tag size={ICON_SIZE} />}>
                  <input required maxLength={30} className={FIELD_INPUT_CLASS} value={customCategory} onChange={event => setCustomCategory(event.target.value)} placeholder="例如：攝影器材" />
                </FieldTile>
              </div>
            )}</Collapsible>
          </div>

          <div className="contents md:flex md:min-w-0 md:flex-col md:gap-4 md:[@media(max-height:720px)]:gap-3">
            {/* 主角：買了什麼、多少錢，桌面用較大的字級 */}
            <div className="contents md:grid md:grid-cols-[minmax(0,1fr)_15rem] md:gap-2.5">
              <FieldTile label="品名" icon={<Tag size={ICON_SIZE} />} className="col-span-full md:col-span-1 md:min-h-[3.75rem]">
                <input required maxLength={120} className={clsx(FIELD_INPUT_CLASS, 'md:text-xl md:leading-7')} value={name} onChange={event => setName(event.target.value)} placeholder={`例如：${example.name}`} />
              </FieldTile>
              <FieldTile label="總金額" icon={<span className="text-xs font-bold text-[#9b4436] md:text-sm">NT$</span>} className="col-span-3 md:col-span-1 md:min-h-[3.75rem] md:!bg-[#b87e6b]/15">
                <input type="number" inputMode="decimal" required={!priceCny.trim()} min="0" max={Number.MAX_SAFE_INTEGER} step="0.01" className={clsx(FIELD_INPUT_CLASS, 'tabular-nums md:text-xl md:leading-7')} value={price} onChange={event => setPrice(event.target.value)} placeholder="台幣金額" />
              </FieldTile>
            </div>

            <div className="contents md:grid md:grid-cols-2 md:gap-6">
              {/* 購買資訊：什麼時候、誰用、誰買、在哪買 */}
              <div className="contents md:grid md:grid-cols-2 md:content-start md:gap-2.5">
                <SectionTitle>購買資訊</SectionTitle>
                <FieldTile label="購買日期" icon={<CalendarDays size={ICON_SIZE} />} className="col-span-3 md:col-span-1">
                  <input type="date" required className={clsx(FIELD_INPUT_CLASS, 'date-tile-input')} value={date} onChange={event => setDate(event.target.value)} />
                </FieldTile>
                <MemberSelect label="使用對象" value={beneficiary} onChange={setBeneficiary} className="col-span-3 md:col-span-1" />
                <MemberSelect label="購買人" value={purchaser} onChange={setPurchaser} className="col-span-3 md:col-span-1" />
                <PurchaseSelectField className="col-span-3 min-w-0 md:col-span-1" label="購買平台" icon={<Store size={ICON_SIZE} />} options={toOptions(choiceOptions?.platforms ?? PURCHASE_PLATFORMS)} value={platform} onChange={setPlatform} emptyLabel="未填" customLabel="自行輸入" customPlaceholder="平台或店名" maxLength={80} />
              </div>

              {/* 物品細節：保固、規格、數量 */}
              <div className="contents md:grid md:grid-cols-6 md:content-start md:gap-2.5">
                <SectionTitle>物品細節</SectionTitle>
                <PurchaseSelectField className="col-span-3 min-w-0 md:col-span-full" label="保固" icon={<ShieldCheck size={ICON_SIZE} />} options={WARRANTY_OPTIONS} value={warranty} onChange={setWarranty} emptyLabel="無" customLabel="自選到期日" customType="date" min={date} hint={warrantyYears && warrantyUntil ? `${warrantyUntil.replaceAll('-', '/')} 到期` : undefined} />
                <FieldTile label="規格／尺寸" icon={<Ruler size={ICON_SIZE} />} className="col-span-4">
                  <input maxLength={MAX_SPEC_LENGTH} className={FIELD_INPUT_CLASS} value={spec} onChange={event => setSpec(event.target.value)} placeholder={example.spec} />
                </FieldTile>
                <FieldTile label="數量" icon={<Hash size={ICON_SIZE} />} className="col-span-2">
                  <input type="number" inputMode="numeric" min="1" max={MAX_QUANTITY} step="1" className={clsx(FIELD_INPUT_CLASS, 'tabular-nums')} value={quantity} onChange={event => setQuantity(event.target.value)} placeholder="1" />
                </FieldTile>
              </div>
            </div>

            {/* 手機專用欄位只多一行 */}
            <Collapsible className="col-span-full">{(isPhone || isCnyKept) && (
              <div className="grid grid-cols-3 gap-2.5">
                {isPhone && <PurchaseSelectField className="min-w-0" label="記憶體" isCompact options={toOptions(choiceOptions?.memories ?? PHONE_MEMORY)} value={memory} onChange={setMemory} emptyLabel="未填" customLabel="自行輸入" customPlaceholder="24GB" maxLength={30} />}
                {isPhone && <PurchaseSelectField className="min-w-0" label="儲存空間" isCompact options={toOptions(choiceOptions?.storages ?? PHONE_STORAGE)} value={storage} onChange={setStorage} emptyLabel="未填" customLabel="自行輸入" customPlaceholder="2TB" maxLength={30} />}
                <FieldTile label="人民幣" icon={<span className="text-sm font-bold text-[#9b4436]">¥</span>} className={clsx(!isPhone && 'col-span-full')}>
                  <input type="number" inputMode="decimal" aria-label="人民幣金額" min="0" max={Number.MAX_SAFE_INTEGER} step="0.01" className={clsx(FIELD_INPUT_CLASS, 'tabular-nums')} value={priceCny} onChange={event => setPriceCny(event.target.value)} placeholder="選填" />
                </FieldTile>
              </div>
            )}</Collapsible>

            {/* 備註：手機一行、內容變多再長高；桌面吃掉剩下的高度，其他欄位就不必跟著變大 */}
            <FieldTile label="備註" icon={<StickyNote size={ICON_SIZE} />} className="col-span-full md:grow md:items-start md:!py-2">
              <textarea rows={1} maxLength={2000} className={clsx(FIELD_INPUT_CLASS, 'max-h-40 resize-none [field-sizing:content] md:font-normal')} value={note} onChange={event => setNote(event.target.value)} placeholder="訂單編號、店家電話…" />
            </FieldTile>
          </div>
        </div>
      </fieldset>
    </Modal>
  );
}

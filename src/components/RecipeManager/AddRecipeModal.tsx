'use client';

import { useState, useRef } from 'react';
import clsx from 'clsx';
import { ChefHat, Clock, Gauge, Plus, StickyNote, Thermometer, Trash2, Users } from 'lucide-react';
import { Recipe, RecipeIngredient } from '@/types';
import { useFormSubmission } from '@/hooks/useFormSubmission';
import Modal, { ModalActions } from '@/components/Modal';
import { AnimatePresence, m } from 'motion/react';
import Collapsible from '@/components/ui/Collapsible';
import FieldTile, { FIELD_INPUT_CLASS } from '@/components/ui/FieldTile';
import { listItem } from '@/lib/motion';

interface AddRecipeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (recipe: Recipe) => Promise<boolean>; // 改名為 onSubmit 比較通用
  initialData?: Recipe | null;        // 接收舊資料
}

/** 填寫中的數量保留原始文字：一輸入就轉成數字的話，打「0.05」時開頭的 0 會被清掉 */
interface IngredientDraft extends Omit<RecipeIngredient, 'amount'> {
  amount: string;
}

const ICON_SIZE = 18;

// 表頭和每一列共用同一組欄寬，文字才會對齊
const AMOUNT_WIDTH = 'w-[4.5rem] shrink-0 md:w-20';
const UNIT_WIDTH = 'w-14 shrink-0 md:w-16';
const CELL_DIVIDER = 'border-l border-dashed border-[#dcd0c2]';
const CELL_INPUT_CLASS = clsx(FIELD_INPUT_CLASS, 'h-full min-h-11 px-3');

const createIngredient = (): IngredientDraft => ({ id: crypto.randomUUID(), name: '', amount: '', unit: 'g' });

export default function AddRecipeModal({ isOpen, onClose, onSubmit, initialData }: AddRecipeModalProps) {
  const { isSubmitting, submit, close } = useFormSubmission(onClose);

  const [title, setTitle] = useState(() => initialData?.title ?? '');
  const [baseServings, setBaseServings] = useState(() => String(initialData?.baseServings ?? 1));
  const [description, setDescription] = useState(() => initialData?.description ?? '');

  // 烹飪時間 state
  const [cookingTimeValue, setCookingTimeValue] = useState<string>(() => String(initialData?.cookingTime?.value ?? ''));
  const [cookingTimeUnit, setCookingTimeUnit] = useState<string>(() => initialData?.cookingTime?.unit ?? '度');
  const [cookingTimeMinutes, setCookingTimeMinutes] = useState<string>(() => String(initialData?.cookingTime?.minutes ?? ''));

  const [ingredientError, setIngredientError] = useState('');
  const focusNewIngredient = useRef(false);
  const firstIngredientInput = useRef<HTMLInputElement>(null);

  const [ingredients, setIngredients] = useState<IngredientDraft[]>(() => (
    initialData?.ingredients.map(ingredient => ({ ...ingredient, amount: String(ingredient.amount || '') })) ?? [createIngredient()]
  ));

  const handleAddIngredient = () => {
    // 新增後只聚焦新列，避免其他欄位更新時反覆搶走游標。
    focusNewIngredient.current = true;
    setIngredients([...ingredients, createIngredient()]);
  };

  const handleRemoveIngredient = (index: number) => {
    setIngredients(ingredients.filter((_, i) => i !== index));
  };

  const updateIngredient = (index: number, field: keyof Omit<IngredientDraft, 'id'>, value: string) => {
    setIngredientError('');
    const newIngredients = [...ingredients];
    newIngredients[index] = { ...newIngredients[index], [field]: value };
    setIngredients(newIngredients);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title) return;

    const validIngredients = ingredients
      .filter(i => i.name.trim() !== '')
      .map(i => ({
         ...i,
         id: crypto.randomUUID(), // 食材 ID 每次重產生沒關係
         amount: Number(i.amount)
      }));

    if (validIngredients.length === 0) {
        setIngredientError('請至少加入一項食材');
        firstIngredientInput.current?.focus();
        return;
    }

    // 溫度與時間填一項就要保存，兩項都空白才算沒有烹飪設定
    const cookingTime: Recipe['cookingTime'] = cookingTimeValue || cookingTimeMinutes
      ? {
        value: cookingTimeValue ? Number(cookingTimeValue) : null,
        unit: cookingTimeUnit || '度',
        minutes: cookingTimeMinutes ? Number(cookingTimeMinutes) : null,
      }
      : null;

    const newRecipe: Recipe = {
      // ✨ ID 處理：如果是編輯，沿用舊 ID；如果是新增，產生新 ID
      id: initialData ? initialData.id : crypto.randomUUID(),
      title,
      description,
      baseServings: Number(baseServings),
      ingredients: validIngredients,
      cookingTime
    };

    await submit(() => onSubmit(newRecipe));
  };

  return (
    <Modal isOpen={isOpen} title={initialData ? '編輯私房食譜' : '新增私房食譜'} onClose={close}
      size="tall" isBusy={isSubmitting} onSubmit={handleSubmit}
      footer={<ModalActions onClose={close} isSubmitting={isSubmitting}>{initialData ? '更新食譜' : '儲存食譜'}</ModalActions>}>
      <fieldset disabled={isSubmitting} className="contents">
        {/* 和行程、帳目彈窗同一套欄位，食譜沒有分類與日期，所以桌面是兩欄：內容 → 食材；
            手機單欄，左欄用 contents 攤平，備註才能用 order 排到食材後面 */}
        <div className="flex min-w-0 shrink-0 flex-col gap-2.5 md:grid md:grow md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] md:gap-x-6 md:gap-y-0">

          <div className="contents md:flex md:min-w-0 md:flex-col md:gap-5">
            {/* 名稱是主角，桌面用較大的字級 */}
            <FieldTile label="食譜名稱" icon={<ChefHat size={ICON_SIZE} />}>
              <input required className={clsx(FIELD_INPUT_CLASS, 'md:text-xl md:leading-7')} placeholder="例如：阿嬤的滷肉" value={title} onChange={e => setTitle(e.target.value)} />
            </FieldTile>

            {/* 短欄位兩兩並排：份數與時間、溫度與單位 */}
            <div className="grid grid-cols-2 gap-2.5 md:gap-x-3 md:gap-y-5">
              <FieldTile label="預設份數" icon={<Users size={ICON_SIZE} />}>
                <input required type="number" inputMode="decimal" min={Number.MIN_VALUE} step="any" className={clsx(FIELD_INPUT_CLASS, 'tabular-nums')} value={baseServings} onChange={e => setBaseServings(e.target.value)} />
              </FieldTile>
              <FieldTile label="時間（分鐘）" icon={<Clock size={ICON_SIZE} />}>
                <input type="number" inputMode="decimal" step="any" className={clsx(FIELD_INPUT_CLASS, 'tabular-nums')} placeholder="選填" value={cookingTimeMinutes} onChange={e => setCookingTimeMinutes(e.target.value)} />
              </FieldTile>
              <FieldTile label="溫度／功率" icon={<Thermometer size={ICON_SIZE} />}>
                <input type="number" inputMode="decimal" step="any" className={clsx(FIELD_INPUT_CLASS, 'tabular-nums')} placeholder="選填" value={cookingTimeValue} onChange={e => setCookingTimeValue(e.target.value)} />
              </FieldTile>
              <FieldTile label="溫度單位" icon={<Gauge size={ICON_SIZE} />}>
                <input className={FIELD_INPUT_CLASS} placeholder="度" value={cookingTimeUnit} onChange={e => setCookingTimeUnit(e.target.value)} />
              </FieldTile>
            </div>

            {/* 備註吃掉桌面剩下的高度，其他欄位就不必跟著變大 */}
            <FieldTile label="備註（選填）" icon={<StickyNote size={ICON_SIZE} />} className="max-md:order-2 md:grow md:items-start md:!py-2">
              <textarea rows={1} className={clsx(FIELD_INPUT_CLASS, 'max-h-40 resize-none [field-sizing:content] md:font-normal')} placeholder="步驟、小技巧…" value={description} onChange={e => setDescription(e.target.value)} />
            </FieldTile>
          </div>

          {/* 食材：桌面用絕對定位填滿右欄，項目再多也只在面板裡捲動，彈窗高度與左欄都不受影響 */}
          <section aria-labelledby="ingredient-heading" className="min-w-0 max-md:order-1 md:relative">
            <div className="flex flex-col gap-2 rounded-2xl border-2 border-dashed border-[#dcd0c2] bg-[#dcd0c2]/15 p-3 md:absolute md:inset-0">
              <div className="flex shrink-0 items-baseline justify-between gap-3 px-1">
                <h3 id="ingredient-heading" className="text-sm font-bold">食材清單</h3>
                <span className="text-xs tabular-nums text-[#5f6368]">{ingredients.length} 項</span>
              </div>
              <Collapsible>{ingredientError && <p id="recipe-ingredient-error" className="modal-error px-1" role="alert">{ingredientError}</p>}</Collapsible>

              {/* 新增／刪除時其餘列順勢補位；popLayout 讓離場列脫離版面，relative 作為其定位基準；
                  左右負邊距留給焦點框，捲動容器才不會把它裁掉 */}
              <m.div layoutScroll className="custom-scrollbar relative -mx-1 min-h-0 space-y-2 px-1 pb-0.5 md:overflow-y-auto">
                {/* 表頭放在捲動區裡，捲軸出現時才會和欄位一起縮；底色是面板色的實心版，列捲過去不會透出來 */}
                <div aria-hidden="true" className="flex md:sticky md:top-0 md:z-10 md:bg-[#ede8dc] md:pb-1 border-x-2 border-transparent pr-11 text-xs font-medium text-[#5f6368]">
                  <span className="min-w-0 flex-1 px-3">名稱</span>
                  <span className={clsx(AMOUNT_WIDTH, 'px-3')}>數量</span>
                  <span className={clsx(UNIT_WIDTH, 'px-3')}>單位</span>
                </div>
                <AnimatePresence initial={false} mode="popLayout">
                  {ingredients.map((ingredient, index) => (
                    <m.div
                      key={ingredient.id}
                      layout="position"
                      variants={listItem}
                      initial="hidden"
                      animate="visible"
                      exit="exit"
                      className="flex min-w-0 items-stretch rounded-xl border-2 border-transparent bg-[#dcd0c2]/35 transition-colors duration-fast ease-out-expo focus-within:border-[#b87e6b] focus-within:bg-[#f0ece1] focus-within:ring-2 focus-within:ring-[#b87e6b]/20 hover:bg-[#dcd0c2]/55"
                    >
                      <span className="min-w-0 flex-1">
                        <input
                          className={CELL_INPUT_CLASS}
                          aria-label={`第 ${index + 1} 項食材名稱`}
                          aria-invalid={Boolean(ingredientError)}
                          aria-describedby={ingredientError ? 'recipe-ingredient-error' : undefined}
                          value={ingredient.name}
                          placeholder="例如：麵粉"
                          ref={element => {
                            if (index === 0) firstIngredientInput.current = element;
                            if (element && focusNewIngredient.current && index === ingredients.length - 1) {
                              focusNewIngredient.current = false;
                              element.focus();
                            }
                          }}
                          onChange={e => updateIngredient(index, 'name', e.target.value)}
                        />
                      </span>
                      <span className={clsx(AMOUNT_WIDTH, CELL_DIVIDER)}>
                        <input
                          type="number"
                          inputMode="decimal"
                          min="0"
                          step="any"
                          required={Boolean(ingredient.name.trim())}
                          className={clsx(CELL_INPUT_CLASS, 'tabular-nums')}
                          aria-label={`第 ${index + 1} 項食材數量`}
                          value={ingredient.amount}
                          placeholder="0"
                          onChange={e => updateIngredient(index, 'amount', e.target.value)}
                        />
                      </span>
                      <span className={clsx(UNIT_WIDTH, CELL_DIVIDER)}>
                        <input
                          className={CELL_INPUT_CLASS}
                          aria-label={`第 ${index + 1} 項食材單位`}
                          value={ingredient.unit}
                          placeholder="g"
                          onChange={e => updateIngredient(index, 'unit', e.target.value)}
                        />
                      </span>
                      <button type="button" disabled={ingredients.length === 1} className="modal-icon-button" aria-label={`刪除第 ${index + 1} 項食材`} onClick={() => handleRemoveIngredient(index)}>
                        <Trash2 size={16} />
                      </button>
                    </m.div>
                  ))}
                </AnimatePresence>
              </m.div>

              <button type="button" className="modal-secondary w-full shrink-0 border-dashed text-[#5f7186]" onClick={handleAddIngredient}>
                <Plus size={ICON_SIZE} />新增食材
              </button>
            </div>
          </section>
        </div>
      </fieldset>
    </Modal>
  );
}

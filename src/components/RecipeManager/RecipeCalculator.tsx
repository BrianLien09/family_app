'use client';

import { useState, useMemo, useRef, type CSSProperties, type ReactNode } from 'react';
import clsx from 'clsx';
import { Recipe } from '@/types';
import { Calculator, ChefHat, Clock, Edit, FileDown, Minus, Plus, Scale, StickyNote, Trash2, Users } from 'lucide-react';
import Modal from '@/components/Modal';
import { useFormSubmission } from '@/hooks/useFormSubmission';
import SaveButton from '@/components/SaveButton';
import toast from 'react-hot-toast';
import FadeSwap from '@/components/ui/FadeSwap';
import AnimatedNumber from '@/components/ui/AnimatedNumber';
import FieldTile, { FIELD_INPUT_CLASS, FIELD_LABEL_CLASS, FIELD_TILE_CLASS } from '@/components/ui/FieldTile';
import SegmentedToggle, { type SegmentedOption } from '@/components/ui/SegmentedToggle';
import Select from '@/components/ui/Select';
import { formatCookingTime } from '@/lib/recipes';

interface RecipeCalculatorProps {
  recipe: Recipe;
  onClose: () => void;
  onDelete: (id: string) => void;
  onAdd: (recipe: Recipe) => Promise<boolean>;
  onEdit: () => void;
}

type ScaleMode = 'servings' | 'ingredient';

interface InfoTileProps {
  label: string;
  icon: ReactNode;
  children: ReactNode;
  className?: string;
}

const MODE_OPTIONS: readonly SegmentedOption<ScaleMode>[] = [
  { value: 'servings', label: '依份量調整', color: '#5f7186' },
  { value: 'ingredient', label: '依食材反推', color: '#5f7186' },
];
const ICON_SIZE = 18;
const STEP_BUTTON_CLASS = 'flex w-12 shrink-0 items-center justify-center rounded-xl bg-[#dcd0c2]/35 text-[#5f7186] transition-colors duration-fast ease-out-expo hover:bg-[#dcd0c2]/55 active:bg-[#dcd0c2]/70';

// 放在模組層級：AnimatedNumber 的 format 需要穩定參照，補間中的每一幀都會呼叫
function formatAmount(num: number) {
  if (num > 0 && num < 0.1) return Number(num.toPrecision(6)).toString();
  return parseFloat(num.toFixed(1)).toString();
}

// 倍率極小時（1000g 反推 1g）要保留有效位數，否則會顯示成 0.00 倍
function formatScale(scale: number) {
  return scale < 0.01 ? formatAmount(scale) : scale.toFixed(2);
}

// 反推出來的份數可能是無限小數，只在顯示時收短，實際換算仍用完整數值
function formatServings(servings: number) {
  return Number(servings.toPrecision(6)).toString();
}

/** 只供閱讀的色塊：外觀跟輸入欄位一致，但沒有 hover 與焦點框，看得出不能編輯 */
function InfoTile({ label, icon, children, className }: InfoTileProps) {
  return (
    <div className={clsx(FIELD_TILE_CLASS, 'hover:!bg-[#dcd0c2]/35', className)}>
      <span aria-hidden="true" className="flex shrink-0 text-[#5f7186]">{icon}</span>
      <div className="min-w-0 flex-1">
        <p className={FIELD_LABEL_CLASS}>{label}</p>
        {children}
      </div>
    </div>
  );
}

export default function RecipeCalculator({ recipe, onClose, onDelete, onAdd, onEdit }: RecipeCalculatorProps) {
  const { isSubmitting, submit, close } = useFormSubmission(onClose);
  const [mode, setMode] = useState<ScaleMode>('servings');
  const [scale, setScale] = useState(1);
  const [customServings, setCustomServings] = useState(recipe.baseServings);
  // 輸入途中的文字，清空重打時不會被跳回；離開欄位後改回顯示實際份數
  const [servingsDraft, setServingsDraft] = useState<string | null>(null);
  const [refIngredientId, setRefIngredientId] = useState(recipe.ingredients[0]?.id || '');
  const [targetAmount, setTargetAmount] = useState<string>('');
  const pdfContentRef = useRef<HTMLDivElement>(null); // PDF 內容容器

  const [isExporting, setIsExporting] = useState(false);
  const exportPending = useRef(false);

  const handleServingsChange = (newServings: number) => {
    if (!Number.isFinite(newServings) || newServings < 0.1) return;
    setCustomServings(newServings);
    setScale(newServings / recipe.baseServings);
  };

  const adjustServings = (newServings: number) => {
    setServingsDraft(null);
    handleServingsChange(newServings);
  };

  const handleModeChange = (nextMode: ScaleMode) => {
    setMode(nextMode);
    // 份數可能已經改過，留著上次的重量會和換算結果對不上
    setTargetAmount('');
  };

  const currentRefIngredient = useMemo(() => 
    recipe.ingredients.find(i => i.id === refIngredientId), 
  [recipe.ingredients, refIngredientId]);

  const cookingTimeLabel = formatCookingTime(recipe.cookingTime);

  // 輸入失效時不沿用上一組換算結果，確保顯示、另存與匯出屬於同一次輸入。
  const hasValidScale = Number.isFinite(scale) && scale > 0 && Number.isFinite(customServings) && customServings > 0
    && (mode === 'servings' || (targetAmount.trim() !== '' && Number.isFinite(Number(targetAmount))
      && Number(targetAmount) > 0 && Boolean(currentRefIngredient && currentRefIngredient.amount > 0)));

  const handleIngredientScale = (val: string) => {
    setTargetAmount(val);
    const num = parseFloat(val);
    if (!Number.isFinite(num) || num <= 0 || !currentRefIngredient || currentRefIngredient.amount === 0) return;
    
    const newScale = num / currentRefIngredient.amount;
    setScale(newScale);
    // 儲存保留實際份數，避免極小份量四捨五入成零而使下次換算除以零。
    setCustomServings(recipe.baseServings * newScale);
  };

  const handleSaveAsNew = async () => {
    if (!hasValidScale) return;
    const newTitle = `${recipe.title} (${formatServings(customServings)}人份)`;
    const newIngredients = recipe.ingredients.map(ing => ({
      ...ing,
      amount: Number((ing.amount * scale).toPrecision(6))
    }));

    await submit(() => onAdd({
      id: Date.now().toString(),
      title: newTitle,
      description: `由 ${recipe.title} 依比例調整而來`,
      baseServings: customServings,
      ingredients: newIngredients,
      cookingTime: recipe.cookingTime ?? null,
    }));
  };

  /**
   * 匯出 PDF - 使用 html2canvas 轉換 HTML 為圖片後生成 PDF
   * 完美支援中文顯示
   */
  const handleExportPDF = async () => {
    if (!pdfContentRef.current || exportPending.current || !hasValidScale) return;
    exportPending.current = true;
    setIsExporting(true);

    try {
      // 兩個套件合計超過 500KB，按下匯出才載入，不拖慢食譜頁
      const [{ default: html2canvas }, { default: jsPDF }] = await Promise.all([
        import('html2canvas'),
        import('jspdf'),
      ]);

      // 捕獲 HTML 內容為 Canvas
      const canvas = await html2canvas(pdfContentRef.current, {
        scale: 2, // 提高清晰度
        backgroundColor: '#ffffff',
        logging: false,
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });

      const imgWidth = 210; // A4 寬度 (mm)
      const pageHeight = 297; // A4 高度 (mm)
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      let heightLeft = imgHeight;
      let position = 0;

      // 加入第一頁
      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;

      // 如果內容超過一頁，自動分頁
      while (heightLeft > 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }

      // 儲存檔案
      const fileName = `${recipe.title.replace(/[^a-zA-Z0-9\u4e00-\u9fa5]/g, '_')}_${formatServings(customServings)}人份.pdf`;
      pdf.save(fileName);
    } catch (error) {
      console.error('PDF 匯出失敗:', error);
      toast.error('匯出失敗，請稍後再試');
    } finally {
      exportPending.current = false;
      setIsExporting(false);
    }
  };

  const sliderMax = Math.max(10, recipe.baseServings * 3, customServings);

  return (
    <>
      {/* 📄 隱藏的 PDF 內容區域 (用於 html2canvas 捕獲) */}
      <div 
        ref={pdfContentRef}
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: '-9999px',
          top: 0,
          width: '210mm',
          padding: '20mm',
          backgroundColor: '#ffffff',
          fontFamily: 'system-ui, -apple-system, sans-serif',
        }}
      >
        <div style={{ marginBottom: '24px' }}>
          <h1 style={{ fontSize: '28px', fontWeight: 'bold', color: '#1f2937', marginBottom: '8px' }}>
            {recipe.title}
          </h1>
          <div style={{ fontSize: '14px', color: '#6b7280', display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
            <span>📊 目標份數: <strong>{formatServings(customServings)} 人份</strong></span>
            <span>🔢 縮放倍率: <strong>{formatScale(scale)}x</strong></span>
            <span>📋 基準份數: {recipe.baseServings} 人份</span>
            {cookingTimeLabel && (
              <span style={{ color: '#ea580c' }}>⏱️ 烹飪設定: <strong>{cookingTimeLabel}</strong></span>
            )}
          </div>
          {recipe.description && (
            <p style={{ marginTop: '12px', fontSize: '13px', color: '#4b5563', lineHeight: '1.6' }}>
              {recipe.description}
            </p>
          )}
        </div>

        <div style={{ borderTop: '2px solid #e5e7eb', paddingTop: '20px' }}>
          <h2 style={{ fontSize: '18px', fontWeight: 'bold', color: '#374151', marginBottom: '16px' }}>
            🥘 食材清單
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {recipe.ingredients.map((ing, index) => (
              <div 
                key={ing.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '12px 16px',
                  backgroundColor: index % 2 === 0 ? '#f9fafb' : '#ffffff',
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px',
                }}
              >
                <span style={{ fontSize: '15px', color: '#1f2937', fontWeight: '500' }}>
                  {index + 1}. {ing.name}
                </span>
                <span style={{ fontSize: '16px', fontWeight: 'bold', color: '#ea580c' }}>
                  {formatAmount(ing.amount * scale)} {ing.unit}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div style={{ marginTop: '32px', paddingTop: '16px', borderTop: '1px solid #e5e7eb', fontSize: '11px', color: '#9ca3af', textAlign: 'center' }}>
          由 Recipe Calculator 生成 • {new Date().toLocaleDateString('zh-TW', { year: 'numeric', month: 'long', day: 'numeric' })}
        </div>
      </div>

      <Modal title={recipe.title} onClose={close} size="tall" isBusy={isSubmitting || isExporting}
        headerActions={<>
          <button type="button" disabled={isSubmitting || isExporting} onClick={onEdit} className="modal-icon-button" aria-label="編輯食譜"><Edit size={20} /></button>
          <button type="button" disabled={isSubmitting || isExporting} onClick={() => onDelete(recipe.id)} className="modal-icon-button" aria-label="刪除食譜"><Trash2 size={20} /></button>
        </>}
        footer={<>
          <button type="button" disabled={isSubmitting || isExporting} onClick={close} className="modal-secondary">關閉</button>
          <button type="button" disabled={isSubmitting || isExporting || !hasValidScale} onClick={handleExportPDF} className="modal-secondary"><FileDown size={18} /><FadeSwap as="span" swapKey={isExporting ? 'exporting' : 'idle'}>{isExporting ? '匯出中…' : 'PDF'}</FadeSwap></button>
          <SaveButton type="button" disabled={isExporting || !hasValidScale} isSubmitting={isSubmitting} onClick={handleSaveAsNew} className="modal-primary">另存新食譜</SaveButton>
        </>}>
        <fieldset disabled={isSubmitting || isExporting} className="contents">
          {/* 和新增食譜同一套版面：桌面兩欄（份量 → 食材），手機單欄；
              左欄在手機用 contents 攤平，備註才能用 order 排到食材後面 */}
          <div className="flex min-w-0 shrink-0 flex-col gap-2.5 md:grid md:grow md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] md:gap-x-6 md:gap-y-0">

            <div className="contents md:flex md:min-w-0 md:flex-col md:gap-4">
              <SegmentedToggle ariaLabel="換算方式" options={MODE_OPTIONS} value={mode} onChange={handleModeChange} />

              {/* 換算方式切換用交叉淡入，不整塊彈出；key 由 FadeSwap 的 swapKey 提供 */}
              <FadeSwap swapKey={mode}>{mode === 'servings' ? (
                <div className="space-y-1">
                  <div className="flex min-w-0 gap-2">
                    <button type="button" className={STEP_BUTTON_CLASS} aria-label="減少半份" onClick={() => adjustServings(customServings - 0.5)}><Minus size={20} /></button>
                    <FieldTile label="製作份數" icon={<Users size={ICON_SIZE} />}>
                      <input
                        type="number"
                        inputMode="decimal"
                        min="0.1"
                        step="any"
                        className={clsx(FIELD_INPUT_CLASS, 'tabular-nums md:text-xl md:leading-7')}
                        value={servingsDraft ?? formatServings(customServings)}
                        onChange={e => { setServingsDraft(e.target.value); handleServingsChange(Number(e.target.value)); }}
                        onBlur={() => setServingsDraft(null)}
                      />
                    </FieldTile>
                    <button type="button" className={STEP_BUTTON_CLASS} aria-label="增加半份" onClick={() => adjustServings(customServings + 0.5)}><Plus size={20} /></button>
                  </div>
                  <input
                    aria-label="調整製作份數"
                    className="range-slider"
                    type="range"
                    min="0.1"
                    max={sliderMax}
                    step="0.1"
                    value={customServings}
                    style={{ '--range-progress': Math.max(0, (customServings - 0.1) / (sliderMax - 0.1)) } as CSSProperties}
                    onChange={e => adjustServings(Number(e.target.value))}
                  />
                </div>
              ) : (
                <div className="space-y-2.5 md:space-y-4">
                  <Select
                    label="已知食材"
                    icon={<ChefHat size={ICON_SIZE} />}
                    options={recipe.ingredients.map(ingredient => ({ value: ingredient.id, label: `${ingredient.name}（原 ${ingredient.amount} ${ingredient.unit}）` }))}
                    value={refIngredientId}
                    onChange={id => { setRefIngredientId(id); setTargetAmount(''); }}
                  />
                  <FieldTile label={`現有重量（${currentRefIngredient?.unit ?? ''}）`} icon={<Scale size={ICON_SIZE} />}>
                    <input
                      type="number"
                      inputMode="decimal"
                      min={Number.MIN_VALUE}
                      step="any"
                      aria-invalid={Boolean(targetAmount) && !hasValidScale}
                      aria-describedby={!hasValidScale ? 'scale-feedback' : undefined}
                      className={clsx(FIELD_INPUT_CLASS, 'tabular-nums md:text-xl md:leading-7')}
                      placeholder="例如：150"
                      value={targetAmount}
                      onChange={e => handleIngredientScale(e.target.value)}
                    />
                  </FieldTile>
                </div>
              )}</FadeSwap>

              <div className={clsx('grid gap-2.5 md:gap-3', cookingTimeLabel && 'grid-cols-2')}>
                <InfoTile label="換算結果" icon={<Calculator size={ICON_SIZE} />}>
                  <p id="scale-feedback" className="break-words font-semibold leading-6 tabular-nums [word-break:keep-all] max-md:text-sm max-md:leading-6" aria-live="polite">
                    <FadeSwap as="span" swapKey={hasValidScale ? mode : 'invalid'}>
                      {!hasValidScale && (currentRefIngredient?.amount ? '請輸入重量' : '原用量為 0')}
                      {hasValidScale && mode === 'ingredient' && <><AnimatedNumber value={customServings} format={formatAmount} /> 人份・</>}
                      {hasValidScale && <><AnimatedNumber value={scale} format={formatScale} /> 倍</>}
                    </FadeSwap>
                  </p>
                </InfoTile>
                {cookingTimeLabel && (
                  <InfoTile label="烹飪設定" icon={<Clock size={ICON_SIZE} />}>
                    <p className="break-words font-semibold leading-6 tabular-nums [word-break:keep-all] max-md:text-sm max-md:leading-6">{cookingTimeLabel}</p>
                  </InfoTile>
                )}
              </div>

              {/* 備註吃掉桌面剩下的高度，太長就在色塊裡捲動；手機沒有備註時不佔位置 */}
              <InfoTile
                label="備註"
                icon={<StickyNote size={ICON_SIZE} />}
                className={clsx('custom-scrollbar !items-start max-md:order-2 max-md:!py-2.5 md:min-h-[4.5rem] md:basis-0 md:grow md:overflow-y-auto md:!py-2', !recipe.description && 'max-md:hidden')}
              >
                <p className={clsx('whitespace-pre-wrap break-words text-base leading-6', !recipe.description && 'text-[#78716c]')}>{recipe.description || '沒有備註'}</p>
              </InfoTile>
            </div>

            {/* 食材：桌面用絕對定位填滿右欄，項目再多也只在面板裡捲動 */}
            <section aria-labelledby="calculator-ingredients" className="min-w-0 max-md:order-1 md:relative">
              <div className="flex flex-col gap-2 rounded-2xl border-2 border-dashed border-[#dcd0c2] bg-[#dcd0c2]/15 p-3 md:absolute md:inset-0">
                <div className="flex shrink-0 items-baseline justify-between gap-3 px-1">
                  <h3 id="calculator-ingredients" className="text-sm font-bold">所需食材</h3>
                  <span className="text-xs tabular-nums text-[#5f6368]">{recipe.ingredients.length} 項</span>
                </div>
                <div className="custom-scrollbar min-h-0 md:grow md:overflow-y-auto">
                  {/* 提示↔結果只在有效性改變時交叉淡入；份數連續調整時由 AnimatedNumber 補間，不重播整塊 */}
                  <FadeSwap swapKey={hasValidScale ? 'result' : 'hint'} className="space-y-2">
                    {!hasValidScale && <p className="px-1 py-2 text-sm leading-6 text-[#5f6368]">請輸入大於 0 的重量，並確認原食材用量大於 0。</p>}
                    {hasValidScale && recipe.ingredients.map(ingredient => (
                      <div
                        key={ingredient.id}
                        className={clsx(
                          'flex min-h-12 min-w-0 items-center justify-between gap-3 rounded-xl border-2 px-3 py-2 transition-colors duration-base ease-out-expo',
                          mode === 'ingredient' && ingredient.id === refIngredientId ? 'border-[#5f7186]/50 bg-[#5f7186]/10' : 'border-transparent bg-[#dcd0c2]/35',
                        )}
                      >
                        <span className="min-w-0 break-words font-semibold">{ingredient.name}</span>
                        <span className="max-w-[60%] shrink-0 break-words text-right font-bold tabular-nums text-[#5f7186]"><AnimatedNumber value={ingredient.amount * scale} format={formatAmount} /> {ingredient.unit}</span>
                      </div>
                    ))}
                  </FadeSwap>
                </div>
              </div>
            </section>
          </div>
        </fieldset>
      </Modal>
    </>
  );
}

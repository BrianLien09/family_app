import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import ts from 'typescript';

// 執行真正的表單事件處理器，避免只比對樣式字串卻漏掉資料被改寫。
function createForm(path, props, extraModules = {}) {
  const slots = [];
  let cursor = 0;
  const react = {
    useId: () => 'test-field',
    useState(initial) {
      const index = cursor++;
      if (!(index in slots)) slots[index] = typeof initial === 'function' ? initial() : initial;
      return [slots[index], value => { slots[index] = typeof value === 'function' ? value(slots[index]) : value; }];
    },
    useRef(initial) { const index = cursor++; return slots[index] ??= { current: initial }; },
    useMemo: calculate => calculate(),
  };
  const modules = {
    react,
    'react/jsx-runtime': { jsx: (type, props) => ({ type, props }), jsxs: (type, props) => ({ type, props }), Fragment: 'fragment' },
    '@/types': { EXPENSE_CATEGORIES: ['餐費'], INCOME_CATEGORIES: ['薪水', '獎金'], FAMILY_MEMBERS: ['共同'], MEMBER_COLORS: { 共同: '#c084fc' } },
    '@/lib/date': { getTodayDateString: () => '2026-10-23', formatDateLabel: value => value, getRelativeDayLabel: () => null, addYearsToDateString: (value, years) => `${Number(value.slice(0, 4)) + years}${value.slice(4)}` },
    '@/hooks/useFormSubmission': { useFormSubmission: onClose => ({ isSubmitting: false, close: onClose, submit: save => save() }) },
    '@/components/Modal': { __esModule: true, default: 'Modal', ModalActions: 'ModalActions' },
    '@/components/SaveButton': { __esModule: true, default: 'SaveButton' },
    '@/components/PurchaseManager/PurchaseSelectField': { __esModule: true, default: 'PurchaseSelectField' },
    '@/components/PurchaseManager/PurchaseCategoryIcon': { __esModule: true, default: 'PurchaseCategoryIcon' },
    '@/components/ui/FieldTile': { __esModule: true, default: 'FieldTile', FIELD_INPUT_CLASS: '' },
    '@/components/ui/Select': { __esModule: true, default: 'Select' },
    '@/lib/purchases': { PHONE_CATEGORY: '手機', WARRANTY_YEARS: [1, 2, 5, 10], MAX_QUANTITY: 999, MAX_SPEC_LENGTH: 120, PHONE_MEMORY: ['8GB'], PHONE_STORAGE: ['256GB'], PURCHASE_PLATFORMS: ['門市'] },
    'lucide-react': {},
    'clsx': { __esModule: true, default: (...values) => values.filter(Boolean).join(' ') },
    'react-hot-toast': { __esModule: true, default: { error() {} } },
    html2canvas: { __esModule: true, default() {} },
    jspdf: { __esModule: true, default() {} },
    // 動效元件只影響視覺，以字串型別代替；測試沿 props.children 遍歷，行為與原本的條件渲染相同
    'motion/react': { AnimatePresence: 'AnimatePresence', m: new Proxy({}, { get: (_, tag) => `m.${String(tag)}` }) },
    '@/lib/motion': { listItem: {} },
    '@/components/ui/Collapsible': { __esModule: true, default: 'Collapsible' },
    '@/components/ui/FadeSwap': { __esModule: true, default: 'FadeSwap' },
    '@/components/ui/AnimatedNumber': { __esModule: true, default: 'AnimatedNumber' },
    '@/components/ui/SegmentedToggle': { __esModule: true, default: 'SegmentedToggle' },
    '@/components/ui/CalendarPanel': { __esModule: true, default: 'CalendarPanel' },
    '@/components/ui/TimePanel': { __esModule: true, default: 'TimePanel' },
    '@/components/ui/PickerTrigger': { __esModule: true, default: 'PickerTrigger' },
    '@/hooks/useRevealOnOpen': { useRevealOnOpen() {} },
    '@/components/ui/TimeRangePicker': { __esModule: true, default: 'TimeRangePicker' },
    '@/lib/recipes': { formatCookingTime: () => '' },
    '@/lib/categoryColors': { createCategoryColorMap: () => new Map() },
    '@/components/ui/PickerStage': { __esModule: true, default: 'PickerStage' },
    '@/components/ui/CategoryPicker': { __esModule: true, default: 'CategoryPicker', CATEGORY_TILE_CLASS: '' },
    ...extraModules,
  };
  const loaded = { exports: {} };
  const source = ts.transpileModule(fs.readFileSync(new URL(path, import.meta.url), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
  }).outputText;
  vm.runInNewContext(source, { module: loaded, exports: loaded.exports, crypto, Number, Date,
    require(name) { if (name in modules) return modules[name]; throw new Error(`Unexpected import: ${name}`); } });
  return () => { cursor = 0; return loaded.exports.default(props); };
}

function find(tree, predicate) {
  if (!tree || typeof tree !== 'object') return undefined;
  if (Array.isArray(tree)) return tree.map(value => find(value, predicate)).find(Boolean);
  if (predicate(tree)) return tree;
  return find(tree.props?.children, predicate);
}

test('收入表單提交使用者選擇的分類', async () => {
  let saved;
  const render = createForm('../src/components/ExpenseManager/AddExpenseModal.tsx', {
    isOpen: true, onClose() {}, onSubmit: async value => { saved = value; return true; },
    initialData: { id: 'income', type: 'income', amount: 100, category: '薪水', member: '共同', date: '2026-10-23' },
  });
  await render().props.onSubmit({ preventDefault() {} });
  assert.equal(saved.category, '薪水');
  assert.equal(saved.type, 'income');
});

test('帳目切換收支會重設分類，舊分類編輯時仍選得到', async () => {
  let saved;
  const render = createForm('../src/components/ExpenseManager/AddExpenseModal.tsx', {
    isOpen: true, onClose() {}, onSubmit: async value => { saved = value; return true; },
    initialData: { id: 'old', type: 'expense', amount: 100, category: '舊分類', member: '共同', date: '2026-10-23' },
  });
  const picker = () => find(render(), node => node.type === 'CategoryPicker');
  assert.deepEqual([...picker().props.categories], ['餐費', '舊分類']);
  await render().props.onSubmit({ preventDefault() {} });
  assert.equal(saved.category, '舊分類');

  find(render(), node => node.type === 'SegmentedToggle').props.onChange('income');
  assert.deepEqual([...picker().props.categories], ['薪水', '獎金']);
  picker().props.onChange('獎金');
  find(render(), node => node.type === 'CalendarPanel').props.onSelect('2026-10-20');
  await render().props.onSubmit({ preventDefault() {} });
  assert.deepEqual([saved.type, saved.category, saved.date], ['income', '獎金', '2026-10-20']);
});

test('極小食材反推保留正份數及烹飪設定，另存後不會除以零', async () => {
  let saved;
  const recipe = { id: 'recipe', title: '麵包', baseServings: 1, ingredients: [{ id: 'flour', name: '麵粉', amount: 1000, unit: 'g' }], cookingTime: { value: 180, unit: '度', minutes: 30 } };
  const render = createForm('../src/components/RecipeManager/RecipeCalculator.tsx', { recipe, onClose() {}, onDelete() {}, onEdit() {}, onAdd: async value => { saved = value; return true; } });
  find(render(), node => node.type === 'SegmentedToggle').props.onChange('ingredient');
  find(render(), node => node.type === 'input' && node.props.placeholder === '例如：150').props.onChange({ target: { value: '1' } });
  const modal = find(render(), node => node.type === 'Modal');
  await find(modal.props.footer, node => node.type === 'SaveButton').props.onClick();
  assert.equal(saved.baseServings, 0.001);
  assert.equal(saved.ingredients[0].amount, 1);
  assert.equal(saved.cookingTime.minutes, 30);
  assert.ok(Number.isFinite(1 / saved.baseServings));
});

test('換算份數可清空重打，切換方式後不沿用舊重量', () => {
  const recipe = { id: 'recipe', title: '麵包', baseServings: 2, ingredients: [{ id: 'flour', name: '麵粉', amount: 1000, unit: 'g' }] };
  const render = createForm('../src/components/RecipeManager/RecipeCalculator.tsx', { recipe, onClose() {}, onDelete() {}, onEdit() {}, onAdd: async () => true });
  const servings = () => find(render(), node => node.type === 'input' && node.props.type === 'number');
  servings().props.onChange({ target: { value: '' } });
  assert.equal(servings().props.value, '');
  servings().props.onBlur();
  assert.equal(servings().props.value, '2');

  const changeMode = mode => find(render(), node => node.type === 'SegmentedToggle').props.onChange(mode);
  const weight = () => find(render(), node => node.type === 'input' && node.props.placeholder === '例如：150');
  changeMode('ingredient');
  weight().props.onChange({ target: { value: '500' } });
  changeMode('servings');
  assert.equal(servings().props.value, '1');
  changeMode('ingredient');
  assert.equal(weight().props.value, '');
});

test('子分類名稱的 Enter 不會送出整份行程', async () => {
  let mainSaves = 0;
  let subSaves = 0;
  const render = createForm('../src/components/DateManager/AddDateModal.tsx', { isOpen: true, onClose() {}, onSubmit: async () => { mainSaves++; return true; }, categoryColors: new Map() }, {
    '@/hooks/useCategories': { useCategories: () => ({ categories: ['其它'], isDefaultCategory: () => true }) },
    '@/hooks/useCategoryTimePresets': { useCategoryTimePresets: () => ({ getDefaultTime: () => ({}), getSubCategories: () => [], saveSubCategory: async () => { subSaves++; return true; } }) },
  });
  find(render(), node => node.type === 'button' && node.props.title === '設定此分類的子分類時間').props.onClick();
  find(render(), node => node.props['aria-label'] === '子分類名稱').props.onChange({ target: { value: '週六班' } });
  // 時間在同一格的滾輪面板設定，按完成後要回到子分類設定，名稱也要還在
  find(render(), node => node.type === 'TimeRangePicker' && node.props.ariaLabel === '子分類時間').props.onActiveFieldChange('start');
  find(render(), node => node.type === 'TimePanel').props.onStartChange('09:00');
  find(render(), node => node.type === 'TimePanel').props.onFieldChange(null);
  assert.equal(find(render(), node => node.props['aria-label'] === '子分類名稱').props.value, '週六班');
  let prevented = false;
  find(render(), node => node.props['aria-label'] === '子分類名稱').props.onKeyDown({ key: 'Enter', nativeEvent: { isComposing: false }, preventDefault() { prevented = true; } });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(prevented, true);
  assert.equal(mainSaves, 0);
  assert.equal(subSaves, 1);
});

test('反推重量失效後不會另存上一組結果', async () => {
  let saves = 0;
  const recipe = { id: 'recipe', title: '麵包', baseServings: 1, ingredients: [{ id: 'flour', name: '麵粉', amount: 1000, unit: 'g' }] };
  const render = createForm('../src/components/RecipeManager/RecipeCalculator.tsx', { recipe, onClose() {}, onDelete() {}, onEdit() {}, onAdd: async () => { saves++; return true; } });
  find(render(), node => node.type === 'SegmentedToggle').props.onChange('ingredient');
  const changeWeight = value => find(render(), node => node.type === 'input' && node.props.placeholder === '例如：150').props.onChange({ target: { value } });
  changeWeight('150');
  for (const value of ['0', '-1', '']) {
    changeWeight(value);
    const modal = find(render(), node => node.type === 'Modal');
    const saveButton = find(modal.props.footer, node => node.type === 'SaveButton');
    assert.equal(saveButton.props.disabled, true);
    await saveButton.props.onClick();
  }
  assert.equal(saves, 0);
});

const selectCategory = (render, name) => find(render(), node => node.props?.label === name && node.props.onSelect).props.onSelect();
const purchaseModal = '../src/components/PurchaseManager/PurchaseModal.tsx';
const cnyInput = render => find(render(), node => node.type === 'input' && node.props['aria-label'] === '人民幣金額');
const selectField = (render, label) => find(render(), node => node.type === 'PurchaseSelectField' && node.props.label === label);

test('人民幣只在手機分類出現，空白選填不影響台幣儲存', async () => {
  let saved;
  const render = createForm(purchaseModal, { item: null, categories: ['手機'], onClose() {}, onSave: async value => { saved = value; return true; } });
  assert.equal(cnyInput(render), undefined);
  selectCategory(render, '手機');
  assert.ok(cnyInput(render));
  assert.equal(Boolean(cnyInput(render).props.required), false);
  find(render(), node => node.type === 'input' && node.props.placeholder === '台幣金額').props.onChange({ target: { value: '500' } });
  await render().props.onSubmit({ preventDefault() {} });
  assert.equal(saved.price, 500);
  assert.equal(saved.priceCny, null);
});

test('編輯非手機的人民幣零元紀錄仍顯示金額，清空後存成未填', async () => {
  let saved;
  const render = createForm(purchaseModal, { item: { name: '鍋子', category: '烹飪用品', price: 100, priceCny: 0, beneficiary: '共同', purchaser: '共同', date: '2026-10-23', platform: '門市' }, categories: ['烹飪用品'], onClose() {}, onSave: async value => { saved = value; return true; } });
  assert.equal(cnyInput(render).props.value, '0');
  cnyInput(render).props.onChange({ target: { value: '' } });
  assert.ok(cnyInput(render));
  await render().props.onSubmit({ preventDefault() {} });
  assert.equal(saved.priceCny, null);
});

test('未選分類不會送出，選了之後以一般物品儲存且不帶手機預設規格', async () => {
  const saved = [];
  const render = createForm('../src/components/PurchaseManager/PurchaseModal.tsx', { item: null, categories: ['寢具', '手機'], onClose() {}, onSave: async value => { saved.push(value); return true; } });
  const categoryError = () => find(render(), node => node.props?.role === 'alert');
  await render().props.onSubmit({ preventDefault() {} });
  assert.equal(saved.length, 0);
  assert.ok(categoryError());

  selectCategory(render, '寢具');
  assert.equal(categoryError(), undefined);
  assert.equal(cnyInput(render), undefined);
  await render().props.onSubmit({ preventDefault() {} });
  const [record] = saved;
  assert.equal(record.category, '寢具');
  assert.equal(record.platform, '');
  assert.equal(record.quantity, 1);
  assert.equal(record.warrantyUntil, null);
  assert.equal(record.memory, null);
  assert.equal(record.storage, null);
});

test('切換分類時保留已填的人民幣金額，空白欄位則收起', async () => {
  let saved;
  const render = createForm(purchaseModal, { item: null, categories: ['寢具', '手機'], onClose() {}, onSave: async value => { saved = value; return true; } });
  selectCategory(render, '手機');
  selectCategory(render, '寢具');
  assert.equal(cnyInput(render), undefined);

  selectCategory(render, '手機');
  cnyInput(render).props.onChange({ target: { value: '88' } });
  selectCategory(render, '寢具');
  assert.equal(cnyInput(render).props.value, '88');
  // 清空重打時欄位不能突然消失
  cnyInput(render).props.onChange({ target: { value: '' } });
  assert.ok(cnyInput(render));
  cnyInput(render).props.onChange({ target: { value: '99' } });
  await render().props.onSubmit({ preventDefault() {} });
  assert.equal(saved.priceCny, 99);
});

test('用年數選的保固會隨購買日期重算，自選日期不變', async () => {
  let saved;
  const render = createForm(purchaseModal, { item: null, categories: ['寢具'], onClose() {}, onSave: async value => { saved = value; return true; } });
  const changeDate = value => find(render(), node => node.type === 'input' && node.props.type === 'date').props.onChange({ target: { value } });
  const save = () => render().props.onSubmit({ preventDefault() {} });
  selectCategory(render, '寢具');
  selectField(render, '保固').props.onChange('10');
  await save();
  assert.equal(saved.warrantyUntil, '2036-10-23');
  // 鍵盤逐段輸入日期時會短暫變空，選好的年數不能因此失效
  changeDate('');
  changeDate('2026-11-01');
  await save();
  assert.equal(saved.warrantyUntil, '2036-11-01');

  selectField(render, '保固').props.onChange('2030-01-01');
  changeDate('2026-11-02');
  await save();
  assert.equal(saved.warrantyUntil, '2030-01-01');
});

test('編輯時整年的保固還原成年數，其他日期維持自選', () => {
  const item = { name: '床墊', category: '寢具', price: 100, priceCny: null, beneficiary: '共同', purchaser: '共同', date: '2026-10-23', platform: '', spec: '', quantity: 1, note: '' };
  const open = warrantyUntil => selectField(createForm(purchaseModal, { item: { ...item, warrantyUntil }, categories: ['寢具'], onClose() {}, onSave: async () => true }), '保固').props.value;
  assert.equal(open('2031-10-23'), '5');
  assert.equal(open('2031-10-24'), '2031-10-24');
  assert.equal(open(null), '');
});

test('食譜食材可輸入 0 開頭的小數，空白列不會存進去', async () => {
  let saved;
  const render = createForm('../src/components/RecipeManager/AddRecipeModal.tsx', {
    isOpen: true, onClose() {}, onSubmit: async value => { saved = value; return true; },
    initialData: { id: 'bread', title: '麵包', baseServings: 2, ingredients: [{ id: 'yeast', name: '酵母', amount: 3, unit: 'g' }], cookingTime: { value: 180, unit: '度', minutes: 30 } },
  });
  const amount = () => find(render(), node => node.props['aria-label'] === '第 1 項食材數量');
  amount().props.onChange({ target: { value: '0.0' } });
  assert.equal(amount().props.value, '0.0');
  amount().props.onChange({ target: { value: '0.05' } });

  find(render(), node => node.type === 'button' && [node.props.children].flat().includes('新增食材')).props.onClick();
  assert.ok(find(render(), node => node.props['aria-label'] === '第 2 項食材名稱'));
  await render().props.onSubmit({ preventDefault() {} });
  assert.equal(saved.id, 'bread');
  assert.equal(saved.baseServings, 2);
  assert.equal(saved.ingredients.length, 1);
  assert.equal(saved.ingredients[0].amount, 0.05);
  assert.equal(saved.cookingTime.minutes, 30);
});

test('溫度與時間只填一項也會存檔，兩項都空白才算沒有設定', async () => {
  for (const [value, minutes] of [[null, 30], [180, null], [180, 30], [null, null]]) {
    let saved;
    const render = createForm('../src/components/RecipeManager/AddRecipeModal.tsx', {
      isOpen: true, onClose() {}, onSubmit: async recipe => { saved = recipe; return true; },
      initialData: { id: 'bread', title: '麵包', baseServings: 1, ingredients: [{ id: 'flour', name: '麵粉', amount: 1, unit: 'g' }], cookingTime: { value, unit: '度', minutes } },
    });
    await render().props.onSubmit({ preventDefault() {} });
    assert.equal(JSON.stringify(saved.cookingTime), JSON.stringify(value === null && minutes === null ? null : { value, unit: '度', minutes }));
  }
});

import { FamilyMember, FAMILY_MEMBERS } from '@/types';

export const PHONE_CATEGORY = '手機';
export const PURCHASE_CATEGORIES = ['家具', '寢具', '家電', '3C產品', PHONE_CATEGORY, '烹飪用品', '衛浴用品'];
export const PHONE_MEMORY = ['8GB', '12GB', '16GB'] as const;
export const PHONE_STORAGE = ['256GB', '512GB', '1TB'] as const;
export const PURCHASE_PLATFORMS = ['實體門市', 'IKEA', '全聯／量販', '蝦皮', 'momo', '京東'];
export const WARRANTY_YEARS = [1, 2, 5, 10] as const;
export const MAX_QUANTITY = 999;
export const MAX_SPEC_LENGTH = 120;
// 到期前一個月開始提醒，還來得及預約檢修
const WARRANTY_EXPIRING_DAYS = 30;

export interface PurchaseItem {
  id: string;
  name: string;
  category: string;
  beneficiary: FamilyMember;
  purchaser: FamilyMember;
  date: string;
  platform: string;
  /** 整筆總額，不是單價 */
  price: number | null;
  priceCny: number | null;
  note: string;
  memory: string | null;
  storage: string | null;
  /** 各種物品通用的規格，例如尺寸、顏色 */
  spec: string;
  quantity: number;
  /** yyyy-MM-dd；null 代表沒有記錄保固 */
  warrantyUntil: string | null;
}
export type PurchaseInput = Omit<PurchaseItem, 'id'>;
export type WarrantyStatus = 'active' | 'expiring' | 'expired';

function isDateString(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  // 轉回字串比對，擋掉 2026-02-30 這種會被自動進位的日期
  const parsed = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function isQuantity(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= MAX_QUANTITY;
}

export function isPurchaseInput(data: PurchaseInput): boolean {
  const validAmount = (value: number | null) => value === null || (typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= Number.MAX_SAFE_INTEGER);
  const validSpec = (value: string | null) => value === null || (typeof value === 'string' && Boolean(value.trim()) && value.length <= 30);
  return Boolean(data.name.trim() && data.category.trim())
    && isDateString(data.date)
    && FAMILY_MEMBERS.includes(data.beneficiary) && FAMILY_MEMBERS.includes(data.purchaser)
    && validAmount(data.price) && validAmount(data.priceCny)
    && (data.price !== null || data.priceCny !== null)
    && data.spec.length <= MAX_SPEC_LENGTH && isQuantity(data.quantity)
    // yyyy-MM-dd 的字串順序就是日期順序，可以直接比較
    && (data.warrantyUntil === null || (isDateString(data.warrantyUntil) && data.warrantyUntil >= data.date))
    && (data.category !== PHONE_CATEGORY || (validSpec(data.memory) && validSpec(data.storage)));
}

export function deserializePurchase(id: string, data: Record<string, unknown>): PurchaseItem {
  const member = (value: unknown): FamilyMember => FAMILY_MEMBERS.find(item => item === value) ?? '共同';
  const string = (value: unknown): string => typeof value === 'string' ? value : '';
  return {
    id, name: string(data.name), category: string(data.category), date: string(data.date),
    beneficiary: member(data.beneficiary), purchaser: member(data.purchaser),
    platform: string(data.platform), note: string(data.note),
    price: typeof data.price === 'number' && Number.isFinite(data.price) && data.price >= 0 ? data.price : null,
    priceCny: typeof data.priceCny === 'number' && Number.isFinite(data.priceCny) && data.priceCny >= 0 ? data.priceCny : null,
    memory: typeof data.memory === 'string' && data.memory.trim() ? data.memory.trim() : null,
    storage: typeof data.storage === 'string' && data.storage.trim() ? data.storage.trim() : null,
    // 舊紀錄沒有以下欄位，讀取時補預設值就好，不必搬移雲端資料
    spec: string(data.spec),
    quantity: isQuantity(data.quantity) ? data.quantity : 1,
    warrantyUntil: typeof data.warrantyUntil === 'string' && isDateString(data.warrantyUntil) ? data.warrantyUntil : null,
  };
}

/** 到期日當天仍算在保固內；沒有記錄保固時回傳 null */
export function getWarrantyStatus(warrantyUntil: string | null, today: string): WarrantyStatus | null {
  if (!warrantyUntil) return null;
  if (warrantyUntil < today) return 'expired';
  const remainingDays = (Date.parse(warrantyUntil) - Date.parse(today)) / 86_400_000;
  return remainingDays <= WARRANTY_EXPIRING_DAYS ? 'expiring' : 'active';
}

export function formatPurchasePrice(price: number, currency: 'TWD' | 'CNY' = 'TWD'): string {
  const amount = new Intl.NumberFormat('zh-TW', { minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(price);
  return `${currency === 'CNY' ? '人民幣 ¥' : 'NT$'}${amount}`;
}

export function sumPurchasePrices(items: PurchaseItem[]) {
  return items.reduce((total, item) => ({ twd: total.twd + (item.price ?? 0), cny: total.cny + (item.priceCny ?? 0) }), { twd: 0, cny: 0 });
}

export function countPurchases(items: PurchaseItem[], field: 'category' | 'beneficiary') {
  const counts = new Map<string, number>();
  items.forEach(item => counts.set(item[field], (counts.get(item[field]) ?? 0) + 1));
  return [...counts].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
}

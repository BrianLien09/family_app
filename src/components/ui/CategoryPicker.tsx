'use client';

import type { ReactNode } from 'react';
import clsx from 'clsx';
import {
  Cake, CalendarClock, Car, Coins, Droplets, Gamepad2, Gift, GraduationCap, House, Plane, Receipt, Scissors, ShieldCheck,
  ShoppingBag, Smartphone, Smile, Stethoscope, Tag, TrendingUp, UtensilsCrossed, Wallet, type LucideIcon,
} from 'lucide-react';
import { CategoryColorMap, getCategoryColorStyles } from '@/lib/categoryColors';

interface CategoryPickerProps {
  /** 群組名稱，供螢幕閱讀器辨識 */
  ariaLabel: string;
  categories: readonly string[];
  value: string;
  onChange: (category: string) => void;
  categoryColors: CategoryColorMap;
  /** 放在最後的額外操作（例如「自訂類別」），和分類排在同一個格線 */
  trailing?: ReactNode;
  /** 自訂分類多的時候桌面改三欄，左欄才不會長到要捲動 */
  isDense?: boolean;
  className?: string;
}

// 分類是使用者自訂的字串，無法逐一指定圖示；改用關鍵字比對，新分類只要名稱貼近就能自動拿到合適圖示
const ICON_RULES: readonly { keywords: readonly string[]; icon: LucideIcon }[] = [
  { keywords: ['排班', '上班', '班表'], icon: CalendarClock },
  { keywords: ['值班'], icon: ShieldCheck },
  { keywords: ['髮', '美容'], icon: Scissors },
  { keywords: ['牙'], icon: Smile },
  { keywords: ['醫', '診', '看病', '檢查'], icon: Stethoscope },
  { keywords: ['餐', '吃', '飯', '聚'], icon: UtensilsCrossed },
  // 要排在「費」前面，水電費才不會被當成一般帳單
  { keywords: ['水電'], icon: Droplets },
  { keywords: ['繳', '費', '帳', '款'], icon: Receipt },
  { keywords: ['生日', '紀念'], icon: Cake },
  { keywords: ['學', '課', '考', '教育'], icon: GraduationCap },
  { keywords: ['旅', '玩', '出國'], icon: Plane },
  { keywords: ['買', '購'], icon: ShoppingBag },
  { keywords: ['車', '接送', '交通'], icon: Car },
  { keywords: ['娛樂'], icon: Gamepad2 },
  { keywords: ['房租'], icon: House },
  { keywords: ['通訊'], icon: Smartphone },
  { keywords: ['薪'], icon: Wallet },
  { keywords: ['獎金'], icon: Gift },
  { keywords: ['投資'], icon: TrendingUp },
  { keywords: ['回饋'], icon: Coins },
];

export function getCategoryIcon(category: string): LucideIcon {
  return ICON_RULES.find(rule => rule.keywords.some(keyword => category.includes(keyword)))?.icon ?? Tag;
}

/** 分類方塊的外框；「自訂」也用同一組，排在一起才會一樣高 */
export const CATEGORY_TILE_CLASS = 'flex min-h-[3.75rem] min-w-0 flex-col items-center justify-center gap-1 rounded-xl border-2 px-1 py-1.5 text-xs leading-4 transition-colors duration-fast ease-out-expo';

/**
 * 分類選擇器：每個分類以圖示＋專屬色呈現，行程與帳目共用。
 * 為什麼行程要傳入月曆的分類色：使用者在這裡選的顏色，就是存檔後在首頁月曆看到的顏色，
 * 選擇時就能建立「顏色＝分類」的對應，比全部都是同色按鈕更容易一眼找到。
 */
export default function CategoryPicker({ ariaLabel, categories, value, onChange, categoryColors, trailing, isDense = false, className }: CategoryPickerProps) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={clsx('grid grid-cols-4 gap-2', isDense ? 'md:grid-cols-3 md:gap-1.5' : 'md:grid-cols-2', className)}
    >
      {categories.map(category => {
        const isSelected = category === value;
        const styles = getCategoryColorStyles(category, categoryColors);
        const accent = styles.dot.backgroundColor;
        const Icon = getCategoryIcon(category);

        return (
          <button
            key={category}
            type="button"
            onClick={() => onChange(category)}
            aria-pressed={isSelected}
            aria-label={`分類: ${category}`}
            className={clsx(
              CATEGORY_TILE_CLASS,
              isSelected ? 'font-bold' : 'border-transparent bg-[#dcd0c2]/30 font-semibold text-[#3d3a36] hover:bg-[#dcd0c2]/55',
            )}
            // 選取時改用分類本身的色票；拆成非縮寫屬性，避免 React 動態更新 style 時發生衝突
            style={isSelected ? { backgroundColor: styles.badge.backgroundColor, borderColor: accent, color: styles.badge.color } : undefined}
          >
            <span
              aria-hidden="true"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#f0ece1]"
              style={{ backgroundColor: accent }}
            >
              <Icon size={14} />
            </span>
            <span className="line-clamp-2 w-full break-words text-center">{category}</span>
          </button>
        );
      })}
      {trailing}
    </div>
  );
}

import { createElement } from 'react';
import { Armchair, Bath, BedDouble, CookingPot, Laptop, Plug, ShoppingBag, Smartphone, type LucideIcon } from 'lucide-react';
import { PHONE_CATEGORY } from '@/lib/purchases';

// 表單與清單共用同一組圖示，選的時候和之後看到的才會一致
const CATEGORY_ICONS = new Map<string, LucideIcon>([
  ['家具', Armchair],
  ['寢具', BedDouble],
  ['家電', Plug],
  ['3C產品', Laptop],
  [PHONE_CATEGORY, Smartphone],
  ['烹飪用品', CookingPot],
  ['衛浴用品', Bath],
]);

interface PurchaseCategoryIconProps {
  category: string;
  size: number;
}

export default function PurchaseCategoryIcon({ category, size }: PurchaseCategoryIconProps) {
  return createElement(CATEGORY_ICONS.get(category) ?? ShoppingBag, { size, 'aria-hidden': true });
}

import { Bug, Sparkles, Wand2, type LucideIcon } from 'lucide-react';
import type { ItemType } from '@/lib/changelog';

interface ItemTypeMeta {
  label: string;
  /** 圖例與篩選用的短名 */
  shortLabel: string;
  /** 卡片裡分類標籤的配色 */
  tag: string;
  /** 圖表色；三色彼此與卡片底色的對比、色盲可辨度都驗證過，換色要重跑 dataviz 的 validate_palette.js */
  color: string;
  icon: LucideIcon;
}

/** 三種分類：新增用赭黃、改善用藍、修正用磚紅，掃一眼就分得出性質 */
export const ITEM_TYPE_META: Record<ItemType, ItemTypeMeta> = {
  added: {
    label: '新增功能',
    shortLabel: '新增',
    tag: 'bg-[#b07a1e]/10 text-[#7d5210] ring-[#b07a1e]/30',
    color: '#b07a1e',
    icon: Sparkles,
  },
  improved: {
    label: '改善體驗',
    shortLabel: '改善',
    tag: 'bg-[#5f7186]/10 text-[#47576b] ring-[#5f7186]/30',
    color: '#2f69a6',
    icon: Wand2,
  },
  fixed: {
    label: '問題修正',
    shortLabel: '修正',
    tag: 'bg-[#9b4436]/10 text-[#9b4436] ring-[#9b4436]/25',
    color: '#9b4436',
    icon: Bug,
  },
};

import type { ComponentType } from 'react';
import {
  CalendarTabIcon,
  ChefHatTabIcon,
  MoonTabIcon,
  ShoppingBagTabIcon,
  WalletTabIcon,
  type TabIconProps,
} from '@/components/TabIcons';

export interface NavItem {
  name: string;
  /** 手機分頁列一格只有約 54～70px，另外準備短名稱避免換行 */
  shortName: string;
  href: string;
  icon: ComponentType<TabIconProps>;
}

/** 站內頁面：桌面導覽列與手機分頁列共用，新增頁面只要改這裡 */
export const NAV_ITEMS: NavItem[] = [
  { name: '總覽', shortName: '總覽', href: '/', icon: CalendarTabIcon },
  { name: '食譜神器', shortName: '食譜', href: '/recipes', icon: ChefHatTabIcon },
  { name: '家庭帳本', shortName: '帳本', href: '/expenses', icon: WalletTabIcon },
  { name: '家庭購買紀錄', shortName: '購買紀錄', href: '/purchases', icon: ShoppingBagTabIcon },
];

/** 站外工具：會另開視窗，所以不放進分頁切換的行列 */
export const EXTERNAL_NAV_ITEM: NavItem = {
  name: '冥夜小助手',
  shortName: '小助手',
  href: 'https://brianlien09.github.io/schedule_app/',
  icon: MoonTabIcon,
};

/** 開發日誌：導覽列右側的圖示入口，不在分頁切換的行列 */
export const CHANGELOG_LINK = { name: '開發日誌', href: '/changelog' } as const;

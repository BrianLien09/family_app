'use client';

import type { ReactNode } from 'react';
import { m } from 'motion/react';
import {
  TAB_BAG_HANDLE,
  TAB_BAG_SWING,
  TAB_CALENDAR_DOT,
  TAB_CALENDAR_PAGE,
  TAB_CALENDAR_RING,
  TAB_HAT_BAND,
  TAB_HAT_TOSS,
  TAB_MOON_ROCK,
  TAB_MOON_STAR,
  TAB_WALLET_BODY,
  TAB_WALLET_COIN,
} from '@/lib/motion';

/** idle 為靜止；play 播放一次專屬動畫，結束時的樣子與 idle 相同 */
export type TabIconState = 'idle' | 'play';

export interface TabIconProps {
  state?: TabIconState;
  onPlayed?: () => void;
}

interface IconFrameProps extends TabIconProps {
  children: ReactNode;
}

// 日期圓點依閱讀順序排列，動畫才會一天一天亮起來
const CALENDAR_DOTS = ['M8 14h.01', 'M12 14h.01', 'M16 14h.01', 'M8 18h.01', 'M12 18h.01', 'M16 18h.01'];

/**
 * 共用外框。線條取自 lucide 的同名圖示，拆開是為了讓各部位能分別動起來。
 * initial={false}：首次載入時直接顯示靜止畫面，不會自己播一次。
 */
function IconFrame({ state = 'idle', onPlayed, children }: IconFrameProps) {
  return (
    <m.svg
      width={22}
      height={22}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="overflow-visible"
      initial={false}
      animate={state}
      onAnimationComplete={(definition) => {
        if (definition === 'play') onPlayed?.();
      }}
    >
      {children}
    </m.svg>
  );
}

/** 總覽：掛環彈起、日曆翻頁，日期依序亮起 */
export function CalendarTabIcon(props: TabIconProps) {
  return (
    <IconFrame {...props}>
      <m.g variants={TAB_CALENDAR_PAGE} style={{ originY: 0 }}>
        <rect width="18" height="18" x="3" y="4" rx="2" />
        <path d="M3 10h18" />
      </m.g>
      <m.path d="M8 2v4" variants={TAB_CALENDAR_RING} custom={0} />
      <m.path d="M16 2v4" variants={TAB_CALENDAR_RING} custom={1} />
      {CALENDAR_DOTS.map((d, index) => (
        <m.path key={d} d={d} variants={TAB_CALENDAR_DOT} custom={index} />
      ))}
    </IconFrame>
  );
}

/** 食譜：廚師帽往上拋、歪一下再戴好，帽圍跟著收緊 */
export function ChefHatTabIcon(props: TabIconProps) {
  return (
    <IconFrame {...props}>
      <m.g variants={TAB_HAT_TOSS} style={{ originY: 1 }}>
        <path d="M17 21a1 1 0 0 0 1-1v-5.35c0-.457.316-.844.727-1.041a4 4 0 0 0-2.134-7.589 5 5 0 0 0-9.186 0 4 4 0 0 0-2.134 7.588c.411.198.727.585.727 1.041V20a1 1 0 0 0 1 1Z" />
        <m.path d="M6 17h12" variants={TAB_HAT_BAND} />
      </m.g>
    </IconFrame>
  );
}

/** 帳本：硬幣投進錢包，錢包被壓一下再彈回來 */
export function WalletTabIcon(props: TabIconProps) {
  return (
    <IconFrame {...props}>
      {/* 內層 svg 只顯示錢包上緣以上的範圍，硬幣落下後看起來就是掉進錢包裡 */}
      <svg x="0" y="-10" width="24" height="12" overflow="hidden">
        <m.circle cx="11" cy="4" r="2.6" fill="currentColor" stroke="none" variants={TAB_WALLET_COIN} />
      </svg>
      <m.g variants={TAB_WALLET_BODY} style={{ originY: 1 }}>
        <path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1" />
        <path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4" />
      </m.g>
    </IconFrame>
  );
}

/** 購買紀錄：像提在手上一樣以上緣為軸左右晃，提把重新畫出來 */
export function ShoppingBagTabIcon(props: TabIconProps) {
  return (
    <IconFrame {...props}>
      <m.g variants={TAB_BAG_SWING} style={{ originY: 0 }}>
        <path d="M3.103 6.034h17.794" />
        <path d="M3.4 5.467a2 2 0 0 0-.4 1.2V20a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6.667a2 2 0 0 0-.4-1.2l-2-2.667A2 2 0 0 0 17 2H7a2 2 0 0 0-1.6.8z" />
        <m.path d="M16 10a4 4 0 0 1-8 0" variants={TAB_BAG_HANDLE} />
      </m.g>
    </IconFrame>
  );
}

/** 冥夜小助手：月亮搖一搖，缺口旁的星星閃爍 */
export function MoonTabIcon(props: TabIconProps) {
  return (
    <IconFrame {...props}>
      <m.path
        d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401"
        variants={TAB_MOON_ROCK}
      />
      <m.path d="M18.5 2v5M16 4.5h5" strokeWidth={1.8} variants={TAB_MOON_STAR} custom={0} />
      <m.path d="M15.5 8.5h.01" strokeWidth={2.6} variants={TAB_MOON_STAR} custom={1} />
    </IconFrame>
  );
}

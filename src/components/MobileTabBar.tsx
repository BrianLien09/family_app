'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import {
  animate,
  m,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type MotionValue,
} from 'motion/react';
import { LIQUID_BOUNCE, LIQUID_BOUNCE_SCALE, LIQUID_GLASS, LIQUID_LEAD, LIQUID_TRAIL } from '@/lib/motion';
import type { TabIconState } from '@/components/TabIcons';
import { EXTERNAL_NAV_ITEM, NAV_ITEMS, type NavItem } from '@/lib/navItems';

const TRACK_HEIGHT = 56;
const GLOW_WIDTH = 180;
// 鏡片拉長時壓扁、收縮時鼓起；上限避免跨三格時扁成一條線，下限避免超出玻璃列的內邊距
const MAX_SQUASH = 6;
const MAX_BULGE = -3;

interface LensPosition {
  index: number;
  itemWidth: number;
}

interface TabFaceProps {
  item: NavItem;
  iconState?: TabIconState;
}

/** 以 SVG path 描述膠囊外形，讓底板、上色範圍與灰色圖示的挖空共用同一個形狀 */
function pillPath(left: number, right: number, inset: number) {
  const height = TRACK_HEIGHT - inset * 2;
  const radius = Math.max(0, Math.min(height, right - left) / 2);
  const bottom = inset + height;

  return [
    `M${left + radius} ${inset}`,
    `H${right - radius}`,
    `A${radius} ${radius} 0 0 1 ${right} ${inset + radius}`,
    `V${bottom - radius}`,
    `A${radius} ${radius} 0 0 1 ${right - radius} ${bottom}`,
    `H${left + radius}`,
    `A${radius} ${radius} 0 0 1 ${left} ${bottom - radius}`,
    `V${inset + radius}`,
    `A${radius} ${radius} 0 0 1 ${left + radius} ${inset}Z`,
  ].join(' ');
}

/** 分頁的圖示與文字；灰色底層與上色層各畫一份 */
function TabFace({ item, iconState }: TabFaceProps) {
  const Icon = item.icon;

  return (
    <span className="flex min-w-0 flex-1 flex-col items-center justify-center gap-1">
      <Icon state={iconState} />
      <span className="whitespace-nowrap text-[11px] font-bold leading-none">{item.shortName}</span>
    </span>
  );
}

/**
 * 手機版底部分頁列（液態玻璃）。
 * 切換時底板會化成透明鏡片滑到新分頁，只有鏡片蓋住的地方才上色。
 */
export default function MobileTabBar() {
  const pathname = usePathname();
  const shouldReduceMotion = useReducedMotion();
  const trackRef = useRef<HTMLDivElement>(null);
  const previousRef = useRef<LensPosition | null>(null);
  const [itemWidth, setItemWidth] = useState(0);
  const [isMoonPlaying, setIsMoonPlaying] = useState(false);

  // 點下去就先移動鏡片，不等新頁面載入完；路由真的改變後再交還給 pathname 決定
  const [pendingHref, setPendingHref] = useState<string | null>(null);
  const [lastPathname, setLastPathname] = useState(pathname);
  if (lastPathname !== pathname) {
    setLastPathname(pathname);
    setPendingHref(null);
  }

  const activeIndex = NAV_ITEMS.findIndex((item) => item.href === (pendingHref ?? pathname));
  const hasLens = activeIndex >= 0 && itemWidth > 0;

  // 鏡片狀態：左右邊緣各自移動，glass 為 0 是實心底板、1 是透明玻璃
  const left = useMotionValue(0);
  const right = useMotionValue(0);
  const glass = useMotionValue(0);

  // 分頁列與站外按鈕是兩塊玻璃，點哪一塊就只有那一塊回彈
  const barScale = useMotionValue(1);
  const externalScale = useMotionValue(1);

  // 由邊緣位置推算外形：越寬就越扁，像同一滴水在變形
  const lensPath = useTransform(() => {
    const l = left.get();
    const r = Math.max(l, right.get());
    const stretch = itemWidth > 0 ? (r - l) / itemWidth - 1 : 0;
    const inset = Math.max(MAX_BULGE, Math.min(MAX_SQUASH, stretch * 14));
    return pillPath(l, r, inset);
  });
  const colorClip = useMotionTemplate`path("${lensPath}")`;
  const trackWidth = itemWidth * NAV_ITEMS.length;
  // evenodd 會把兩個形狀重疊處挖空，鏡片放大圖示時底下才不會露出灰色殘影
  const baseClip = useMotionTemplate`path(evenodd, "M-8 -8H${trackWidth + 8}V${TRACK_HEIGHT + 8}H-8Z ${lensPath}")`;

  // 鏡片內容以鏡片中心微微放大，模擬玻璃折射
  const center = useTransform(() => (left.get() + right.get()) / 2);
  const lensOrigin = useMotionTemplate`${center}px 50%`;
  const lensScale = useTransform(glass, [0, 1], [1, 1.12]);
  const solidOpacity = useTransform(glass, [0, 1], [1, 0]);
  const glowX = useTransform(center, (value) => value - GLOW_WIDTH / 2);

  // 量測每格寬度；轉向或切到桌面寬度（display: none）時會跟著更新
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const observer = new ResizeObserver(([entry]) => {
      setItemWidth(entry.contentRect.width / NAV_ITEMS.length);
    });
    observer.observe(track);
    return () => observer.disconnect();
  }, []);

  // 切換分頁才播放動畫；首次載入、尺寸改變或減少動態效果時直接就定位
  useEffect(() => {
    if (activeIndex < 0 || itemWidth === 0) {
      previousRef.current = null;
      return;
    }

    const previous = previousRef.current;
    previousRef.current = { index: activeIndex, itemWidth };
    const targetLeft = activeIndex * itemWidth;
    const targetRight = targetLeft + itemWidth;

    const shouldAnimate =
      previous !== null &&
      previous.itemWidth === itemWidth &&
      previous.index !== activeIndex &&
      !shouldReduceMotion;

    if (!shouldAnimate) {
      left.jump(targetLeft);
      right.jump(targetRight);
      glass.jump(0);
      return;
    }

    const isMovingRight = activeIndex > previous.index;
    const controls = [
      animate(left, targetLeft, isMovingRight ? LIQUID_TRAIL : LIQUID_LEAD),
      animate(right, targetRight, isMovingRight ? LIQUID_LEAD : LIQUID_TRAIL),
      animate(glass, [glass.get(), 1, 1, 0], LIQUID_GLASS),
    ];
    return () => controls.forEach((control) => control.stop());
  }, [activeIndex, itemWidth, shouldReduceMotion, left, right, glass]);

  // 從目前的大小接著彈，連續快點才不會每次都跳回原尺寸
  const playBounce = (scale: MotionValue<number>) => {
    if (shouldReduceMotion) return;
    animate(scale, [scale.get(), ...LIQUID_BOUNCE_SCALE], LIQUID_BOUNCE);
  };

  const handleExternalPress = () => {
    setIsMoonPlaying(true);
    playBounce(externalScale);
  };

  const ExternalIcon = EXTERNAL_NAV_ITEM.icon;

  return (
    <nav
      id="mobile-tab-bar" // 沉浸模式（Modal 開啟）會用這個 ID 隱藏分頁列
      aria-label="主要分頁"
      className="pointer-events-none fixed inset-x-0 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-[40] mx-auto flex max-w-md items-center gap-2 px-4 md:hidden"
    >
      <m.div
        className="liquid-glass pointer-events-auto relative min-w-0 flex-1 overflow-hidden rounded-full p-1"
        style={{ scale: barScale }}
      >
        <div ref={trackRef} className="relative" style={{ height: TRACK_HEIGHT }}>
          {/* 純視覺層：真正可點的連結疊在最上面，避免 clip-path 影響點擊範圍 */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            {/* 鏡片經過時照亮附近的玻璃 */}
            <m.div
              className="liquid-glow absolute -inset-y-1 left-0"
              style={{ width: GLOW_WIDTH, x: glowX, opacity: glass }}
            />

            {hasLens && (
              <svg className="absolute inset-0 h-full w-full overflow-visible">
                <m.path d={lensPath} fill="#d3c4b3" fillOpacity={0.75} style={{ opacity: solidOpacity }} />
              </svg>
            )}

            {/* 未選取的灰色圖示 */}
            <m.div
              className="absolute inset-0 flex text-[#3d3a36]"
              style={{ clipPath: hasLens ? baseClip : 'none' }}
            >
              {NAV_ITEMS.map((item) => (
                <TabFace key={item.href} item={item} />
              ))}
            </m.div>

            {/* 上色圖示，只從鏡片範圍露出來 */}
            {hasLens && (
              <m.div className="absolute inset-0" style={{ clipPath: colorClip }}>
                <m.div
                  className="flex h-full text-[#87452f]"
                  style={{ scale: lensScale, transformOrigin: lensOrigin }}
                >
                  {NAV_ITEMS.map((item, index) => (
                    <TabFace
                      key={item.href}
                      item={item}
                      iconState={index === activeIndex && !shouldReduceMotion ? 'play' : 'idle'}
                    />
                  ))}
                </m.div>
              </m.div>
            )}

            {/* 鏡片的反光與折射邊緣 */}
            {hasLens && (
              <svg className="absolute inset-0 h-full w-full overflow-visible">
                <defs>
                  <linearGradient id="liquid-sheen" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#ffffff" stopOpacity="0.5" />
                    <stop offset="0.45" stopColor="#ffffff" stopOpacity="0.06" />
                    <stop offset="1" stopColor="#ffffff" stopOpacity="0.22" />
                  </linearGradient>
                  <linearGradient id="liquid-rim" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor="#ffffff" />
                    <stop offset="0.4" stopColor="#d9a08e" />
                    <stop offset="0.65" stopColor="#8fa3b8" />
                    <stop offset="1" stopColor="#ffffff" />
                  </linearGradient>
                </defs>
                <m.g style={{ opacity: glass }}>
                  <m.path d={lensPath} fill="url(#liquid-sheen)" stroke="url(#liquid-rim)" strokeWidth={1.5} />
                </m.g>
              </svg>
            )}
          </div>

          <div className="absolute inset-0 flex">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={pathname === item.href ? 'page' : undefined}
                onClick={() => playBounce(barScale)}
                onNavigate={() => setPendingHref(item.href)}
                className="min-w-0 flex-1 rounded-full [-webkit-tap-highlight-color:transparent]"
              >
                <span className="sr-only">{item.name}</span>
              </Link>
            ))}
          </div>
        </div>
      </m.div>

      {/* 站外工具獨立成一顆玻璃按鈕，和會切換頁面的分頁區隔開 */}
      <m.a
        href={EXTERNAL_NAV_ITEM.href}
        target="_blank"
        rel="noopener noreferrer"
        // 點下去就會離開頁面，按住的瞬間先播，才來得及看到
        onPointerDown={handleExternalPress}
        style={{ scale: externalScale }}
        aria-label={`${EXTERNAL_NAV_ITEM.name}（另開視窗）`}
        className="liquid-glass pointer-events-auto flex h-16 w-16 shrink-0 flex-col items-center justify-center gap-1 rounded-full text-[#3d3a36] transition-colors duration-fast active:text-[#87452f]"
      >
        <ExternalIcon
          state={isMoonPlaying && !shouldReduceMotion ? 'play' : 'idle'}
          onPlayed={() => setIsMoonPlaying(false)}
        />
        <span className="whitespace-nowrap text-[11px] font-bold leading-none">{EXTERNAL_NAV_ITEM.shortName}</span>
      </m.a>
    </nav>
  );
}

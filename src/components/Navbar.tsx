'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import clsx from 'clsx';
import { useEffect, useState } from 'react';
import { ExternalLink, ScrollText } from 'lucide-react';
import { m } from 'motion/react';
import Login from '@/components/Login';
import { DURATION, EASE_OUT, SPRING_SOFT } from '@/lib/motion';
import { CHANGELOG_LINK, EXTERNAL_NAV_ITEM, NAV_ITEMS } from '@/lib/navItems';
import siteIcon from '../../public/icon-192x192.png';
import { Caveat } from 'next/font/google';

// 品牌名稱改用手寫草寫體，呼應織物手作質感；僅載入 700 字重以減少字型體積
const brandFont = Caveat({ subsets: ['latin'], weight: ['700'] });

/** 開發日誌不是日常會用的頁面，只放一個圖示，不佔導覽列與分頁列的位置 */
function ChangelogLink({ isActive }: { isActive: boolean }) {
  return (
    <Link
      href={CHANGELOG_LINK.href}
      aria-label={CHANGELOG_LINK.name}
      title={CHANGELOG_LINK.name}
      aria-current={isActive ? 'page' : undefined}
      className={clsx(
        'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-colors duration-fast',
        isActive ? 'bg-[#b87e6b] text-[#f0ece1]' : 'text-[#3d3a36] hover:bg-[#dcd0c2]/30 hover:text-[#b87e6b]',
      )}
    >
      <ScrollText size={20} aria-hidden="true" />
    </Link>
  );
}

export default function Navbar() {
  const pathname = usePathname();
  const [isVisible, setIsVisible] = useState(true);
  // 首頁顯示品牌字，其他頁在手機改顯示頁名，頁面內就不必再放一次大標題
  const pageTitle = pathname === '/' ? undefined : [...NAV_ITEMS, CHANGELOG_LINK].find((item) => item.href === pathname)?.name;
  const isChangelog = pathname === CHANGELOG_LINK.href;

  // 滾動偵測，加上 rAF 節流
  // 為何用 rAF：手機快速滾動時 scroll 事件可能 1 秒上百次，逐次 setState 會造成不必要的 re-render；
  // rAF 與螢幕更新對齊，每幀最多處理一次
  useEffect(() => {
    let lastScrollY = window.scrollY;
    let ticking = false;

    const controlNavbar = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const currentScrollY = window.scrollY;
        // 往下滑超過 100px 就隱藏，往上滑就顯示
        setIsVisible(!(currentScrollY > lastScrollY && currentScrollY > 100));
        lastScrollY = currentScrollY;
        ticking = false;
      });
    };

    window.addEventListener('scroll', controlNavbar, { passive: true });
    return () => window.removeEventListener('scroll', controlNavbar);
  }, []);

  return (
    <m.nav
      id="navbar" // 沉浸模式（Modal 開啟）會用這個 ID 隱藏導覽列
      // 隱藏時只做 transform 位移，不觸發重新排版
      animate={{ y: isVisible ? 0 : '-100%' }}
      transition={{ duration: DURATION.slow, ease: EASE_OUT }}
      className="fixed top-0 left-0 z-[40] w-full border-b border-dashed border-[#dcd0c2] bg-[#e6e2d8]/95 pt-[var(--safe-top)] backdrop-blur-md"
    >
      <div className="mx-auto flex h-[var(--app-bar-height)] w-full max-w-[80rem] items-center justify-between px-4 sm:px-8 lg:px-12">
        {/* Logo Section */}
        <Link href="/" className="flex min-h-11 shrink-0 items-center gap-2.5 md:gap-3">
          {/* 使用與 PWA／favicon 相同的網站圖標，維持品牌一致 */}
          <Image
            src={siteIcon}
            alt="Family Hub 圖標"
            width={36}
            height={36}
            priority
            className="h-8 w-8 shrink-0 rounded-xl md:h-9 md:w-9"
          />
          <span
            className={clsx(
              brandFont.className,
              // 直式平板的選單會佔滿整列，品牌字放不下，只留圖標
              'whitespace-nowrap text-[1.7rem] md:max-lg:hidden font-bold leading-none text-[#3d3a36] md:text-3xl',
              pageTitle && 'max-md:hidden',
            )}
          >
            Family Hub
          </span>
          {/* 頁面本身已有 h1，這裡只給視覺使用，避免重複朗讀 */}
          {pageTitle && (
            <span aria-hidden="true" className="text-lg font-bold text-[#3d3a36] md:hidden">{pageTitle}</span>
          )}
        </Link>

        {/* Desktop Nav + Login */}
        <div className="flex items-center gap-4 md:max-lg:gap-2">
          <div className="hidden items-center gap-1 md:flex">
            {NAV_ITEMS.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? 'page' : undefined}
                  className={clsx(
                    'relative whitespace-nowrap rounded-lg px-4 py-2 text-sm max-xl:px-2.5 font-bold transition-colors duration-fast',
                    isActive ? 'text-[#f0ece1]' : 'text-[#3d3a36] hover:bg-[#dcd0c2]/30 hover:text-[#b87e6b]',
                  )}
                >
                  {/* 共用 layoutId：切換頁面時底板會滑到新的項目，而不是各自閃現 */}
                  {isActive && (
                    <m.span
                      layoutId="nav-active-pill"
                      transition={SPRING_SOFT}
                      className="absolute inset-0 rounded-lg bg-[#b87e6b] shadow-[0_4px_12px_rgba(184,126,107,0.2)]"
                    />
                  )}
                  <span className="relative">{item.name}</span>
                </Link>
              );
            })}
            <a
              href={EXTERNAL_NAV_ITEM.href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-4 py-2 text-sm max-xl:px-2.5 font-bold text-[#3d3a36] transition-colors duration-fast hover:bg-[#dcd0c2]/30 hover:text-[#b87e6b]"
            >
              {EXTERNAL_NAV_ITEM.name}
              <ExternalLink size={16} className="shrink-0" aria-hidden="true" />
            </a>
          </div>

          <div className="hidden shrink-0 items-center gap-2 md:flex">
            <ChangelogLink isActive={isChangelog} />
            <Login />
          </div>
        </div>

        {/* 手機的頁面切換交給底部分頁列（MobileTabBar），這裡只留開發日誌與登入 */}
        <div className="flex shrink-0 items-center gap-1 md:hidden">
          <ChangelogLink isActive={isChangelog} />
          <Login />
        </div>
      </div>
    </m.nav>
  );
}

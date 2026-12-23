'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import clsx from 'clsx';
import { useEffect, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { m } from 'motion/react';
import Login from '@/components/Login';
import { DURATION, EASE_OUT, SPRING_SOFT } from '@/lib/motion';
import { EXTERNAL_NAV_ITEM, NAV_ITEMS } from '@/lib/navItems';
import siteIcon from '../../public/icon-192x192.png';
import { Caveat } from 'next/font/google';

// 品牌名稱改用手寫草寫體，呼應織物手作質感；僅載入 700 字重以減少字型體積
const brandFont = Caveat({ subsets: ['latin'], weight: ['700'] });

export default function Navbar() {
  const pathname = usePathname();
  const [isVisible, setIsVisible] = useState(true);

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
      className="fixed top-0 left-0 z-[40] w-full border-b border-dashed border-[#dcd0c2] bg-[#e6e2d8]/95 backdrop-blur-md"
    >
      <div className="mx-auto flex h-[70px] w-full max-w-[80rem] items-center justify-between px-4 sm:px-8 lg:px-12">
        {/* Logo Section */}
        <Link href="/" className="flex items-center gap-3">
          {/* 使用與 PWA／favicon 相同的網站圖標，維持品牌一致 */}
          <Image
            src={siteIcon}
            alt="Family Hub 圖標"
            width={36}
            height={36}
            priority
            className="h-9 w-9 shrink-0 rounded-xl"
          />
          <span className={clsx(brandFont.className, 'text-3xl font-bold leading-none text-[#3d3a36]')}>
            Family Hub
          </span>
        </Link>

        {/* Desktop Nav + Login */}
        <div className="flex items-center gap-4">
          <div className="hidden items-center gap-1 md:flex">
            {NAV_ITEMS.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? 'page' : undefined}
                  className={clsx(
                    'relative whitespace-nowrap rounded-lg px-4 py-2 text-sm font-bold transition-colors duration-fast',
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
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-4 py-2 text-sm font-bold text-[#3d3a36] transition-colors duration-fast hover:bg-[#dcd0c2]/30 hover:text-[#b87e6b]"
            >
              {EXTERNAL_NAV_ITEM.name}
              <ExternalLink size={16} className="shrink-0" aria-hidden="true" />
            </a>
          </div>

          <div className="hidden shrink-0 md:block">
            <Login />
          </div>
        </div>

        {/* 手機的頁面切換交給底部分頁列（MobileTabBar），這裡只留登入 */}
        <div className="shrink-0 md:hidden">
          <Login />
        </div>
      </div>
    </m.nav>
  );
}

'use client';

import { useRef, useState, type RefObject } from 'react';
import clsx from 'clsx';
import { CalendarDays } from 'lucide-react';
import { m, useMotionValueEvent, useScroll, type MotionValue } from 'motion/react';
import type { Release, ReleaseLevel } from '@/lib/changelog';
import { formatDateLabel } from '@/lib/date';
import { listItem } from '@/lib/motion';
import ReleaseCard from './ReleaseCard';

interface TimelineEntryProps {
  release: Release;
  index: number;
  isLatest: boolean;
  progress: MotionValue<number>;
  railRef: RefObject<HTMLSpanElement | null>;
}

interface ReleaseTimelineProps {
  releases: Release[];
  latestVersion: string | undefined;
}

/** 版本號的底色依等級區分 */
const VERSION_TONE: Record<ReleaseLevel, string> = {
  major: 'bg-[#8a4f3d] text-[#f0ece1]',
  minor: 'bg-[#b87e6b]/20 text-[#8a4f3d]',
  patch: 'bg-[#dcd0c2]/60 text-[#3d3a36]',
};

/** 前幾張在第一屏就看得到，直接顯示；否則靜態 HTML 會是透明的，要等 JS 載完才出現 */
const STATIC_ENTRIES = 2;

/** 提早一點觸發，捲得快時才不會看到空白；只播一次，往回捲不會一直閃 */
const REVEAL_VIEWPORT = { once: true, margin: '0px 0px -8% 0px' } as const;

function TimelineEntry({ release, index, isLatest, progress, railRef }: TimelineEntryProps) {
  const entryRef = useRef<HTMLLIElement>(null);
  // 第一個點就是軸線起點，一開始就亮著
  const isFirst = index === 0;
  const [isReached, setIsReached] = useState(isFirst);

  // 軸線起點和第一個圓點同高，所以填色長度可以直接跟項目的 offsetTop 比
  useMotionValueEvent(progress, 'change', (value) => {
    if (isFirst || !railRef.current || !entryRef.current) return;
    setIsReached(value * railRef.current.offsetHeight >= entryRef.current.offsetTop);
  });

  const reveal = {
    variants: listItem,
    initial: index < STATIC_ENTRIES ? false : 'hidden',
    whileInView: 'visible',
    viewport: REVEAL_VIEWPORT,
  } as const;

  return (
    <li
      ref={entryRef}
      data-reached={isReached}
      className="grid items-start gap-3 md:grid-cols-[13rem_minmax(0,1fr)] md:gap-4"
    >
      {/* 左側：圓點、版本與日期。桌面停在導覽列下方，看長卡片時也知道是哪一版 */}
      <m.div
        {...reveal}
        className="relative flex flex-wrap items-center gap-2 pl-[var(--content-left)] pt-[var(--entry-top)] md:sticky md:top-20 md:flex-col md:items-start"
      >
        <div className="flex h-[var(--version-height)] items-center">
          <span
            aria-hidden="true"
            className={clsx(
              'absolute left-0 box-border size-[var(--dot-size)] rounded-full border-[3px] transition-[border-color,background-color,box-shadow] duration-base',
              isReached ? 'border-[#b87e6b] ring-[5px] ring-[#b87e6b]/20' : 'border-[#dcd0c2]',
              isReached && release.level === 'major' ? 'bg-[#b87e6b]' : 'bg-[#f0ece1]',
            )}
          />
          <span className={clsx('rounded-xl px-3 py-1 text-lg font-bold leading-snug tabular-nums', VERSION_TONE[release.level])}>
            v{release.version}
          </span>
        </div>
        <time dateTime={release.date} className="flex items-center gap-1.5 whitespace-nowrap text-sm font-semibold tabular-nums">
          <CalendarDays size={16} className="text-[#b87e6b]" aria-hidden="true" />
          {formatDateLabel(release.date)}
        </time>
      </m.div>

      {/* 右側：更新內容。手機放不下兩欄，版本資訊會移到卡片上方 */}
      <m.div {...reveal} className="min-w-0 pl-[var(--content-left)] md:pl-0">
        <ReleaseCard release={release} isLatest={isLatest} />
      </m.div>
    </li>
  );
}

/**
 * 版本時間軸：軸線隨捲動往下填色，經過的圓點會亮起來。
 * 軸線和圓點的位置都從同一組 CSS 變數算，改尺寸時才不會對不齊。
 */
export default function ReleaseTimeline({ releases, latestVersion }: ReleaseTimelineProps) {
  const railRef = useRef<HTMLSpanElement>(null);

  // 填色的前端大約落在畫面中下方，剛好是眼睛在看的位置；
  // 結尾放寬到 80%，捲到底時最後一個圓點才亮得到。
  // 卡片展開、載入更多會改變頁面高度，要開 trackContentSize 才會馬上重新量測
  const { scrollYProgress } = useScroll({
    target: railRef,
    offset: ['start 60%', 'end 80%'],
    trackContentSize: true,
  });

  return (
    <div className="relative [--content-left:1.75rem] [--dot-size:16px] [--entry-top:0px] [--rail-width:2px] [--version-height:34px] md:[--content-left:2rem] md:[--dot-size:18px] md:[--entry-top:1.25rem]">
      {/* 從第一個圓點的中心往下畫 */}
      <span
        ref={railRef}
        aria-hidden="true"
        className="absolute bottom-0 left-[calc((var(--dot-size)-var(--rail-width))/2)] top-[calc(var(--entry-top)+var(--version-height)/2)] w-[var(--rail-width)] rounded-full bg-[#dcd0c2]"
      >
        <m.span className="block size-full origin-top rounded-full bg-[#b87e6b]" style={{ scaleY: scrollYProgress }} />
      </span>
      <ol className="grid gap-7">
        {releases.map((release, index) => (
          <TimelineEntry
            key={release.version}
            release={release}
            index={index}
            isLatest={release.version === latestVersion}
            progress={scrollYProgress}
            railRef={railRef}
          />
        ))}
      </ol>
    </div>
  );
}

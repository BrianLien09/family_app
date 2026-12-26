'use client';

import { useId, useState } from 'react';
import clsx from 'clsx';
import { ChevronRight, GitCommitHorizontal } from 'lucide-react';
import Button from '@/components/ui/Button';
import Collapsible from '@/components/ui/Collapsible';
import { ITEM_TYPES, type Release, type ReleaseItem, type ReleaseLevel } from '@/lib/changelog';
import { ITEM_TYPE_META } from './item-types';

interface ReleaseCardProps {
  release: Release;
  isLatest: boolean;
}

const LEVEL_META: Record<ReleaseLevel, { label: string; badge: string }> = {
  major: { label: '主要版本', badge: 'bg-[#8a4f3d] text-[#f0ece1]' },
  minor: { label: '小版本', badge: 'bg-[#b87e6b]/15 text-[#8a4f3d]' },
  patch: { label: '修補版本', badge: 'bg-[#dcd0c2]/50 text-[#3d3a36]' },
};

/** 合併過的版本可能有二十幾條，超過這個總數才收合，每一類先留前幾條 */
const COLLAPSE_OVER = 10;
const PREVIEW_PER_TYPE = 3;

/** 冒號太後面代表它不是「重點：說明」的寫法，加粗整串反而難讀 */
const MAX_HIGHLIGHT_LENGTH = 16;

/** 「重點：說明」把冒號前的重點加粗；沒有冒號的整句照常顯示 */
function ItemText({ text }: { text: string }) {
  const colon = text.indexOf('：');
  if (colon <= 0 || colon > MAX_HIGHLIGHT_LENGTH) return text;

  return (
    <>
      <strong className="font-bold text-[#3d3a36]">{text.slice(0, colon)}</strong>
      ：{text.slice(colon + 1)}
    </>
  );
}

function ItemList({ items }: { items: ReleaseItem[] }) {
  return (
    <ul className="flex flex-col gap-2.5">
      {items.map(item => (
        <li
          key={item.text}
          className="relative pl-4 text-[15px] leading-relaxed text-[#5f6368] before:absolute before:left-0 before:top-[0.7em] before:size-1.5 before:rounded-full before:bg-[#b87e6b]/50"
        >
          <ItemText text={item.text} />
        </li>
      ))}
    </ul>
  );
}

/** 單一版本的內容：依分類分組的條列、可展開的提交紀錄 */
export default function ReleaseCard({ release, isLatest }: ReleaseCardProps) {
  const commitsId = useId();
  const [isExpanded, setIsExpanded] = useState(false);
  const [isCommitsOpen, setIsCommitsOpen] = useState(false);

  const level = LEVEL_META[release.level];
  const groups = ITEM_TYPES
    .map(type => ({ type, items: release.items.filter(item => item.type === type) }))
    .filter(group => group.items.length > 0);
  const previewCount = release.items.length > COLLAPSE_OVER ? PREVIEW_PER_TYPE : Infinity;
  const hiddenCount = groups.reduce((sum, group) => sum + Math.max(0, group.items.length - previewCount), 0);

  return (
    <article className="glass-card flex flex-col gap-4 max-md:p-5">
      {/* 標題與版本標籤：標題太長時標籤整組換到下一行 */}
      <header className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <h2 className="text-lg font-bold leading-snug md:text-xl">{release.title}</h2>
        <div className="flex flex-wrap gap-1.5">
          <span className={clsx('whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium', level.badge)}>{level.label}</span>
          {isLatest && (
            <span className="whitespace-nowrap rounded-md bg-[#47576b] px-2 py-0.5 text-xs font-medium text-[#f0ece1]">最新版本</span>
          )}
        </div>
      </header>

      {/* 更新內容：左欄分類標籤、右欄條列；手機改為上下排 */}
      <div className="flex flex-col gap-5 border-t border-dashed border-[#dcd0c2] pt-5">
        {groups.map(({ type, items }) => {
          const { label, tag, icon: Icon } = ITEM_TYPE_META[type];
          return (
            <section key={type} aria-label={label} className="grid gap-2 md:grid-cols-[7rem_minmax(0,1fr)] md:gap-4">
              <span className={clsx('flex h-fit w-fit items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold ring-1', tag)}>
                <Icon size={14} aria-hidden="true" />
                {label}
              </span>
              <div>
                <ItemList items={items.slice(0, previewCount)} />
                <Collapsible>
                  {isExpanded && items.length > previewCount && (
                    <div className="pt-2.5"><ItemList items={items.slice(previewCount)} /></div>
                  )}
                </Collapsible>
              </div>
            </section>
          );
        })}
        {hiddenCount > 0 && (
          <Button className="self-start" aria-expanded={isExpanded} onClick={() => setIsExpanded(previous => !previous)}>
            {isExpanded ? '收合' : `展開其餘 ${hiddenCount} 項更新`}
          </Button>
        )}
      </div>

      {/* 提交紀錄：給想看細節的人，平常收起來 */}
      <div className="border-t border-dashed border-[#dcd0c2] pt-2 text-sm">
        <button
          type="button"
          aria-expanded={isCommitsOpen}
          aria-controls={commitsId}
          onClick={() => setIsCommitsOpen(previous => !previous)}
          className="flex min-h-11 items-center gap-1 font-medium text-[#47576b] transition-colors duration-fast hover:text-[#8a4f3d]"
        >
          <ChevronRight
            size={16}
            aria-hidden="true"
            className={clsx('transition-transform duration-base ease-out-expo', isCommitsOpen && 'rotate-90')}
          />
          查看此版本納入的 {release.commits.length} 筆提交
        </button>
        <div id={commitsId}>
          <Collapsible>
            {isCommitsOpen && (
              <ul className="flex flex-col gap-1.5 pt-1">
                {release.commits.map(commit => (
                  <li key={commit.hash} className="flex gap-2 text-[#5f6368]">
                    <GitCommitHorizontal size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                    <span className="shrink-0 font-mono text-xs leading-5">{commit.hash}</span>
                    <span className="min-w-0 break-words">{commit.subject}</span>
                  </li>
                ))}
              </ul>
            )}
          </Collapsible>
        </div>
      </div>
    </article>
  );
}

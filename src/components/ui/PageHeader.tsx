import type { ReactNode } from 'react';

interface PageHeaderProps {
  title: string;
  description?: string;
  /** 視覺上隱藏標題，但保留給螢幕閱讀器作為頁面 h1 */
  visuallyHidden?: boolean;
  actions?: ReactNode;
}

export default function PageHeader({ title, description, visuallyHidden = false, actions }: PageHeaderProps) {
  if (visuallyHidden) return <h1 className="sr-only">{title}</h1>;
  return (
    <header className="mb-4 flex items-center justify-between gap-4 md:mb-6">
      <div className="min-w-0">
        {/* 手機導覽列已顯示頁名，標題只留給螢幕閱讀器 */}
        <h1 className="text-2xl max-md:sr-only font-bold tracking-tight text-[#3d3a36]">{title}</h1>
        {description && <p className="text-balance text-sm text-[#5f6368] md:mt-1">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </header>
  );
}

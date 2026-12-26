import type { ButtonHTMLAttributes } from 'react';
import clsx from 'clsx';

interface QuickChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  isActive?: boolean;
}

/** 日期、時間面板共用的快速鍵膠囊 */
export default function QuickChip({ isActive = false, className, ...props }: QuickChipProps) {
  return (
    <button
      type="button"
      className={clsx(
        'min-h-11 rounded-full border px-3 py-1 text-xs font-bold transition-colors duration-fast ease-out-expo md:min-h-9',
        isActive
          ? 'border-[#5f7186] bg-[#5f7186] text-[#f0ece1]'
          : 'border-dashed border-[#dcd0c2] bg-[#dcd0c2]/30 text-[#3d3a36] hover:bg-[#dcd0c2]/50',
        className,
      )}
      {...props}
    />
  );
}

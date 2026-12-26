import type { CookingTime } from '@/types';

/** 溫度與時間可以只填一項，只串起有填的部分；都沒填時回傳空字串 */
export function formatCookingTime(cookingTime: CookingTime | null | undefined): string {
  if (!cookingTime) return '';
  const { value, unit, minutes } = cookingTime;

  return [
    value !== null && `${value}${unit}`,
    minutes !== null && `${minutes} 分鐘`,
  ].filter(Boolean).join('／');
}

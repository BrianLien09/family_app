import { addYears, differenceInCalendarDays, format, isValid, parseISO } from 'date-fns';
import { zhTW } from 'date-fns/locale';

export function getTodayDateString(referenceDate: Date = new Date()): string {
  return format(referenceDate, 'yyyy-MM-dd');
}

/** 日期字串加上年數；日期還沒填好時回傳空字串 */
export function addYearsToDateString(value: string, years: number): string {
  const parsed = parseISO(value);
  return isValid(parsed) ? format(addYears(parsed, years), 'yyyy-MM-dd') : '';
}

/** 給人看的完整日期，例如「2026年1月3日 星期六」；日期無效時回傳空字串 */
export function formatDateLabel(value: string): string {
  const parsed = parseISO(value);
  return isValid(parsed) ? format(parsed, 'yyyy年M月d日 EEEE', { locale: zhTW }) : '';
}

/** 前後幾天改用口語，不必自己對照今天是幾號 */
export function getRelativeDayLabel(value: string, today: Date = new Date()): string | null {
  const parsed = parseISO(value);
  if (!isValid(parsed)) return null;
  const labels = new Map([[-1, '昨天'], [0, '今天'], [1, '明天'], [2, '後天']]);
  return labels.get(differenceInCalendarDays(parsed, today)) ?? null;
}

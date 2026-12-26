import { addYears, format, isValid, parseISO } from 'date-fns';

export function getTodayDateString(referenceDate: Date = new Date()): string {
  return format(referenceDate, 'yyyy-MM-dd');
}

/** 日期字串加上年數；日期還沒填好時回傳空字串 */
export function addYearsToDateString(value: string, years: number): string {
  const parsed = parseISO(value);
  return isValid(parsed) ? format(addYears(parsed, years), 'yyyy-MM-dd') : '';
}

const MINUTES_PER_DAY = 1440;

const PERIODS = [
  { label: '凌晨', until: 6 },
  { label: '上午', until: 12 },
  { label: '下午', until: 18 },
  { label: '晚上', until: 24 },
];

const pad = (value: number) => String(value).padStart(2, '0');

/** HH:mm 換成當天第幾分鐘；格式不對回傳 null */
export function toMinutes(value: string): number | null {
  const match = /^(\d{2}):(\d{2})$/.exec(value);
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}

export function fromMinutes(total: number): string {
  // 跨過午夜時回到 0 點起算，與「跨夜行程」的顯示方式一致
  const normalized = ((total % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
  return `${pad(Math.floor(normalized / 60))}:${pad(normalized % 60)}`;
}

export function getPeriod(value: string): string | null {
  const minutes = toMinutes(value);
  if (minutes === null) return null;
  return PERIODS.find(period => minutes < period.until * 60)?.label ?? null;
}

export function getDurationLabel(start: string, end: string): string | null {
  const startMinutes = toMinutes(start);
  const endMinutes = toMinutes(end);
  if (startMinutes === null || endMinutes === null || startMinutes === endMinutes) return null;

  // 結束早於開始視為跨夜（例如值班 22:00～06:00），不當成錯誤擋下，避免限制既有使用情境
  const isOvernight = endMinutes < startMinutes;
  const total = endMinutes - startMinutes + (isOvernight ? MINUTES_PER_DAY : 0);
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  const text = [hours > 0 && `${hours} 小時`, minutes > 0 && `${minutes} 分`].filter(Boolean).join(' ');
  return `${isOvernight ? '跨夜，' : ''}共 ${text}`;
}

export function getNowString(): string {
  const now = new Date();
  return `${pad(now.getHours())}:${pad(now.getMinutes())}`;
}

const DIGITS = ['〇', '一', '二', '三', '四', '五', '六', '七', '八', '九'] as const;

/** 0–99 的中文数字；超出范围时回退为阿拉伯数字。 */
export function zhNumber(value: number): string {
  if (!Number.isFinite(value) || value < 0) return String(value);
  if (value < 10) return DIGITS[value];
  if (value === 10) return '十';
  if (value < 20) return `十${DIGITS[value % 10]}`;
  if (value < 100) {
    const tens = Math.floor(value / 10);
    const rest = value % 10;
    return `${DIGITS[tens]}十${rest === 0 ? '' : DIGITS[rest]}`;
  }
  return String(value);
}

/** 2026 → 二〇二六 */
export function zhYear(year: number): string {
  return String(year)
    .split('')
    .map((digit) => DIGITS[Number(digit)] ?? digit)
    .join('');
}

/** '006' → 〇〇六 */
export function zhIssue(issue: string): string {
  return issue.replace(/\d/g, (digit) => DIGITS[Number(digit)] ?? digit);
}

/** 2026-10-22 → 十月二十二日 */
export function zhDate(date: Date): string {
  return `${zhNumber(date.getMonth() + 1)}月${zhNumber(date.getDate())}日`;
}

export function season(date: Date): string {
  const month = date.getMonth() + 1;
  if (month >= 3 && month <= 5) return '春';
  if (month >= 6 && month <= 8) return '夏';
  if (month >= 9 && month <= 11) return '秋';
  return '冬';
}

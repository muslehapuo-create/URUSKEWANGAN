import type { DateRange, PeriodMode } from '../types';
import { MALAY_MONTHS, MALAY_MONTHS_SHORT } from './constants';

export function toISODate(date: Date): string {
  const offsetMs = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 10);
}

export function getTodayISO(): string {
  return toISODate(new Date());
}

export function getFullMonthRange(year: number, monthIndex0: number): DateRange {
  const start = new Date(year, monthIndex0, 1);
  const end = new Date(year, monthIndex0 + 1, 0);
  return {
    start: toISODate(start),
    end: toISODate(end),
  };
}

export function getPeriodRange(focusDateISO: string, period: PeriodMode): DateRange {
  const safeISO = /^\d{4}-\d{2}-\d{2}$/.test(focusDateISO)
    ? focusDateISO
    : getTodayISO();
  const base = new Date(`${safeISO}T12:00:00`);

  if (period === 'day') {
    return { start: safeISO, end: safeISO };
  }

  if (period === 'week') {
    const dayOfWeek = (base.getDay() + 6) % 7; // Monday = 0
    const start = new Date(base);
    start.setDate(base.getDate() - dayOfWeek);
    const end = new Date(start);
    end.setDate(start.getDate() + 6);
    return { start: toISODate(start), end: toISODate(end) };
  }

  return getFullMonthRange(base.getFullYear(), base.getMonth());
}

export function shiftFocusDate(
  focusDateISO: string,
  period: PeriodMode,
  delta: number
): string {
  const base = new Date(`${focusDateISO}T12:00:00`);
  if (period === 'day') {
    base.setDate(base.getDate() + delta);
  } else if (period === 'week') {
    base.setDate(base.getDate() + delta * 7);
  } else {
    base.setDate(1);
    base.setMonth(base.getMonth() + delta);
  }
  return toISODate(base);
}

export function isDateInRange(dateISO: string, range: DateRange): boolean {
  if (!dateISO || !range.start || !range.end) return false;
  if (range.start > range.end) return false;
  return dateISO >= range.start && dateISO <= range.end;
}

export function getMonthKeyFromISO(dateISO: string): string {
  if (/^\d{4}-\d{2}/.test(dateISO)) {
    return dateISO.slice(0, 7);
  }
  return getTodayISO().slice(0, 7);
}

export function formatMonthKeyLabel(monthKey: string): string {
  const [yStr, mStr] = monthKey.split('-');
  const mIdx = Number(mStr) - 1;
  if (!yStr || Number.isNaN(mIdx) || mIdx < 0 || mIdx > 11) return monthKey;
  return `${MALAY_MONTHS[mIdx]} ${yStr}`;
}

export function formatDateMalay(dateISO: string, short = false): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateISO)) return dateISO;
  const [y, m, d] = dateISO.split('-').map(Number);
  const months = short ? MALAY_MONTHS_SHORT : MALAY_MONTHS;
  return `${d} ${months[m - 1]} ${y}`;
}

export function formatRangeLabel(range: DateRange): string {
  if (range.start === range.end) {
    return formatDateMalay(range.start);
  }
  return `${formatDateMalay(range.start, true)} – ${formatDateMalay(range.end, true)}`;
}

export function formatRM(value: number, withDecimals = true): string {
  const num = Number(value || 0);
  const absFormatted = Math.abs(num).toLocaleString('en-MY', {
    minimumFractionDigits: withDecimals ? 2 : 0,
    maximumFractionDigits: withDecimals ? 2 : 0,
  });
  return num < 0 ? `-RM${absFormatted}` : `RM${absFormatted}`;
}

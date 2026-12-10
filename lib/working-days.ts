import { addDays, format, isSameDay, parseISO } from "date-fns";
import { toZonedTime } from "date-fns-tz";
import { DUBAI_TZ } from "./constants";

export type HolidayEntry = { date: string; name?: string };

export function dubaiToday(): Date {
  return toZonedTime(new Date(), DUBAI_TZ);
}

export function isWeekendDay(date: Date, weekendDays: number[]): boolean {
  const day = date.getDay();
  return weekendDays.includes(day);
}

export function isHoliday(date: Date, holidays: HolidayEntry[]): boolean {
  const key = format(date, "yyyy-MM-dd");
  return holidays.some((h) => h.date === key);
}

export function isWorkingDay(
  date: Date,
  weekendDays: number[],
  holidays: HolidayEntry[],
): boolean {
  return !isWeekendDay(date, weekendDays) && !isHoliday(date, holidays);
}

export function addWorkingDays(
  start: Date,
  days: number,
  weekendDays: number[],
  holidays: HolidayEntry[],
): Date {
  let current = start;
  let added = 0;
  while (added < days) {
    current = addDays(current, 1);
    if (isWorkingDay(current, weekendDays, holidays)) {
      added += 1;
    }
  }
  return current;
}

export function parseDateOnly(value: string): Date {
  return parseISO(value);
}

export function datesEqualDay(a: Date, b: Date): boolean {
  return isSameDay(a, b);
}

/** Today's date in Dubai as yyyy-MM-dd, with no time of day. */
export function dubaiTodayKey(): string {
  return format(dubaiToday(), "yyyy-MM-dd");
}

/**
 * Earliest start date (yyyy-MM-dd) for a standard permit submitted today:
 * today plus the given number of working days, skipping weekends and holidays.
 * Dates only — the time of day never matters.
 */
export function earliestStartDate(
  workingDays: number,
  weekendDays: number[],
  holidays: HolidayEntry[],
): string {
  const today = parseISO(dubaiTodayKey());
  return format(addWorkingDays(today, workingDays, weekendDays, holidays), "yyyy-MM-dd");
}

/** Settings may store holidays as "yyyy-MM-dd" strings or { date, name } objects. */
export function normalizeHolidays(value: unknown): HolidayEntry[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => (typeof item === "string" ? { date: item } : item && typeof item === "object" && "date" in item ? { date: String((item as { date: unknown }).date), name: (item as { name?: string }).name } : null))
    .filter((item): item is HolidayEntry => Boolean(item?.date));
}

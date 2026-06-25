import {
  endOfDay,
  endOfMonth,
  format,
  startOfDay,
  startOfMonth,
  subDays,
} from "date-fns";
import { toZonedTime, fromZonedTime } from "date-fns-tz";

export const APP_TIMEZONE = "America/New_York";

export type DatePreset =
  | "yesterday"
  | "last_week"
  | "last_2_weeks"
  | "last_3_weeks"
  | "monthly"
  | "custom";

export interface DateRange {
  preset: DatePreset;
  start: Date;
  end: Date;
  label: string;
}

export interface CustomDateRangeInput {
  start: string | Date;
  end: string | Date;
}

function nowInTimezone(): Date {
  return toZonedTime(new Date(), APP_TIMEZONE);
}

function startOfDayInTimezone(date: Date): Date {
  const zoned = toZonedTime(date, APP_TIMEZONE);
  return fromZonedTime(startOfDay(zoned), APP_TIMEZONE);
}

function endOfDayInTimezone(date: Date): Date {
  const zoned = toZonedTime(date, APP_TIMEZONE);
  return fromZonedTime(endOfDay(zoned), APP_TIMEZONE);
}

function getMondayOfWeek(date: Date): Date {
  const zoned = toZonedTime(date, APP_TIMEZONE);
  const day = zoned.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  const monday = new Date(zoned);
  monday.setDate(zoned.getDate() + diff);
  return fromZonedTime(startOfDay(monday), APP_TIMEZONE);
}

function formatRangeLabel(start: Date, end: Date): string {
  const zonedStart = toZonedTime(start, APP_TIMEZONE);
  const zonedEnd = toZonedTime(end, APP_TIMEZONE);
  const sameYear = zonedStart.getFullYear() === zonedEnd.getFullYear();

  if (format(zonedStart, "yyyy-MM-dd") === format(zonedEnd, "yyyy-MM-dd")) {
    return format(zonedStart, "MMM d, yyyy");
  }

  if (sameYear) {
    return `${format(zonedStart, "MMM d")} – ${format(zonedEnd, "MMM d, yyyy")}`;
  }

  return `${format(zonedStart, "MMM d, yyyy")} – ${format(zonedEnd, "MMM d, yyyy")}`;
}

export function getDateRange(preset: DatePreset, custom?: CustomDateRangeInput): DateRange {
  const today = nowInTimezone();
  const end = endOfDayInTimezone(today);

  switch (preset) {
    case "yesterday": {
      const yesterday = subDays(today, 1);
      const start = startOfDayInTimezone(yesterday);
      const dayEnd = endOfDayInTimezone(yesterday);
      return {
        preset,
        start,
        end: dayEnd,
        label: "Yesterday",
      };
    }

    case "last_week": {
      const start = getMondayOfWeek(today);
      return {
        preset,
        start,
        end,
        label: "Last week",
      };
    }

    case "last_2_weeks": {
      const thisMonday = getMondayOfWeek(today);
      const start = subDays(thisMonday, 7);
      return {
        preset,
        start,
        end,
        label: "Last 2 weeks",
      };
    }

    case "last_3_weeks": {
      const thisMonday = getMondayOfWeek(today);
      const start = subDays(thisMonday, 14);
      return {
        preset,
        start,
        end,
        label: "Last 3 weeks",
      };
    }

    case "monthly": {
      const zonedToday = toZonedTime(today, APP_TIMEZONE);
      const monthStart = fromZonedTime(startOfMonth(zonedToday), APP_TIMEZONE);
      return {
        preset,
        start: monthStart,
        end,
        label: "Monthly",
      };
    }

    case "custom": {
      if (!custom) {
        throw new Error("Custom date range requires start and end dates");
      }

      const start = startOfDayInTimezone(new Date(custom.start));
      const customEnd = endOfDayInTimezone(new Date(custom.end));

      return {
        preset,
        start,
        end: customEnd,
        label: formatRangeLabel(start, customEnd),
      };
    }

    default: {
      const exhaustive: never = preset;
      throw new Error(`Unknown date preset: ${exhaustive}`);
    }
  }
}

export function getPreviousPeriod(range: DateRange): DateRange {
  const durationMs = range.end.getTime() - range.start.getTime();
  const previousEnd = new Date(range.start.getTime() - 1);
  const previousStart = new Date(previousEnd.getTime() - durationMs);

  return {
    preset: range.preset,
    start: previousStart,
    end: previousEnd,
    label: `Previous: ${formatRangeLabel(previousStart, previousEnd)}`,
  };
}

export const DATE_PRESET_OPTIONS: { value: DatePreset; label: string }[] = [
  { value: "yesterday", label: "Yesterday" },
  { value: "last_week", label: "Last week" },
  { value: "last_2_weeks", label: "Last 2 weeks" },
  { value: "last_3_weeks", label: "Last 3 weeks" },
  { value: "monthly", label: "Monthly" },
  { value: "custom", label: "Custom" },
];

export function toDateString(date: Date): string {
  return format(toZonedTime(date, APP_TIMEZONE), "yyyy-MM-dd");
}

export function toMonthEnd(date: Date): Date {
  const zoned = toZonedTime(date, APP_TIMEZONE);
  return fromZonedTime(endOfMonth(zoned), APP_TIMEZONE);
}

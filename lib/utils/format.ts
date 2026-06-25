import { format } from "date-fns";
import { toZonedTime } from "date-fns-tz";

import { APP_TIMEZONE } from "@/lib/dates/ranges";

const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const numberFormatter = new Intl.NumberFormat("en-US");

export function formatCurrency(
  value: number | null | undefined,
  fallback = "—",
): string {
  if (value == null || Number.isNaN(value)) {
    return fallback;
  }

  return currencyFormatter.format(value);
}

export function formatNumber(
  value: number | null | undefined,
  fallback = "—",
): string {
  if (value == null || Number.isNaN(value)) {
    return fallback;
  }

  return numberFormatter.format(value);
}

export function formatDate(
  value: string | Date | null | undefined,
  pattern = "MMM d, yyyy",
  fallback = "—",
): string {
  if (!value) {
    return fallback;
  }

  const date = typeof value === "string" ? new Date(value) : value;

  if (Number.isNaN(date.getTime())) {
    return fallback;
  }

  return format(toZonedTime(date, APP_TIMEZONE), pattern);
}

export function formatDateTime(
  value: string | Date | null | undefined,
  fallback = "—",
): string {
  return formatDate(value, "MMM d, yyyy h:mm a", fallback);
}

export function formatPercent(
  value: number | null | undefined,
  decimals = 1,
  fallback = "—",
): string {
  if (value == null || Number.isNaN(value)) {
    return fallback;
  }

  return `${value.toFixed(decimals)}%`;
}

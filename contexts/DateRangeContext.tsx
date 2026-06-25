"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import {
  type DatePreset,
  type DateRange,
  getDateRange,
} from "@/lib/dates/ranges";

interface DateRangeContextValue {
  range: DateRange;
  preset: DatePreset;
  setPreset: (preset: DatePreset) => void;
  setCustomRange: (start: string, end: string) => void;
}

const DateRangeContext = createContext<DateRangeContextValue | null>(null);

const DEFAULT_PRESET: DatePreset = "last_week";

export function DateRangeProvider({ children }: { children: ReactNode }) {
  const [range, setRange] = useState<DateRange>(() => getDateRange(DEFAULT_PRESET));

  const setPreset = useCallback((preset: DatePreset) => {
    if (preset === "custom") {
      setRange((current) => ({ ...current, preset: "custom" }));
      return;
    }

    setRange(getDateRange(preset));
  }, []);

  const setCustomRange = useCallback((start: string, end: string) => {
    setRange(getDateRange("custom", { start, end }));
  }, []);

  const value = useMemo(
    () => ({
      range,
      preset: range.preset,
      setPreset,
      setCustomRange,
    }),
    [range, setPreset, setCustomRange],
  );

  return (
    <DateRangeContext.Provider value={value}>{children}</DateRangeContext.Provider>
  );
}

export function useDateRange(): DateRangeContextValue {
  const context = useContext(DateRangeContext);

  if (!context) {
    throw new Error("useDateRange must be used within a DateRangeProvider");
  }

  return context;
}

"use client";

import { useEffect, useState } from "react";
import { CalendarRange } from "lucide-react";

import { useDateRange } from "@/contexts/DateRangeContext";
import { DATE_PRESET_OPTIONS, toDateString } from "@/lib/dates/ranges";
import { cn } from "@/lib/utils/cn";

import { Input } from "./Input";

interface DateRangePickerProps {
  className?: string;
}

export function DateRangePicker({ className }: DateRangePickerProps) {
  const { range, preset, setPreset, setCustomRange } = useDateRange();
  const [customStart, setCustomStart] = useState(() => toDateString(range.start));
  const [customEnd, setCustomEnd] = useState(() => toDateString(range.end));

  useEffect(() => {
    if (preset === "custom") {
      setCustomStart(toDateString(range.start));
      setCustomEnd(toDateString(range.end));
    }
  }, [preset, range.start, range.end]);

  const applyCustomRange = () => {
    if (!customStart || !customEnd) {
      return;
    }

    setCustomRange(customStart, customEnd);
  };

  return (
    <div className={cn("space-y-3", className)}>
      <div className="flex flex-wrap items-center gap-2">
        {DATE_PRESET_OPTIONS.map((option) => {
          const isActive = preset === option.value;

          return (
            <button
              key={option.value}
              type="button"
              onClick={() => setPreset(option.value)}
              className={cn(
                "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                isActive
                  ? "border-primary/40 bg-primary/15 text-primary"
                  : "border-border bg-card text-muted-foreground hover:border-primary/30 hover:text-foreground",
              )}
            >
              {option.label}
            </button>
          );
        })}
      </div>

      {preset === "custom" && (
        <div className="flex flex-wrap items-end gap-3 rounded-lg border border-border bg-card p-3">
          <label className="flex flex-col gap-1.5 text-xs text-muted-foreground">
            Start date
            <Input
              type="date"
              value={customStart}
              onChange={(event) => setCustomStart(event.target.value)}
              className="w-40"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-xs text-muted-foreground">
            End date
            <Input
              type="date"
              value={customEnd}
              onChange={(event) => setCustomEnd(event.target.value)}
              className="w-40"
            />
          </label>

          <button
            type="button"
            onClick={applyCustomRange}
            className="h-9 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Apply
          </button>
        </div>
      )}

      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <CalendarRange className="h-3.5 w-3.5 text-primary" />
        <span>{range.label}</span>
      </div>
    </div>
  );
}

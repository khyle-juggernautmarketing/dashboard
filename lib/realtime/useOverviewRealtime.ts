"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { createClient } from "@/lib/supabase/client";

type RealtimeStatus = "connected" | "reconnecting" | "disconnected";

export function useOverviewRealtime(onRefresh: () => void, enabled = true) {
  const [status, setStatus] = useState<RealtimeStatus>("disconnected");
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onRefreshRef = useRef(onRefresh);

  onRefreshRef.current = onRefresh;

  const debouncedRefresh = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    timeoutRef.current = setTimeout(() => {
      onRefreshRef.current();
    }, 500);
  }, []);

  useEffect(() => {
    if (!enabled) {
      setStatus("disconnected");
      return;
    }

    const supabase = createClient();
    const channel = supabase
      .channel("overview-dashboard")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "campaigns" },
        debouncedRefresh,
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "leads" },
        debouncedRefresh,
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "appointments" },
        debouncedRefresh,
      )
      .subscribe((subscriptionStatus) => {
        if (subscriptionStatus === "SUBSCRIBED") {
          setStatus("connected");
          return;
        }

        if (
          subscriptionStatus === "CHANNEL_ERROR" ||
          subscriptionStatus === "TIMED_OUT"
        ) {
          setStatus("reconnecting");
          return;
        }

        setStatus("disconnected");
      });

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }

      void supabase.removeChannel(channel);
    };
  }, [debouncedRefresh, enabled]);

  return { status };
}

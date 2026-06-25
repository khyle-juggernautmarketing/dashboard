"use client";

import { Loader2, Search } from "lucide-react";
import { useCallback, useEffect, useMemo, useState, useTransition } from "react";

import { AppointmentDetailPanel } from "@/components/appointments/AppointmentDetailPanel";
import { DateRangePicker } from "@/components/ui/DateRangePicker";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Input";
import { loadAppointmentsAction } from "@/lib/actions/appointments";
import { useDateRange } from "@/contexts/DateRangeContext";
import type { EnabledAccountFilter } from "@/lib/data/accounts";
import type { AppointmentDisposition } from "@/lib/appointments/disposition";
import { getAppointmentDisposition } from "@/lib/appointments/disposition";
import type { Appointment } from "@/lib/types/database";
import { formatDate, formatDateTime } from "@/lib/utils/format";

interface AppointmentsPageClientProps {
  initialAppointments: Appointment[];
  accounts: EnabledAccountFilter[];
}

const DISPOSITION_OPTIONS: Array<{
  value: "all" | AppointmentDisposition;
  label: string;
}> = [
  { value: "all", label: "All dispositions" },
  { value: "open", label: "Open" },
  { value: "cancelled", label: "Cancelled" },
  { value: "follow-up", label: "Follow-up" },
  { value: "financially_disqualified", label: "Financially disqualified" },
  { value: "closed", label: "Closed" },
];

export function AppointmentsPageClient({
  initialAppointments,
  accounts,
}: AppointmentsPageClientProps) {
  const { range } = useDateRange();
  const [appointments, setAppointments] = useState(initialAppointments);
  const [search, setSearch] = useState("");
  const [account, setAccount] = useState("");
  const [disposition, setDisposition] = useState<"all" | AppointmentDisposition>(
    "all",
  );
  const [closedFilter, setClosedFilter] = useState<"all" | "open" | "closed">(
    "all",
  );
  const [selectedAppointment, setSelectedAppointment] =
    useState<Appointment | null>(null);
  const [isPending, startTransition] = useTransition();

  const reloadAppointments = useCallback(() => {
    startTransition(async () => {
      const rows = await loadAppointmentsAction(
        range.start.toISOString(),
        range.end.toISOString(),
        search || undefined,
        account || null,
      );
      setAppointments(rows);
    });
  }, [account, range.end, range.start, search]);

  useEffect(() => {
    reloadAppointments();
  }, [reloadAppointments]);

  useEffect(() => {
    setAppointments(initialAppointments);
  }, [initialAppointments]);

  const accountOptions = useMemo(
    () => accounts.map((row) => row.account_name),
    [accounts],
  );

  const filteredAppointments = useMemo(() => {
    return appointments.filter((appointment) => {
      const currentDisposition = getAppointmentDisposition(appointment);

      if (disposition !== "all" && currentDisposition !== disposition) {
        return false;
      }

      if (closedFilter === "closed" && !appointment.is_closed) {
        return false;
      }

      if (closedFilter === "open" && appointment.is_closed) {
        return false;
      }

      return true;
    });
  }, [appointments, closedFilter, disposition]);

  function handleUpdated(updated: Appointment) {
    setAppointments((current) =>
      current.map((appointment) =>
        appointment.appointment_no === updated.appointment_no
          ? updated
          : appointment,
      ),
    );
    setSelectedAppointment(updated);
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Appointments</h1>
          <p className="mt-1 text-sm text-muted-foreground">{range.label}</p>
        </div>
        <DateRangePicker />
      </div>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
        <label className="flex flex-col gap-1.5 text-xs text-muted-foreground xl:col-span-2">
          Search
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Name, phone, account, status, notes…"
              className="pl-9"
            />
          </div>
        </label>

        <label className="flex flex-col gap-1.5 text-xs text-muted-foreground">
          Account
          <select
            value={account}
            onChange={(event) => setAccount(event.target.value)}
            className="h-9 rounded-md border border-border bg-card px-3 text-sm"
          >
            <option value="">All enabled accounts</option>
            {accountOptions.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1.5 text-xs text-muted-foreground">
          Disposition
          <select
            value={disposition}
            onChange={(event) =>
              setDisposition(event.target.value as "all" | AppointmentDisposition)
            }
            className="h-9 rounded-md border border-border bg-card px-3 text-sm"
          >
            {DISPOSITION_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1.5 text-xs text-muted-foreground">
          Closed
          <select
            value={closedFilter}
            onChange={(event) =>
              setClosedFilter(event.target.value as "all" | "open" | "closed")
            }
            className="h-9 rounded-md border border-border bg-card px-3 text-sm"
          >
            <option value="all">All</option>
            <option value="open">Open only</option>
            <option value="closed">Closed only</option>
          </select>
        </label>
      </div>

      <p className="text-sm text-muted-foreground">
        {isPending
          ? "Loading…"
          : `${filteredAppointments.length} appointment${filteredAppointments.length === 1 ? "" : "s"}`}
      </p>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="overflow-x-auto rounded-lg border">
          <table className="min-w-full text-sm">
            <thead className="bg-muted/40 text-left text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium">Phone</th>
                <th className="px-4 py-3 font-medium">Account</th>
                <th className="px-4 py-3 font-medium">Appointment</th>
                <th className="px-4 py-3 font-medium">Booked</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Closed</th>
                <th className="px-4 py-3 font-medium">Lead</th>
                <th className="px-4 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredAppointments.length === 0 ? (
                <tr>
                  <td
                    colSpan={9}
                    className="px-4 py-8 text-center text-muted-foreground"
                  >
                    {isPending
                      ? "Loading appointments…"
                      : "No appointments match your filters."}
                  </td>
                </tr>
              ) : (
                filteredAppointments.map((appointment) => {
                  const currentDisposition =
                    getAppointmentDisposition(appointment);
                  const isSelected =
                    selectedAppointment?.appointment_no ===
                    appointment.appointment_no;

                  return (
                    <tr
                      key={appointment.appointment_no}
                      className={isSelected ? "border-t bg-primary/5" : "border-t"}
                    >
                      <td className="px-4 py-3 font-medium">
                        {appointment.name ?? "—"}
                      </td>
                      <td className="px-4 py-3">
                        {appointment.homeowner_phone ?? "—"}
                      </td>
                      <td className="px-4 py-3">
                        {appointment.partner_name ?? "—"}
                      </td>
                      <td className="px-4 py-3">
                        {formatDateTime(appointment.appointment_at)}
                      </td>
                      <td className="px-4 py-3">
                        {formatDate(appointment.booked_at)}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant="secondary">
                          {appointment.appointment_status ?? "Open"}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Badge
                          variant={appointment.is_closed ? "success" : "outline"}
                        >
                          {appointment.is_closed ? "Closed" : "Open"}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        {appointment.lead_no ?? "—"}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => setSelectedAppointment(appointment)}
                          className="rounded-md border px-3 py-1.5 text-xs font-medium transition-colors hover:bg-muted"
                        >
                          View
                        </button>
                        {currentDisposition !== "open" ? (
                          <span className="ml-2 text-xs text-muted-foreground">
                            {currentDisposition.replaceAll("_", " ")}
                          </span>
                        ) : null}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <AppointmentDetailPanel
          appointment={selectedAppointment}
          onClose={() => setSelectedAppointment(null)}
          onUpdated={handleUpdated}
        />
      </div>
    </div>
  );
}

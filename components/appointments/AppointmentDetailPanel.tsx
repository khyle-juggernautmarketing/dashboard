"use client";

import { Loader2, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, useTransition, type ReactNode } from "react";

import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Toggle } from "@/components/ui/Toggle";
import {
  type AppointmentUpdateInput,
  updateAppointmentAction,
} from "@/lib/actions/appointments";
import type { AppointmentDisposition } from "@/lib/appointments/disposition";
import { getAppointmentDisposition } from "@/lib/appointments/disposition";
import type { Appointment } from "@/lib/types/database";
import { formatDate, formatDateTime } from "@/lib/utils/format";

interface AppointmentDetailPanelProps {
  appointment: Appointment | null;
  onClose: () => void;
  onUpdated: (appointment: Appointment) => void;
}

const DISPOSITION_OPTIONS: Array<{
  value: AppointmentDisposition;
  label: string;
}> = [
  { value: "open", label: "Open" },
  { value: "cancelled", label: "Cancelled" },
  { value: "follow-up", label: "Follow-up" },
  { value: "financially_disqualified", label: "Financially disqualified" },
  { value: "closed", label: "Closed (sold)" },
];

function DetailField({
  label,
  value,
}: {
  label: string;
  value: ReactNode;
}) {
  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p className="mt-1 text-sm">{value ?? "—"}</p>
    </div>
  );
}

export function AppointmentDetailPanel({
  appointment,
  onClose,
  onUpdated,
}: AppointmentDetailPanelProps) {
  const [isClosed, setIsClosed] = useState(false);
  const [notes, setNotes] = useState("");
  const [disposition, setDisposition] = useState<AppointmentDisposition>("open");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (!appointment) {
      return;
    }

    setIsClosed(Boolean(appointment.is_closed));
    setNotes(appointment.appointment_notes ?? "");
    setDisposition(getAppointmentDisposition(appointment));
    setError(null);
  }, [appointment]);

  if (!appointment) {
    return (
      <div className="rounded-lg border border-dashed bg-card p-6 text-sm text-muted-foreground">
        Select an appointment to view details and update disposition.
      </div>
    );
  }

  function handleSave() {
    if (!appointment) {
      return;
    }

    const appointmentNo = appointment.appointment_no;
    setError(null);

    const payload: AppointmentUpdateInput = {
      is_closed: isClosed,
      appointment_notes: notes || null,
      disposition,
    };

    startTransition(async () => {
      try {
        const updated = await updateAppointmentAction(appointmentNo, payload);
        onUpdated(updated);
      } catch (submitError) {
        setError(
          submitError instanceof Error
            ? submitError.message
            : "Failed to update appointment.",
        );
      }
    });
  }

  return (
    <div className="rounded-lg border bg-card shadow-sm">
      <div className="flex items-start justify-between border-b border-border px-5 py-4">
        <div>
          <p className="text-xs text-muted-foreground">
            Appointment #{appointment.appointment_no}
          </p>
          <h2 className="text-lg font-semibold">
            {formatDateTime(appointment.appointment_at)}
          </h2>
        </div>
        <Button variant="ghost" size="icon" onClick={onClose}>
          <X className="h-4 w-4" />
        </Button>
      </div>

      <div className="space-y-5 px-5 py-4">
        <section className="grid gap-4 sm:grid-cols-2">
          <DetailField label="Name" value={appointment.name} />
          <DetailField label="Account" value={appointment.partner_name} />
          <DetailField label="Phone" value={appointment.homeowner_phone} />
          <DetailField
            label="Booked date"
            value={formatDateTime(appointment.booked_at)}
          />
          <DetailField
            label="Created"
            value={formatDateTime(appointment.created_at)}
          />
          <DetailField
            label="Lead"
            value={
              appointment.lead_no ? (
                <Link
                  href="/dashboard/leads"
                  className="text-primary hover:underline"
                >
                  #{appointment.lead_no}
                </Link>
              ) : (
                "—"
              )
            }
          />
          <DetailField
            label="Flags"
            value={[
              appointment.is_self_booked ? "Self-booked" : null,
              appointment.is_isa_partner ? "ISA partner" : null,
            ]
              .filter(Boolean)
              .join(", ") || "—"}
          />
        </section>

        <section className="space-y-4 rounded-md border border-border p-4">
          <h3 className="text-sm font-semibold">Editable fields</h3>

          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Closed</p>
              <p className="text-xs text-muted-foreground">
                Mark whether this appointment was closed.
              </p>
            </div>
            <Toggle checked={isClosed} onCheckedChange={setIsClosed} />
          </div>

          <label className="flex flex-col gap-1.5 text-xs text-muted-foreground">
            Notes
            <textarea
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              rows={4}
              className="rounded-md border border-border bg-background px-3 py-2 text-sm"
              placeholder="Add appointment notes…"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-xs text-muted-foreground">
            Disposition
            <select
              value={disposition}
              onChange={(event) =>
                setDisposition(event.target.value as AppointmentDisposition)
              }
              className="h-9 rounded-md border border-border bg-background px-3 text-sm"
            >
              {DISPOSITION_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          {disposition === "financially_disqualified" ? (
            <p className="rounded-md border border-warning/30 bg-warning/10 px-3 py-2 text-xs text-warning">
              Saving will also set the linked lead as financially disqualified.
            </p>
          ) : null}

          {error ? (
            <p className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          ) : null}

          <Button onClick={handleSave} disabled={isPending} className="w-full">
            {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Save changes
          </Button>
        </section>

        <div className="flex flex-wrap gap-2">
          <Badge variant="secondary">
            Status: {appointment.appointment_status ?? "Open"}
          </Badge>
          {appointment.is_follow_up ? (
            <Badge variant="warning">Follow-up</Badge>
          ) : null}
          {appointment.is_bad_fit ? (
            <Badge variant="destructive">Financially disqualified</Badge>
          ) : null}
        </div>
      </div>
    </div>
  );
}

"use client";

import { Loader2 } from "lucide-react";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Toggle } from "@/components/ui/Toggle";
import {
  type LeadUpdateInput,
  updateLeadAction,
} from "@/lib/actions/leads";
import type { Lead } from "@/lib/types/database";

interface LeadEditFormProps {
  lead: Lead;
  onCancel: () => void;
  onSaved: (lead: Lead) => void;
}

const BOOLEAN_FIELDS: Array<{
  key: keyof LeadUpdateInput;
  label: string;
}> = [
  { key: "is_call_made", label: "Call made" },
  { key: "is_customer_hangup", label: "Customer hangup" },
  { key: "is_doesnt_speak_english", label: "Doesn't speak English" },
  { key: "is_doesnt_want_appointment", label: "Doesn't want appointment" },
  { key: "is_financially_disqualified", label: "Financially disqualified" },
  { key: "is_invalid_contact_info", label: "Invalid contact info" },
  { key: "is_left_voicemail", label: "Left voicemail" },
  { key: "is_no_answer", label: "No answer" },
  { key: "is_not_interested", label: "Not interested" },
  { key: "is_not_qualified", label: "Not qualified" },
  { key: "is_isa", label: "ISA" },
  { key: "is_osa", label: "OSA" },
  { key: "is_partner", label: "Partner" },
];

function toDateInputValue(value: string | null): string {
  if (!value) {
    return "";
  }

  return value.slice(0, 10);
}

function toDateTimeInputValue(value: string | null): string {
  if (!value) {
    return "";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const offset = date.getTimezoneOffset();
  const local = new Date(date.getTime() - offset * 60_000);
  return local.toISOString().slice(0, 16);
}

export function LeadEditForm({ lead, onCancel, onSaved }: LeadEditFormProps) {
  const [form, setForm] = useState<LeadUpdateInput>({
    first_name: lead.first_name,
    last_name: lead.last_name,
    email: lead.email,
    phone: lead.phone,
    address: lead.address,
    partner_name: lead.partner_name,
    lead_status: lead.lead_status,
    lead_status_date: lead.lead_status_date,
    callback_scheduled_at: lead.callback_scheduled_at,
    call_made_date: lead.call_made_date,
    is_call_made: lead.is_call_made,
    is_customer_hangup: lead.is_customer_hangup,
    is_doesnt_speak_english: lead.is_doesnt_speak_english,
    is_doesnt_want_appointment: lead.is_doesnt_want_appointment,
    is_financially_disqualified: lead.is_financially_disqualified,
    is_invalid_contact_info: lead.is_invalid_contact_info,
    is_left_voicemail: lead.is_left_voicemail,
    is_no_answer: lead.is_no_answer,
    is_not_interested: lead.is_not_interested,
    is_not_qualified: lead.is_not_qualified,
    is_isa: lead.is_isa,
    is_osa: lead.is_osa,
    is_partner: lead.is_partner,
  });
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function updateField<K extends keyof LeadUpdateInput>(
    key: K,
    value: LeadUpdateInput[K],
  ) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    startTransition(async () => {
      try {
        const updated = await updateLeadAction(lead.lead_no, form);
        onSaved(updated);
      } catch (submitError) {
        setError(
          submitError instanceof Error
            ? submitError.message
            : "Failed to update lead.",
        );
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <section className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5 text-xs text-muted-foreground">
          First name
          <Input
            value={form.first_name ?? ""}
            onChange={(event) => updateField("first_name", event.target.value)}
          />
        </label>
        <label className="flex flex-col gap-1.5 text-xs text-muted-foreground">
          Last name
          <Input
            value={form.last_name ?? ""}
            onChange={(event) => updateField("last_name", event.target.value)}
          />
        </label>
        <label className="flex flex-col gap-1.5 text-xs text-muted-foreground">
          Email
          <Input
            type="email"
            value={form.email ?? ""}
            onChange={(event) => updateField("email", event.target.value)}
          />
        </label>
        <label className="flex flex-col gap-1.5 text-xs text-muted-foreground">
          Phone
          <Input
            value={form.phone ?? ""}
            onChange={(event) => updateField("phone", event.target.value)}
          />
        </label>
        <label className="flex flex-col gap-1.5 text-xs text-muted-foreground sm:col-span-2">
          Address
          <Input
            value={form.address ?? ""}
            onChange={(event) => updateField("address", event.target.value)}
          />
        </label>
        <label className="flex flex-col gap-1.5 text-xs text-muted-foreground">
          Account
          <Input
            value={form.partner_name ?? ""}
            onChange={(event) => updateField("partner_name", event.target.value)}
          />
        </label>
        <label className="flex flex-col gap-1.5 text-xs text-muted-foreground">
          Status
          <Input
            value={form.lead_status ?? ""}
            onChange={(event) => updateField("lead_status", event.target.value)}
          />
        </label>
        <label className="flex flex-col gap-1.5 text-xs text-muted-foreground">
          Status date
          <Input
            type="date"
            value={toDateInputValue(form.lead_status_date ?? null)}
            onChange={(event) =>
              updateField(
                "lead_status_date",
                event.target.value ? event.target.value : null,
              )
            }
          />
        </label>
        <label className="flex flex-col gap-1.5 text-xs text-muted-foreground">
          Callback scheduled
          <Input
            type="datetime-local"
            value={toDateTimeInputValue(form.callback_scheduled_at ?? null)}
            onChange={(event) =>
              updateField(
                "callback_scheduled_at",
                event.target.value
                  ? new Date(event.target.value).toISOString()
                  : null,
              )
            }
          />
        </label>
        <label className="flex flex-col gap-1.5 text-xs text-muted-foreground">
          Call made date
          <Input
            type="date"
            value={toDateInputValue(form.call_made_date ?? null)}
            onChange={(event) =>
              updateField(
                "call_made_date",
                event.target.value ? event.target.value : null,
              )
            }
          />
        </label>
      </section>

      <section className="space-y-3">
        <h3 className="text-sm font-semibold">Dispositions & flags</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          {BOOLEAN_FIELDS.map((field) => (
            <div
              key={field.key}
              className="flex items-center justify-between rounded-md border border-border px-3 py-2"
            >
              <span className="text-sm">{field.label}</span>
              <Toggle
                checked={Boolean(form[field.key])}
                onCheckedChange={(checked) => updateField(field.key, checked)}
              />
            </div>
          ))}
        </div>
      </section>

      {error ? (
        <p className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      ) : null}

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={isPending}>
          {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          Save changes
        </Button>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

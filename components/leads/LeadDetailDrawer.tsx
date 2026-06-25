"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Loader2, Pencil, X } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";

import { LeadEditForm } from "@/components/leads/LeadEditForm";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { useMotionPreference } from "@/components/motion/MotionProvider";
import type { LeadWithAppointments } from "@/lib/data/leads";
import type { Lead } from "@/lib/types/database";
import { formatDate, formatDateTime } from "@/lib/utils/format";

interface LeadDetailDrawerProps {
  lead: LeadWithAppointments | null;
  open: boolean;
  onClose: () => void;
  onUpdated: (lead: Lead) => void;
}

function DetailField({
  label,
  value,
}: {
  label: string;
  value: string | number | null | undefined;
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

function BooleanField({ label, value }: { label: string; value: boolean | null }) {
  return (
    <div className="flex items-center justify-between rounded-md border border-border px-3 py-2">
      <span className="text-sm">{label}</span>
      <Badge variant={value ? "success" : "secondary"}>
        {value ? "Yes" : "No"}
      </Badge>
    </div>
  );
}

export function LeadDetailDrawer({
  lead,
  open,
  onClose,
  onUpdated,
}: LeadDetailDrawerProps) {
  const { reducedMotion } = useMotionPreference();
  const [isEditing, setIsEditing] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleClose() {
    setIsEditing(false);
    onClose();
  }

  return (
    <AnimatePresence>
      {open && lead ? (
        <>
          <motion.button
            type="button"
            aria-label="Close lead details"
            className="fixed inset-0 z-40 bg-black/40"
            initial={{ opacity: reducedMotion ? 1 : 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
          />

          <motion.aside
            className="fixed inset-y-0 right-0 z-50 flex w-full max-w-xl flex-col border-l border-border bg-card shadow-xl"
            initial={reducedMotion ? false : { x: "100%" }}
            animate={{ x: 0 }}
            exit={reducedMotion ? undefined : { x: "100%" }}
            transition={{ type: "spring", stiffness: 400, damping: 30 }}
          >
            <div className="flex items-start justify-between border-b border-border px-6 py-4">
              <div>
                <p className="text-xs text-muted-foreground">Lead #{lead.lead_no}</p>
                <h2 className="text-lg font-semibold">
                  {[lead.first_name, lead.last_name].filter(Boolean).join(" ") ||
                    "Unnamed lead"}
                </h2>
              </div>
              <div className="flex items-center gap-2">
                {!isEditing ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setIsEditing(true)}
                  >
                    <Pencil className="h-4 w-4" />
                    Edit
                  </Button>
                ) : null}
                <Button variant="ghost" size="icon" onClick={handleClose}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5">
              {isEditing ? (
                <LeadEditForm
                  lead={lead}
                  onCancel={() => setIsEditing(false)}
                  onSaved={(updated) => {
                    startTransition(() => {
                      onUpdated(updated);
                      setIsEditing(false);
                    });
                  }}
                />
              ) : (
                <div className="space-y-6">
                  <section className="grid gap-4 sm:grid-cols-2">
                    <DetailField label="Email" value={lead.email} />
                    <DetailField label="Phone" value={lead.phone} />
                    <DetailField label="Address" value={lead.address} />
                    <DetailField label="Account" value={lead.partner_name} />
                    <DetailField label="Campaign ID" value={lead.campaign_id} />
                    <DetailField label="Status" value={lead.lead_status} />
                    <DetailField
                      label="Status date"
                      value={formatDate(lead.lead_status_date)}
                    />
                    <DetailField
                      label="Callback scheduled"
                      value={formatDateTime(lead.callback_scheduled_at)}
                    />
                    <DetailField
                      label="Call made date"
                      value={formatDate(lead.call_made_date)}
                    />
                    <DetailField
                      label="Created"
                      value={formatDateTime(lead.created_at)}
                    />
                  </section>

                  <section className="space-y-2">
                    <h3 className="text-sm font-semibold">Dispositions</h3>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <BooleanField label="Call made" value={lead.is_call_made} />
                      <BooleanField
                        label="Customer hangup"
                        value={lead.is_customer_hangup}
                      />
                      <BooleanField
                        label="Doesn't speak English"
                        value={lead.is_doesnt_speak_english}
                      />
                      <BooleanField
                        label="Doesn't want appointment"
                        value={lead.is_doesnt_want_appointment}
                      />
                      <BooleanField
                        label="Financially disqualified"
                        value={lead.is_financially_disqualified}
                      />
                      <BooleanField
                        label="Invalid contact info"
                        value={lead.is_invalid_contact_info}
                      />
                      <BooleanField
                        label="Left voicemail"
                        value={lead.is_left_voicemail}
                      />
                      <BooleanField label="No answer" value={lead.is_no_answer} />
                      <BooleanField
                        label="Not interested"
                        value={lead.is_not_interested}
                      />
                      <BooleanField
                        label="Not qualified"
                        value={lead.is_not_qualified}
                      />
                    </div>
                  </section>

                  <section className="space-y-2">
                    <h3 className="text-sm font-semibold">Flags</h3>
                    <div className="grid gap-2 sm:grid-cols-3">
                      <BooleanField label="ISA" value={lead.is_isa} />
                      <BooleanField label="OSA" value={lead.is_osa} />
                      <BooleanField label="Partner" value={lead.is_partner} />
                    </div>
                  </section>

                  <section>
                    <h3 className="text-sm font-semibold">AI metadata</h3>
                    <pre className="mt-2 overflow-x-auto rounded-md border bg-muted/30 p-3 text-xs">
                      {lead.ai_metadata
                        ? JSON.stringify(lead.ai_metadata, null, 2)
                        : "—"}
                    </pre>
                  </section>

                  <section>
                    <h3 className="text-sm font-semibold">
                      Linked appointments ({lead.appointments.length})
                    </h3>
                    {lead.appointments.length === 0 ? (
                      <p className="mt-2 text-sm text-muted-foreground">
                        No linked appointments.
                      </p>
                    ) : (
                      <ul className="mt-2 space-y-2">
                        {lead.appointments.map((appointment) => (
                          <li
                            key={appointment.appointment_no}
                            className="rounded-md border px-3 py-2 text-sm"
                          >
                            <Link
                              href="/dashboard/appointments"
                              className="font-medium text-primary hover:underline"
                            >
                              Appointment #{appointment.appointment_no}
                            </Link>
                            <p className="text-muted-foreground">
                              {formatDateTime(appointment.appointment_at)} ·{" "}
                              {appointment.appointment_status ?? "Open"}
                            </p>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                </div>
              )}
            </div>

            {isPending ? (
              <div className="border-t border-border px-6 py-3 text-sm text-muted-foreground">
                <Loader2 className="mr-2 inline h-4 w-4 animate-spin" />
                Saving…
              </div>
            ) : null}
          </motion.aside>
        </>
      ) : null}
    </AnimatePresence>
  );
}

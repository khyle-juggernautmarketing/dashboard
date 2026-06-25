"use server";

import { revalidatePath } from "next/cache";

import { logActivity } from "@/lib/audit/log";
import { fetchLeadById } from "@/lib/data/leads";
import { createClient } from "@/lib/supabase/server";
import type { Lead } from "@/lib/types/database";

const EDITABLE_LEAD_FIELDS = [
  "first_name",
  "last_name",
  "email",
  "phone",
  "address",
  "partner_name",
  "lead_status",
  "lead_status_date",
  "callback_scheduled_at",
  "call_made_date",
  "is_call_made",
  "is_customer_hangup",
  "is_doesnt_speak_english",
  "is_doesnt_want_appointment",
  "is_financially_disqualified",
  "is_invalid_contact_info",
  "is_left_voicemail",
  "is_no_answer",
  "is_not_interested",
  "is_not_qualified",
  "is_isa",
  "is_osa",
  "is_partner",
] as const;

export type EditableLeadField = (typeof EDITABLE_LEAD_FIELDS)[number];
export type LeadUpdateInput = Partial<Pick<Lead, EditableLeadField>>;

function pickEditableFields(input: LeadUpdateInput): Record<string, unknown> {
  const updates: Record<string, unknown> = {};

  for (const field of EDITABLE_LEAD_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(input, field)) {
      updates[field] = input[field];
    }
  }

  return updates;
}

function snapshotLead(lead: Lead): Record<string, unknown> {
  return Object.fromEntries(
    EDITABLE_LEAD_FIELDS.map((field) => [field, lead[field]]),
  );
}

export async function loadLeadsAction(
  startIso: string,
  endIso: string,
  search?: string,
  account?: string | null,
) {
  const { fetchLeads } = await import("@/lib/data/leads");
  return fetchLeads(new Date(startIso), new Date(endIso), search, account);
}

export async function loadLeadByIdAction(leadNo: number) {
  return fetchLeadById(leadNo);
}

export async function updateLeadAction(
  leadNo: number,
  input: LeadUpdateInput,
): Promise<Lead> {
  const updates = pickEditableFields(input);

  if (Object.keys(updates).length === 0) {
    throw new Error("No editable lead fields provided.");
  }

  const existing = await fetchLeadById(leadNo);
  if (!existing) {
    throw new Error("Lead not found.");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data, error } = await supabase
    .from("leads")
    .update(updates as never)
    .eq("lead_no", leadNo)
    .select("*")
    .single();

  if (error) {
    throw new Error(`Failed to update lead: ${error.message}`);
  }

  const updated = data as Lead;

  await logActivity({
    action: "lead_updated",
    userId: user?.id,
    userEmail: user?.email,
    entityType: "leads",
    entityId: String(leadNo),
    metadata: {
      before: snapshotLead(existing),
      after: snapshotLead(updated),
    },
  });

  revalidatePath("/dashboard/leads");
  revalidatePath("/dashboard");

  return updated;
}

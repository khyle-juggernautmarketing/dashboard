import {
  getEnabledAccountFilters,
  getPartnerMatchers,
} from "@/lib/data/accounts";
import { createClient } from "@/lib/supabase/server";
import type { Appointment, Lead } from "@/lib/types/database";

export interface LeadWithAppointments extends Lead {
  appointments: Appointment[];
}

function matchesSearch(lead: Lead, search: string): boolean {
  const normalized = search.trim().toLowerCase();
  if (!normalized) {
    return true;
  }

  const haystack = [
    lead.first_name,
    lead.last_name,
    lead.email,
    lead.phone,
    lead.address,
    lead.partner_name,
    lead.lead_status,
    String(lead.lead_no),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  return haystack.includes(normalized);
}

export async function fetchLeads(
  start: Date,
  end: Date,
  search?: string,
  account?: string | null,
): Promise<Lead[]> {
  const enabledAccounts = await getEnabledAccountFilters();
  const partnerMatchers = getPartnerMatchers(enabledAccounts, account);

  if (partnerMatchers.length === 0) {
    return [];
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("leads")
    .select("*")
    .gte("created_at", start.toISOString())
    .lte("created_at", end.toISOString())
    .in("partner_name", partnerMatchers)
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Failed to load leads: ${error.message}`);
  }

  const leads = (data ?? []) as Lead[];
  return search ? leads.filter((lead) => matchesSearch(lead, search)) : leads;
}

export async function fetchLeadById(
  leadNo: number,
): Promise<LeadWithAppointments | null> {
  const enabledAccounts = await getEnabledAccountFilters();
  const partnerMatchers = getPartnerMatchers(enabledAccounts);

  if (partnerMatchers.length === 0) {
    return null;
  }

  const supabase = await createClient();
  const { data: lead, error } = await supabase
    .from("leads")
    .select("*")
    .eq("lead_no", leadNo)
    .in("partner_name", partnerMatchers)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to load lead: ${error.message}`);
  }

  if (!lead) {
    return null;
  }

  const { data: appointments, error: appointmentsError } = await supabase
    .from("appointments")
    .select("*")
    .eq("lead_no", leadNo)
    .order("appointment_at", { ascending: false });

  if (appointmentsError) {
    throw new Error(
      `Failed to load lead appointments: ${appointmentsError.message}`,
    );
  }

  return {
    ...(lead as Lead),
    appointments: (appointments ?? []) as Appointment[],
  };
}

import {
  getEnabledAccountFilters,
  getPartnerMatchers,
} from "@/lib/data/accounts";
import { createClient } from "@/lib/supabase/server";
import type { Appointment } from "@/lib/types/database";

export type { AppointmentDisposition } from "@/lib/appointments/disposition";
export { getAppointmentDisposition } from "@/lib/appointments/disposition";

function matchesSearch(appointment: Appointment, search: string): boolean {
  const normalized = search.trim().toLowerCase();
  if (!normalized) {
    return true;
  }

  const haystack = [
    appointment.name,
    appointment.homeowner_phone,
    appointment.partner_name,
    appointment.appointment_status,
    appointment.appointment_notes,
    appointment.lead_no != null ? String(appointment.lead_no) : null,
    String(appointment.appointment_no),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  return haystack.includes(normalized);
}

export async function fetchAppointments(
  start: Date,
  end: Date,
  search?: string,
  account?: string | null,
): Promise<Appointment[]> {
  const enabledAccounts = await getEnabledAccountFilters();
  const partnerMatchers = getPartnerMatchers(enabledAccounts, account);

  if (partnerMatchers.length === 0) {
    return [];
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("appointments")
    .select("*")
    .gte("appointment_at", start.toISOString())
    .lte("appointment_at", end.toISOString())
    .in("partner_name", partnerMatchers)
    .order("appointment_at", { ascending: false });

  if (error) {
    throw new Error(`Failed to load appointments: ${error.message}`);
  }

  const appointments = (data ?? []) as Appointment[];
  return search
    ? appointments.filter((appointment) => matchesSearch(appointment, search))
    : appointments;
}

export async function fetchAppointmentById(
  appointmentNo: number,
): Promise<Appointment | null> {
  const enabledAccounts = await getEnabledAccountFilters();
  const partnerMatchers = getPartnerMatchers(enabledAccounts);

  if (partnerMatchers.length === 0) {
    return null;
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("appointments")
    .select("*")
    .eq("appointment_no", appointmentNo)
    .in("partner_name", partnerMatchers)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to load appointment: ${error.message}`);
  }

  return (data as Appointment | null) ?? null;
}

"use server";

import { revalidatePath } from "next/cache";

import { logActivity } from "@/lib/audit/log";
import type { AppointmentDisposition } from "@/lib/appointments/disposition";
import { fetchAppointmentById } from "@/lib/data/appointments";
import { createClient } from "@/lib/supabase/server";
import type { Appointment } from "@/lib/types/database";

export interface AppointmentUpdateInput {
  is_closed?: boolean;
  appointment_notes?: string | null;
  disposition?: AppointmentDisposition;
}

type AppointmentUpdateRow = {
  is_closed?: boolean | null;
  appointment_notes?: string | null;
  appointment_status?: string | null;
  is_follow_up?: boolean | null;
  is_bad_fit?: boolean | null;
};

function applyDisposition(
  disposition: AppointmentDisposition,
  current: Appointment,
): AppointmentUpdateRow {
  switch (disposition) {
    case "open":
      return {
        appointment_status: null,
        is_follow_up: false,
        is_bad_fit: false,
        is_closed: current.is_closed ?? false,
      };
    case "cancelled":
      return {
        appointment_status: "Cancelled",
        is_follow_up: false,
        is_bad_fit: false,
        is_closed: false,
      };
    case "follow-up":
      return {
        appointment_status: "Follow-up",
        is_follow_up: true,
        is_bad_fit: false,
        is_closed: false,
      };
    case "financially_disqualified":
      return {
        appointment_status: "Financially Disqualified",
        is_follow_up: false,
        is_bad_fit: true,
        is_closed: false,
      };
    case "closed":
      return {
        appointment_status: "Closed",
        is_follow_up: false,
        is_bad_fit: false,
        is_closed: true,
      };
    default: {
      const exhaustive: never = disposition;
      throw new Error(`Unknown disposition: ${exhaustive}`);
    }
  }
}

function snapshotAppointment(appointment: Appointment): Record<string, unknown> {
  return {
    is_closed: appointment.is_closed,
    appointment_notes: appointment.appointment_notes,
    appointment_status: appointment.appointment_status,
    is_follow_up: appointment.is_follow_up,
    is_bad_fit: appointment.is_bad_fit,
  };
}

export async function loadAppointmentsAction(
  startIso: string,
  endIso: string,
  search?: string,
  account?: string | null,
) {
  const { fetchAppointments } = await import("@/lib/data/appointments");
  return fetchAppointments(
    new Date(startIso),
    new Date(endIso),
    search,
    account,
  );
}

export async function updateAppointmentAction(
  appointmentNo: number,
  input: AppointmentUpdateInput,
): Promise<Appointment> {
  const existing = await fetchAppointmentById(appointmentNo);
  if (!existing) {
    throw new Error("Appointment not found.");
  }

  const updates: AppointmentUpdateRow = {};

  if (input.is_closed !== undefined) {
    updates.is_closed = input.is_closed;
  }

  if (input.appointment_notes !== undefined) {
    updates.appointment_notes = input.appointment_notes;
  }

  if (input.disposition !== undefined) {
    Object.assign(updates, applyDisposition(input.disposition, existing));
  }

  if (Object.keys(updates).length === 0) {
    throw new Error("No editable appointment fields provided.");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data, error } = await supabase
    .from("appointments")
    .update(updates as never)
    .eq("appointment_no", appointmentNo)
    .select("*")
    .single();

  if (error) {
    throw new Error(`Failed to update appointment: ${error.message}`);
  }

  const updated = data as Appointment;

  if (
    input.disposition === "financially_disqualified" &&
    updated.lead_no != null
  ) {
    const { error: leadError } = await supabase
      .from("leads")
      .update({ is_financially_disqualified: true } as never)
      .eq("lead_no", updated.lead_no);

    if (leadError) {
      throw new Error(
        `Failed to update linked lead disposition: ${leadError.message}`,
      );
    }
  }

  await logActivity({
    action: "appointment_updated",
    userId: user?.id,
    userEmail: user?.email,
    entityType: "appointments",
    entityId: String(appointmentNo),
    metadata: {
      before: snapshotAppointment(existing),
      after: snapshotAppointment(updated),
      lead_no: updated.lead_no,
    },
  });

  revalidatePath("/dashboard/appointments");
  revalidatePath("/dashboard/leads");
  revalidatePath("/dashboard");

  return updated;
}

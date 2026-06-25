import type { Appointment } from "@/lib/types/database";

export type AppointmentDisposition =
  | "open"
  | "cancelled"
  | "follow-up"
  | "financially_disqualified"
  | "closed";

export function getAppointmentDisposition(
  appointment: Appointment,
): AppointmentDisposition {
  if (appointment.is_closed) {
    return "closed";
  }

  if (appointment.is_follow_up) {
    return "follow-up";
  }

  if (appointment.is_bad_fit) {
    return "financially_disqualified";
  }

  if (appointment.appointment_status === "Cancelled") {
    return "cancelled";
  }

  return "open";
}

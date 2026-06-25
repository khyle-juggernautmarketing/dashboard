export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type UserRole = "member" | "admin";

export type PasswordResetStatus =
  | "pending_admin"
  | "approved"
  | "denied"
  | "completed"
  | "expired";

export type LoginHistoryAction = "login" | "logout" | "timeout";

export type ActivityAction =
  | "login"
  | "logout"
  | "login_failed"
  | "session_timeout"
  | "user_created"
  | "user_removed"
  | "role_changed"
  | "admin_password_reset"
  | "password_reset_requested"
  | "password_reset_approved"
  | "password_reset_denied"
  | "password_reset_completed"
  | "account_toggled"
  | "account_aliases_updated"
  | "accounts_synced"
  | "lead_updated"
  | "appointment_updated";

export interface Profile {
  id: string;
  email: string;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface AdAccount {
  id: string;
  account_name: string;
  partner_aliases: string[];
  is_enabled: boolean;
  last_synced_at: string | null;
  created_at: string;
}

export interface Campaign {
  campaign_no: number;
  account_name: string;
  campaign_date: string;
  amount_spent: number | null;
  leads_generated: number | null;
  total_appointments: number | null;
  cost_per_lead: number | null;
  cost_per_appointment: number | null;
  campaign_id: string | null;
  created_at: string;
}

export interface Lead {
  lead_no: number;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  partner_name: string | null;
  campaign_id: string | null;
  lead_status: string | null;
  lead_status_date: string | null;
  callback_scheduled_at: string | null;
  call_made_date: string | null;
  is_call_made: boolean | null;
  is_customer_hangup: boolean | null;
  is_doesnt_speak_english: boolean | null;
  is_doesnt_want_appointment: boolean | null;
  is_financially_disqualified: boolean | null;
  is_invalid_contact_info: boolean | null;
  is_left_voicemail: boolean | null;
  is_no_answer: boolean | null;
  is_not_interested: boolean | null;
  is_not_qualified: boolean | null;
  is_isa: boolean | null;
  is_osa: boolean | null;
  is_partner: boolean | null;
  ai_metadata: Json | null;
  created_at: string;
}

export interface Appointment {
  appointment_no: number;
  appointment_at: string;
  booked_at: string | null;
  appointment_status: string | null;
  is_bad_fit: boolean | null;
  is_closed: boolean | null;
  is_follow_up: boolean | null;
  is_self_booked: boolean | null;
  is_isa_partner: boolean | null;
  appointment_notes: string | null;
  lead_no: number | null;
  homeowner_phone: string | null;
  partner_name: string | null;
  name: string | null;
  created_at: string;
}

export interface ActivityLog {
  id: string;
  user_id: string | null;
  user_email: string | null;
  action: ActivityAction;
  entity_type: string | null;
  entity_id: string | null;
  metadata: Json | null;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
}

export interface LoginHistory {
  id: string;
  user_id: string | null;
  email: string;
  action: LoginHistoryAction;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
}

export interface LoginAttempt {
  id: string;
  email: string | null;
  ip_address: string;
  success: boolean;
  created_at: string;
}

export interface PasswordResetRequest {
  id: string;
  requester_email: string;
  status: PasswordResetStatus;
  approval_token_hash: string;
  approved_by: string | null;
  approved_at: string | null;
  denied_by: string | null;
  denied_at: string | null;
  expires_at: string;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
}

export interface AccountMetrics {
  account_name: string;
  spend: number;
  leads: number;
  appointments: number;
  cost_per_lead: number | null;
  cost_per_appointment: number | null;
}

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "14.5";
  };
  public: {
    Tables: {
      profiles: {
        Row: {
          created_at: string;
          email: string;
          id: string;
          role: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          role?: UserRole;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          email?: string;
          role?: UserRole;
          updated_at?: string;
        };
        Relationships: [];
      };
      ad_accounts: {
        Row: {
          account_name: string;
          created_at: string;
          id: string;
          is_enabled: boolean;
          last_synced_at: string | null;
          partner_aliases: string[];
        };
        Insert: {
          id?: string;
          account_name: string;
          partner_aliases?: string[];
          is_enabled?: boolean;
          last_synced_at?: string | null;
          created_at?: string;
        };
        Update: {
          account_name?: string;
          partner_aliases?: string[];
          is_enabled?: boolean;
          last_synced_at?: string | null;
        };
        Relationships: [];
      };
      campaigns: {
        Row: {
          account_name: string;
          amount_spent: number | null;
          campaign_date: string;
          campaign_no: number;
          cost_per_appointment: number | null;
          cost_per_lead: number | null;
          created_at: string;
          leads_generated: number | null;
          total_appointments: number | null;
        };
        Insert: {
          campaign_no?: number;
          account_name: string;
          campaign_date: string;
          amount_spent?: number | null;
          leads_generated?: number | null;
          total_appointments?: number | null;
          cost_per_lead?: number | null;
          cost_per_appointment?: number | null;
          campaign_id?: string | null;
          created_at?: string;
        };
        Update: {
          account_name?: string;
          campaign_date?: string;
          amount_spent?: number | null;
          leads_generated?: number | null;
          total_appointments?: number | null;
          cost_per_lead?: number | null;
          cost_per_appointment?: number | null;
          campaign_id?: string | null;
        };
        Relationships: [];
      };
      leads: {
        Row: {
          address: string | null;
          ai_metadata: Json | null;
          call_made_date: string | null;
          callback_scheduled_at: string | null;
          campaign_id: string | null;
          created_at: string;
          email: string | null;
          first_name: string | null;
          is_call_made: boolean | null;
          is_customer_hangup: boolean | null;
          is_doesnt_speak_english: boolean | null;
          is_doesnt_want_appointment: boolean | null;
          is_financially_disqualified: boolean | null;
          is_invalid_contact_info: boolean | null;
          is_isa: boolean | null;
          is_left_voicemail: boolean | null;
          is_no_answer: boolean | null;
          is_not_interested: boolean | null;
          is_not_qualified: boolean | null;
          is_osa: boolean | null;
          is_partner: boolean | null;
          last_name: string | null;
          lead_no: number;
          lead_status: string | null;
          lead_status_date: string | null;
          partner_name: string | null;
          phone: string | null;
        };
        Insert: {
          lead_no?: number;
          first_name?: string | null;
          last_name?: string | null;
          email?: string | null;
          phone?: string | null;
          address?: string | null;
          partner_name?: string | null;
          campaign_id?: string | null;
          lead_status?: string | null;
          lead_status_date?: string | null;
          callback_scheduled_at?: string | null;
          call_made_date?: string | null;
          is_call_made?: boolean | null;
          is_customer_hangup?: boolean | null;
          is_doesnt_speak_english?: boolean | null;
          is_doesnt_want_appointment?: boolean | null;
          is_financially_disqualified?: boolean | null;
          is_invalid_contact_info?: boolean | null;
          is_left_voicemail?: boolean | null;
          is_no_answer?: boolean | null;
          is_not_interested?: boolean | null;
          is_not_qualified?: boolean | null;
          is_isa?: boolean | null;
          is_osa?: boolean | null;
          is_partner?: boolean | null;
          ai_metadata?: Json | null;
          created_at?: string;
        };
        Update: {
          first_name?: string | null;
          last_name?: string | null;
          email?: string | null;
          phone?: string | null;
          address?: string | null;
          partner_name?: string | null;
          campaign_id?: string | null;
          lead_status?: string | null;
          lead_status_date?: string | null;
          callback_scheduled_at?: string | null;
          call_made_date?: string | null;
          is_call_made?: boolean | null;
          is_customer_hangup?: boolean | null;
          is_doesnt_speak_english?: boolean | null;
          is_doesnt_want_appointment?: boolean | null;
          is_financially_disqualified?: boolean | null;
          is_invalid_contact_info?: boolean | null;
          is_left_voicemail?: boolean | null;
          is_no_answer?: boolean | null;
          is_not_interested?: boolean | null;
          is_not_qualified?: boolean | null;
          is_isa?: boolean | null;
          is_osa?: boolean | null;
          is_partner?: boolean | null;
          ai_metadata?: Json | null;
        };
        Relationships: [];
      };
      appointments: {
        Row: {
          appointment_at: string;
          appointment_no: number;
          appointment_notes: string | null;
          appointment_status: string | null;
          booked_at: string | null;
          created_at: string;
          homeowner_phone: string | null;
          is_bad_fit: boolean | null;
          is_closed: boolean | null;
          is_follow_up: boolean | null;
          is_isa_partner: boolean | null;
          is_self_booked: boolean | null;
          lead_no: number | null;
          partner_name: string | null;
          name: string | null;
        };
        Insert: {
          appointment_no?: number;
          appointment_at: string;
          booked_at?: string | null;
          appointment_status?: string | null;
          is_bad_fit?: boolean | null;
          is_closed?: boolean | null;
          is_follow_up?: boolean | null;
          is_self_booked?: boolean | null;
          is_isa_partner?: boolean | null;
          appointment_notes?: string | null;
          lead_no?: number | null;
          homeowner_phone?: string | null;
          partner_name?: string | null;
          name?: string | null;
          created_at?: string;
        };
        Update: {
          appointment_at?: string;
          booked_at?: string | null;
          appointment_status?: string | null;
          is_bad_fit?: boolean | null;
          is_closed?: boolean | null;
          is_follow_up?: boolean | null;
          is_self_booked?: boolean | null;
          is_isa_partner?: boolean | null;
          appointment_notes?: string | null;
          lead_no?: number | null;
          homeowner_phone?: string | null;
          partner_name?: string | null;
          name?: string | null;
        };
        Relationships: [];
      };
      activity_logs: {
        Row: {
          id: string;
          user_id: string | null;
          user_email: string | null;
          action: string;
          entity_type: string | null;
          entity_id: string | null;
          metadata: Json;
          ip_address: string | null;
          user_agent: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          user_email?: string | null;
          action: string;
          entity_type?: string | null;
          entity_id?: string | null;
          metadata?: Json;
          ip_address?: string | null;
          user_agent?: string | null;
          created_at?: string;
        };
        Update: {
          metadata?: Json | null;
        };
        Relationships: [];
      };
      login_history: {
        Row: {
          action: string;
          created_at: string;
          email: string;
          id: string;
          ip_address: string | null;
          user_agent: string | null;
          user_id: string | null;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          email: string;
          action: string;
          ip_address?: string | null;
          user_agent?: string | null;
          created_at?: string;
        };
        Update: {
          user_id?: string | null;
          email?: string;
          action?: string;
          ip_address?: string | null;
          user_agent?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      password_reset_requests: {
        Row: {
          approval_token_hash: string;
          approved_at: string | null;
          approved_by: string | null;
          created_at: string;
          denied_at: string | null;
          denied_by: string | null;
          expires_at: string;
          id: string;
          ip_address: string | null;
          requester_email: string;
          status: string;
          user_agent: string | null;
        };
        Insert: {
          id?: string;
          requester_email: string;
          status?: string;
          approval_token_hash: string;
          approved_by?: string | null;
          approved_at?: string | null;
          denied_by?: string | null;
          denied_at?: string | null;
          expires_at: string;
          ip_address?: string | null;
          user_agent?: string | null;
          created_at?: string;
        };
        Update: {
          status?: string;
          approved_by?: string | null;
          approved_at?: string | null;
          denied_by?: string | null;
          denied_at?: string | null;
        };
        Relationships: [];
      };
      login_attempts: {
        Row: {
          created_at: string;
          email: string | null;
          id: string;
          ip_address: string;
          success: boolean;
        };
        Insert: {
          id?: string;
          email?: string | null;
          ip_address: string;
          success: boolean;
          created_at?: string;
        };
        Update: {
          email?: string | null;
          ip_address?: string;
          success?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      view_campaign_metrics_calculated: {
        Row: {
          account_name: string | null;
          amount_spent: number | null;
          calculated_cost_per_appointment: number | null;
          calculated_cost_per_lead: number | null;
          campaign_date: string | null;
          campaign_no: number | null;
          leads_generated: number | null;
          total_appointments: number | null;
        };
        Relationships: [];
      };
    };
    Functions: {
      check_login_rate_limit: {
        Args: {
          p_email: string;
          p_ip: string;
          p_max_failures: number;
          p_lockout_minutes: number;
        };
        Returns: Json;
      };
      complete_password_reset_requests: {
        Args: { p_email: string };
        Returns: null;
      };
      create_password_reset_request: {
        Args: {
          p_email: string;
          p_token_hash: string;
          p_expires_at: string;
          p_ip_address: string | null;
          p_user_agent: string | null;
        };
        Returns: string;
      };
      get_admin_emails: { Args: never; Returns: string[] };
      get_pending_reset_by_token: {
        Args: { p_token_hash: string };
        Returns: Json;
      };
      insert_activity_log: {
        Args: {
          p_user_id: string | null;
          p_user_email: string | null;
          p_action: string;
          p_entity_type: string | null;
          p_entity_id: string | null;
          p_metadata: Json;
          p_ip_address: string;
          p_user_agent: string;
        };
        Returns: null;
      };
      insert_login_history: {
        Args: {
          p_user_id: string | null;
          p_email: string;
          p_action: string;
          p_ip_address: string;
          p_user_agent: string;
        };
        Returns: null;
      };
      is_admin: { Args: never; Returns: boolean };
      list_profiles_for_admin: {
        Args: never;
        Returns: {
          created_at: string;
          email: string;
          id: string;
          role: string;
          updated_at: string;
        }[];
      };
      record_login_attempt: {
        Args: {
          p_email: string;
          p_ip: string;
          p_success: boolean;
        };
        Returns: null;
      };
      update_password_reset_request: {
        Args: {
          p_id: string;
          p_status: string;
          p_actor_id: string;
        };
        Returns: Json;
      };
      user_has_profile: { Args: never; Returns: boolean };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

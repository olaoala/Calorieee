// Generated from the live Supabase project ("caloriees") on 2026-12-05 with
// Supabase's type generator, plus the 20261205 slot-time migration. Regenerate after every database migration so the
// compiler keeps the app's queries in line with the real tables and functions.

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "14.18";
  };
  public: {
    Tables: {
      meal_plan_items: {
        Row: { id: string; plan_id: string; position: number; template_id: string };
        Insert: { id?: string; plan_id: string; position?: number; template_id: string };
        Update: { id?: string; plan_id?: string; position?: number; template_id?: string };
        Relationships: [
          {
            foreignKeyName: "meal_plan_items_plan_id_fkey";
            columns: ["plan_id"];
            isOneToOne: false;
            referencedRelation: "meal_plans";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "meal_plan_items_template_id_fkey";
            columns: ["template_id"];
            isOneToOne: false;
            referencedRelation: "meal_templates";
            referencedColumns: ["id"];
          },
        ];
      };
      meal_plans: {
        Row: {
          created_at: string;
          id: string;
          last_used_at: string | null;
          name: string;
          type: string | null;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          last_used_at?: string | null;
          name: string;
          type?: string | null;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          last_used_at?: string | null;
          name?: string;
          type?: string | null;
          user_id?: string;
        };
        Relationships: [];
      };
      meal_schedule: {
        Row: {
          id: string;
          label: string;
          position: number;
          remind: boolean;
          time: string | null;
          type: string;
          user_id: string;
        };
        Insert: {
          id?: string;
          label: string;
          position: number;
          remind?: boolean;
          time?: string | null;
          type: string;
          user_id: string;
        };
        Update: {
          id?: string;
          label?: string;
          position?: number;
          remind?: boolean;
          time?: string | null;
          type?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      meal_templates: {
        Row: {
          calories: number;
          carbs_g: number | null;
          created_at: string;
          fat_g: number | null;
          fiber_g: number | null;
          id: string;
          name: string;
          protein_g: number | null;
          serving_qty: number | null;
          serving_unit: string | null;
          sodium_mg: number | null;
          source: string | null;
          source_id: string | null;
          sugar_g: number | null;
          type: string;
          user_id: string;
        };
        Insert: {
          calories: number;
          carbs_g?: number | null;
          created_at?: string;
          fat_g?: number | null;
          fiber_g?: number | null;
          id?: string;
          name: string;
          protein_g?: number | null;
          serving_qty?: number | null;
          serving_unit?: string | null;
          sodium_mg?: number | null;
          source?: string | null;
          source_id?: string | null;
          sugar_g?: number | null;
          type: string;
          user_id: string;
        };
        Update: {
          calories?: number;
          carbs_g?: number | null;
          created_at?: string;
          fat_g?: number | null;
          fiber_g?: number | null;
          id?: string;
          name?: string;
          protein_g?: number | null;
          serving_qty?: number | null;
          serving_unit?: string | null;
          sodium_mg?: number | null;
          source?: string | null;
          source_id?: string | null;
          sugar_g?: number | null;
          type?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      meals: {
        Row: {
          calories: number;
          carbs_g: number | null;
          created_at: string;
          date: string;
          fat_g: number | null;
          fiber_g: number | null;
          id: string;
          name: string;
          protein_g: number | null;
          schedule_id: string | null;
          serving_qty: number | null;
          serving_unit: string | null;
          sodium_mg: number | null;
          source: string | null;
          source_id: string | null;
          sugar_g: number | null;
          type: string;
          user_id: string;
        };
        Insert: {
          calories: number;
          carbs_g?: number | null;
          created_at?: string;
          date: string;
          fat_g?: number | null;
          fiber_g?: number | null;
          id?: string;
          name: string;
          protein_g?: number | null;
          schedule_id?: string | null;
          serving_qty?: number | null;
          serving_unit?: string | null;
          sodium_mg?: number | null;
          source?: string | null;
          source_id?: string | null;
          sugar_g?: number | null;
          type: string;
          user_id: string;
        };
        Update: {
          calories?: number;
          carbs_g?: number | null;
          created_at?: string;
          date?: string;
          fat_g?: number | null;
          fiber_g?: number | null;
          id?: string;
          name?: string;
          protein_g?: number | null;
          schedule_id?: string | null;
          serving_qty?: number | null;
          serving_unit?: string | null;
          sodium_mg?: number | null;
          source?: string | null;
          source_id?: string | null;
          sugar_g?: number | null;
          type?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "meals_schedule_id_fkey";
            columns: ["schedule_id"];
            isOneToOne: false;
            referencedRelation: "meal_schedule";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          created_at: string;
          daily_goal: number;
          full_name: string | null;
          goal_type: string;
          id: string;
          onboarded: boolean;
          timezone: string;
          water_target: number;
          weight_goal_kg: number | null;
        };
        Insert: {
          created_at?: string;
          daily_goal?: number;
          full_name?: string | null;
          goal_type?: string;
          id: string;
          onboarded?: boolean;
          timezone?: string;
          water_target?: number;
          weight_goal_kg?: number | null;
        };
        Update: {
          created_at?: string;
          daily_goal?: number;
          full_name?: string | null;
          goal_type?: string;
          id?: string;
          onboarded?: boolean;
          timezone?: string;
          water_target?: number;
          weight_goal_kg?: number | null;
        };
        Relationships: [];
      };
      push_subscriptions: {
        Row: { auth: string; created_at: string; endpoint: string; id: string; p256dh: string; user_id: string };
        Insert: { auth: string; created_at?: string; endpoint: string; id?: string; p256dh: string; user_id: string };
        Update: {
          auth?: string;
          created_at?: string;
          endpoint?: string;
          id?: string;
          p256dh?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      reminders: {
        Row: {
          created_at: string;
          enabled: boolean;
          id: string;
          label: string;
          last_sent_date: string | null;
          schedule_id: string | null;
          time: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          enabled?: boolean;
          id?: string;
          label: string;
          last_sent_date?: string | null;
          schedule_id?: string | null;
          time: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          enabled?: boolean;
          id?: string;
          label?: string;
          last_sent_date?: string | null;
          schedule_id?: string | null;
          time?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      water_logs: {
        Row: { created_at: string; cups: number; date: string; id: string; user_id: string };
        Insert: { created_at?: string; cups?: number; date: string; id?: string; user_id: string };
        Update: { created_at?: string; cups?: number; date?: string; id?: string; user_id?: string };
        Relationships: [];
      };
      weight_logs: {
        Row: { created_at: string; date: string; id: string; user_id: string; weight_kg: number };
        Insert: { created_at?: string; date: string; id?: string; user_id: string; weight_kg: number };
        Update: { created_at?: string; date?: string; id?: string; user_id?: string; weight_kg?: number };
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      apply_meal_plan: {
        Args: { p_plan_id: string; p_target_date: string };
        Returns: number;
      };
      log_meal_items: {
        Args: {
          p_dates: string[];
          p_type: string;
          p_items: Json;
          p_schedule_id?: string;
          p_plan_id?: string;
        };
        Returns: number;
      };
      save_reusable_meal: {
        Args: { p_plan_id: string | null; p_name: string; p_type: string; p_items: Json };
        Returns: string;
      };
      replace_meal_schedule: {
        Args: { items: Json };
        Returns: Database["public"]["Tables"]["meal_schedule"]["Row"][];
      };
      save_meal_schedule: {
        Args: { items: Json };
        Returns: Database["public"]["Tables"]["meal_schedule"]["Row"][];
      };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};

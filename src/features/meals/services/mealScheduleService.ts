import { createClient } from "@/lib/supabase/client";
import type { MealScheduleItem, MealType } from "@/lib/types";

export const DEFAULT_MEAL_SCHEDULE: Omit<MealScheduleItem, "id" | "user_id" | "position">[] = [
  { type: "breakfast", label: "Breakfast" },
  { type: "snack", label: "Snack" },
  { type: "lunch", label: "Lunch" },
  { type: "dinner", label: "Dinner" },
];

export async function getMealSchedule(userId: string): Promise<MealScheduleItem[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("meal_schedule")
    .select("*")
    .eq("user_id", userId)
    .order("position", { ascending: true });

  if (error) throw error;
  return (data ?? []) as MealScheduleItem[];
}

// Replaces the caller's whole schedule in ONE database transaction
// (replace_meal_schedule). If anything fails, the previous schedule is kept.
export async function replaceMealSchedule(
  _userId: string,
  items: { type: MealType; label: string }[]
): Promise<MealScheduleItem[]> {
  const supabase = createClient();
  const { data, error } = await supabase.rpc("replace_meal_schedule", {
    items: items.map(({ type, label }) => ({ type, label })),
  });

  if (error) throw error;
  return ((data ?? []) as MealScheduleItem[]).sort((a, b) => a.position - b.position);
}

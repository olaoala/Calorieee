import { createClient } from "@/lib/supabase/client";
import type { MealScheduleDraft, MealScheduleItem } from "@/lib/types";

export const DEFAULT_MEAL_SCHEDULE: Omit<MealScheduleItem, "id" | "user_id" | "position">[] = [
  { type: "breakfast", label: "Breakfast", time: null, remind: false },
  { type: "snack", label: "Snack", time: null, remind: false },
  { type: "lunch", label: "Lunch", time: null, remind: false },
  { type: "dinner", label: "Dinner", time: null, remind: false },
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

// Saves the caller's whole schedule in ONE database transaction
// (save_meal_schedule). Existing slots keep their IDs, so meals logged to a
// slot stay linked; a slot with a time and "remind me" gets its own reminder.
// Placeholder IDs ("default-…", "new-…") are sent as new slots.
export async function saveMealSchedule(items: MealScheduleDraft[]): Promise<MealScheduleItem[]> {
  const supabase = createClient();
  const { data, error } = await supabase.rpc("save_meal_schedule", {
    items: items.map(({ id, type, label, time, remind }) => ({
      ...(id && isRealId(id) ? { id } : {}),
      type,
      label,
      time,
      remind: Boolean(time) && remind,
    })),
  });

  if (error) throw error;
  return ((data ?? []) as MealScheduleItem[]).sort((a, b) => a.position - b.position);
}

function isRealId(id: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
}

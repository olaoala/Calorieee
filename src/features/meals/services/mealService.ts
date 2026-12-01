import { createClient } from "@/lib/supabase/client";
import { assertDateKey } from "@/lib/date";
import type { LoggedFoodInput, Meal, MealType } from "@/lib/types";

export async function getMealsForDate(userId: string, date: string): Promise<Meal[]> {
  assertDateKey(date);
  const supabase = createClient();
  const { data, error } = await supabase
    .from("meals")
    .select("*")
    .eq("user_id", userId)
    .eq("date", date)
    .order("created_at", { ascending: true });

  if (error) throw error;
  return data as Meal[];
}

export async function getMealsForRange(
  userId: string,
  startDate: string,
  endDate: string
): Promise<Meal[]> {
  assertDateKey(startDate);
  assertDateKey(endDate);
  if (startDate > endDate) {
    throw new RangeError("Start date must be on or before end date.");
  }
  const supabase = createClient();
  const { data, error } = await supabase
    .from("meals")
    .select("*")
    .eq("user_id", userId)
    .gte("date", startDate)
    .lte("date", endDate)
    .order("date", { ascending: false })
    .order("created_at", { ascending: true });

  if (error) throw error;
  return data as Meal[];
}

export async function addMealForDate(
  userId: string,
  date: string,
  type: MealType,
  input: LoggedFoodInput,
  scheduleId?: string
): Promise<void> {
  assertDateKey(date);
  const supabase = createClient();
  const { error } = await supabase.from("meals").insert({
    user_id: userId,
    date,
    type,
    name: input.name,
    calories: input.calories,
    protein_g: input.protein_g,
    carbs_g: input.carbs_g,
    fat_g: input.fat_g,
    fiber_g: input.fiber_g,
    sugar_g: input.sugar_g,
    sodium_mg: input.sodium_mg,
    source: input.source,
    source_id: input.source_id,
    serving_qty: input.serving_qty,
    serving_unit: input.serving_unit,
    ...(scheduleId ? { schedule_id: scheduleId } : {}),
  });

  if (error) throw error;
}

export async function removeMeal(id: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase.from("meals").delete().eq("id", id);
  if (error) throw error;
}

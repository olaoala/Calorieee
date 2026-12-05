import { createClient } from "@/lib/supabase/client";
import { assertDateKey } from "@/lib/date";
import type { LoggedFoodInput, MealTemplate, MealType, ReusableMeal } from "@/lib/types";
import type { Json } from "@/lib/supabase/database.types";

/** Deletes a reusable meal and the food items it held. Logged meals are kept. */
export async function deletePlan(planId: string): Promise<void> {
  const supabase = createClient();
  const { data: links, error: readError } = await supabase
    .from("meal_plan_items")
    .select("template_id")
    .eq("plan_id", planId);
  if (readError) throw readError;
  const { error } = await supabase.from("meal_plans").delete().eq("id", planId);
  if (error) throw error;
  const templateIds = (links ?? []).map((l) => l.template_id);
  if (templateIds.length > 0) {
    // Best effort: the meal itself is already gone, so don't fail the delete.
    await supabase.from("meal_templates").delete().in("id", templateIds);
  }
}

// ---------- Reusable meals (Dec 2026) ----------

type TemplateRow = MealTemplate & { position?: number };

function toItem(t: MealTemplate): LoggedFoodInput {
  return {
    name: t.name,
    calories: t.calories,
    protein_g: t.protein_g,
    carbs_g: t.carbs_g,
    fat_g: t.fat_g,
    fiber_g: t.fiber_g,
    sugar_g: t.sugar_g,
    sodium_mg: t.sodium_mg,
    source: t.source,
    source_id: t.source_id,
    serving_qty: t.serving_qty,
    serving_unit: t.serving_unit,
  };
}

/** Every reusable meal with its items, in one request. */
export async function getReusableMeals(userId: string): Promise<ReusableMeal[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("meal_plans")
    .select("id, name, type, last_used_at, created_at, meal_plan_items(position, template:meal_templates(*))")
    .eq("user_id", userId)
    .order("created_at", { ascending: true });
  if (error) throw error;
  type Row = {
    id: string;
    name: string;
    type: MealType | null;
    last_used_at: string | null;
    meal_plan_items: { position: number; template: TemplateRow | null }[];
  };
  return ((data ?? []) as unknown as Row[]).map((row) => ({
    id: row.id,
    name: row.name,
    type: row.type,
    last_used_at: row.last_used_at,
    items: [...row.meal_plan_items]
      .sort((a, b) => a.position - b.position)
      .flatMap((i) => (i.template ? [toItem(i.template)] : [])),
  }));
}

/** Creates (id null) or replaces a reusable meal in one transaction. Returns its id. */
export async function saveReusableMeal(
  id: string | null,
  name: string,
  type: MealType,
  items: LoggedFoodInput[]
): Promise<string> {
  const supabase = createClient();
  const { data, error } = await supabase.rpc("save_reusable_meal", {
    p_plan_id: id,
    p_name: name,
    p_type: type,
    p_items: items as unknown as Json,
  });
  if (error) throw error;
  return data as string;
}

/**
 * Logs items to one or more days in one transaction (all days or none).
 * planId only records that a reusable meal was used, for suggestion order.
 */
export async function logMealItems(
  dates: string[],
  type: MealType,
  items: LoggedFoodInput[],
  options: { scheduleId?: string; planId?: string } = {}
): Promise<number> {
  dates.forEach(assertDateKey);
  const supabase = createClient();
  const { data, error } = await supabase.rpc("log_meal_items", {
    p_dates: dates,
    p_type: type,
    p_items: items as unknown as Json,
    ...(options.scheduleId ? { p_schedule_id: options.scheduleId } : {}),
    ...(options.planId ? { p_plan_id: options.planId } : {}),
  });
  if (error) throw error;
  return (data as number) ?? 0;
}

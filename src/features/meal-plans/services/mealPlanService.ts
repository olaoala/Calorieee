import { createClient } from "@/lib/supabase/client";
import { assertDateKey } from "@/lib/date";
import type { LoggedFoodInput, MealPlan, MealPlanItemWithTemplate, MealTemplate, MealType } from "@/lib/types";

export async function getPlans(userId: string): Promise<MealPlan[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("meal_plans")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return (data ?? []) as MealPlan[];
}

export async function createPlan(userId: string, name: string): Promise<MealPlan> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("meal_plans")
    .insert({ user_id: userId, name })
    .select("*")
    .single();
  if (error) throw error;
  return data as MealPlan;
}

export async function renamePlan(planId: string, name: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase.from("meal_plans").update({ name }).eq("id", planId);
  if (error) throw error;
}

// Deleting a plan cascades to its meal_plan_items (on delete cascade), but
// leaves the templates themselves — they can still be reused in other plans.
export async function deletePlan(planId: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase.from("meal_plans").delete().eq("id", planId);
  if (error) throw error;
}

// A plan's items joined with the template each one points at, in saved
// order. Supabase's embedded-resource select does the join in one request;
// RLS still requires the caller to own both the plan row (outer query) and
// each template row (the plan_id/template_id policy on meal_plan_items).
export async function getPlanItems(planId: string): Promise<MealPlanItemWithTemplate[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("meal_plan_items")
    .select("id, plan_id, template_id, position, template:meal_templates(*)")
    .eq("plan_id", planId)
    .order("position", { ascending: true });
  if (error) throw error;
  return (data ?? []) as unknown as MealPlanItemWithTemplate[];
}

export async function createTemplate(
  userId: string,
  type: MealType,
  input: LoggedFoodInput
): Promise<MealTemplate> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("meal_templates")
    .insert({
      user_id: userId,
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
    })
    .select("*")
    .single();
  if (error) throw error;
  return data as MealTemplate;
}

// Replaces a plan's whole item list in one go (delete-all-then-reinsert,
// the same pattern mealScheduleService uses for meal_schedule), so
// reordering, adding, and removing items are all just "save this new
// order" rather than separate operations with their own race conditions.
export async function replacePlanItems(planId: string, templateIds: string[]): Promise<void> {
  const supabase = createClient();
  const { error: deleteError } = await supabase
    .from("meal_plan_items")
    .delete()
    .eq("plan_id", planId);
  if (deleteError) throw deleteError;

  if (templateIds.length === 0) return;
  const { error } = await supabase.from("meal_plan_items").insert(
    templateIds.map((template_id, position) => ({ plan_id: planId, template_id, position }))
  );
  if (error) throw error;
}

// Atomic apply: one database round trip, one transaction, snapshot
// semantics (editing the plan later never changes meals already applied).
// Always appends — it never touches meals already logged for that date.
export async function applyPlanToDate(planId: string, date: string): Promise<number> {
  assertDateKey(date);
  const supabase = createClient();
  const { data, error } = await supabase.rpc("apply_meal_plan", {
    p_plan_id: planId,
    p_target_date: date,
  });
  if (error) throw error;
  return (data as number) ?? 0;
}

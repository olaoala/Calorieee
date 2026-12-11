export type MealType = "breakfast" | "lunch" | "dinner" | "snack";
export type GoalType = "lose" | "maintain" | "gain";

// Where a nutrition value came from. "manual" means the user typed the
// calorie count directly with no macro data attached.
export type FoodSource = "usda" | "off" | "local" | "manual";

// Shared across a logged meal and a reusable template: a snapshot of
// nutrition values plus where they came from. Every nutrient is
// independently nullable — a provider or manual entry may not supply all
// of them, and an unknown value stays null rather than being invented.
// See ARCHITECTURE-AND-REMEDIATION-PLAN.md section 4.
export interface NutritionFields {
  protein_g: number | null;
  carbs_g: number | null;
  fat_g: number | null;
  fiber_g: number | null;
  sugar_g: number | null;
  sodium_mg: number | null;
  source: FoodSource | null;
  source_id: string | null;
  serving_qty: number | null;
  serving_unit: string | null;
}

export const EMPTY_NUTRITION: NutritionFields = {
  protein_g: null,
  carbs_g: null,
  fat_g: null,
  fiber_g: null,
  sugar_g: null,
  sodium_mg: null,
  source: null,
  source_id: null,
  serving_qty: null,
  serving_unit: null,
};

export interface Profile {
  id: string;
  full_name: string | null;
  daily_goal: number;
  goal_type: GoalType;
  water_target: number;
  weight_goal_kg: number | null;
  onboarded: boolean;
  timezone: string;
}

export interface WaterLog {
  id: string;
  user_id: string;
  date: string; // YYYY-MM-DD
  cups: number;
}

export interface WeightLog {
  id: string;
  user_id: string;
  date: string; // YYYY-MM-DD
  weight_kg: number;
}

export interface Meal extends NutritionFields {
  id: string;
  user_id: string;
  date: string; // YYYY-MM-DD
  type: MealType;
  schedule_id: string | null;
  name: string;
  calories: number;
}

// What logging a food (from search or manually) hands to the meals/
// templates services. Keeping this as one object instead of positional
// arguments is what let nutrition fields fold into meal logging and saved
// plans without every call site growing a long, easy-to-mis-order
// parameter list.
export interface LoggedFoodInput extends NutritionFields {
  name: string;
  calories: number;
}

export interface MealTemplate extends NutritionFields {
  id: string;
  user_id: string;
  name: string;
  type: MealType;
  calories: number;
}

export interface MealPlan {
  id: string;
  user_id: string;
  name: string;
  /** Meal type the reusable meal is for; null for plans made before Dec 2026. */
  type?: MealType | null;
  /** Last time it was logged; used to order suggestions. */
  last_used_at?: string | null;
}

/** A reusable meal with its food items, ready to log or edit. */
export interface ReusableMeal {
  id: string;
  name: string;
  type: MealType | null;
  last_used_at: string | null;
  items: LoggedFoodInput[];
}

export interface MealPlanItem {
  id: string;
  plan_id: string;
  template_id: string;
  position: number;
}

// A plan item joined with the template it points at, for display/editing.
export interface MealPlanItemWithTemplate extends MealPlanItem {
  template: MealTemplate;
}

export interface MealScheduleItem {
  id: string;
  user_id: string;
  position: number;
  type: MealType;
  label: string;
  /** Usual time for this slot, "HH:MM" (24h), or null. */
  time: string | null;
  /** When true and `time` is set, the slot has its own reminder. */
  remind: boolean;
}

/** What the app sends when saving a slot; `id` is omitted for new slots. */
export interface MealScheduleDraft {
  id?: string;
  type: MealType;
  label: string;
  time: string | null;
  remind: boolean;
}

export interface Reminder {
  id: string;
  user_id: string;
  time: string; // HH:MM
  label: string;
  enabled: boolean;
  last_sent_date: string | null; // YYYY-MM-DD
  /** Set when the reminder comes from a meal schedule slot. */
  schedule_id: string | null;
}

export interface PushSubscriptionRow {
  id: string;
  user_id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
}

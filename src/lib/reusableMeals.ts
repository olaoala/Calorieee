import { addCalendarDays, isValidDateKey } from "@/lib/date";
import type { LoggedFoodInput, MealType, ReusableMeal } from "@/lib/types";

export const MAX_APPLY_DAYS = 62;

/** "Apply to" choices; dates are YYYY-MM-DD day keys in the user's timezone. */
export type ApplyRange =
  | { kind: "day"; date: string }
  | { kind: "next7"; from: string }
  | { kind: "restOfWeek"; from: string }
  | { kind: "custom"; from: string; to: string; weekdays: number[] };

/** Day of week for a day key, 0 = Sunday … 6 = Saturday (timezone-free). */
export function weekdayOf(dateKey: string): number {
  const [y, m, d] = dateKey.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

/**
 * The days an "Apply to" choice covers, in order. "restOfWeek" runs to the
 * coming Sunday (weeks start Monday). Custom ranges keep only the ticked
 * weekdays and stop at MAX_APPLY_DAYS; an inverted or invalid range is empty.
 */
export function datesForRange(range: ApplyRange): string[] {
  switch (range.kind) {
    case "day":
      return isValidDateKey(range.date) ? [range.date] : [];
    case "next7":
      return Array.from({ length: 7 }, (_, i) => addCalendarDays(range.from, i));
    case "restOfWeek": {
      const toSunday = (7 - weekdayOf(range.from)) % 7;
      return Array.from({ length: toSunday + 1 }, (_, i) => addCalendarDays(range.from, i));
    }
    case "custom": {
      if (!isValidDateKey(range.from) || !isValidDateKey(range.to) || range.to < range.from) return [];
      const days: string[] = [];
      for (let d = range.from; d <= range.to && days.length < MAX_APPLY_DAYS; d = addCalendarDays(d, 1)) {
        if (range.weekdays.includes(weekdayOf(d))) days.push(d);
      }
      return days;
    }
  }
}

/** True when a custom range was longer than MAX_APPLY_DAYS and got cut. */
export function customRangeTruncated(range: ApplyRange): boolean {
  if (range.kind !== "custom") return false;
  const days = datesForRange(range);
  return days.length === MAX_APPLY_DAYS && days[days.length - 1] < range.to;
}

/**
 * Suggestions for the add-meal sheet: meals for this meal type first, then
 * the rest; within each, most recently used first, then by name.
 */
export function rankSuggestions(meals: ReusableMeal[], type: MealType | null): ReusableMeal[] {
  return [...meals]
    .filter((m) => m.items.length > 0)
    .sort((a, b) => {
      const typeA = type && a.type === type ? 0 : 1;
      const typeB = type && b.type === type ? 0 : 1;
      if (typeA !== typeB) return typeA - typeB;
      const usedA = a.last_used_at ?? "";
      const usedB = b.last_used_at ?? "";
      if (usedA !== usedB) return usedA < usedB ? 1 : -1;
      return a.name.localeCompare(b.name);
    });
}

export function totalCalories(items: LoggedFoodInput[]): number {
  return items.reduce((sum, i) => sum + (Number.isFinite(i.calories) ? i.calories : 0), 0);
}

/**
 * Changing an item's calories by hand scales its known nutrients by the same
 * ratio, so protein etc. stay consistent with the new portion.
 */
export function withCalories(item: LoggedFoodInput, calories: number): LoggedFoodInput {
  const safe = Math.max(0, Math.round(calories));
  if (item.calories <= 0) return { ...item, calories: safe };
  const ratio = safe / item.calories;
  const scale = (v: number | null) => (v === null ? null : Math.round(v * ratio * 10) / 10);
  return {
    ...item,
    calories: safe,
    protein_g: scale(item.protein_g),
    carbs_g: scale(item.carbs_g),
    fat_g: scale(item.fat_g),
    fiber_g: scale(item.fiber_g),
    sugar_g: scale(item.sugar_g),
    sodium_mg: scale(item.sodium_mg),
    serving_qty: item.serving_qty === null ? null : Math.round(item.serving_qty * ratio * 10) / 10,
  };
}

/**
 * Reusable meals matching a search: every word typed must appear in the
 * meal's name or one of its items ("jollof chick" finds "Jollof lunch" with
 * Chicken). Best-ranked first.
 */
export function searchReusableMeals(meals: ReusableMeal[], query: string, type: MealType | null): ReusableMeal[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  return rankSuggestions(meals, type).filter((meal) => {
    const text = [meal.name, ...meal.items.map((i) => i.name)].join(" ").toLowerCase();
    return words.every((w) => text.includes(w));
  });
}

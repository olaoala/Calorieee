"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { getCurrentUser } from "@/features/auth/services/authService";
import {
  addMealForDate,
  getMealsForDate,
  removeMeal as removeMealById,
} from "@/features/meals/services/mealService";
import type { LoggedFoodInput, Meal, MealType } from "@/lib/types";

export interface MacroTotals {
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  // How many of today's meals actually contributed a value to each total —
  // 0 means "no macro data for anything logged today", which the UI should
  // show differently from "you had zero grams of this".
  proteinCount: number;
  carbsCount: number;
  fatCount: number;
}

function sumMacro(meals: Meal[], pick: (m: Meal) => number | null) {
  let total = 0;
  let count = 0;
  for (const meal of meals) {
    const value = pick(meal);
    if (value !== null) {
      total += value;
      count += 1;
    }
  }
  return { total, count };
}

export function useMealsForDate(date: string) {
  const [userId, setUserId] = useState<string | null>(null);
  const [meals, setMeals] = useState<Meal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!date) {
      setMeals([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const user = await getCurrentUser();
      if (!user) {
        setLoading(false);
        return;
      }
      setUserId(user.id);
      setMeals(await getMealsForDate(user.id, date));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load meals.");
    } finally {
      setLoading(false);
    }
  }, [date]);

  useEffect(() => {
    load();
  }, [load]);

  const total = useMemo(() => meals.reduce((sum, meal) => sum + meal.calories, 0), [meals]);

  const macros = useMemo<MacroTotals>(() => {
    const protein = sumMacro(meals, (m) => m.protein_g);
    const carbs = sumMacro(meals, (m) => m.carbs_g);
    const fat = sumMacro(meals, (m) => m.fat_g);
    return {
      protein_g: protein.total,
      carbs_g: carbs.total,
      fat_g: fat.total,
      proteinCount: protein.count,
      carbsCount: carbs.count,
      fatCount: fat.count,
    };
  }, [meals]);

  const addMeal = useCallback(
    async (type: MealType, input: LoggedFoodInput, scheduleId?: string) => {
      if (!userId) return;
      await addMealForDate(userId, date, type, input, scheduleId);
      await load();
    },
    [date, load, userId]
  );

  const removeMeal = useCallback(
    async (id: string) => {
      await removeMealById(id);
      await load();
    },
    [load]
  );

  return { userId, meals, total, macros, loading, error, reload: load, addMeal, removeMeal };
}

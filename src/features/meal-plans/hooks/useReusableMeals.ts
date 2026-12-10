"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { trackLoading } from "@/lib/loadingBus";
import {
  deletePlan,
  getReusableMeals,
  logMealItems,
  saveReusableMeal,
} from "@/features/meal-plans/services/mealPlanService";
import type { LoggedFoodInput, MealType, ReusableMeal } from "@/lib/types";

export interface ReusableMealsApi {
  meals: ReusableMeal[];
  loading: boolean;
  error: string | null;
  save: (id: string | null, name: string, type: MealType, items: LoggedFoodInput[]) => Promise<string>;
  remove: (id: string) => Promise<void>;
  log: (
    dates: string[],
    type: MealType,
    items: LoggedFoodInput[],
    options?: { scheduleId?: string; planId?: string },
  ) => Promise<number>;
}

/** Reusable meals for the signed-in user. Create once per page and pass it down. */
export function useReusableMeals(): ReusableMealsApi {
  const [userId, setUserId] = useState<string | null>(null);
  const [meals, setMeals] = useState<ReusableMeal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (uid: string) => {
    try {
      setMeals(await trackLoading(getReusableMeals(uid)));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load your reusable meals.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    createClient()
      .auth.getSession()
      .then(({ data }) => {
        const uid = data.session?.user.id ?? null;
        if (cancelled) return;
        setUserId(uid);
        if (uid) load(uid);
        else setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [load]);

  const save = useCallback<ReusableMealsApi["save"]>(
    async (id, name, type, items) => {
      const savedId = await trackLoading(saveReusableMeal(id, name, type, items));
      if (userId) await load(userId);
      return savedId;
    },
    [userId, load],
  );

  const remove = useCallback<ReusableMealsApi["remove"]>(async (id) => {
    await trackLoading(deletePlan(id));
    setMeals((prev) => prev.filter((m) => m.id !== id));
  }, []);

  const log = useCallback<ReusableMealsApi["log"]>(async (dates, type, items, options = {}) => {
    const count = await trackLoading(logMealItems(dates, type, items, options));
    if (options.planId) {
      const now = new Date().toISOString();
      setMeals((prev) => prev.map((m) => (m.id === options.planId ? { ...m, last_used_at: now } : m)));
    }
    return count;
  }, []);

  return { meals, loading, error, save, remove, log };
}

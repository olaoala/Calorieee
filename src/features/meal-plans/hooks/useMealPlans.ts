"use client";

import { useCallback, useEffect, useState } from "react";
import { getCurrentUser } from "@/features/auth/services/authService";
import {
  applyPlanToDate,
  createPlan,
  deletePlan,
  getPlans,
  renamePlan,
} from "@/features/meal-plans/services/mealPlanService";
import type { MealPlan } from "@/lib/types";

export function useMealPlans() {
  const [userId, setUserId] = useState<string | null>(null);
  const [plans, setPlans] = useState<MealPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const user = await getCurrentUser();
      if (!user) return;
      setUserId(user.id);
      setPlans(await getPlans(user.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load saved plans.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const addPlan = useCallback(
    async (name: string) => {
      if (!userId) return null;
      const plan = await createPlan(userId, name);
      setPlans((prev) => [...prev, plan]);
      return plan;
    },
    [userId]
  );

  const removePlan = useCallback(async (id: string) => {
    await deletePlan(id);
    setPlans((prev) => prev.filter((p) => p.id !== id));
  }, []);

  const renamePlanName = useCallback(async (id: string, name: string) => {
    await renamePlan(id, name);
    setPlans((prev) => prev.map((p) => (p.id === id ? { ...p, name } : p)));
  }, []);

  // Returns how many meals were actually inserted, so the caller can show
  // "Added 3 meals" rather than just "Done".
  const applyPlan = useCallback(async (planId: string, date: string) => {
    return applyPlanToDate(planId, date);
  }, []);

  return {
    userId,
    plans,
    loading,
    error,
    reload: load,
    addPlan,
    removePlan,
    renamePlan: renamePlanName,
    applyPlan,
  };
}

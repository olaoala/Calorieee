"use client";

import { useState } from "react";
import { Pencil, Plus } from "lucide-react";
import ApplyMealModal from "@/components/ApplyMealModal";
import ReusableMealModal from "@/components/ReusableMealModal";
import type { ReusableMealsApi } from "@/features/meal-plans/hooks/useReusableMeals";
import { mealMeta } from "@/lib/mealMeta";
import { totalCalories } from "@/lib/reusableMeals";
import type { LoggedFoodInput, MealType, ReusableMeal } from "@/lib/types";

/**
 * "Reusable meals" on the Plan page: meals you eat often, saved once and
 * added to one day or many. Also shown as suggestions in the add-meal sheet.
 */
export default function ReusableMealsSection({
  api,
  startDate,
  startLabel,
  onApplied,
}: {
  api: ReusableMealsApi;
  startDate: string;
  startLabel: string;
  onApplied: (message: string) => void;
}) {
  const { meals, loading, error } = api;
  // null = closed, "new" = creating, otherwise the meal being edited
  const [editing, setEditing] = useState<ReusableMeal | "new" | null>(null);
  const [applying, setApplying] = useState<ReusableMeal | null>(null);

  async function apply(dates: string[], type: MealType, items: LoggedFoodInput[]) {
    if (!applying) return;
    const count = await api.log(dates, type, items, { planId: applying.id });
    onApplied(
      dates.length === 1
        ? `Added ${applying.name} (${count} item${count === 1 ? "" : "s"})`
        : `Added ${applying.name} to ${dates.length} days`,
    );
  }

  const editingMeal = editing && editing !== "new" ? editing : null;

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-card">
      <div className="flex items-start justify-between gap-3 mb-3">
        <div>
          <h2 className="text-sm font-bold text-gray-900">Reusable meals</h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Meals you eat often. Add one to a day, or to many days at once.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setEditing("new")}
          aria-label="New reusable meal"
          className="w-8 h-8 shrink-0 rounded-full bg-accent text-white flex items-center justify-center shadow-card"
        >
          <Plus size={16} />
        </button>
      </div>

      {error && (
        <p className="text-xs text-danger bg-danger-light border border-red-200 rounded-md px-2.5 py-2 mb-3">{error}</p>
      )}

      {loading ? (
        <div className="h-10 bg-gray-100 rounded-md animate-pulse" />
      ) : meals.length === 0 ? (
        <p className="text-xs text-gray-400">
          None yet. Tap + to make one, or log a meal and tap &quot;Save as reusable meal&quot; in the add-meal sheet.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {meals.map((meal) => {
            const meta = meal.type ? mealMeta(meal.type) : null;
            const Icon = meta?.icon;
            return (
              <li key={meal.id} className="flex items-center gap-2.5 border border-gray-100 rounded-lg px-2.5 py-2">
                {meta && Icon && (
                  <span className={`w-8 h-8 rounded-lg ${meta.bg} ${meta.text} flex items-center justify-center shrink-0`}>
                    <Icon size={15} />
                  </span>
                )}
                <span className="flex-1 min-w-0">
                  <span className="block text-sm font-medium text-gray-800 truncate">{meal.name}</span>
                  <span className="block text-xs text-gray-500 truncate">
                    {totalCalories(meal.items)} cal ·{" "}
                    {meal.items.length === 0 ? "no items" : meal.items.map((i) => i.name).join(", ")}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => setEditing(meal)}
                  aria-label={`Edit ${meal.name}`}
                  className="p-1.5 text-gray-400 hover:text-gray-700"
                >
                  <Pencil size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => setApplying(meal)}
                  disabled={meal.items.length === 0 || !startDate}
                  className="text-xs font-medium bg-accent text-white rounded-md px-3 py-1.5 disabled:opacity-40"
                >
                  Add
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <ReusableMealModal
        open={editing !== null}
        meal={editingMeal}
        onSave={async (draft) => {
          await api.save(draft.id, draft.name, draft.type, draft.items);
        }}
        onDelete={editingMeal ? () => api.remove(editingMeal.id) : undefined}
        onClose={() => setEditing(null)}
      />
      <ApplyMealModal
        open={applying !== null}
        meal={applying}
        startDate={startDate}
        startLabel={startLabel}
        onApply={apply}
        onClose={() => setApplying(null)}
      />
    </div>
  );
}

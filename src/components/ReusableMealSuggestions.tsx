"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, ChevronUp, Plus } from "lucide-react";
import MealItemsEditor from "@/components/MealItemsEditor";
import { rankSuggestions, totalCalories } from "@/lib/reusableMeals";
import type { LoggedFoodInput, MealType, ReusableMeal } from "@/lib/types";

/**
 * Reusable meals listed at the bottom of the add-meal sheet, best match
 * first. Tapping one opens an editable copy; adding it logs the copy and
 * leaves the saved meal unchanged.
 */
export default function ReusableMealSuggestions({
  meals,
  type,
  mealLabel,
  onAdd,
  openRequest,
}: {
  meals: ReusableMeal[];
  type: MealType | null;
  mealLabel: string;
  onAdd: (items: LoggedFoodInput[], planId: string) => Promise<void>;
  /** Opens this meal for adjusting (e.g. picked from search). nonce re-opens the same meal. */
  openRequest?: { id: string; nonce: number } | null;
}) {
  const ranked = useMemo(() => rankSuggestions(meals, type), [meals, type]);
  const [openId, setOpenId] = useState<string | null>(null);
  const [items, setItems] = useState<LoggedFoodInput[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [added, setAdded] = useState<string | null>(null);
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (!openRequest) return;
    const meal = meals.find((m) => m.id === openRequest.id);
    if (!meal) return;
    setOpenId(meal.id);
    setItems(meal.items);
    setError(null);
    setAdded(null);
    requestAnimationFrame(() => {
      listRef.current
        ?.querySelector(`[data-meal-id="${meal.id}"]`)
        ?.scrollIntoView?.({ behavior: "smooth", block: "nearest" });
    });
    // meals is read once per request on purpose
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openRequest]);

  if (ranked.length === 0) return null;

  function toggle(meal: ReusableMeal) {
    setError(null);
    setAdded(null);
    if (openId === meal.id) {
      setOpenId(null);
      return;
    }
    setOpenId(meal.id);
    setItems(meal.items);
  }

  async function add(meal: ReusableMeal, asSaved = false) {
    const toAdd = asSaved ? meal.items : items;
    if (toAdd.length === 0 || busy) return;
    setBusy(true);
    setError(null);
    try {
      await onAdd(toAdd, meal.id);
      setAdded(`Added ${meal.name}`);
      setOpenId(null);
    } catch (err) {
      setError(err instanceof Error && err.message ? `Couldn't add it: ${err.message}` : "Couldn't add it. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mt-5" aria-labelledby="reusable-suggestions">
      <h3 id="reusable-suggestions" className="text-xs font-semibold text-gray-500 mb-1.5">
        Your reusable meals
      </h3>
      {added && (
        <p className="text-xs text-accent mb-1.5" role="status">
          {added}
        </p>
      )}
      <p className="text-[11px] text-gray-400 mb-1.5">Tap + to add a meal as saved, or tap its name to adjust it first.</p>
      <ul ref={listRef} className="flex flex-col gap-1.5">
        {ranked.map((meal) => {
          const isOpen = openId === meal.id;
          return (
            <li key={meal.id} data-meal-id={meal.id} className="bg-white border border-gray-200 rounded-lg overflow-hidden">
              <div className="flex items-center">
              <button
                type="button"
                onClick={() => toggle(meal)}
                aria-expanded={isOpen}
                className="flex-1 min-w-0 flex items-center gap-2 pl-3 pr-1 py-2.5 text-left"
              >
                <span className="flex-1 min-w-0">
                  <span className="block text-sm font-medium text-gray-800 truncate">{meal.name}</span>
                  <span className="block text-xs text-gray-500 truncate">
                    {totalCalories(meal.items)} cal · {meal.items.map((i) => i.name).join(", ")}
                  </span>
                </span>
                {isOpen ? <ChevronUp size={16} className="text-gray-400" /> : <ChevronDown size={16} className="text-gray-400" />}
              </button>
              <button
                type="button"
                onClick={() => add(meal, true)}
                disabled={busy}
                aria-label={`Add ${meal.name} as saved`}
                className="mr-2 w-8 h-8 shrink-0 rounded-full bg-accent text-white flex items-center justify-center disabled:opacity-50"
              >
                <Plus size={15} />
              </button>
              </div>
              {isOpen && (
                <div className="px-3 pb-3 bg-gray-50 border-t border-gray-100 pt-2.5">
                  <MealItemsEditor items={items} onChange={setItems} emptyText="Every item was removed." />
                  <p className="text-[11px] text-gray-400 mt-1.5">Edits here are for this time only.</p>
                  <button
                    type="button"
                    onClick={() => add(meal)}
                    disabled={busy || items.length === 0}
                    className="w-full mt-2 bg-accent text-white rounded-md px-3 py-2 text-sm font-medium disabled:opacity-50"
                  >
                    {busy ? "Adding..." : `Add to ${mealLabel} · ${totalCalories(items)} cal`}
                  </button>
                  {error && (
                    <p role="alert" className="text-xs text-danger mt-2">
                      {error}
                    </p>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

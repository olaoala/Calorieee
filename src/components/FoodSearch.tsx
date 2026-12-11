"use client";

import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { searchReusableMeals, totalCalories } from "@/lib/reusableMeals";
import type { MealType, ReusableMeal } from "@/lib/types";
import { useFoodSearch } from "@/features/food-search/hooks/useFoodSearch";
import type { FoodResult } from "@/features/food-search/types";
import {
  computeCaloriesFromApiUnit,
  formatPortion,
  parseApiServing,
  portionOptions,
  portionStep,
  scaleFoodNutrients,
} from "@/lib/foodUnits";
import type { LoggedFoodInput } from "@/lib/types";

interface FoodSearchProps {
  /** Called with the chosen food and portion. May be async: the button waits and shows errors. */
  onUse: (input: LoggedFoodInput) => Promise<void> | void;
  /** Text on the confirm button, e.g. "Add to Lunch". */
  actionLabel?: string;
  /** Reusable meals to search alongside foods; listed first as "Your meals". */
  savedMeals?: ReusableMeal[];
  savedMealType?: MealType | null;
  /** Add a reusable meal as saved, in one tap. */
  onQuickAddSavedMeal?: (meal: ReusableMeal) => Promise<void>;
  /** Open a reusable meal to adjust it before adding. */
  onPickSavedMeal?: (meal: ReusableMeal) => void;
}

const SOURCE_LABEL: Record<FoodResult["source"], string> = {
  usda: "USDA",
  off: "Open Food Facts",
  local: "Nigerian & African",
};

export default function FoodSearch({
  onUse,
  actionLabel = "Add",
  savedMeals = [],
  savedMealType = null,
  onQuickAddSavedMeal,
  onPickSavedMeal,
}: FoodSearchProps) {
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<FoodResult | null>(null);
  const [qty, setQty] = useState(1);
  const [busy, setBusy] = useState(false);
  const [useError, setUseError] = useState<string | null>(null);
  const [added, setAdded] = useState<string | null>(null);
  const { results, degraded, loading, open, error, setOpen } = useFoodSearch(query);

  const serving = picked ? parseApiServing(picked.unitLabel) : null;
  const mealMatches = picked ? [] : searchReusableMeals(savedMeals, query, savedMealType).slice(0, 5);

  async function quickAdd(meal: ReusableMeal) {
    if (!onQuickAddSavedMeal || busy) return;
    setBusy(true);
    setUseError(null);
    try {
      await onQuickAddSavedMeal(meal);
      setAdded(`Added ${meal.name} (${totalCalories(meal.items)} cal)`);
      setQuery("");
    } catch (err) {
      setUseError(err instanceof Error && err.message ? `Couldn't add this: ${err.message}` : "Couldn't add this. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  function pick(result: FoodResult) {
    setPicked(result);
    setOpen(false);
    setUseError(null);
    setAdded(null);
    setQty(parseApiServing(result.unitLabel).quantity);
  }

  function step(direction: 1 | -1) {
    if (!serving) return;
    const next = Math.round((qty + direction * portionStep(serving)) * 10) / 10;
    setQty(Math.max(portionStep(serving), next));
  }

  async function confirmUse() {
    if (!picked || !serving || qty <= 0 || busy) return;
    const calories = computeCaloriesFromApiUnit(picked.caloriesPerUnit, serving.quantity, qty);
    const portion = formatPortion(qty, serving.unit);
    const input: LoggedFoodInput = {
      name: `${picked.name} (${portion})`,
      calories,
      ...scaleFoodNutrients(picked, serving.quantity, qty),
      source: picked.source,
      source_id: picked.id,
      serving_qty: qty,
      serving_unit: serving.unit,
    };
    setBusy(true);
    setUseError(null);
    try {
      await onUse(input);
      setAdded(`Added ${picked.name} (${portion}, ${calories} cal)`);
      setPicked(null);
      setQuery("");
      setQty(1);
    } catch (err) {
      setUseError(err instanceof Error && err.message ? `Couldn't add this: ${err.message}` : "Couldn't add this. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const previewCalories = picked && serving
    ? computeCaloriesFromApiUnit(picked.caloriesPerUnit, serving.quantity, qty)
    : 0;
  const previewProtein = picked && serving && picked.proteinG !== null
    ? Math.round((picked.proteinG / serving.quantity) * qty)
    : null;

  return (
    <div className="relative mb-3">
      <input
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setPicked(null);
          setAdded(null);
        }}
        aria-label="Search foods"
        placeholder={
          savedMeals.length > 0
            ? "Search your meals or a food (e.g. jollof rice)..."
            : "Search a food (e.g. jollof rice, banana, chicken breast)..."
        }
        className="w-full border border-gray-200 rounded-md px-3 py-2.5 text-sm bg-white"
      />
      {loading && (
        <p className="text-xs text-gray-400 mt-1" role="status">
          Searching...
        </p>
      )}
      {error && (
        <p className="text-xs text-danger mt-1" role="alert">
          {error}
        </p>
      )}
      {!loading && open && degraded && results.length > 0 && (
        <p className="text-xs text-amber-700 mt-1" role="status">
          Some food databases didn&apos;t respond, so results may be incomplete.
        </p>
      )}

      {(mealMatches.length > 0 || (open && results.length > 0)) && (
        <div className="absolute z-10 bg-white border border-gray-200 rounded-md mt-1 w-full max-h-72 overflow-y-auto shadow-lg">
          {mealMatches.length > 0 && (
            <>
              <div className="px-3 pt-2 pb-1 text-[11px] font-semibold uppercase tracking-wide text-gray-400">Your meals</div>
              <ul>
                {mealMatches.map((meal) => (
                  <li key={meal.id} className="flex items-center hover:bg-accent-light">
                    <button
                      type="button"
                      onClick={() => {
                        onPickSavedMeal?.(meal);
                        setQuery("");
                      }}
                      className="flex-1 min-w-0 text-left px-3 py-2 text-sm"
                    >
                      <div className="truncate">{meal.name}</div>
                      <div className="text-xs text-gray-400 truncate">
                        {totalCalories(meal.items)} cal · {meal.items.map((i) => i.name).join(", ")}
                      </div>
                    </button>
                    {onQuickAddSavedMeal && (
                      <button
                        type="button"
                        onClick={() => quickAdd(meal)}
                        disabled={busy}
                        aria-label={`Add ${meal.name} as saved`}
                        className="mr-2 w-8 h-8 shrink-0 rounded-full bg-accent text-white flex items-center justify-center disabled:opacity-50"
                      >
                        <Plus size={15} />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </>
          )}
          {open && results.length > 0 && (
            <>
              {mealMatches.length > 0 && (
                <div className="px-3 pt-2 pb-1 text-[11px] font-semibold uppercase tracking-wide text-gray-400 border-t border-gray-100">
                  Foods
                </div>
              )}
              <ul>
                {results.map((result) => (
                  <li key={`${result.source}-${result.id}`}>
                    <button
                      type="button"
                      onClick={() => pick(result)}
                      className="w-full text-left px-3 py-2 text-sm hover:bg-accent-light"
                    >
                      <div>
                        {result.name}
                        {result.brand ? <span className="text-gray-400"> ({result.brand})</span> : null}
                      </div>
                      <div className="text-xs text-gray-400">
                        {Math.round(result.caloriesPerUnit)} cal / {result.unitLabel} -{" "}
                        {SOURCE_LABEL[result.source]}
                        {result.proteinG !== null && ` · ${Math.round(result.proteinG)}g protein`}
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}

      {open && !loading && results.length === 0 && mealMatches.length === 0 && query.trim().length >= 2 && (
        <div className="absolute z-10 bg-white border border-gray-200 rounded-md mt-1 w-full px-3 py-2 text-xs text-gray-400 shadow-lg">
          {degraded
            ? "The food databases aren't responding right now. Try again in a moment, or add this meal manually below."
            : "No matches - you can still add this meal manually below."}
        </div>
      )}

      {useError && !picked && (
        <p role="alert" className="text-xs text-danger mt-1.5">
          {useError}
        </p>
      )}
      {added && !picked && (
        <p className="text-xs text-accent mt-1.5" role="status">
          {added}
        </p>
      )}

      {picked && serving && (
        <div className="mt-2 text-sm bg-accent-light rounded-md px-3 py-3">
          <div className="text-gray-800 font-medium">{picked.name}</div>
          <div className="text-xs text-gray-500 mb-2.5">
            Estimated serving: {picked.unitLabel} · {Math.round(picked.caloriesPerUnit)} cal
          </div>

          <div className="flex flex-wrap gap-1.5 mb-2.5" role="group" aria-label="Portion">
            {portionOptions(serving).map((option) => (
              <button
                key={option.quantity}
                type="button"
                onClick={() => setQty(option.quantity)}
                aria-pressed={qty === option.quantity}
                className={`px-2.5 py-1.5 rounded-full text-xs border ${
                  qty === option.quantity
                    ? "bg-accent text-white border-accent"
                    : "bg-white text-gray-700 border-gray-200"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => step(-1)}
              aria-label="Less"
              className="w-8 h-8 rounded-full bg-white border border-gray-200 flex items-center justify-center text-gray-600"
            >
              <Minus size={14} />
            </button>
            <span className="flex-1 text-center" aria-live="polite">
              <span className="font-semibold text-gray-900">{formatPortion(qty, serving.unit)}</span>
              <span className="block text-xs text-gray-500">
                {previewCalories} cal{previewProtein !== null && ` · ${previewProtein}g protein`}
              </span>
            </span>
            <button
              type="button"
              onClick={() => step(1)}
              aria-label="More"
              className="w-8 h-8 rounded-full bg-white border border-gray-200 flex items-center justify-center text-gray-600"
            >
              <Plus size={14} />
            </button>
          </div>

          <div className="flex gap-2 mt-3">
            <button
              type="button"
              onClick={() => setPicked(null)}
              className="px-3 py-2 rounded-md text-xs font-medium text-gray-600 bg-white border border-gray-200"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={confirmUse}
              disabled={busy}
              className="flex-1 bg-accent text-white rounded-md px-3 py-2 text-sm font-medium disabled:opacity-60"
            >
              {busy ? "Adding..." : `${actionLabel} · ${previewCalories} cal`}
            </button>
          </div>
          {useError && (
            <p role="alert" className="text-xs text-danger mt-2">
              {useError}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

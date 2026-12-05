"use client";

import { useEffect, useState } from "react";
import Modal from "@/components/Modal";
import FoodSearch from "@/components/FoodSearch";
import MealItemsEditor from "@/components/MealItemsEditor";
import MealTypePicker from "@/components/MealTypePicker";
import { totalCalories } from "@/lib/reusableMeals";
import { EMPTY_NUTRITION } from "@/lib/types";
import type { LoggedFoodInput, MealType, ReusableMeal } from "@/lib/types";

export interface ReusableMealDraft {
  id: string | null;
  name: string;
  type: MealType;
  items: LoggedFoodInput[];
}

/** Create or edit a reusable meal: name, meal type and its food items. */
export default function ReusableMealModal({
  open,
  meal,
  defaultType = "lunch",
  onSave,
  onDelete,
  onClose,
}: {
  open: boolean;
  /** Meal to edit, or null to create one. */
  meal: ReusableMeal | null;
  defaultType?: MealType;
  onSave: (draft: ReusableMealDraft) => Promise<void>;
  onDelete?: () => Promise<void>;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<ReusableMealDraft>({ id: null, name: "", type: defaultType, items: [] });
  const [manualName, setManualName] = useState("");
  const [manualCalories, setManualCalories] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setDraft(
      meal
        ? { id: meal.id, name: meal.name, type: meal.type ?? defaultType, items: meal.items }
        : { id: null, name: "", type: defaultType, items: [] },
    );
    setManualName("");
    setManualCalories("");
    setError(null);
  }, [open, meal, defaultType]);

  function addManual() {
    const calories = parseInt(manualCalories, 10);
    if (!manualName.trim() || isNaN(calories)) return;
    setDraft((d) => ({
      ...d,
      items: [...d.items, { ...EMPTY_NUTRITION, name: manualName.trim(), calories, source: "manual" }],
    }));
    setManualName("");
    setManualCalories("");
  }

  async function run(action: () => Promise<void>) {
    setSaving(true);
    setError(null);
    try {
      await action();
      onClose();
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  const canSave = draft.name.trim().length > 0 && draft.items.length > 0 && !saving;

  return (
    <Modal
      open={open}
      title={meal ? "Edit reusable meal" : "New reusable meal"}
      onClose={onClose}
      footer={
        <>
          {onDelete && (
            <button
              type="button"
              onClick={() => run(onDelete)}
              disabled={saving}
              className="mr-auto text-sm font-medium text-danger px-2 py-2"
            >
              Delete
            </button>
          )}
          <button type="button" onClick={onClose} className="text-sm text-gray-500 px-3 py-2">
            Cancel
          </button>
          <button
            type="button"
            onClick={() => run(() => onSave({ ...draft, name: draft.name.trim() }))}
            disabled={!canSave}
            className="bg-accent text-white rounded-lg px-5 py-2 text-sm font-semibold disabled:opacity-40"
          >
            {saving ? "Saving..." : "Save"}
          </button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <label className="flex flex-col gap-1.5 text-sm font-medium text-gray-700">
          Name
          <input
            value={draft.name}
            onChange={(e) => setDraft({ ...draft, name: e.target.value })}
            maxLength={80}
            placeholder="e.g. Jollof rice and chicken"
            className="border border-gray-200 rounded-lg px-3 py-2.5 text-sm font-normal"
          />
        </label>

        <MealTypePicker value={draft.type} onChange={(type) => setDraft({ ...draft, type })} />

        <div>
          <div className="flex items-baseline justify-between mb-1.5">
            <span className="text-sm font-medium text-gray-700">Items</span>
            <span className="text-xs text-gray-500">{totalCalories(draft.items)} cal</span>
          </div>
          <MealItemsEditor
            items={draft.items}
            onChange={(items) => setDraft({ ...draft, items })}
            emptyText="Search below to add the foods in this meal."
          />
        </div>

        <div>
          <FoodSearch
            actionLabel="Add to meal"
            onUse={(input) => setDraft((d) => ({ ...d, items: [...d.items, input] }))}
          />
          <div className="flex gap-2">
            <input
              value={manualName}
              onChange={(e) => setManualName(e.target.value)}
              aria-label="Food name"
              placeholder="Or type a food"
              className="flex-1 min-w-0 border border-gray-200 rounded-md px-3 py-2 text-sm"
            />
            <input
              value={manualCalories}
              onChange={(e) => setManualCalories(e.target.value)}
              type="number"
              min={0}
              aria-label="Calories"
              placeholder="Cal"
              className="w-20 border border-gray-200 rounded-md px-2 py-2 text-sm"
            />
            <button
              type="button"
              onClick={addManual}
              className="bg-accent-light text-accent rounded-md px-3 py-2 text-xs font-medium"
            >
              Add
            </button>
          </div>
        </div>

        {error && (
          <p role="alert" className="text-xs text-danger">
            {error}
          </p>
        )}
      </div>
    </Modal>
  );
}

"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, Pencil, Plus, Trash2, X } from "lucide-react";
import { useMealPlans } from "@/features/meal-plans/hooks/useMealPlans";
import {
  createTemplate,
  getPlanItems,
  replacePlanItems,
} from "@/features/meal-plans/services/mealPlanService";
import { MEAL_TYPES, mealMeta } from "@/lib/mealMeta";
import FoodSearch from "@/components/FoodSearch";
import type { LoggedFoodInput, MealPlanItemWithTemplate, MealType } from "@/lib/types";

interface SavedPlansSectionProps {
  userId: string | null;
  targetDate: string;
  targetDateLabel: string;
  onApplied: (count: number, planName: string) => void;
}

export default function SavedPlansSection({
  userId,
  targetDate,
  targetDateLabel,
  onApplied,
}: SavedPlansSectionProps) {
  const { plans, loading, error, addPlan, removePlan, applyPlan } = useMealPlans();
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [items, setItems] = useState<MealPlanItemWithTemplate[]>([]);
  const [itemsLoading, setItemsLoading] = useState(false);
  const [addType, setAddType] = useState<MealType>("breakfast");
  const [manualName, setManualName] = useState("");
  const [manualCalories, setManualCalories] = useState("");
  const [saving, setSaving] = useState(false);
  const [applyingId, setApplyingId] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);

  async function startCreate(e: React.FormEvent) {
    e.preventDefault();
    const name = newName.trim();
    if (!name) return;
    const plan = await addPlan(name);
    setNewName("");
    setCreating(false);
    if (plan) openEditor(plan.id);
  }

  async function openEditor(planId: string) {
    setEditingId(planId);
    setItemsLoading(true);
    setLocalError(null);
    try {
      setItems(await getPlanItems(planId));
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : "Could not load this plan.");
    } finally {
      setItemsLoading(false);
    }
  }

  function closeEditor() {
    setEditingId(null);
    setItems([]);
    setManualName("");
    setManualCalories("");
  }

  async function addItemFromInput(input: LoggedFoodInput) {
    if (!userId || !editingId) return;
    setLocalError(null);
    try {
      const template = await createTemplate(userId, addType, input);
      setItems((prev) => [
        ...prev,
        { id: `new-${template.id}`, plan_id: editingId, template_id: template.id, position: prev.length, template },
      ]);
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : "Could not add that item.");
    }
  }

  async function addManual(e: React.FormEvent) {
    e.preventDefault();
    const cal = parseInt(manualCalories, 10);
    if (!manualName.trim() || isNaN(cal)) return;
    await addItemFromInput({
      name: manualName.trim(),
      calories: cal,
      protein_g: null,
      carbs_g: null,
      fat_g: null,
      fiber_g: null,
      sugar_g: null,
      sodium_mg: null,
      source: "manual",
      source_id: null,
      serving_qty: null,
      serving_unit: null,
    });
    setManualName("");
    setManualCalories("");
  }

  function removeItem(index: number) {
    setItems((prev) => prev.filter((_, i) => i !== index));
  }

  function moveItem(index: number, direction: -1 | 1) {
    const next = index + direction;
    if (next < 0 || next >= items.length) return;
    setItems((prev) => {
      const copy = [...prev];
      [copy[index], copy[next]] = [copy[next], copy[index]];
      return copy;
    });
  }

  async function saveItems() {
    if (!editingId) return;
    setSaving(true);
    setLocalError(null);
    try {
      await replacePlanItems(editingId, items.map((i) => i.template_id));
      closeEditor();
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : "Could not save this plan.");
    } finally {
      setSaving(false);
    }
  }

  async function handleApply(planId: string, planName: string) {
    setApplyingId(planId);
    setLocalError(null);
    try {
      const count = await applyPlan(planId, targetDate);
      onApplied(count, planName);
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : "Could not apply this plan.");
    } finally {
      setApplyingId(null);
    }
  }

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-card">
      <div className="flex items-start justify-between gap-3 mb-3">
        <div>
          <h2 className="text-sm font-bold text-gray-900">Saved Plans</h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Reusable plans you can apply to any date in one tap.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreating((v) => !v)}
          className="shrink-0 bg-accent-light text-accent rounded-md px-2.5 py-1.5 text-xs font-medium flex items-center gap-1"
        >
          <Plus size={13} /> New plan
        </button>
      </div>

      {(error || localError) && (
        <p className="text-xs text-danger bg-danger-light border border-red-200 rounded-md px-2.5 py-2 mb-3">
          {error ?? localError}
        </p>
      )}

      {creating && (
        <form onSubmit={startCreate} className="flex gap-2 mb-3">
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Plan name (e.g. Weekday breakfast)"
            autoFocus
            className="flex-1 min-w-0 border border-gray-200 rounded-md px-3 py-2 text-sm"
          />
          <button
            type="submit"
            disabled={!newName.trim()}
            className="bg-accent text-white rounded-md px-3 py-2 text-xs font-medium disabled:opacity-50"
          >
            Create
          </button>
        </form>
      )}

      {loading ? (
        <div className="h-10 bg-gray-100 rounded-md animate-pulse" />
      ) : plans.length === 0 && !creating ? (
        <p className="text-xs text-gray-400">
          No saved plans yet — create one and add a few meals to it, then apply it to any day.
        </p>
      ) : (
        <div className="flex flex-col gap-2">
          {plans.map((plan) => {
            const isEditing = editingId === plan.id;
            return (
              <div key={plan.id} className="border border-gray-100 rounded-lg overflow-hidden">
                <div className="flex items-center gap-2 px-3 py-2.5">
                  <span className="text-sm font-medium text-gray-800 flex-1 min-w-0 truncate">
                    {plan.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleApply(plan.id, plan.name)}
                    disabled={applyingId === plan.id || !targetDate}
                    className="text-xs font-medium bg-accent text-white rounded-md px-2.5 py-1.5 disabled:opacity-50 whitespace-nowrap"
                  >
                    {applyingId === plan.id ? "Applying…" : `Apply to ${targetDateLabel}`}
                  </button>
                  <button
                    type="button"
                    onClick={() => (isEditing ? closeEditor() : openEditor(plan.id))}
                    aria-label={isEditing ? "Collapse" : "Edit plan"}
                    className="text-gray-400 hover:text-gray-700 p-1"
                  >
                    {isEditing ? <ChevronUp size={16} /> : <Pencil size={14} />}
                  </button>
                  <button
                    type="button"
                    onClick={() => removePlan(plan.id)}
                    aria-label={`Delete ${plan.name}`}
                    className="text-gray-300 hover:text-danger p-1"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>

                {isEditing && (
                  <div className="px-3 pb-3 border-t border-gray-100 pt-3 bg-gray-50">
                    {itemsLoading ? (
                      <div className="h-8 bg-gray-100 rounded-md animate-pulse" />
                    ) : (
                      <>
                        {items.length === 0 ? (
                          <p className="text-xs text-gray-400 mb-2">
                            No items yet — add one below.
                          </p>
                        ) : (
                          <ul className="flex flex-col gap-1.5 mb-3">
                            {items.map((item, index) => {
                              const meta = mealMeta(item.template.type);
                              return (
                                <li
                                  key={item.id}
                                  className="flex items-center gap-2 bg-white border border-gray-100 rounded-md px-2.5 py-1.5"
                                >
                                  <span className={`text-[10px] font-semibold ${meta.text} shrink-0`}>
                                    {meta.label}
                                  </span>
                                  <span className="text-xs text-gray-800 flex-1 min-w-0 truncate">
                                    {item.template.name}
                                  </span>
                                  <span className="text-xs text-gray-500 shrink-0">
                                    {item.template.calories} cal
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => moveItem(index, -1)}
                                    disabled={index === 0}
                                    className="text-gray-400 disabled:opacity-20 shrink-0"
                                    aria-label="Move up"
                                  >
                                    <ChevronUp size={13} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => moveItem(index, 1)}
                                    disabled={index === items.length - 1}
                                    className="text-gray-400 disabled:opacity-20 shrink-0"
                                    aria-label="Move down"
                                  >
                                    <ChevronDown size={13} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => removeItem(index)}
                                    className="text-gray-300 hover:text-danger shrink-0"
                                    aria-label={`Remove ${item.template.name}`}
                                  >
                                    <X size={13} />
                                  </button>
                                </li>
                              );
                            })}
                          </ul>
                        )}

                        <div className="flex items-center gap-2 mb-2">
                          <span className="text-xs text-gray-500">Add as:</span>
                          <select
                            value={addType}
                            onChange={(e) => setAddType(e.target.value as MealType)}
                            className="border border-gray-200 rounded-md px-2 py-1 text-xs bg-white"
                          >
                            {MEAL_TYPES.map((m) => (
                              <option key={m.value} value={m.value}>
                                {m.label}
                              </option>
                            ))}
                          </select>
                        </div>
                        <FoodSearch onUse={addItemFromInput} actionLabel="Add to plan" />
                        <form onSubmit={addManual} className="flex flex-wrap gap-2 mb-3">
                          <input
                            value={manualName}
                            onChange={(e) => setManualName(e.target.value)}
                            placeholder="Or type a food name"
                            className="flex-1 min-w-[140px] border border-gray-200 rounded-md px-3 py-2 text-sm bg-white"
                          />
                          <input
                            value={manualCalories}
                            onChange={(e) => setManualCalories(e.target.value)}
                            type="number"
                            min={0}
                            placeholder="Calories"
                            className="w-24 border border-gray-200 rounded-md px-3 py-2 text-sm bg-white"
                          />
                          <button
                            type="submit"
                            className="bg-accent-light text-accent rounded-md px-3 py-2 text-xs font-medium"
                          >
                            Add
                          </button>
                        </form>

                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={saveItems}
                            disabled={saving}
                            className="flex-1 bg-accent text-white rounded-md px-3 py-2 text-sm font-medium disabled:opacity-60"
                          >
                            {saving ? "Saving…" : "Save plan"}
                          </button>
                          <button
                            type="button"
                            onClick={closeEditor}
                            className="text-sm text-gray-500 px-3 py-2"
                          >
                            Cancel
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

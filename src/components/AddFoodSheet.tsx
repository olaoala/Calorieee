"use client";

import { useEffect, useId, useRef, useState } from "react";
import { X } from "lucide-react";
import FoodSearch from "@/components/FoodSearch";
import ReusableMealSuggestions from "@/components/ReusableMealSuggestions";
import type { ReusableMealsApi } from "@/features/meal-plans/hooks/useReusableMeals";
import type { MealTypeMeta } from "@/lib/mealMeta";
import type { LoggedFoodInput, Meal } from "@/lib/types";
import { EMPTY_NUTRITION } from "@/lib/types";

interface AddFoodSheetProps {
  open: boolean;
  meta: MealTypeMeta | null;
  items: Meal[];
  onClose: () => void;
  onAdd: (input: LoggedFoodInput) => Promise<void> | void;
  onRemove: (id: string) => Promise<void> | void;
  /** Reusable meals, for suggestions and "Save as reusable meal". */
  reusable?: ReusableMealsApi;
  /** Logs several items to this meal at once (a reusable meal suggestion). */
  onAddItems?: (items: LoggedFoodInput[], planId: string) => Promise<void>;
}

function toInput(m: Meal): LoggedFoodInput {
  return {
    name: m.name,
    calories: m.calories,
    protein_g: m.protein_g,
    carbs_g: m.carbs_g,
    fat_g: m.fat_g,
    fiber_g: m.fiber_g,
    sugar_g: m.sugar_g,
    sodium_mg: m.sodium_mg,
    source: m.source,
    source_id: m.source_id,
    serving_qty: m.serving_qty,
    serving_unit: m.serving_unit,
  };
}

// Shows protein/carbs/fat for a logged item when at least one is known;
// unknown nutrients (null) are left out rather than shown as "0".
function macroSummary(m: Meal): string | null {
  const parts: string[] = [];
  if (m.protein_g !== null) parts.push(`${Math.round(m.protein_g)}g P`);
  if (m.carbs_g !== null) parts.push(`${Math.round(m.carbs_g)}g C`);
  if (m.fat_g !== null) parts.push(`${Math.round(m.fat_g)}g F`);
  return parts.length > 0 ? parts.join(" · ") : null;
}

export default function AddFoodSheet({
  open,
  meta,
  items,
  onClose,
  onAdd,
  onRemove,
  reusable,
  onAddItems,
}: AddFoodSheetProps) {
  const [savingAs, setSavingAs] = useState(false);
  const [saveName, setSaveName] = useState("");
  const [saveBusy, setSaveBusy] = useState(false);
  const [saveNote, setSaveNote] = useState<string | null>(null);
  const [openRequest, setOpenRequest] = useState<{ id: string; nonce: number } | null>(null);
  const [name, setName] = useState("");
  const [calories, setCalories] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  // The pages pass a new onClose on every render; read it through a ref so
  // the dialog effect below only runs when the sheet opens or closes.
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  // Accessible dialog behaviour: while open, focus moves into the sheet, Tab
  // stays inside it and Escape closes it; when it closes, focus goes back to
  // whatever opened it. While closed, the off-screen sheet is inert, so
  // keyboard and screen-reader users can't land on invisible fields.
  useEffect(() => {
    const sheet = sheetRef.current;
    if (!sheet) return;
    sheet.inert = !open;
    if (!open) return;

    const opener = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    setError(null);
    setSavingAs(false);
    setSaveNote(null);

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        onCloseRef.current();
        return;
      }
      if (e.key !== "Tab" || !sheet) return;
      const focusable = Array.from(
        sheet.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
        )
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      if (opener && document.contains(opener)) opener.focus();
    };
  }, [open]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const cal = parseInt(calories, 10);
    if (!name.trim() || isNaN(cal)) return;
    setSaving(true);
    setError(null);
    const input: LoggedFoodInput = { ...EMPTY_NUTRITION, name: name.trim(), calories: cal, source: "manual" };
    try {
      await onAdd(input);
      setName("");
      setCalories("");
    } catch (err) {
      // Keep what was typed so the person can just try again.
      setError(err instanceof Error && err.message ? `Couldn't add this item: ${err.message}` : "Couldn't add this item. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function remove(id: string) {
    setError(null);
    try {
      await onRemove(id);
    } catch {
      setError("Couldn't remove that item. Please try again.");
    }
  }

  const subtotal = items.reduce((s, m) => s + m.calories, 0);

  async function saveAsReusable(e: React.FormEvent) {
    e.preventDefault();
    if (!reusable || !meta || !saveName.trim() || items.length === 0) return;
    setSaveBusy(true);
    setError(null);
    try {
      await reusable.save(null, saveName.trim(), meta.value, items.map(toInput));
      setSaveNote(`Saved "${saveName.trim()}" to your reusable meals`);
      setSavingAs(false);
      setSaveName("");
    } catch (err) {
      setError(err instanceof Error && err.message ? `Couldn't save it: ${err.message}` : "Couldn't save it. Please try again.");
    } finally {
      setSaveBusy(false);
    }
  }

  return (
    <>
      <div
        onClick={onClose}
        className={`fixed inset-0 z-40 bg-black/45 transition-opacity duration-200 ${
          open ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
      />
      <div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-hidden={!open}
        className={`fixed left-0 right-0 bottom-0 z-50 mx-auto max-w-2xl bg-gray-50 rounded-t-3xl shadow-2xl transition-transform duration-300 ease-out flex flex-col ${
          open ? "translate-y-0" : "translate-y-full"
        }`}
        style={{ maxHeight: "94dvh", height: "94dvh" }}
      >
        <div className="w-10 h-1.5 bg-gray-300 rounded-full mx-auto mt-3 shrink-0" />
        <div className="flex items-center justify-between px-5 pt-3 pb-2 shrink-0">
          <h2 id={titleId} className="text-base font-bold text-gray-900">
            Add to {meta?.label ?? "meal"}
          </h2>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-full bg-white shadow-card flex items-center justify-center text-gray-500"
          >
            <X size={16} />
          </button>
        </div>

        <div className="px-5 pb-4 overflow-y-auto flex-1 min-h-0">
          {items.length > 0 && (
            <div className="bg-white border border-gray-200 rounded-xl mb-4 overflow-hidden">
              <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-gray-100">
                <span className="text-xs font-semibold text-gray-500">
                  Already logged · {items.length} item{items.length > 1 ? "s" : ""}
                </span>
                <span className="text-xs font-bold text-gray-700">{subtotal} cal</span>
              </div>
              <ul className="flex flex-col divide-y divide-gray-100 max-h-40 overflow-y-auto">
                {items.map((m) => {
                  const macros = macroSummary(m);
                  return (
                    <li
                      key={m.id}
                      className="flex justify-between items-center px-3.5 py-2 text-sm"
                    >
                      <span className="min-w-0">
                        <span className="text-gray-800 truncate block">{m.name}</span>
                        {macros && <span className="text-[11px] text-gray-400">{macros}</span>}
                      </span>
                      <span className="flex items-center gap-3 shrink-0">
                        <span className="text-gray-500 text-xs">{m.calories} cal</span>
                        <button
                          type="button"
                          onClick={() => remove(m.id)}
                          aria-label={`Remove ${m.name}`}
                          className="text-gray-300 hover:text-danger"
                        >
                          <X size={13} />
                        </button>
                      </span>
                    </li>
                  );
                })}
              </ul>
              {reusable && (
                <div className="border-t border-gray-100 px-3.5 py-2">
                  {savingAs ? (
                    <form onSubmit={saveAsReusable} className="flex gap-2">
                      <input
                        value={saveName}
                        onChange={(e) => setSaveName(e.target.value)}
                        aria-label="Name for this reusable meal"
                        placeholder="Name, e.g. Usual lunch"
                        maxLength={80}
                        autoFocus
                        className="flex-1 min-w-0 border border-gray-200 rounded-md px-2.5 py-1.5 text-sm"
                      />
                      <button
                        type="submit"
                        disabled={saveBusy || !saveName.trim()}
                        className="bg-accent text-white rounded-md px-3 py-1.5 text-xs font-medium disabled:opacity-50"
                      >
                        {saveBusy ? "Saving..." : "Save"}
                      </button>
                      <button type="button" onClick={() => setSavingAs(false)} className="text-xs text-gray-500 px-1">
                        Cancel
                      </button>
                    </form>
                  ) : saveNote ? (
                    <p className="text-xs text-accent" role="status">{saveNote}</p>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setSavingAs(true);
                        setSaveName(meta ? `My ${meta.label.toLowerCase()}` : "");
                      }}
                      className="text-xs font-medium text-accent"
                    >
                      Save as reusable meal
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          <FoodSearch
            onUse={onAdd}
            actionLabel={`Add to ${meta?.label ?? "meal"}`}
            savedMeals={reusable && onAddItems ? reusable.meals : []}
            savedMealType={meta?.value ?? null}
            onQuickAddSavedMeal={onAddItems ? (meal) => onAddItems(meal.items, meal.id) : undefined}
            onPickSavedMeal={(meal) => setOpenRequest({ id: meal.id, nonce: Date.now() })}
          />
          <p className="text-xs font-semibold text-gray-500 mt-4 mb-1.5">Not in the list? Add it yourself</p>
          <form onSubmit={submit} className="flex flex-wrap gap-2">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              aria-label="Food name"
              placeholder="Food name"
              required
              className="flex-1 min-w-[140px] border border-gray-200 rounded-md px-3 py-2.5 text-sm bg-white"
            />
            <input
              value={calories}
              onChange={(e) => setCalories(e.target.value)}
              type="number"
              min={0}
              aria-label="Calories"
              placeholder="Calories"
              required
              className="w-24 border border-gray-200 rounded-md px-3 py-2.5 text-sm bg-white"
            />
            <button
              type="submit"
              disabled={saving}
              className="flex-1 sm:flex-none bg-accent text-white rounded-md px-4 py-2.5 text-sm font-medium disabled:opacity-60"
            >
              {saving ? "Adding..." : "Add item"}
            </button>
          </form>
          {error && (
            <p role="alert" className="text-xs text-danger mt-2">
              {error}
            </p>
          )}
          {reusable && onAddItems && (
            <ReusableMealSuggestions
              meals={reusable.meals}
              type={meta?.value ?? null}
              mealLabel={meta?.label ?? "meal"}
              onAdd={onAddItems}
              openRequest={openRequest}
            />
          )}
        </div>

        <div
          className="shrink-0 border-t border-gray-200 bg-white px-5 pt-3 flex items-center gap-3"
          style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
        >
          <div className="flex-1 min-w-0">
            <div className="text-sm font-bold text-gray-900">{subtotal} cal</div>
            <div className="text-xs text-gray-500">
              {items.length === 0
                ? "Nothing logged yet"
                : `${items.length} item${items.length > 1 ? "s" : ""} in ${meta?.label ?? "this meal"}`}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="bg-gray-900 text-white rounded-md px-6 py-2.5 text-sm font-semibold"
          >
            Done
          </button>
        </div>
      </div>
    </>
  );
}

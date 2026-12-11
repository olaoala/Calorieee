"use client";

import { useEffect, useMemo, useState } from "react";
import Modal from "@/components/Modal";
import MealItemsEditor from "@/components/MealItemsEditor";
import MealTypePicker from "@/components/MealTypePicker";
import { addCalendarDays, formatDateKey } from "@/lib/date";
import {
  MAX_APPLY_DAYS,
  customRangeTruncated,
  datesForRange,
  totalCalories,
  type ApplyRange,
} from "@/lib/reusableMeals";
import type { LoggedFoodInput, MealType, ReusableMeal } from "@/lib/types";

type Choice = "day" | "next7" | "restOfWeek" | "custom";

// Monday-first, values are Date.getDay() numbers.
const WEEKDAYS: { value: number; short: string; label: string }[] = [
  { value: 1, short: "M", label: "Monday" },
  { value: 2, short: "T", label: "Tuesday" },
  { value: 3, short: "W", label: "Wednesday" },
  { value: 4, short: "T", label: "Thursday" },
  { value: 5, short: "F", label: "Friday" },
  { value: 6, short: "S", label: "Saturday" },
  { value: 0, short: "S", label: "Sunday" },
];

function shortDate(key: string) {
  return formatDateKey(key, { weekday: "short", month: "short", day: "numeric" });
}

/**
 * Log a reusable meal to one day or many. Item edits here are for this time
 * only; the saved meal is not changed.
 */
export default function ApplyMealModal({
  open,
  meal,
  startDate,
  startLabel,
  onApply,
  onClose,
}: {
  open: boolean;
  meal: ReusableMeal | null;
  /** The day currently selected on the page (first day of every range). */
  startDate: string;
  /** How to name that day, e.g. "Today" or "Tue, Dec 8". */
  startLabel: string;
  onApply: (dates: string[], type: MealType, items: LoggedFoodInput[]) => Promise<void>;
  onClose: () => void;
}) {
  const [items, setItems] = useState<LoggedFoodInput[]>([]);
  const [type, setType] = useState<MealType>("lunch");
  const [choice, setChoice] = useState<Choice>("day");
  const [customTo, setCustomTo] = useState("");
  const [weekdays, setWeekdays] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !meal) return;
    setItems(meal.items);
    setType(meal.type ?? "lunch");
    setChoice("day");
    setCustomTo(startDate ? addCalendarDays(startDate, 13) : "");
    setWeekdays([0, 1, 2, 3, 4, 5, 6]);
    setError(null);
  }, [open, meal, startDate]);

  const range: ApplyRange = useMemo(() => {
    switch (choice) {
      case "day":
        return { kind: "day", date: startDate };
      case "next7":
        return { kind: "next7", from: startDate };
      case "restOfWeek":
        return { kind: "restOfWeek", from: startDate };
      case "custom":
        return { kind: "custom", from: startDate, to: customTo, weekdays };
    }
  }, [choice, startDate, customTo, weekdays]);

  const dates = useMemo(() => (startDate ? datesForRange(range) : []), [range, startDate]);
  const perDay = totalCalories(items);
  const canApply = !busy && items.length > 0 && dates.length > 0;

  async function apply() {
    if (!canApply) return;
    setBusy(true);
    setError(null);
    try {
      await onApply(dates, type, items);
      onClose();
    } catch (err) {
      setError(err instanceof Error && err.message ? `Couldn't add it: ${err.message}` : "Couldn't add it. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const choices: { value: Choice; label: string }[] = [
    { value: "day", label: startLabel },
    { value: "next7", label: "Next 7 days" },
    { value: "restOfWeek", label: "Rest of the week" },
    { value: "custom", label: "Choose days" },
  ];

  return (
    <Modal
      open={open}
      title={meal ? `Add ${meal.name}` : "Add meal"}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className="text-sm text-gray-500 px-3 py-2">
            Cancel
          </button>
          <button
            type="button"
            onClick={apply}
            disabled={!canApply}
            className="bg-accent text-white rounded-lg px-5 py-2 text-sm font-semibold disabled:opacity-40"
          >
            {busy ? "Adding..." : dates.length === 1 ? "Add" : `Add to ${dates.length} days`}
          </button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <div>
          <div className="flex items-baseline justify-between mb-1.5">
            <span className="text-sm font-medium text-gray-700">Items</span>
            <span className="text-xs text-gray-500">{perDay} cal</span>
          </div>
          <MealItemsEditor items={items} onChange={setItems} emptyText="Every item was removed." />
          <p className="text-xs text-gray-400 mt-1.5">Changes here are for this time only; the saved meal stays the same.</p>
        </div>

        <MealTypePicker value={type} onChange={setType} legend="Log as" />

        <fieldset>
          <legend className="text-sm font-medium text-gray-700 mb-1.5">Apply to</legend>
          <div className="flex flex-wrap gap-1.5">
            {choices.map((c) => (
              <button
                key={c.value}
                type="button"
                aria-pressed={choice === c.value}
                onClick={() => setChoice(c.value)}
                className={`px-3 py-1.5 rounded-full text-xs border ${
                  choice === c.value ? "bg-accent text-white border-accent" : "bg-white text-gray-700 border-gray-200"
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>

          {choice === "custom" && (
            <div className="mt-3 flex flex-col gap-2.5">
              <label className="flex items-center gap-2 text-xs text-gray-600">
                From {shortDate(startDate)} until
                <input
                  type="date"
                  value={customTo}
                  min={startDate}
                  max={addCalendarDays(startDate, 365)}
                  onChange={(e) => setCustomTo(e.target.value)}
                  className="border border-gray-200 rounded-md px-2 py-1.5 text-sm"
                />
              </label>
              <div className="flex gap-1.5" role="group" aria-label="On these days">
                {WEEKDAYS.map((d) => {
                  const on = weekdays.includes(d.value);
                  return (
                    <button
                      key={d.value}
                      type="button"
                      aria-pressed={on}
                      aria-label={d.label}
                      onClick={() =>
                        setWeekdays((w) => (on ? w.filter((x) => x !== d.value) : [...w, d.value]))
                      }
                      className={`w-8 h-8 rounded-full text-xs font-semibold border ${
                        on ? "bg-accent-light text-accent border-accent" : "bg-white text-gray-400 border-gray-200"
                      }`}
                    >
                      {d.short}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </fieldset>

        <p className="text-xs text-gray-600 bg-gray-50 rounded-md px-3 py-2" aria-live="polite">
          {dates.length === 0
            ? "No days match. Pick an end date or some weekdays."
            : dates.length === 1
              ? `${items.length} item${items.length === 1 ? "" : "s"} on ${shortDate(dates[0])} · ${perDay} cal`
              : `${items.length} item${items.length === 1 ? "" : "s"} on ${dates.length} days, ${shortDate(dates[0])} to ${shortDate(dates[dates.length - 1])} · ${perDay} cal a day`}
          {customRangeTruncated(range) && ` (up to ${MAX_APPLY_DAYS} days at a time)`}
        </p>

        {error && (
          <p role="alert" className="text-xs text-danger">
            {error}
          </p>
        )}
      </div>
    </Modal>
  );
}

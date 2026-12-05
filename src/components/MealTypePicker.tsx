"use client";

import { MEAL_TYPES } from "@/lib/mealMeta";
import type { MealType } from "@/lib/types";

/** Four meal-type buttons (Breakfast, Lunch, Dinner, Snack). */
export default function MealTypePicker({
  value,
  onChange,
  legend = "Meal type",
}: {
  value: MealType;
  onChange: (type: MealType) => void;
  legend?: string;
}) {
  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="text-sm font-medium text-gray-700 mb-1.5">{legend}</legend>
      <div className="grid grid-cols-4 gap-2">
        {MEAL_TYPES.map((meta) => {
          const Icon = meta.icon;
          const selected = value === meta.value;
          return (
            <button
              key={meta.value}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(meta.value as MealType)}
              className={`flex flex-col items-center gap-1 rounded-lg border py-2 text-xs font-medium ${
                selected ? `${meta.bg} ${meta.text} border-current` : "border-gray-200 text-gray-500"
              }`}
            >
              <Icon size={16} />
              {meta.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

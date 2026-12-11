"use client";

import { X } from "lucide-react";
import { withCalories } from "@/lib/reusableMeals";
import type { LoggedFoodInput } from "@/lib/types";

interface MealItemsEditorProps {
  items: LoggedFoodInput[];
  onChange: (items: LoggedFoodInput[]) => void;
  emptyText?: string;
}

/** Food items with an editable calorie amount and a remove button each. */
export default function MealItemsEditor({ items, onChange, emptyText = "No items yet." }: MealItemsEditorProps) {
  if (items.length === 0) return <p className="text-xs text-gray-400 py-1">{emptyText}</p>;

  return (
    <ul className="flex flex-col gap-1.5">
      {items.map((item, index) => (
        <li
          key={`${index}-${item.name}`}
          className="flex items-center gap-2 bg-white border border-gray-100 rounded-md pl-2.5 pr-1.5 py-1.5"
        >
          <span className="text-sm text-gray-800 flex-1 min-w-0 truncate">{item.name}</span>
          <label className="flex items-center gap-1 shrink-0 text-xs text-gray-500">
            <input
              type="number"
              inputMode="numeric"
              min={0}
              max={20000}
              value={item.calories}
              onChange={(e) => {
                const next = [...items];
                next[index] = withCalories(item, Number(e.target.value) || 0);
                onChange(next);
              }}
              aria-label={`Calories for ${item.name}`}
              className="w-16 border border-gray-200 rounded px-1.5 py-1 text-sm text-right text-gray-800"
            />
            cal
          </label>
          <button
            type="button"
            onClick={() => onChange(items.filter((_, i) => i !== index))}
            aria-label={`Remove ${item.name}`}
            className="p-1 text-gray-300 hover:text-danger shrink-0"
          >
            <X size={14} />
          </button>
        </li>
      ))}
    </ul>
  );
}

"use client";

import { useEffect, useState } from "react";
import { Bell } from "lucide-react";
import Modal from "@/components/Modal";
import { MEAL_TYPES } from "@/lib/mealMeta";
import type { MealScheduleDraft, MealType } from "@/lib/types";

const EMPTY: MealScheduleDraft = { type: "snack", label: "", time: null, remind: false };

/** Add or edit one meal schedule slot: name, meal type, time and reminder. */
export default function ScheduleSlotModal({
  open,
  slot,
  onSave,
  onDelete,
  onClose,
}: {
  open: boolean;
  /** The slot being edited, or null to add a new one. */
  slot: MealScheduleDraft | null;
  onSave: (draft: MealScheduleDraft) => void;
  onDelete?: () => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<MealScheduleDraft>(EMPTY);

  useEffect(() => {
    if (open) setDraft(slot ?? EMPTY);
  }, [open, slot]);

  const label = draft.label.trim();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!label) return;
    onSave({ ...draft, label, remind: Boolean(draft.time) && draft.remind });
  }

  return (
    <Modal
      open={open}
      title={slot ? "Edit meal slot" : "Add a meal slot"}
      onClose={onClose}
      footer={
        <>
          {slot && onDelete && (
            <button type="button" onClick={onDelete} className="mr-auto text-sm font-medium text-danger px-2 py-2">
              Delete slot
            </button>
          )}
          <button type="button" onClick={onClose} className="text-sm font-medium text-gray-600 px-4 py-2">
            Cancel
          </button>
          <button
            type="submit"
            form="schedule-slot-form"
            disabled={!label}
            className="bg-accent text-white rounded-lg px-5 py-2 text-sm font-semibold disabled:opacity-40"
          >
            Save
          </button>
        </>
      }
    >
      <form id="schedule-slot-form" onSubmit={submit} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1.5 text-sm font-medium text-gray-700">
          Name
          <input
            value={draft.label}
            onChange={(e) => setDraft({ ...draft, label: e.target.value })}
            placeholder="e.g. Afternoon snack"
            maxLength={80}
            required
            className="border border-gray-200 rounded-lg px-3 py-2.5 text-sm font-normal"
          />
        </label>

        <fieldset className="flex flex-col gap-1.5">
          <legend className="text-sm font-medium text-gray-700 mb-1.5">Meal type</legend>
          <div className="grid grid-cols-4 gap-2">
            {MEAL_TYPES.map((meta) => {
              const Icon = meta.icon;
              const selected = draft.type === meta.value;
              return (
                <button
                  key={meta.value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setDraft({ ...draft, type: meta.value as MealType })}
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

        <label className="flex flex-col gap-1.5 text-sm font-medium text-gray-700">
          Usual time <span className="text-xs font-normal text-gray-400">Optional</span>
          <input
            type="time"
            value={draft.time ?? ""}
            onChange={(e) => setDraft({ ...draft, time: e.target.value || null, remind: e.target.value ? draft.remind : false })}
            className="border border-gray-200 rounded-lg px-3 py-2.5 text-sm font-normal"
          />
        </label>

        <label
          className={`flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5 text-sm ${
            draft.time ? "border-gray-200 text-gray-800" : "border-gray-100 text-gray-400"
          }`}
        >
          <span className="flex items-center gap-2">
            <Bell size={16} />
            <span>
              Remind me to log it
              {!draft.time && <span className="block text-xs">Set a time first</span>}
            </span>
          </span>
          <input
            type="checkbox"
            role="switch"
            checked={Boolean(draft.time) && draft.remind}
            disabled={!draft.time}
            onChange={(e) => setDraft({ ...draft, remind: e.target.checked })}
            className="w-5 h-5 accent-accent"
          />
        </label>
      </form>
    </Modal>
  );
}

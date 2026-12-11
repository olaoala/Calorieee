"use client";

import { useState, useMemo, useRef } from "react";
import { addCalendarDays, formatDateKey, todayStr } from "@/lib/date";
import type { LoggedFoodInput, MealScheduleDraft, MealScheduleItem, MealType } from "@/lib/types";
import { mealMeta } from "@/lib/mealMeta";
import AddFoodSheet from "@/components/AddFoodSheet";
import ReusableMealsSection from "@/components/ReusableMealsSection";
import { useReusableMeals } from "@/features/meal-plans/hooks/useReusableMeals";
import ScheduleSlotModal from "@/components/ScheduleSlotModal";
import ToastHost, { useToast } from "@/components/Toast";
import { Bell, ChevronDown, ChevronUp, Plus } from "lucide-react";
import { useMealsForDate } from "@/features/meals/hooks/useMealsForDate";
import { useProfileSummary } from "@/features/profile/hooks/useProfileSummary";
import { useMealSchedule } from "@/features/meals/hooks/useMealSchedule";

export default function PlansPage() {
  const [selectedDate, setSelectedDate] = useState("");
  const { profile, loading: profileLoading, error: profileError } = useProfileSummary();
  const today = profile ? todayStr(profile.timezone) : "";
  const dateForView = selectedDate || today;
  const {
    userId,
    meals,
    total,
    loading: mealsLoading,
    error: mealsError,
    addMeal: addMealForDate,
    removeMeal,
    reload: reloadMeals,
  } = useMealsForDate(dateForView);
  const [sheetSlot, setSheetSlot] = useState<MealScheduleItem | null>(null);
  // null = modal closed, "new" = adding a slot, number = editing that slot
  const [editingSlot, setEditingSlot] = useState<number | "new" | null>(null);
  const { message, show } = useToast();
  const reusable = useReusableMeals();
  const stripRef = useRef<HTMLDivElement>(null);
  const {
    items: schedule,
    loading: scheduleLoading,
    saving: scheduleSaving,
    error: scheduleError,
    save: saveSchedule,
  } = useMealSchedule();

  const days = useMemo(() => {
    if (!today) return [];
    return Array.from({ length: 14 }, (_, i) => {
      const key = addCalendarDays(today, i);
      return {
        key,
        dow: i === 0 ? "Today" : formatDateKey(key, { weekday: "short" }),
        num: formatDateKey(key, { day: "numeric" }),
        isToday: i === 0,
      };
    });
  }, [today]);

  async function addMeal(type: MealType, input: LoggedFoodInput) {
    await addMealForDate(type, input, sheetSlot?.id.startsWith("default-") ? undefined : sheetSlot?.id);
    show(
      dateForView === today
        ? `Added to today's ${mealMeta(type).label}`
        : `Planned for ${mealMeta(type).label}`
    );
  }

  function itemsForSlot(slot: MealScheduleItem) {
    const directItems = meals.filter((meal) => meal.schedule_id === slot.id);
    if (directItems.length > 0 || schedule.filter((item) => item.type === slot.type && item.id !== slot.id).some((item) => meals.some((meal) => meal.schedule_id === item.id))) {
      return directItems;
    }
    return meals.filter((meal) => !meal.schedule_id && meal.type === slot.type);
  }

  const scheduleDrafts = (): MealScheduleDraft[] =>
    schedule.map(({ id, type, label, time, remind }) => ({ id, type, label, time, remind }));

  function saveSlot(draft: MealScheduleDraft) {
    const drafts = scheduleDrafts();
    if (editingSlot === "new") drafts.push(draft);
    else if (typeof editingSlot === "number") drafts[editingSlot] = { ...draft, id: drafts[editingSlot].id };
    saveSchedule(drafts);
    setEditingSlot(null);
  }

  function deleteSlot(index: number) {
    saveSchedule(scheduleDrafts().filter((_, i) => i !== index));
    setEditingSlot(null);
  }

  function moveSlot(index: number, direction: -1 | 1) {
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= schedule.length) return;
    const drafts = scheduleDrafts();
    [drafts[index], drafts[nextIndex]] = [drafts[nextIndex], drafts[index]];
    saveSchedule(drafts);
  }

  // Stable object for the modal, so typing isn't reset on every render.
  const editingDraft = useMemo<MealScheduleDraft | null>(() => {
    if (typeof editingSlot !== "number") return null;
    const item = schedule[editingSlot];
    return item ? { id: item.id, type: item.type, label: item.label, time: item.time, remind: item.remind } : null;
  }, [editingSlot, schedule]);

  function formatSlotTime(time: string) {
    const [h, m] = time.split(":").map(Number);
    const d = new Date(2000, 0, 1, h, m);
    return d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  }

  function handlePlanApplied(text: string) {
    show(text);
    void reloadMeals();
  }

  async function addReusableItems(items: LoggedFoodInput[], planId: string) {
    if (!sheetSlot) return;
    const scheduleId = sheetSlot.id.startsWith("default-") ? undefined : sheetSlot.id;
    await reusable.log([dateForView], sheetSlot.type, items, { scheduleId, planId });
    await reloadMeals();
    show(`Added to ${mealMeta(sheetSlot.type).label}`);
  }

  const goal = profile?.daily_goal ?? 2000;
  const loading = mealsLoading || profileLoading || !today;
  const selectedLabel = dateForView ? formatDateKey(dateForView, {
    weekday: "long",
    month: "short",
    day: "numeric",
  }) : "";
  const applyLabel = dateForView
    ? dateForView === today
      ? "today"
      : formatDateKey(dateForView, { month: "short", day: "numeric" })
    : "";

  if (!profileLoading && !profile) {
    return (
      <p className="text-sm text-danger bg-danger-light border border-red-200 rounded-md px-3 py-2">
        {profileError ?? "Your profile timezone is unavailable."}
      </p>
    );
  }
  return (
    <div className="flex flex-col gap-4 animate-fade-in">
      {(profileError || mealsError || scheduleError) && (
        <p className="text-sm text-danger bg-danger-light border border-red-200 rounded-md px-3 py-2">
          {profileError ?? mealsError ?? scheduleError}
        </p>
      )}
      <div>
        <h1 className="text-xl font-bold text-gray-900">Meal Plan</h1>
        <p className="text-sm text-gray-500 mt-0.5">Plan meals ahead of time</p>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-card">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div>
            <h2 className="text-sm font-bold text-gray-900">Your meal schedule</h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Tap a slot to edit it. Slots with a time can remind you to log.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {scheduleSaving && (
              <span className="text-xs text-gray-400" role="status">
                Saving...
              </span>
            )}
            <button
              type="button"
              onClick={() => setEditingSlot("new")}
              aria-label="Add a meal slot"
              className="w-8 h-8 rounded-full bg-accent text-white flex items-center justify-center shadow-card"
            >
              <Plus size={16} />
            </button>
          </div>
        </div>
        {scheduleLoading ? (
          <div className="h-10 bg-gray-100 rounded-md animate-pulse" />
        ) : (
          <ul className="flex flex-col gap-2">
            {schedule.map((item, index) => {
              const meta = mealMeta(item.type);
              const Icon = meta.icon;
              return (
                <li key={item.id} className="flex items-center gap-1 border border-gray-100 rounded-lg pl-2 pr-1 py-1.5">
                  <button
                    type="button"
                    onClick={() => setEditingSlot(index)}
                    className="flex items-center gap-2.5 flex-1 min-w-0 text-left py-0.5"
                    aria-label={`Edit ${item.label}`}
                  >
                    <span className={`w-7 h-7 rounded-lg ${meta.bg} ${meta.text} flex items-center justify-center shrink-0`}>
                      <Icon size={14} />
                    </span>
                    <span className="text-sm text-gray-800 truncate">{item.label}</span>
                    {item.time && (
                      <span className="text-xs text-gray-400 flex items-center gap-1 shrink-0">
                        {formatSlotTime(item.time)}
                        {item.remind && <Bell size={12} aria-label="Reminder on" />}
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => moveSlot(index, -1)}
                    disabled={index === 0}
                    aria-label={`Move ${item.label} up`}
                    className="p-1.5 text-gray-400 disabled:opacity-25"
                  >
                    <ChevronUp size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveSlot(index, 1)}
                    disabled={index === schedule.length - 1}
                    aria-label={`Move ${item.label} down`}
                    className="p-1.5 text-gray-400 disabled:opacity-25"
                  >
                    <ChevronDown size={16} />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <ReusableMealsSection
        api={reusable}
        startDate={dateForView}
        startLabel={applyLabel}
        onApplied={handlePlanApplied}
      />

      <div ref={stripRef} className="flex gap-2 overflow-x-auto no-scrollbar pb-1 -mx-4 px-4 sm:mx-0 sm:px-0">
        {days.map((d) => {
          const selected = d.key === dateForView;
          return (
            <button
              key={d.key}
              onClick={() => setSelectedDate(d.key)}
              className={`shrink-0 w-14 py-2.5 rounded-xl flex flex-col items-center gap-1 border transition-colors ${
                selected
                  ? "bg-accent border-accent text-white"
                  : "bg-white border-gray-200 text-gray-700"
              }`}
            >
              <span className={`text-[11px] font-semibold ${selected ? "text-white" : "text-gray-500"}`}>
                {d.dow}
              </span>
              <span className="text-base font-extrabold">{d.num}</span>
              {d.isToday && (
                <span className={`w-1 h-1 rounded-full ${selected ? "bg-white" : "bg-accent"}`} />
              )}
            </button>
          );
        })}
      </div>

      <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-card flex items-center justify-between">
        <div>
          <div className="text-lg font-extrabold text-gray-900">{total.toLocaleString()}</div>
          <div className="text-xs text-gray-500">Planned kcal · {selectedLabel}</div>
        </div>
        <div className="text-right">
          <div className="text-lg font-extrabold text-gray-900">{goal.toLocaleString()}</div>
          <div className="text-xs text-gray-500">Daily goal</div>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col gap-2.5 animate-pulse">
          <div className="h-16 bg-white border border-gray-200 rounded-xl" />
          <div className="h-16 bg-white border border-gray-200 rounded-xl" />
          <div className="h-16 bg-white border border-gray-200 rounded-xl" />
          <div className="h-16 bg-white border border-gray-200 rounded-xl" />
        </div>
      ) : (
        <div className="flex flex-col gap-2.5">
            {schedule.map((slot) => {
            const meta = mealMeta(slot.type);
            const items = itemsForSlot(slot);
            const subtotal = items.reduce((s, m) => s + m.calories, 0);
            const Icon = meta.icon;
            return (
              <div
                key={slot.id}
                className="bg-white border border-gray-200 rounded-xl shadow-card overflow-hidden"
              >
                <button
                  onClick={() => setSheetSlot(slot)}
                  className="w-full flex items-center gap-3.5 p-3.5 text-left"
                >
                  <div
                    className={`w-11 h-11 rounded-xl ${meta.bg} ${meta.text} flex items-center justify-center shrink-0`}
                  >
                    <Icon size={19} strokeWidth={2.25} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-bold text-gray-900">{slot.label}</div>
                    <div className="text-xs text-gray-400 truncate">
                      {items.length === 0
                        ? "No meal planned"
                        : items.map((i) => i.name).join(", ")}
                    </div>
                  </div>
                  {items.length === 0 ? (
                    <div className="w-7 h-7 rounded-full border-2 border-dashed border-gray-300 text-gray-300 flex items-center justify-center shrink-0">
                      <Plus size={14} />
                    </div>
                  ) : (
                    <div className="text-sm font-bold text-gray-900 shrink-0">{subtotal}</div>
                  )}
                </button>
                {items.length > 0 && (
                  <ul className="px-3.5 pb-2 flex flex-col divide-y divide-gray-100 border-t border-gray-100">
                    {items.map((m) => (
                      <li
                        key={m.id}
                        className="flex justify-between items-center py-2 text-xs text-gray-500"
                      >
                        <span>{m.name}</span>
                        <span className="flex items-center gap-3">
                          {m.calories} cal
                          <button
                            onClick={() => removeMeal(m.id)}
                            className="text-gray-300 hover:text-danger"
                            aria-label={`Remove ${m.name}`}
                          >
                            ✕
                          </button>
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      )}

      <AddFoodSheet
        open={sheetSlot !== null}
        meta={sheetSlot ? mealMeta(sheetSlot.type) : null}
        items={sheetSlot ? itemsForSlot(sheetSlot) : []}
        onClose={() => setSheetSlot(null)}
        onAdd={async (input) => {
          if (sheetSlot) await addMeal(sheetSlot.type, input);
        }}
        onRemove={removeMeal}
        reusable={reusable}
        onAddItems={addReusableItems}
      />
      <ScheduleSlotModal
        open={editingSlot !== null}
        slot={editingDraft}
        onSave={saveSlot}
        onDelete={typeof editingSlot === "number" ? () => deleteSlot(editingSlot) : undefined}
        onClose={() => setEditingSlot(null)}
      />
      <ToastHost message={message} />
    </div>
  );
}

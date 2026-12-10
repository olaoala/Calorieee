// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { readFileSync } from "node:fs";
import {
  MAX_APPLY_DAYS,
  customRangeTruncated,
  datesForRange,
  rankSuggestions,
  totalCalories,
  weekdayOf,
  withCalories,
} from "@/lib/reusableMeals";
import { EMPTY_NUTRITION } from "@/lib/types";
import type { LoggedFoodInput, ReusableMeal } from "@/lib/types";

vi.mock("@/features/food-search/hooks/useFoodSearch", () => ({
  useFoodSearch: () => ({ results: [], degraded: false, loading: false, open: false, error: null, setOpen: () => {} }),
}));

const { default: ApplyMealModal } = await import("@/components/ApplyMealModal");
const { default: ReusableMealSuggestions } = await import("@/components/ReusableMealSuggestions");
const { default: AddFoodSheet } = await import("@/components/AddFoodSheet");

afterEach(cleanup);

const item = (name: string, calories: number, extra: Partial<LoggedFoodInput> = {}): LoggedFoodInput => ({
  ...EMPTY_NUTRITION,
  name,
  calories,
  ...extra,
});
const meal = (id: string, name: string, type: ReusableMeal["type"], last: string | null, items = [item("Rice", 400)]): ReusableMeal => ({
  id,
  name,
  type,
  last_used_at: last,
  items,
});

describe("Apply to: which days", () => {
  // 2026-12-09 is a Wednesday
  it("knows the weekday without timezone drift", () => {
    expect(weekdayOf("2026-12-09")).toBe(3);
    expect(weekdayOf("2026-12-13")).toBe(0);
  });
  it("one day, next 7 days, rest of the week", () => {
    expect(datesForRange({ kind: "day", date: "2026-12-09" })).toEqual(["2026-12-09"]);
    const next7 = datesForRange({ kind: "next7", from: "2026-12-30" });
    expect(next7).toHaveLength(7);
    expect(next7[6]).toBe("2027-01-05");
    expect(datesForRange({ kind: "restOfWeek", from: "2026-12-09" })).toEqual([
      "2026-12-09",
      "2026-12-10",
      "2026-12-11",
      "2026-12-12",
      "2026-12-13",
    ]);
    expect(datesForRange({ kind: "restOfWeek", from: "2026-12-13" })).toEqual(["2026-12-13"]);
  });
  it("custom range keeps only the chosen weekdays", () => {
    const weekdaysOnly = datesForRange({ kind: "custom", from: "2026-12-07", to: "2026-12-20", weekdays: [1, 2, 3, 4, 5] });
    expect(weekdaysOnly).toHaveLength(10);
    expect(weekdaysOnly.every((d) => ![0, 6].includes(weekdayOf(d)))).toBe(true);
  });
  it("custom range: backwards is empty, long is capped", () => {
    expect(datesForRange({ kind: "custom", from: "2026-12-10", to: "2026-12-01", weekdays: [0, 1, 2, 3, 4, 5, 6] })).toEqual([]);
    const long = { kind: "custom" as const, from: "2026-01-01", to: "2026-12-31", weekdays: [0, 1, 2, 3, 4, 5, 6] };
    expect(datesForRange(long)).toHaveLength(MAX_APPLY_DAYS);
    expect(customRangeTruncated(long)).toBe(true);
  });
});

describe("suggestions order", () => {
  it("puts this meal type first, then most recently used, and skips empty meals", () => {
    const ranked = rankSuggestions(
      [
        meal("a", "Old lunch", "lunch", "2026-11-01T00:00:00Z"),
        meal("b", "Breakfast", "breakfast", "2026-12-05T00:00:00Z"),
        meal("c", "New lunch", "lunch", "2026-12-04T00:00:00Z"),
        meal("d", "Never used lunch", "lunch", null),
        meal("e", "Empty", "lunch", null, []),
      ],
      "lunch",
    );
    expect(ranked.map((m) => m.id)).toEqual(["c", "a", "d", "b"]);
  });
});

describe("editing an item's calories", () => {
  it("scales its nutrients and portion with it", () => {
    const rice = item("Jollof Rice (200 g)", 400, { protein_g: 8, fat_g: 14, serving_qty: 200, serving_unit: "g" });
    const half = withCalories(rice, 200);
    expect(half).toMatchObject({ calories: 200, protein_g: 4, fat_g: 7, serving_qty: 100, carbs_g: null });
    expect(totalCalories([rice, half])).toBe(600);
  });
});

describe("ApplyMealModal", () => {
  const jollof = meal("p1", "Jollof lunch", "lunch", null, [item("Rice", 400), item("Chicken", 250)]);

  it("applies an edited copy to the next 7 days", async () => {
    const onApply = vi.fn().mockResolvedValue(undefined);
    render(<ApplyMealModal open meal={jollof} startDate="2026-12-09" startLabel="Wed, Dec 9" onApply={onApply} onClose={() => {}} />);

    fireEvent.click(screen.getByLabelText("Remove Chicken"));
    fireEvent.click(screen.getByRole("button", { name: "Next 7 days" }));
    expect(screen.getByText(/1 item on 7 days, .* · 400 cal a day/)).toBeTruthy();
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Add to 7 days" })));

    const [dates, type, items] = onApply.mock.calls[0];
    expect(dates).toHaveLength(7);
    expect(type).toBe("lunch");
    expect(items.map((i: LoggedFoodInput) => i.name)).toEqual(["Rice"]);
    expect(jollof.items).toHaveLength(2); // saved meal unchanged
  });

  it("custom days: untick the weekend", async () => {
    const onApply = vi.fn().mockResolvedValue(undefined);
    render(<ApplyMealModal open meal={jollof} startDate="2026-12-07" startLabel="Mon" onApply={onApply} onClose={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: "Choose days" }));
    fireEvent.click(screen.getByRole("button", { name: "Saturday" }));
    fireEvent.click(screen.getByRole("button", { name: "Sunday" }));
    // default end is 13 days after the start: two weeks, 10 weekdays
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Add to 10 days" })));
    expect(onApply.mock.calls[0][0]).toHaveLength(10);
  });

  it("stays open and explains when it fails", async () => {
    const onClose = vi.fn();
    const onApply = vi.fn().mockRejectedValue(new Error("offline"));
    render(<ApplyMealModal open meal={jollof} startDate="2026-12-07" startLabel="Mon" onApply={onApply} onClose={onClose} />);
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Add" })));
    await waitFor(() => expect(screen.getByRole("alert").textContent).toContain("offline"));
    expect(onClose).not.toHaveBeenCalled();
  });
});

describe("suggestions in the add-meal sheet", () => {
  it("opens an editable copy and adds it to this meal", async () => {
    const onAdd = vi.fn().mockResolvedValue(undefined);
    const jollof = meal("p1", "Jollof lunch", "lunch", null, [item("Rice", 400), item("Chicken", 250)]);
    render(<ReusableMealSuggestions meals={[jollof]} type="lunch" mealLabel="Lunch" onAdd={onAdd} />);

    fireEvent.click(screen.getByRole("button", { name: /^Jollof lunch/ }));
    fireEvent.change(screen.getByLabelText("Calories for Rice"), { target: { value: "300" } });
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Add to Lunch · 550 cal" })));

    expect(onAdd).toHaveBeenCalledWith([expect.objectContaining({ name: "Rice", calories: 300 }), expect.objectContaining({ name: "Chicken" })], "p1");
    expect(jollof.items[0].calories).toBe(400);
    expect(screen.getByRole("status").textContent).toContain("Added Jollof lunch");
  });

  it("saves what's logged as a reusable meal", async () => {
    const save = vi.fn().mockResolvedValue("new-id");
    const api = { meals: [], loading: false, error: null, save, remove: vi.fn(), log: vi.fn() };
    const logged = [{ id: "m1", name: "Amala", calories: 300, ...EMPTY_NUTRITION }] as never;
    render(
      <AddFoodSheet
        open
        meta={{ value: "dinner", label: "Dinner" } as never}
        items={logged}
        onClose={() => {}}
        onAdd={() => {}}
        onRemove={() => {}}
        reusable={api}
        onAddItems={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Save as reusable meal" }));
    fireEvent.change(screen.getByLabelText("Name for this reusable meal"), { target: { value: "Amala night" } });
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Save" })));
    expect(save).toHaveBeenCalledWith(null, "Amala night", "dinner", [expect.objectContaining({ name: "Amala", calories: 300 })]);
    expect(screen.getByText(/Saved "Amala night"/)).toBeTruthy();
  });
});

describe("reusable meals migration", () => {
  const sql = readFileSync(`${process.cwd()}/supabase/migrations/20261205130000_reusable_meals.sql`, "utf8");
  it("runs as the caller and is closed to signed-out visitors", () => {
    expect(sql).not.toMatch(/security definer/i);
    expect(sql.match(/^security invoker$/gm)?.length).toBe(2);
    expect(sql).toMatch(/revoke all on function public\.log_meal_items\(date\[\], text, jsonb, uuid, uuid\) from public, anon/i);
    expect(sql).toMatch(/revoke all on function public\.save_reusable_meal\(uuid, text, text, jsonb\) from public, anon/i);
  });
  it("limits how much one call can add", () => {
    expect(sql).toMatch(/cardinality\(p_dates\) > 62/);
    expect(sql).toMatch(/jsonb_array_length\(p_items\) > 30/);
  });
});

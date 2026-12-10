// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import { EMPTY_NUTRITION } from "@/lib/types";
import type { LoggedFoodInput, ReusableMeal } from "@/lib/types";

vi.mock("@/features/food-search/hooks/useFoodSearch", () => ({
  useFoodSearch: () => ({ results: [], degraded: false, loading: false, open: false, error: null, setOpen: () => {} }),
}));

const getMealsForDate = vi.fn();
vi.mock("@/features/auth/services/authService", () => ({ getCurrentUser: async () => ({ id: "u1" }) }));
vi.mock("@/features/meals/services/mealService", async (orig) => ({
  ...(await orig<typeof import("@/features/meals/services/mealService")>()),
  getMealsForDate: (...a: unknown[]) => getMealsForDate(...a),
}));

const { trackLoading, pendingCount } = await import("@/lib/loadingBus");
const { searchReusableMeals } = await import("@/lib/reusableMeals");
const { default: TopProgressBar } = await import("@/components/TopProgressBar");
const { default: ReusableMealModal } = await import("@/components/ReusableMealModal");
const { default: FoodSearch } = await import("@/components/FoodSearch");
const { default: ReusableMealSuggestions } = await import("@/components/ReusableMealSuggestions");
const { useMealsForDate } = await import("@/features/meals/hooks/useMealsForDate");

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const item = (name: string, calories: number): LoggedFoodInput => ({ ...EMPTY_NUTRITION, name, calories });
const jollof: ReusableMeal = {
  id: "p1",
  name: "Jollof lunch",
  type: "lunch",
  last_used_at: null,
  items: [item("Jollof Rice", 400), item("Chicken", 250)],
};
const smoothie: ReusableMeal = { id: "p2", name: "Night smoothie", type: "snack", last_used_at: null, items: [item("Banana", 100)] };

describe("Save on a new reusable meal", () => {
  function setup() {
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(<ReusableMealModal open meal={null} onSave={onSave} onClose={() => {}} />);
    return onSave;
  }

  it("is never greyed out, and says what's missing", async () => {
    const onSave = setup();
    const save = screen.getByRole("button", { name: "Save" }) as HTMLButtonElement;
    expect(save.disabled).toBe(false);
    fireEvent.click(save);
    expect(screen.getByRole("alert").textContent).toBe("Give the meal a name.");
    fireEvent.change(screen.getByPlaceholderText("e.g. Jollof rice and chicken"), { target: { value: "Breakfast bread" } });
    fireEvent.click(save);
    expect(screen.getByRole("alert").textContent).toContain("Add at least one food");
    expect(onSave).not.toHaveBeenCalled();
  });

  it("includes a typed food that wasn't added yet", async () => {
    const onSave = setup();
    fireEvent.change(screen.getByPlaceholderText("e.g. Jollof rice and chicken"), { target: { value: "Breakfast bread" } });
    fireEvent.change(screen.getByLabelText("Food name"), { target: { value: "Agege bread" } });
    fireEvent.change(screen.getByLabelText("Calories"), { target: { value: "260" } });
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Save" })));
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({ name: "Breakfast bread", items: [expect.objectContaining({ name: "Agege bread", calories: 260 })] }),
    );
  });

  it("asks for calories when a typed food has none", () => {
    const onSave = setup();
    fireEvent.change(screen.getByPlaceholderText("e.g. Jollof rice and chicken"), { target: { value: "Bread" } });
    fireEvent.change(screen.getByLabelText("Food name"), { target: { value: "Agege bread" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(screen.getByRole("alert").textContent).toBe('Add the calories for "Agege bread".');
    expect(onSave).not.toHaveBeenCalled();
  });
});

describe("searching reusable meals", () => {
  it("matches every word against the meal name and its items", () => {
    expect(searchReusableMeals([jollof, smoothie], "jollof chick", "lunch").map((m) => m.id)).toEqual(["p1"]);
    expect(searchReusableMeals([jollof, smoothie], "banana", "lunch").map((m) => m.id)).toEqual(["p2"]);
    expect(searchReusableMeals([jollof, smoothie], "  ", "lunch")).toEqual([]);
  });

  it("lists your meals in the search box, with a one-tap add", async () => {
    const quick = vi.fn().mockResolvedValue(undefined);
    const pick = vi.fn();
    render(
      <FoodSearch onUse={() => {}} savedMeals={[jollof, smoothie]} savedMealType="lunch" onQuickAddSavedMeal={quick} onPickSavedMeal={pick} />,
    );
    fireEvent.change(screen.getByLabelText("Search foods"), { target: { value: "jol" } });
    expect(screen.getByText("Your meals")).toBeTruthy();
    await act(async () => fireEvent.click(screen.getByLabelText("Add Jollof lunch as saved")));
    expect(quick).toHaveBeenCalledWith(jollof);
    expect(screen.getByRole("status").textContent).toContain("Added Jollof lunch (650 cal)");

    fireEvent.change(screen.getByLabelText("Search foods"), { target: { value: "smoothie" } });
    fireEvent.click(screen.getByRole("button", { name: /^Night smoothie/ }));
    expect(pick).toHaveBeenCalledWith(smoothie);
  });

  it("the list at the bottom: + adds as saved, a search pick opens it to adjust", async () => {
    const onAdd = vi.fn().mockResolvedValue(undefined);
    const { rerender } = render(
      <ReusableMealSuggestions meals={[jollof, smoothie]} type="lunch" mealLabel="Lunch" onAdd={onAdd} />,
    );
    await act(async () => fireEvent.click(screen.getByLabelText("Add Jollof lunch as saved")));
    expect(onAdd).toHaveBeenCalledWith(jollof.items, "p1");

    rerender(
      <ReusableMealSuggestions meals={[jollof, smoothie]} type="lunch" mealLabel="Lunch" onAdd={onAdd} openRequest={{ id: "p2", nonce: 1 }} />,
    );
    expect(screen.getByLabelText("Calories for Banana")).toBeTruthy();
  });
});

describe("universal loader", () => {
  it("counts work in progress until it settles", async () => {
    let finish!: () => void;
    const p = trackLoading(new Promise<void>((r) => (finish = r)));
    expect(pendingCount()).toBe(1);
    finish();
    await p;
    expect(pendingCount()).toBe(0);
  });

  it("shows the bar after a short delay, and hides it when done", async () => {
    vi.useFakeTimers();
    render(<TopProgressBar />);
    const bar = screen.getByRole("progressbar", { hidden: true });
    let finish!: () => void;
    let p!: Promise<void>;
    act(() => {
      p = trackLoading(new Promise<void>((r) => (finish = r)));
    });
    expect(bar.getAttribute("aria-hidden")).toBe("true");
    act(() => vi.advanceTimersByTime(200));
    expect(bar.getAttribute("aria-hidden")).toBe("false");
    await act(async () => {
      finish();
      await p;
    });
    expect(bar.getAttribute("aria-hidden")).toBe("true");
  });

  it("keeps meals on screen while reloading instead of going blank", async () => {
    getMealsForDate.mockResolvedValueOnce([{ id: "m1", name: "Rice", calories: 300 }]);
    const { result } = renderHook(() => useMealsForDate("2026-12-10"));
    await waitFor(() => expect(result.current.meals).toHaveLength(1));
    expect(result.current.loading).toBe(false);

    let finish: ((v: unknown) => void) | undefined;
    getMealsForDate.mockImplementationOnce(() => new Promise((r) => (finish = r)));
    let reload!: Promise<unknown>;
    await act(async () => {
      reload = result.current.reload();
    });
    await waitFor(() => expect(finish).toBeDefined());
    expect(result.current.loading).toBe(false);
    expect(result.current.meals).toHaveLength(1);
    expect(pendingCount()).toBe(1);
    await act(async () => {
      finish!([{ id: "m1", name: "Rice", calories: 300 }, { id: "m2", name: "Beans", calories: 200 }]);
      await reload;
    });
    expect(result.current.meals).toHaveLength(2);
  });
});

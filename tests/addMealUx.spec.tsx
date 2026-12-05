// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { formatPortion, parseApiServing, portionOptions, portionStep } from "@/lib/foodUnits";
import type { FoodResult } from "@/features/food-search/types";

const rice: FoodResult = {
  id: "jollof-rice",
  source: "local",
  name: "Jollof Rice",
  caloriesPerUnit: 200,
  unitLabel: "100 g",
  proteinG: 4,
  carbsG: 30,
  fatG: 7,
  fiberG: null,
  sugarG: null,
  sodiumMg: null,
};
const akara: FoodResult = { ...rice, id: "akara", name: "Akara", caloriesPerUnit: 88, unitLabel: "1 piece", proteinG: 4 };

let searchResults: FoodResult[] = [];
vi.mock("@/features/food-search/hooks/useFoodSearch", () => ({
  useFoodSearch: (q: string) => ({
    results: q ? searchResults : [],
    degraded: false,
    loading: false,
    open: q.length > 0,
    error: null,
    setOpen: () => {},
  }),
}));

const { default: FoodSearch } = await import("@/components/FoodSearch");
const { default: AddFoodSheet } = await import("@/components/AddFoodSheet");

afterEach(cleanup);

function searchAndPick(food: FoodResult) {
  searchResults = [food];
  fireEvent.change(screen.getByLabelText("Search foods"), { target: { value: food.name } });
  fireEvent.click(screen.getByRole("button", { name: new RegExp(food.name) }));
}

describe("portion helpers", () => {
  it("offers gram amounts around a 100 g serving", () => {
    expect(portionOptions(parseApiServing("100 g")).map((o) => o.label)).toEqual([
      "50 g",
      "100 g",
      "150 g",
      "200 g",
      "300 g",
    ]);
  });
  it("offers counts for pieces, pluralised", () => {
    expect(portionOptions(parseApiServing("1 piece")).map((o) => o.label)).toEqual([
      "½ piece",
      "1 piece",
      "2 pieces",
      "3 pieces",
      "4 pieces",
    ]);
    expect(formatPortion(1.5, "piece")).toBe("1½ pieces");
  });
  it("steps by half a serving", () => {
    expect(portionStep(parseApiServing("100 g"))).toBe(50);
    expect(portionStep(parseApiServing("1 piece"))).toBe(0.5);
  });
});

describe("FoodSearch", () => {
  it("labels the database serving as an estimate", () => {
    render(<FoodSearch onUse={() => {}} />);
    searchAndPick(rice);
    expect(screen.getByText(/Estimated serving: 100 g/)).toBeTruthy();
    expect(screen.queryByText(/API serving/)).toBeNull();
  });

  it("adds a chosen portion in one tap, with calories and grams worked out", async () => {
    const onUse = vi.fn();
    render(<FoodSearch onUse={onUse} actionLabel="Add to Lunch" />);
    searchAndPick(rice);

    fireEvent.click(screen.getByRole("button", { name: "150 g" }));
    expect(screen.getByText("300 cal · 6g protein")).toBeTruthy();
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Add to Lunch · 300 cal" })));

    expect(onUse).toHaveBeenCalledWith(
      expect.objectContaining({ name: "Jollof Rice (150 g)", calories: 300, serving_qty: 150, serving_unit: "g", source: "local" }),
    );
    expect(screen.getByRole("status").textContent).toContain("Added Jollof Rice (150 g, 300 cal)");
  });

  it("uses − and + instead of typing", () => {
    render(<FoodSearch onUse={() => {}} />);
    searchAndPick(akara);
    fireEvent.click(screen.getByLabelText("More"));
    fireEvent.click(screen.getByLabelText("More"));
    expect(screen.getByRole("button", { name: "2 pieces" }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByText("176 cal · 8g protein")).toBeTruthy();
    fireEvent.click(screen.getByLabelText("Less"));
    expect(screen.getByText("1½ pieces")).toBeTruthy();
  });

  it("keeps the choice and shows why when adding fails", async () => {
    const onUse = vi.fn().mockRejectedValue(new Error("offline"));
    render(<FoodSearch onUse={onUse} />);
    searchAndPick(rice);
    await act(async () => fireEvent.click(screen.getByRole("button", { name: /^Add · / })));
    await waitFor(() => expect(screen.getByRole("alert").textContent).toContain("offline"));
    expect(screen.getByText(/Estimated serving/)).toBeTruthy();
  });
});

describe("AddFoodSheet footer", () => {
  const meta = { type: "lunch", label: "Lunch" } as never;
  it("shows the meal total and closes on Done", () => {
    const onClose = vi.fn();
    const items = [
      { id: "1", name: "Rice", calories: 300 },
      { id: "2", name: "Chicken", calories: 200 },
    ] as never;
    render(<AddFoodSheet open meta={meta} items={items} onClose={onClose} onAdd={() => {}} onRemove={() => {}} />);
    expect(screen.getByText("2 items in Lunch")).toBeTruthy();
    expect(screen.getAllByText("500 cal").length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(onClose).toHaveBeenCalled();
  });

  it("logs a search pick straight into the meal", async () => {
    const onAdd = vi.fn();
    render(<AddFoodSheet open meta={meta} items={[]} onClose={() => {}} onAdd={onAdd} onRemove={() => {}} />);
    searchAndPick(akara);
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Add to Lunch · 88 cal" })));
    expect(onAdd).toHaveBeenCalledWith(expect.objectContaining({ name: "Akara (1 piece)", calories: 88 }));
  });
});

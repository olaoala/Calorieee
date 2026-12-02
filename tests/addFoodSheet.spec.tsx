// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import AddFoodSheet from "@/components/AddFoodSheet";

vi.mock("@/components/FoodSearch", () => ({ default: () => null }));

afterEach(cleanup);

const meta = { type: "lunch", label: "Lunch" } as never;

function renderSheet(props: Partial<Parameters<typeof AddFoodSheet>[0]> = {}) {
  const onAdd = props.onAdd ?? vi.fn();
  const onClose = props.onClose ?? vi.fn();
  const onRemove = props.onRemove ?? vi.fn();
  const utils = render(
    <AddFoodSheet open meta={meta} items={[]} onAdd={onAdd} onClose={onClose} onRemove={onRemove} {...props} />,
  );
  return { ...utils, onAdd, onClose, onRemove };
}

function fillAndSubmit() {
  fireEvent.change(screen.getByLabelText("Food name"), { target: { value: "Rice" } });
  fireEvent.change(screen.getByLabelText("Calories"), { target: { value: "200" } });
  fireEvent.submit(screen.getByLabelText("Food name").closest("form")!);
}

describe("AddFoodSheet", () => {
  it("is announced as a labelled dialog and focuses the close button when opened", () => {
    renderSheet();
    const dialog = screen.getByRole("dialog", { name: "Add to Lunch" });
    expect(dialog.getAttribute("aria-modal")).toBe("true");
    expect(document.activeElement).toBe(screen.getByLabelText("Close"));
  });

  it("does not get stuck when saving fails, keeps the input and shows an error", async () => {
    const onAdd = vi.fn().mockRejectedValue(new Error("network down"));
    renderSheet({ onAdd });
    await act(async () => fillAndSubmit());

    await waitFor(() => expect(screen.getByRole("alert").textContent).toContain("network down"));
    const button = screen.getByRole("button", { name: "Add item" }) as HTMLButtonElement;
    expect(button.disabled).toBe(false);
    expect((screen.getByLabelText("Food name") as HTMLInputElement).value).toBe("Rice");
  });

  it("clears the form after a successful save", async () => {
    const onAdd = vi.fn().mockResolvedValue(undefined);
    renderSheet({ onAdd });
    await act(async () => fillAndSubmit());

    await waitFor(() => expect((screen.getByLabelText("Food name") as HTMLInputElement).value).toBe(""));
    expect(onAdd).toHaveBeenCalledWith(expect.objectContaining({ name: "Rice", calories: 200, source: "manual" }));
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("closes on Escape", () => {
    const { onClose } = renderSheet();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("is inert and hidden from screen readers while closed", () => {
    renderSheet({ open: false });
    const sheet = document.querySelector('[role="dialog"]') as HTMLElement;
    expect(sheet.getAttribute("aria-hidden")).toBe("true");
    expect(sheet.inert).toBe(true);
  });

  it("shows an error instead of failing silently when removing an item fails", async () => {
    const onRemove = vi.fn().mockRejectedValue(new Error("nope"));
    const items = [{ id: "m1", name: "Bread", calories: 80, protein_g: null, carbs_g: null, fat_g: null }] as never;
    renderSheet({ onRemove, items });
    await act(async () => {
      fireEvent.click(screen.getByLabelText("Remove Bread"));
    });
    await waitFor(() => expect(screen.getByRole("alert").textContent).toContain("Couldn't remove"));
  });
});

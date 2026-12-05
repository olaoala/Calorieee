// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import { readFileSync } from "node:fs";
import type { MealScheduleDraft, MealScheduleItem } from "@/lib/types";

const saveMock = vi.fn();
const getMock = vi.fn();

vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({ auth: { getSession: async () => ({ data: { session: { user: { id: "u1" } } } }) } }),
}));
vi.mock("@/features/meals/services/mealScheduleService", async (orig) => ({
  ...(await orig<typeof import("@/features/meals/services/mealScheduleService")>()),
  getMealSchedule: (...a: unknown[]) => getMock(...a),
  saveMealSchedule: (...a: unknown[]) => saveMock(...a),
}));

const { useMealSchedule } = await import("@/features/meals/hooks/useMealSchedule");
const { default: ScheduleSlotModal } = await import("@/components/ScheduleSlotModal");

const slot = (id: string, label: string, position: number): MealScheduleItem => ({
  id,
  user_id: "u1",
  position,
  type: "lunch",
  label,
  time: null,
  remind: false,
});
const ID_A = "00000000-0000-4000-8000-00000000000a";
const ID_B = "00000000-0000-4000-8000-00000000000b";
const asDrafts = (items: MealScheduleItem[]): MealScheduleDraft[] =>
  items.map(({ id, type, label, time, remind }) => ({ id, type, label, time, remind }));

beforeEach(() => {
  saveMock.mockReset();
  getMock.mockReset().mockResolvedValue([slot(ID_A, "Breakfast", 0), slot(ID_B, "Lunch", 1)]);
});
afterEach(cleanup);

describe("useMealSchedule", () => {
  it("shows a change immediately, before the database answers", async () => {
    let finish!: (v: MealScheduleItem[]) => void;
    saveMock.mockImplementation(() => new Promise((r) => (finish = r)));
    const { result } = renderHook(() => useMealSchedule());
    await waitFor(() => expect(result.current.items).toHaveLength(2));

    const swapped = asDrafts(result.current.items).reverse();
    act(() => result.current.save(swapped));

    expect(result.current.items.map((i) => i.label)).toEqual(["Lunch", "Breakfast"]);
    expect(result.current.saving).toBe(true);
    await act(async () => finish([slot(ID_B, "Lunch", 0), slot(ID_A, "Breakfast", 1)]));
    expect(result.current.saving).toBe(false);
  });

  it("merges quick taps and only sends the newest list next", async () => {
    let finish!: (v: MealScheduleItem[]) => void;
    saveMock.mockImplementation((drafts: MealScheduleDraft[]) => {
      if (saveMock.mock.calls.length === 1) return new Promise((r) => (finish = r));
      return Promise.resolve(drafts.map((d, i) => slot(d.id ?? `new${i}`, d.label, i)));
    });
    const { result } = renderHook(() => useMealSchedule());
    await waitFor(() => expect(result.current.items).toHaveLength(2));
    const base = asDrafts(result.current.items);

    act(() => result.current.save([base[1], base[0]])); // tap 1 (in flight)
    act(() => result.current.save([base[0]])); // tap 2
    act(() => result.current.save([base[0], { type: "snack", label: "Snack", time: null, remind: false }])); // tap 3

    await act(async () => finish([slot(ID_B, "Lunch", 0), slot(ID_A, "Breakfast", 1)]));
    await waitFor(() => expect(result.current.saving).toBe(false));

    expect(saveMock).toHaveBeenCalledTimes(2); // tap 2 was skipped
    expect(saveMock.mock.calls[1][0].map((d: MealScheduleDraft) => d.label)).toEqual(["Breakfast", "Snack"]);
    expect(result.current.items.map((i) => i.label)).toEqual(["Breakfast", "Snack"]);
  });

  it("goes back to the last saved list and explains when a save fails", async () => {
    saveMock.mockRejectedValue(new Error("offline"));
    const { result } = renderHook(() => useMealSchedule());
    await waitFor(() => expect(result.current.items).toHaveLength(2));

    act(() => result.current.save([asDrafts(result.current.items)[0]]));
    expect(result.current.items).toHaveLength(1);

    await waitFor(() => expect(result.current.error).toContain("offline"));
    expect(result.current.items.map((i) => i.label)).toEqual(["Breakfast", "Lunch"]);
  });
});

describe("ScheduleSlotModal", () => {
  it("only allows a reminder once a time is set, and saves name, type, time and reminder", () => {
    const onSave = vi.fn();
    render(<ScheduleSlotModal open slot={null} onSave={onSave} onClose={() => {}} />);

    const remind = screen.getByRole("switch") as HTMLInputElement;
    expect(remind.disabled).toBe(true);

    fireEvent.change(screen.getByPlaceholderText("e.g. Afternoon snack"), { target: { value: " Lunch " } });
    fireEvent.click(screen.getByRole("button", { name: "Lunch" }));
    fireEvent.change(screen.getByLabelText(/Usual time/), { target: { value: "13:00" } });
    expect(remind.disabled).toBe(false);
    fireEvent.click(remind);
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(onSave).toHaveBeenCalledWith({ type: "lunch", label: "Lunch", time: "13:00", remind: true });
  });

  it("clears the reminder when the time is removed", () => {
    const onSave = vi.fn();
    render(
      <ScheduleSlotModal
        open
        slot={{ id: ID_A, type: "lunch", label: "Lunch", time: "13:00", remind: true }}
        onSave={onSave}
        onClose={() => {}}
      />,
    );
    fireEvent.change(screen.getByLabelText(/Usual time/), { target: { value: "" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ id: ID_A, time: null, remind: false }));
  });
});

describe("save_meal_schedule migration", () => {
  const sql = readFileSync(
    `${process.cwd()}/supabase/migrations/20261205000000_schedule_slot_times_and_reminders.sql`,
    "utf8",
  );
  it("runs as the caller, for signed-in users only", () => {
    expect(sql).toMatch(/security invoker/i);
    expect(sql).not.toMatch(/security definer/i);
    expect(sql).toMatch(/revoke all on function public\.save_meal_schedule\(jsonb\) from public, anon/i);
  });
  it("keeps slot IDs instead of deleting every slot", () => {
    expect(sql).toMatch(/s\.id not in/);
    expect(sql).toMatch(/update public\.meal_schedule\s+set position = item\.pos/);
  });
  it("only lets a reminder point at the caller's own slot", () => {
    expect(sql).toMatch(/exists \(select 1 from public\.meal_schedule s where s\.id = schedule_id and s\.user_id = auth\.uid\(\)\)/);
  });
});

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const sql = readFileSync(
  new URL("../supabase/migrations/20261201000000_replace_meal_schedule_function.sql", import.meta.url),
  "utf8",
);
const service = readFileSync(new URL("../src/features/meals/services/mealScheduleService.ts", import.meta.url), "utf8");

describe("atomic meal schedule save", () => {
  it("runs as the caller so row-level security still applies", () => {
    expect(sql).toMatch(/security invoker/i);
    expect(sql).not.toMatch(/security definer/i);
  });

  it("only touches the caller's own rows", () => {
    expect(sql).toMatch(/delete from public\.meal_schedule where user_id = uid/i);
    expect(sql).toMatch(/uid uuid := auth\.uid\(\)/i);
  });

  it("is not callable by anonymous visitors", () => {
    expect(sql).toMatch(/revoke all on function public\.replace_meal_schedule\(jsonb\) from public, anon/i);
    expect(sql).toMatch(/grant execute on function public\.replace_meal_schedule\(jsonb\) to authenticated/i);
  });

  it("has been replaced in the app by save_meal_schedule, which keeps slot IDs", () => {
    expect(service).toMatch(/rpc\("save_meal_schedule"/);
    expect(service).not.toMatch(/rpc\("replace_meal_schedule"/);
    expect(service).not.toMatch(/\.delete\(\)/);
  });
});

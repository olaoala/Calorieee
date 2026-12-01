import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const schema = readFileSync(new URL("../supabase/schema.sql", import.meta.url), "utf8");

describe("reusable meal plans: declared schema", () => {
  it("orders plan items with a position column, like meal_schedule", () => {
    expect(schema).toContain(
      "alter table public.meal_plan_items add column if not exists position integer not null default 0;"
    );
  });

  it("defines apply_meal_plan as SECURITY INVOKER, not SECURITY DEFINER", () => {
    const fn = schema.match(
      /create or replace function public\.apply_meal_plan\(p_plan_id uuid, p_target_date date\)[\s\S]*?\$\$;/
    );
    expect(fn, "expected apply_meal_plan() in schema.sql").not.toBeNull();
    expect(fn![0]).not.toMatch(/security definer/i);
  });

  it("checks the caller owns the plan before applying it", () => {
    const fn = schema.match(
      /create or replace function public\.apply_meal_plan[\s\S]*?\$\$;/
    );
    expect(fn![0]).toMatch(
      /select 1 from public\.meal_plans where id = p_plan_id and user_id = auth\.uid\(\)/i
    );
    expect(fn![0]).toMatch(/raise exception/i);
  });

  it("only joins templates the caller owns when snapshotting into meals", () => {
    const fn = schema.match(
      /create or replace function public\.apply_meal_plan[\s\S]*?\$\$;/
    );
    expect(fn![0]).toMatch(
      /join public\.meal_templates t on t\.id = i\.template_id and t\.user_id = auth\.uid\(\)/i
    );
  });

  it("restricts apply_meal_plan to authenticated callers only", () => {
    expect(schema).toContain("revoke all on function public.apply_meal_plan(uuid, date) from public, anon;");
    expect(schema).toContain("grant execute on function public.apply_meal_plan(uuid, date) to authenticated;");
    expect(schema).toMatch(/apply_meal_plan[\s\S]*?set search_path = public, pg_temp/);
  });
});

describe("nutrition columns: declared schema", () => {
  const nutrientColumns = ["protein_g", "carbs_g", "fat_g", "fiber_g", "sugar_g", "sodium_mg"];

  for (const table of ["meals", "meal_templates"]) {
    it(`adds every macro column to ${table} as nullable (no "not null")`, () => {
      for (const column of nutrientColumns) {
        const line = new RegExp(
          `alter table public\\.${table} add column if not exists ${column} numeric;`
        );
        expect(schema).toMatch(line);
      }
    });

    it(`constrains ${table}.source to known provenance values`, () => {
      expect(schema).toMatch(
        new RegExp(
          `${table}_source_check[\\s\\S]*?source is null or source in \\('usda', 'off', 'local', 'manual'\\)`
        )
      );
    });
  }
});

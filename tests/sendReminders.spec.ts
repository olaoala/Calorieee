import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

// ---------- In-memory stand-in for the Supabase admin client ----------
type Row = Record<string, unknown>;
const db: Record<string, Row[]> = {};

function query(table: string) {
  const filters: ((r: Row) => boolean)[] = [];
  let op: "select" | "update" | "delete" = "select";
  let patch: Row = {};
  let returning = false;

  const run = () => {
    const rows = (db[table] ?? []).filter((r) => filters.every((f) => f(r)));
    if (op === "update") rows.forEach((r) => Object.assign(r, patch));
    if (op === "delete") db[table] = (db[table] ?? []).filter((r) => !rows.includes(r));
    return { data: op === "select" || returning ? rows.map((r) => ({ ...r })) : null, error: null };
  };

  const b = {
    select() {
      if (op !== "select") returning = true;
      return b;
    },
    update(p: Row) {
      op = "update";
      patch = p;
      return b;
    },
    delete() {
      op = "delete";
      return b;
    },
    eq(col: string, v: unknown) {
      filters.push((r) => r[col] === v);
      return b;
    },
    is(col: string, v: unknown) {
      filters.push((r) => (r[col] ?? null) === v);
      return b;
    },
    in(col: string, vs: unknown[]) {
      filters.push((r) => vs.includes(r[col]));
      return b;
    },
    then(resolve: (v: ReturnType<typeof run>) => unknown, reject?: (e: unknown) => unknown) {
      return Promise.resolve(run()).then(resolve, reject);
    },
  };
  return b;
}

vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => ({ from: query }) }));
vi.mock("web-push", () => ({ default: { setVapidDetails: vi.fn() } }));

const sendMock = vi.fn();
vi.mock("@/lib/pushEndpoint", () => {
  class InvalidPushEndpointError extends Error {}
  class UnsafePushAddressError extends Error {}
  return {
    InvalidPushEndpointError,
    UnsafePushAddressError,
    sendValidatedPushNotification: (...args: unknown[]) => sendMock(...args),
  };
});

const { GET } = await import("@/app/api/push/send-reminders/route");

// 08:02 in Lagos (UTC+1) on 2026-12-02
const NOW = new Date("2026-12-02T07:02:00Z");

function request() {
  return new NextRequest("https://example.test/api/push/send-reminders", {
    headers: { authorization: "Bearer test-secret" },
  });
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  process.env.CRON_SECRET = "test-secret";
  process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY = "pub";
  process.env.VAPID_PRIVATE_KEY = "priv";
  process.env.VAPID_SUBJECT = "mailto:test@example.com";
  sendMock.mockReset();
  db.reminders = [{ id: "r1", user_id: "u1", time: "08:00", label: "Log breakfast", enabled: true, last_sent_date: null }];
  db.profiles = [{ id: "u1", timezone: "Africa/Lagos" }];
  db.push_subscriptions = [{ id: "s1", user_id: "u1", endpoint: "https://push.example/1", p256dh: "k", auth: "a" }];
});

describe("send-reminders", () => {
  it("sends a due reminder once and marks it sent for the local day", async () => {
    sendMock.mockResolvedValue(undefined);
    const body = await (await GET(request())).json();
    expect(body.sent).toBe(1);
    expect(db.reminders[0].last_sent_date).toBe("2026-12-02");
  });

  it("does not send twice when two runs overlap", async () => {
    sendMock.mockResolvedValue(undefined);
    const [a, b] = await Promise.all([GET(request()), GET(request())]);
    const bodies = [await a.json(), await b.json()];
    expect(sendMock).toHaveBeenCalledTimes(1);
    expect(bodies.map((x) => x.sent).sort()).toEqual([0, 1]);
  });

  it("releases the claim after a temporary failure so the next run retries", async () => {
    sendMock.mockRejectedValueOnce(Object.assign(new Error("timeout"), { statusCode: 503 }));
    const first = await (await GET(request())).json();
    expect(first.sent).toBe(0);
    expect(db.reminders[0].last_sent_date).toBeNull();

    sendMock.mockResolvedValue(undefined);
    const second = await (await GET(request())).json();
    expect(second.sent).toBe(1);
    expect(db.reminders[0].last_sent_date).toBe("2026-12-02");
  });

  it("keeps the claim and removes the subscription when it is gone (410)", async () => {
    sendMock.mockRejectedValue(Object.assign(new Error("gone"), { statusCode: 410 }));
    const body = await (await GET(request())).json();
    expect(body.cleaned).toBe(1);
    expect(db.push_subscriptions).toHaveLength(0);
    expect(db.reminders[0].last_sent_date).toBe("2026-12-02");
  });

  it("skips a user with a bad timezone without blocking other users", async () => {
    sendMock.mockResolvedValue(undefined);
    db.reminders.push({ id: "r2", user_id: "u2", time: "08:00", label: "x", enabled: true, last_sent_date: null });
    db.profiles.push({ id: "u2", timezone: "Not/AZone" });
    const res = await GET(request());
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.sent).toBe(1);
    expect(body.skippedNoTimezone).toBe(1);
  });
});

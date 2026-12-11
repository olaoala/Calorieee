"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { trackLoading } from "@/lib/loadingBus";
import { createClient } from "@/lib/supabase/client";
import {
  DEFAULT_MEAL_SCHEDULE,
  getMealSchedule,
  saveMealSchedule,
} from "@/features/meals/services/mealScheduleService";
import type { MealScheduleDraft, MealScheduleItem } from "@/lib/types";

/**
 * The meal schedule, with instant updates: `save` changes the list on screen
 * immediately and writes to the database in the background. Saves run one at
 * a time; taps made while a save is in flight are merged, and only the newest
 * list is sent next. If a save fails, the list returns to the last saved state.
 */
export function useMealSchedule() {
  const [items, setItems] = useState<MealScheduleItem[]>([]);
  const [userId, setUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const savedRef = useRef<MealScheduleItem[]>([]);
  const pendingRef = useRef<MealScheduleDraft[] | null>(null);
  const inFlightRef = useRef(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // getSession reads the signed-in session the browser already holds, so
      // there is no extra network round trip before the schedule loads. The
      // database still checks every request with row-level security.
      const supabase = createClient();
      const { data } = await supabase.auth.getSession();
      const uid = data.session?.user.id;
      if (!uid) return;
      setUserId(uid);
      const saved = await trackLoading(getMealSchedule(uid));
      const list =
        saved.length > 0
          ? saved
          : DEFAULT_MEAL_SCHEDULE.map((item, position) => ({
              ...item,
              id: `default-${position}`,
              user_id: uid,
              position,
            }));
      savedRef.current = list;
      setItems(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load meal schedule.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const flush = useCallback(async () => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setSaving(true);
    try {
      while (pendingRef.current) {
        const next = pendingRef.current;
        pendingRef.current = null;
        try {
          const saved = await trackLoading(saveMealSchedule(next));
          savedRef.current = saved;
          // Only replace what's on screen if nothing newer is waiting, so a
          // quick second tap isn't undone by the first save's reply.
          if (!pendingRef.current) setItems(saved);
        } catch (err) {
          pendingRef.current = null;
          setItems(savedRef.current);
          setError(err instanceof Error ? `Couldn't save your schedule: ${err.message}` : "Couldn't save your schedule.");
        }
      }
    } finally {
      inFlightRef.current = false;
      setSaving(false);
    }
  }, []);

  const save = useCallback(
    (next: MealScheduleDraft[]) => {
      if (!userId) return;
      setError(null);
      // Show the change straight away; new slots get a temporary ID.
      setItems(
        next.map((draft, position) => ({
          id: draft.id ?? `new-${position}-${Date.now()}`,
          user_id: userId,
          position,
          type: draft.type,
          label: draft.label,
          time: draft.time,
          remind: Boolean(draft.time) && draft.remind,
        }))
      );
      pendingRef.current = next;
      void flush();
    },
    [userId, flush]
  );

  return { items, loading, saving, error, save };
}

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { trackLoading } from "@/lib/loadingBus";
import { getCurrentUser } from "@/features/auth/services/authService";
import {
  addReminder as addReminderRow,
  deleteReminder,
  getReminders,
  setReminderEnabled,
} from "@/features/reminders/services/reminderService";
import type { Reminder } from "@/lib/types";

export function useReminders() {
  const [userId, setUserId] = useState<string | null>(null);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Only the first load shows the page skeleton; later reloads keep the
  // current data on screen and show the top progress bar instead.
  const loadedRef = useRef(false);
  const load = useCallback(
    () =>
      trackLoading(
        (async () => {
          if (!loadedRef.current) setLoading(true);
          setError(null);
          try {
            const user = await getCurrentUser();
            if (!user) {
              setLoading(false);
              return;
            }
            setUserId(user.id);
            setReminders(await getReminders(user.id));
            loadedRef.current = true;
          } catch (err) {
            setError(
              err instanceof Error ? err.message : "Could not load reminders.",
            );
          } finally {
            setLoading(false);
          }
        })(),
      ),
    [],
  );

  useEffect(() => {
    load();
  }, [load]);

  const addReminder = useCallback(
    async (time: string, label: string) => {
      if (!userId) return;
      await trackLoading(addReminderRow(userId, time, label));
      await load();
    },
    [load, userId],
  );

  const toggleReminder = useCallback(
    async (reminder: Reminder) => {
      await trackLoading(setReminderEnabled(reminder.id, !reminder.enabled));
      await load();
    },
    [load],
  );

  const removeReminder = useCallback(
    async (id: string) => {
      await trackLoading(deleteReminder(id));
      await load();
    },
    [load],
  );

  return {
    userId,
    reminders,
    loading,
    error,
    reload: load,
    addReminder,
    toggleReminder,
    removeReminder,
  };
}

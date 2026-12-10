"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { trackLoading } from "@/lib/loadingBus";
import { getCurrentUser } from "@/features/auth/services/authService";
import {
  getProfileSummary,
  getWaterCups,
  upsertWaterLog,
  type ProfileSummary,
} from "@/features/profile/services/profileService";

export function useDashboardProfile(date: string) {
  const [userId, setUserId] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [profile, setProfile] = useState<ProfileSummary | null>(null);
  const [waterCups, setWaterCupsState] = useState(0);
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
            setEmail(user.email ?? "");
            const profileData = await getProfileSummary(user.id);
            const cups = date ? await getWaterCups(user.id, date) : 0;
            setProfile(profileData);
            setWaterCupsState(cups);
            loadedRef.current = true;
          } catch (err) {
            setError(
              err instanceof Error ? err.message : "Could not load profile.",
            );
          } finally {
            setLoading(false);
          }
        })(),
      ),
    [date],
  );

  useEffect(() => {
    load();
  }, [load]);

  const setWaterCups = useCallback(
    async (cups: number) => {
      if (!userId) return;
      const waterTarget = profile?.water_target ?? 8;
      const clamped = Math.max(0, Math.min(waterTarget + 4, cups));
      setWaterCupsState(clamped);
      try {
        await trackLoading(upsertWaterLog(userId, date, clamped));
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Could not update water intake.",
        );
        await load();
      }
    },
    [date, load, profile?.water_target, userId],
  );

  return {
    userId,
    email,
    profile,
    waterCups,
    loading,
    error,
    reload: load,
    setWaterCups,
  };
}

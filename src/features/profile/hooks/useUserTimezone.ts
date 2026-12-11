"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { trackLoading } from "@/lib/loadingBus";
import { getCurrentUser } from "@/features/auth/services/authService";
import { getProfileSummary } from "@/features/profile/services/profileService";

export function useUserTimezone() {
  const [timeZone, setTimeZone] = useState<string | null>(null);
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
              setTimeZone(null);
              return;
            }
            const profile = await getProfileSummary(user.id);
            setTimeZone(profile.timezone);
            loadedRef.current = true;
          } catch (err) {
            setError(
              err instanceof Error
                ? err.message
                : "Could not load your timezone.",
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

  return { timeZone, loading, error, reload: load };
}

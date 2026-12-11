"use client";

import { useEffect, useState } from "react";
import { useIsLoading } from "@/lib/loadingBus";

/**
 * Thin bar across the top of the screen while anything loads or saves.
 * Waits 150 ms before showing so quick requests don't flicker it.
 */
export default function TopProgressBar() {
  const loading = useIsLoading();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!loading) {
      setVisible(false);
      return;
    }
    const t = setTimeout(() => setVisible(true), 150);
    return () => clearTimeout(t);
  }, [loading]);

  return (
    <div
      role="progressbar"
      aria-label="Loading"
      aria-hidden={!visible}
      className={`fixed top-0 inset-x-0 z-[60] h-[3px] overflow-hidden pointer-events-none transition-opacity duration-200 ${
        visible ? "opacity-100" : "opacity-0"
      }`}
    >
      <div className="h-full w-2/5 bg-accent rounded-full animate-progress-slide" />
    </div>
  );
}

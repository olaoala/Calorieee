"use client";

import { useSyncExternalStore } from "react";

// App-wide count of work in progress (loads and saves). The top progress bar
// shows while it is above zero, so pages can keep showing their data while
// it refreshes instead of going blank.

let pending = 0;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

/** Counts a promise as loading until it settles. Returns the same promise. */
export function trackLoading<T>(promise: Promise<T>): Promise<T> {
  pending += 1;
  emit();
  return promise.finally(() => {
    pending = Math.max(0, pending - 1);
    emit();
  });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** True while anything tracked is loading or saving. */
export function useIsLoading(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => pending > 0,
    () => false,
  );
}

/** For tests. */
export function pendingCount(): number {
  return pending;
}

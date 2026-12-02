"use client";

import { useEffect, useRef, useState } from "react";
import { searchFoods } from "@/features/food-search/services/foodSearchService";
import type { FoodResult } from "@/features/food-search/types";

export function useFoodSearch(query: string) {
  const [results, setResults] = useState<FoodResult[]>([]);
  const [degraded, setDegraded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Each search gets a number; only the newest one may update the screen, so a
  // slow, older response can't overwrite the results for what was typed last.
  const latestRef = useRef(0);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);

    if (query.trim().length < 2) {
      latestRef.current += 1;
      setResults([]);
      setDegraded(false);
      setOpen(false);
      setError(null);
      setLoading(false);
      return;
    }

    debounceRef.current = setTimeout(async () => {
      const requestId = ++latestRef.current;
      setLoading(true);
      setError(null);
      try {
        const response = await searchFoods(query);
        if (requestId !== latestRef.current) return;
        setResults(response.results);
        setDegraded(response.degraded);
        setOpen(true);
      } catch (err) {
        if (requestId !== latestRef.current) return;
        setResults([]);
        setDegraded(false);
        setError(err instanceof Error ? err.message : "Could not search foods.");
      } finally {
        if (requestId === latestRef.current) setLoading(false);
      }
    }, 400);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query]);

  return { results, degraded, loading, open, error, setOpen };
}

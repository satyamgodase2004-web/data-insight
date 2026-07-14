"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { AnalysisResult, ParsedDataset } from "./types";
import { analyzeDataset } from "./analysis";

const STORAGE_KEY = "datainsight:dataset";

interface DatasetContextValue {
  dataset: ParsedDataset | null;
  analysis: AnalysisResult | null;
  hydrated: boolean;
  setDataset: (dataset: ParsedDataset) => void;
  clear: () => void;
}

const DatasetContext = createContext<DatasetContextValue | null>(null);

export function DatasetProvider({ children }: { children: React.ReactNode }) {
  const [dataset, setDatasetState] = useState<ParsedDataset | null>(null);
  const [hydrated, setHydrated] = useState(false);

  // One-time rehydration from sessionStorage after mount. This deliberately
  // sets state in an effect to avoid a server/client hydration mismatch, since
  // sessionStorage is unavailable during SSR.
  useEffect(() => {
    let restored: ParsedDataset | null = null;
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (raw) restored = JSON.parse(raw) as ParsedDataset;
    } catch {
      // ignore malformed / unavailable storage
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (restored) setDatasetState(restored);
    setHydrated(true);
  }, []);

  const setDataset = useCallback((next: ParsedDataset) => {
    setDatasetState(next);
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // storage may be full or unavailable; keep in-memory copy
    }
  }, []);

  const clear = useCallback(() => {
    setDatasetState(null);
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }, []);

  const analysis = useMemo(
    () => (dataset ? analyzeDataset(dataset) : null),
    [dataset],
  );

  const value = useMemo(
    () => ({ dataset, analysis, hydrated, setDataset, clear }),
    [dataset, analysis, hydrated, setDataset, clear],
  );

  return (
    <DatasetContext.Provider value={value}>{children}</DatasetContext.Provider>
  );
}

export function useDataset(): DatasetContextValue {
  const ctx = useContext(DatasetContext);
  if (!ctx) {
    throw new Error("useDataset must be used within a DatasetProvider");
  }
  return ctx;
}

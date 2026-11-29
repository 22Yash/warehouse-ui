import { useCallback, useEffect, useRef, useState } from "react";
import { apiGet, type ApiError } from "../api/client";
import type { WarehouseLocation } from "../types";

const POLL_INTERVAL_MS = 3_000;

interface UseLocationsResult {
  locations: WarehouseLocation[];
  initialLoading: boolean;
  initialError: string | null;
  connectionLost: boolean;
  lastUpdated: Date | null;
  refetch: () => void;
}

export function useLocations(): UseLocationsResult {
  const [locations, setLocations] = useState<WarehouseLocation[]>([]);
  const [initialLoading, setInitialLoading] = useState(true);
  const [initialError, setInitialError] = useState<string | null>(null);
  const [connectionLost, setConnectionLost] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const mountedRef = useRef(true);
  const hasLoadedRef = useRef(false);
  const requestSeqRef = useRef(0);
  const timerRef = useRef<number | null>(null);
  const controllerRef = useRef<AbortController | null>(null);

  const clearPollTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const abortInFlight = useCallback(() => {
    if (controllerRef.current) {
      controllerRef.current.abort();
      controllerRef.current = null;
    }
  }, []);

  const runFetch = useCallback(
    async (force = false) => {
      if (!mountedRef.current) {
        return;
      }
      if (document.hidden && !force) {
        return;
      }

      clearPollTimer();
      abortInFlight();

      const seq = ++requestSeqRef.current;
      const controller = new AbortController();
      controllerRef.current = controller;

      try {
        const data = await apiGet<WarehouseLocation[]>("/api/locations/", {
          signal: controller.signal,
        });
        if (!mountedRef.current || seq !== requestSeqRef.current) {
          return;
        }
        hasLoadedRef.current = true;
        setLocations(data);
        setLastUpdated(new Date());
        setConnectionLost(false);
        setInitialError(null);
      } catch (err) {
        if (
          !mountedRef.current ||
          seq !== requestSeqRef.current ||
          controller.signal.aborted
        ) {
          return;
        }
        const apiErr = err as Partial<ApiError>;
        if (!hasLoadedRef.current) {
          setInitialError(apiErr.message || "Unable to load warehouse map.");
        } else {
          setConnectionLost(true);
        }
      } finally {
        if (mountedRef.current && seq === requestSeqRef.current) {
          controllerRef.current = null;
          setInitialLoading(false);
          if (!document.hidden) {
            timerRef.current = window.setTimeout(() => {
              void runFetch(false);
            }, POLL_INTERVAL_MS);
          }
        }
      }
    },
    [abortInFlight, clearPollTimer]
  );

  useEffect(() => {
    mountedRef.current = true;
    void runFetch(true);

    function handleVisibilityChange() {
      if (document.hidden) {
        clearPollTimer();
        abortInFlight();
      } else {
        void runFetch(true);
      }
    }

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      mountedRef.current = false;
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      clearPollTimer();
      abortInFlight();
    };
  }, [abortInFlight, clearPollTimer, runFetch]);

  const refetch = useCallback(() => {
    void runFetch(true);
  }, [runFetch]);

  return {
    locations,
    initialLoading,
    initialError,
    connectionLost,
    lastUpdated,
    refetch,
  };
}

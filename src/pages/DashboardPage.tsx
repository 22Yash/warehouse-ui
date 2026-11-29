import { useCallback, useEffect, useState } from "react";
import { apiGet } from "../api/client";
import { formatActionError } from "../api/errors";
import { ActivityList } from "../components/dashboard/ActivityList";
import { OccupancyChart } from "../components/dashboard/OccupancyChart";
import { PalletTable } from "../components/dashboard/PalletTable";
import { StatCards } from "../components/dashboard/StatCards";
import type {
  DashboardPallet,
  DashboardSummary,
  HistoryPoint,
  StockMovementItem,
} from "../types";

export function DashboardPage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [history, setHistory] = useState<HistoryPoint[]>([]);
  const [pallets, setPallets] = useState<DashboardPallet[]>([]);
  const [activity, setActivity] = useState<StockMovementItem[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const loadDashboard = useCallback((signal: AbortSignal) => {
    setLoading(true);
    setError("");

    Promise.all([
      apiGet<DashboardSummary>("/api/dashboard/summary/", { signal }),
      apiGet<HistoryPoint[]>("/api/dashboard/history/", { signal }),
      apiGet<DashboardPallet[]>("/api/dashboard/pallets/", { signal }),
      apiGet<StockMovementItem[]>("/api/dashboard/activity/", { signal }),
    ])
      .then(([summaryData, historyData, palletsData, activityData]) => {
        setSummary(summaryData);
        setHistory(historyData);
        setPallets(palletsData);
        setActivity(activityData);
        setLastUpdated(new Date());
      })
      .catch((err) => {
        if (signal.aborted) {
          return;
        }
        setError(formatActionError(err));
      })
      .finally(() => {
        if (!signal.aborted) {
          setLoading(false);
        }
      });
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadDashboard(controller.signal);
    return () => controller.abort();
  }, [loadDashboard, refreshKey]);

  return (
    <section className="dashboard-page">
      <div className="map-toolbar">
        <div>
          <h1>Auditor Dashboard</h1>
          <p className="last-updated">
            Last updated:{" "}
            {lastUpdated ? lastUpdated.toLocaleTimeString() : "Never"}
          </p>
        </div>
        <button
          type="button"
          className="btn-secondary"
          onClick={() => setRefreshKey((k) => k + 1)}
          disabled={loading}
        >
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="page-loading" role="status">
          Loading dashboard...
        </div>
      ) : error ? (
        <div className="error-alert" role="alert">
          <p>{error}</p>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => setRefreshKey((k) => k + 1)}
          >
            Retry
          </button>
        </div>
      ) : (
        <div className="dashboard-sections">
          <StatCards summary={summary} />
          <OccupancyChart
            history={history}
            fallbackCapacity={summary?.capacity ?? 0}
          />
          <PalletTable pallets={pallets} />
          <ActivityList activity={activity} />
        </div>
      )}
    </section>
  );
}

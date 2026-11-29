import { useCallback, useEffect, useState } from "react";
import { apiGet } from "../api/client";
import { formatActionError } from "../api/errors";
import type { Shuttle } from "../types";

export function ShuttlePage() {
  const [shuttles, setShuttles] = useState<Shuttle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  const loadShuttles = useCallback((signal: AbortSignal) => {
    setLoading(true);
    setError("");
    apiGet<Shuttle[]>("/api/shuttles/", { signal })
      .then((data) => {
        setShuttles(data);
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
    loadShuttles(controller.signal);
    return () => controller.abort();
  }, [loadShuttles, refreshKey]);

  return (
    <section className="shuttle-page">
      <div className="map-toolbar">
        <h1>Shuttle Status</h1>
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
          Loading shuttle status...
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
      ) : shuttles.length === 0 ? (
        <div className="status-page" role="status">
          <p>No shuttle configured</p>
        </div>
      ) : (
        <div className="shuttle-list">
          {shuttles.map((shuttle) => {
            const isLowBattery = shuttle.battery_percent < 20;
            return (
              <article key={shuttle.id} className="shuttle-card">
                <div className="shuttle-header">
                  <h2>{shuttle.identifier}</h2>
                  <span className="status-pill">{shuttle.status}</span>
                </div>

                <div className="battery-section">
                  <div className="battery-labels">
                    <span>Battery: {shuttle.battery_percent}%</span>
                    {isLowBattery && (
                      <span className="low-battery-badge" role="status">
                        Low battery
                      </span>
                    )}
                  </div>
                  <div
                    className="battery-track"
                    role="progressbar"
                    aria-label={`${shuttle.identifier} battery`}
                    aria-valuenow={shuttle.battery_percent}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <div
                      className={
                        isLowBattery ? "battery-fill low" : "battery-fill"
                      }
                      style={{
                        width: `${Math.max(0, Math.min(100, shuttle.battery_percent))}%`,
                      }}
                    />
                  </div>
                </div>

                <p className="last-updated">
                  Updated: {new Date(shuttle.updated_at).toLocaleString()}
                </p>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

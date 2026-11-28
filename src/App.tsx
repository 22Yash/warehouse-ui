import { useCallback, useEffect, useState } from "react";
import { apiGet, type ApiError } from "./api/client";
import { config } from "./config";

interface HealthResponse {
  status: string;
}

type ConnectionState = "connecting" | "ok" | "error";

export function App() {
  const [state, setState] = useState<ConnectionState>("connecting");
  const [detail, setDetail] = useState<string>("");
  const [slowNote, setSlowNote] = useState<boolean>(false);

  const checkHealth = useCallback((signal?: AbortSignal) => {
    setState("connecting");
    setDetail("");
    setSlowNote(false);

    const slowTimer = window.setTimeout(() => {
      setSlowNote(true);
    }, 2_000);

    apiGet<HealthResponse>("/health/", { timeoutMs: 60_000, signal })
      .then((data) => {
        if (data.status === "ok") {
          setState("ok");
          setDetail("Connected to backend and database.");
        } else {
          setState("error");
          setDetail("Unexpected /health/ response.");
        }
      })
      .catch((err: unknown) => {
        if (signal?.aborted) {
          return;
        }
        const apiErr = err as Partial<ApiError>;
        setState("error");
        setDetail(apiErr.message ?? "Connection failed.");
      })
      .finally(() => {
        window.clearTimeout(slowTimer);
      });
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    checkHealth(controller.signal);
    return () => controller.abort();
  }, [checkHealth]);

  const statusText =
    state === "connecting"
      ? "Connecting..."
      : state === "ok"
        ? "API: ok"
        : "API: error";

  return (
    <main className="health-page">
      <h1>Warehouse Management System</h1>
      <p className="status-badge" data-status={state}>
        {statusText}
      </p>
      {state === "connecting" && slowNote && (
        <p className="hint">
          Still waiting for the server — free hosting can take up to a minute to
          wake up.
        </p>
      )}
      {detail && <p className="detail">{detail}</p>}
      <p className="meta">
        API base URL: <code>{config.apiBaseUrl}</code>
      </p>
      <button type="button" onClick={() => checkHealth()}>
        Retry
      </button>
    </main>
  );
}

export default App;

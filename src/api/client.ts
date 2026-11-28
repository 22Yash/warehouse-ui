import { config } from "../config";

export interface ApiError {
  status: number | null;
  message: string;
  isTimeout: boolean;
}

export async function apiGet<T>(
  path: string,
  options?: { timeoutMs?: number; signal?: AbortSignal }
): Promise<T> {
  const timeoutMs = options?.timeoutMs ?? 45_000;
  const controller = new AbortController();
  let timedOut = false;

  const onExternalAbort = () => controller.abort();
  if (options?.signal) {
    if (options.signal.aborted) {
      controller.abort();
    } else {
      options.signal.addEventListener("abort", onExternalAbort, { once: true });
    }
  }

  const timer = window.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  try {
    const response = await fetch(`${config.apiBaseUrl}${path}`, {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
      signal: controller.signal,
    });

    if (!response.ok) {
      throw {
        status: response.status,
        message: `HTTP ${response.status}`,
        isTimeout: false,
      } satisfies ApiError;
    }

    return (await response.json()) as T;
  } catch (error) {
    if (typeof error === "object" && error !== null && "status" in error) {
      throw error;
    }
    throw {
      status: null,
      message: timedOut
        ? "Request timed out. The server may still be waking up."
        : "Unable to reach the API server (check that it is running and CORS allows this origin).",
      isTimeout: timedOut,
    } satisfies ApiError;
  } finally {
    window.clearTimeout(timer);
    options?.signal?.removeEventListener("abort", onExternalAbort);
  }
}

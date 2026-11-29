import { clearStoredToken, getStoredToken } from "../auth/tokenStorage";
import { config } from "../config";

export interface ApiError {
  status: number; // 0 for network/timeout failure
  code: string;
  message: string;
  fields: Record<string, string[]>;
  isTimeout: boolean;
}

type UnauthorizedHandler = () => void;

let unauthorizedHandler: UnauthorizedHandler | null = null;

export function registerUnauthorizedHandler(
  handler: UnauthorizedHandler | null
): void {
  unauthorizedHandler = handler;
}

function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError";
}

function isApiError(error: unknown): error is ApiError {
  return (
    typeof error === "object" &&
    error !== null &&
    "status" in error &&
    "code" in error
  );
}

interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  timeoutMs?: number;
  signal?: AbortSignal;
  skipAuth?: boolean;
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const {
    method = "GET",
    body,
    timeoutMs = 60_000,
    signal,
    skipAuth = false,
  } = options;

  const controller = new AbortController();
  let timedOut = false;

  const onExternalAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) {
      controller.abort();
    } else {
      signal.addEventListener("abort", onExternalAbort, { once: true });
    }
  }

  const timer = window.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  const headers: Record<string, string> = {
    Accept: "application/json",
  };

  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  const token = skipAuth ? null : getStoredToken();
  if (token) {
    headers["Authorization"] = `Token ${token}`;
  }

  try {
    const response = await fetch(`${config.apiBaseUrl}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    if (!response.ok) {
      let code = "http_error";
      let message = `Request failed (${response.status}).`;
      let fields: Record<string, string[]> = {};

      try {
        const data = (await response.json()) as {
          code?: unknown;
          message?: unknown;
          fields?: unknown;
        };
        if (typeof data.code === "string") {
          code = data.code;
        }
        if (typeof data.message === "string") {
          message = data.message;
        }
        if (data.fields && typeof data.fields === "object") {
          fields = data.fields as Record<string, string[]>;
        }
      } catch {
        // Response body was not JSON; keep fallback status message.
      }

      if (response.status === 401 && !skipAuth) {
        clearStoredToken();
        unauthorizedHandler?.();
      }

      throw {
        status: response.status,
        code,
        message,
        fields,
        isTimeout: false,
      } satisfies ApiError;
    }

    if (response.status === 204) {
      return undefined as T;
    }

    return (await response.json()) as T;
  } catch (error) {
    if (isApiError(error)) {
      throw error;
    }
    if (signal?.aborted && !timedOut && isAbortError(error)) {
      throw error;
    }
    throw {
      status: 0,
      code: "network_error",
      message: timedOut
        ? "Request timed out. The server may still be waking up."
        : "Unable to reach the server.",
      fields: {},
      isTimeout: timedOut,
    } satisfies ApiError;
  } finally {
    window.clearTimeout(timer);
    signal?.removeEventListener("abort", onExternalAbort);
  }
}

export function apiGet<T>(
  path: string,
  options?: Omit<RequestOptions, "method" | "body">
): Promise<T> {
  return apiRequest<T>(path, { ...options, method: "GET" });
}

export function apiPost<T>(
  path: string,
  body?: unknown,
  options?: Omit<RequestOptions, "method" | "body">
): Promise<T> {
  return apiRequest<T>(path, { ...options, method: "POST", body });
}

export function apiPatch<T>(
  path: string,
  body?: unknown,
  options?: Omit<RequestOptions, "method" | "body">
): Promise<T> {
  return apiRequest<T>(path, { ...options, method: "PATCH", body });
}

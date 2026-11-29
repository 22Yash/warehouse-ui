import type { ApiError } from "./client";

export function formatActionError(err: unknown): string {
  const apiErr = err as Partial<ApiError>;
  if (apiErr.status === 403) {
    return "You don't have permission";
  }
  if (apiErr.code === "network_error" || apiErr.status === 0) {
    return "Couldn't reach the server, try again";
  }
  if (typeof apiErr.status === "number" && apiErr.status >= 500) {
    return "Something went wrong on the server. Please try again.";
  }
  if (apiErr.code === "last_admin_protected") {
    return "You can't deactivate or demote the last active admin";
  }
  return apiErr.message || "Request failed. Please try again.";
}

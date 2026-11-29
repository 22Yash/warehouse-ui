import { useCallback, useEffect, useState } from "react";
import { apiGet } from "../api/client";
import { formatActionError } from "../api/errors";
import { Toast } from "../components/layout/Toast";
import {
  ConfirmUserActionDialog,
  type PendingUserPatch,
} from "../components/users/ConfirmUserActionDialog";
import { CreateUserDialog } from "../components/users/CreateUserDialog";
import { ResetPasswordDialog } from "../components/users/ResetPasswordDialog";
import type { ManagedUser } from "../types";

export function UsersPage() {
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  const [createOpen, setCreateOpen] = useState(false);
  const [resetTarget, setResetTarget] = useState<ManagedUser | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingUserPatch | null>(
    null
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const loadUsers = useCallback((signal: AbortSignal) => {
    setLoading(true);
    setError("");
    apiGet<ManagedUser[]>("/api/users/", { signal })
      .then((data) => {
        setUsers(data);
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
    loadUsers(controller.signal);
    return () => controller.abort();
  }, [loadUsers, refreshKey]);

  const refreshAndToast = useCallback((message: string) => {
    setToastMessage(message);
    setRefreshKey((k) => k + 1);
  }, []);

  return (
    <section className="users-page">
      <div className="map-toolbar">
        <h1>User Administration</h1>
        <button
          type="button"
          className="btn-primary"
          data-testid="create-user-button"
          onClick={() => setCreateOpen(true)}
        >
          Create user
        </button>
      </div>

      <Toast message={toastMessage} onDismiss={() => setToastMessage(null)} />

      {loading ? (
        <div className="page-loading" role="status">
          Loading users...
        </div>
      ) : error ? (
        <div className="error-alert" role="alert" data-testid="user-error">
          <p>{error}</p>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => setRefreshKey((k) => k + 1)}
          >
            Retry
          </button>
        </div>
      ) : users.length === 0 ? (
        <div className="status-page" role="status">
          <p>No users found.</p>
        </div>
      ) : (
        <div className="table-scroll dashboard-card">
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">Username</th>
                <th scope="col">Role</th>
                <th scope="col">Status</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} data-testid={`user-row-${u.username}`}>
                  <td>
                    <strong>{u.username}</strong>
                  </td>
                  <td>
                    <label
                      htmlFor={`role-select-${u.id}`}
                      className="sr-only"
                    >
                      Role for {u.username}
                    </label>
                    <select
                      id={`role-select-${u.id}`}
                      className="inline-select"
                      value={u.role}
                      onChange={(e) => {
                        const nextRole = e.target.value as
                          | "AUDITOR"
                          | "TECHNICIAN";
                        if (nextRole === u.role) {
                          return;
                        }
                        setPendingAction({
                          user: u,
                          payload: { role: nextRole },
                          title: "Confirm Role Change",
                          description: `Change ${u.username}'s role from ${u.role} to ${nextRole}? Any active session token will be revoked.`,
                          confirmLabel: "Change Role",
                          successMessage: `Updated ${u.username}'s role to ${nextRole}.`,
                        });
                      }}
                    >
                      {u.role === "ADMIN" && (
                        <option value="ADMIN" disabled>
                          ADMIN
                        </option>
                      )}
                      <option value="TECHNICIAN">TECHNICIAN</option>
                      <option value="AUDITOR">AUDITOR</option>
                    </select>
                  </td>
                  <td>
                    <span
                      className={
                        u.is_active ? "status-active" : "status-inactive"
                      }
                    >
                      {u.is_active ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td>
                    <div className="row-actions">
                      <button
                        type="button"
                        className={
                          u.is_active ? "btn-danger" : "btn-secondary"
                        }
                        onClick={() =>
                          setPendingAction({
                            user: u,
                            payload: { is_active: !u.is_active },
                            title: u.is_active
                              ? "Confirm Deactivation"
                              : "Confirm Reactivation",
                            description: u.is_active
                              ? `Deactivate ${u.username}? They will be logged out immediately and unable to sign in.`
                              : `Reactivate ${u.username}?`,
                            confirmLabel: u.is_active
                              ? "Deactivate"
                              : "Reactivate",
                            danger: u.is_active,
                            successMessage: u.is_active
                              ? `Deactivated ${u.username}.`
                              : `Reactivated ${u.username}.`,
                          })
                        }
                      >
                        {u.is_active ? "Deactivate" : "Reactivate"}
                      </button>

                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => setResetTarget(u)}
                      >
                        Reset password
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {createOpen && (
        <CreateUserDialog
          onClose={() => setCreateOpen(false)}
          onCreated={(username) => {
            setCreateOpen(false);
            refreshAndToast(`Created user ${username}.`);
          }}
        />
      )}

      {resetTarget && (
        <ResetPasswordDialog
          user={resetTarget}
          onClose={() => setResetTarget(null)}
          onReset={(username) => {
            setResetTarget(null);
            refreshAndToast(`Password reset for ${username}.`);
          }}
        />
      )}

      {pendingAction && (
        <ConfirmUserActionDialog
          action={pendingAction}
          onClose={() => setPendingAction(null)}
          onSuccess={(message) => {
            setPendingAction(null);
            refreshAndToast(message);
          }}
        />
      )}
    </section>
  );
}

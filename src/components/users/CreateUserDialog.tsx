import { useCallback, useRef, useState, type FormEvent } from "react";
import { apiPost, type ApiError } from "../../api/client";
import { formatActionError } from "../../api/errors";
import { useFocusTrap, useGuardedClose } from "../../hooks/useFocusTrap";
import type { ManagedUser } from "../../types";
import {
  PASSWORD_RULE_HINT,
  validatePasswordRule,
} from "./passwordValidation";

interface CreateUserDialogProps {
  onClose: () => void;
  onCreated: (username: string) => void;
}

type FieldErrors = Partial<Record<"username" | "password" | "role", string>>;

export function CreateUserDialog({
  onClose,
  onCreated,
}: CreateUserDialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null);

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"AUDITOR" | "TECHNICIAN">("TECHNICIAN");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [bannerError, setBannerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleClose = useCallback(() => {
    setPassword("");
    onClose();
  }, [onClose]);

  const guardedClose = useGuardedClose(handleClose, submitting);
  useFocusTrap(dialogRef, guardedClose);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBannerError("");

    const trimmedUsername = username.trim();
    const errors: FieldErrors = {};
    if (trimmedUsername.length < 1 || trimmedUsername.length > 150) {
      errors.username = "Username must be 1 to 150 characters.";
    }
    const passwordErr = validatePasswordRule(password);
    if (passwordErr) {
      errors.password = passwordErr;
    }
    if (role !== "AUDITOR" && role !== "TECHNICIAN") {
      errors.role = "Role must be AUDITOR or TECHNICIAN.";
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      const created = await apiPost<ManagedUser>("/api/users/", {
        username: trimmedUsername,
        password,
        role,
      });
      setPassword("");
      onCreated(created.username);
    } catch (err) {
      const apiErr = err as Partial<ApiError>;
      if (
        (apiErr.status === 400 || apiErr.status === 409) &&
        apiErr.fields &&
        Object.keys(apiErr.fields).length > 0
      ) {
        const mapped: FieldErrors = {};
        for (const [key, msgs] of Object.entries(apiErr.fields)) {
          if (Array.isArray(msgs) && msgs.length > 0) {
            mapped[key as keyof FieldErrors] = msgs[0];
          }
        }
        setFieldErrors(mapped);
        if (Object.keys(mapped).length === 0) {
          setBannerError(formatActionError(err));
        }
      } else {
        setBannerError(formatActionError(err));
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={guardedClose}>
      <div
        ref={dialogRef}
        className="modal-dialog"
        data-testid="create-user-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-user-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="panel-header">
          <h2 id="create-user-title">Create User</h2>
          <button
            type="button"
            className="btn-secondary"
            onClick={guardedClose}
            disabled={submitting}
          >
            Cancel
          </button>
        </div>

        <form onSubmit={handleSubmit} className="dialog-form" noValidate>
          {bannerError && (
            <p className="error-alert" role="alert" data-testid="user-error">
              {bannerError}
            </p>
          )}

          <div className="form-field">
            <label htmlFor="create-user-username">Username</label>
            <input
              id="create-user-username"
              data-testid="user-username"
              type="text"
              autoComplete="off"
              maxLength={150}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              disabled={submitting}
              required
            />
            {fieldErrors.username && (
              <span className="field-error" role="alert">
                {fieldErrors.username}
              </span>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="create-user-password">Password</label>
            <input
              id="create-user-password"
              data-testid="user-password"
              type="password"
              autoComplete="new-password"
              maxLength={128}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={submitting}
              required
            />
            <span className="field-hint">{PASSWORD_RULE_HINT}</span>
            {fieldErrors.password && (
              <span className="field-error" role="alert">
                {fieldErrors.password}
              </span>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="create-user-role">Role</label>
            <select
              id="create-user-role"
              data-testid="user-role"
              value={role}
              onChange={(e) =>
                setRole(e.target.value as "AUDITOR" | "TECHNICIAN")
              }
              disabled={submitting}
            >
              <option value="TECHNICIAN">TECHNICIAN</option>
              <option value="AUDITOR">AUDITOR</option>
            </select>
            {fieldErrors.role && (
              <span className="field-error" role="alert">
                {fieldErrors.role}
              </span>
            )}
          </div>

          <div className="dialog-actions">
            <button
              type="submit"
              className="btn-primary"
              data-testid="user-submit"
              disabled={submitting}
            >
              {submitting ? "Creating..." : "Create User"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

import { useCallback, useRef, useState, type FormEvent } from "react";
import { apiPost, type ApiError } from "../../api/client";
import { formatActionError } from "../../api/errors";
import { useFocusTrap, useGuardedClose } from "../../hooks/useFocusTrap";
import type { ManagedUser } from "../../types";
import {
  PASSWORD_RULE_HINT,
  validatePasswordRule,
} from "./passwordValidation";

interface ResetPasswordDialogProps {
  user: ManagedUser;
  onClose: () => void;
  onReset: (username: string) => void;
}

export function ResetPasswordDialog({
  user,
  onClose,
  onReset,
}: ResetPasswordDialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null);

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [confirmError, setConfirmError] = useState("");
  const [bannerError, setBannerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleClose = useCallback(() => {
    setPassword("");
    setConfirmPassword("");
    onClose();
  }, [onClose]);

  const guardedClose = useGuardedClose(handleClose, submitting);
  useFocusTrap(dialogRef, guardedClose);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBannerError("");
    setPasswordError("");
    setConfirmError("");

    const ruleError = validatePasswordRule(password);
    if (ruleError) {
      setPasswordError(ruleError);
      return;
    }
    if (password !== confirmPassword) {
      setConfirmError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      await apiPost<ManagedUser>(`/api/users/${user.id}/reset-password/`, {
        password,
      });
      setPassword("");
      setConfirmPassword("");
      onReset(user.username);
    } catch (err) {
      const apiErr = err as Partial<ApiError>;
      if (apiErr.status === 400 && apiErr.fields?.password?.length) {
        setPasswordError(apiErr.fields.password[0]);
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
        role="dialog"
        aria-modal="true"
        aria-labelledby="reset-password-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="panel-header">
          <h2 id="reset-password-title">Reset Password: {user.username}</h2>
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
            <p className="error-alert" role="alert">
              {bannerError}
            </p>
          )}

          <div className="form-field">
            <label htmlFor="reset-new-password">New password</label>
            <input
              id="reset-new-password"
              type="password"
              autoComplete="new-password"
              maxLength={128}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={submitting}
              required
            />
            <span className="field-hint">{PASSWORD_RULE_HINT}</span>
            {passwordError && (
              <span className="field-error" role="alert">
                {passwordError}
              </span>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="reset-confirm-password">Confirm password</label>
            <input
              id="reset-confirm-password"
              type="password"
              autoComplete="new-password"
              maxLength={128}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              disabled={submitting}
              required
            />
            {confirmError && (
              <span className="field-error" role="alert">
                {confirmError}
              </span>
            )}
          </div>

          <div className="dialog-actions">
            <button
              type="submit"
              className="btn-primary"
              disabled={submitting}
            >
              {submitting ? "Saving..." : "Reset Password"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

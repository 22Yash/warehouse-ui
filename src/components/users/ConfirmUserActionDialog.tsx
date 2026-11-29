import { useRef, useState } from "react";
import { apiPatch } from "../../api/client";
import { formatActionError } from "../../api/errors";
import { useFocusTrap } from "../../hooks/useFocusTrap";
import type { ManagedUser } from "../../types";

export interface PendingUserPatch {
  user: ManagedUser;
  payload: { role?: "AUDITOR" | "TECHNICIAN"; is_active?: boolean };
  title: string;
  description: string;
  confirmLabel: string;
  danger?: boolean;
  successMessage: string;
}

interface ConfirmUserActionDialogProps {
  action: PendingUserPatch;
  onClose: () => void;
  onSuccess: (message: string) => void;
}

export function ConfirmUserActionDialog({
  action,
  onClose,
  onSuccess,
}: ConfirmUserActionDialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  useFocusTrap(dialogRef, onClose);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleConfirm() {
    setError("");
    setSubmitting(true);
    try {
      await apiPatch<ManagedUser>(`/api/users/${action.user.id}/`, action.payload);
      onSuccess(action.successMessage);
    } catch (err) {
      setError(formatActionError(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        ref={dialogRef}
        className="modal-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-user-action-title"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="confirm-user-action-title">{action.title}</h2>
        <p>{action.description}</p>

        {error && (
          <p className="error-alert" role="alert" data-testid="user-error">
            {error}
          </p>
        )}

        <div className="dialog-actions">
          <button
            type="button"
            className="btn-secondary"
            onClick={onClose}
            disabled={submitting}
          >
            Cancel
          </button>
          <button
            type="button"
            className={action.danger ? "btn-danger" : "btn-primary"}
            onClick={() => void handleConfirm()}
            disabled={submitting}
          >
            {submitting ? "Saving..." : action.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

import { useRef, useState } from "react";
import { apiPost, type ApiError } from "../../api/client";
import { formatActionError } from "../../api/errors";
import { useFocusTrap, useGuardedClose } from "../../hooks/useFocusTrap";
import type { PalletDetail } from "../../types";

interface UnloadConfirmDialogProps {
  palletId: number;
  palletNumber: string;
  locationCode: string;
  onClose: () => void;
  onUnloaded: (palletNumber: string, locationCode: string) => void;
  onStaleConflict: (message: string) => void;
}

const STALE_UNLOAD_CODES = new Set([
  "already_unloaded",
  "pallet_not_at_location",
  "location_holds_other_pallet",
]);

export function UnloadConfirmDialog({
  palletId,
  palletNumber,
  locationCode,
  onClose,
  onUnloaded,
  onStaleConflict,
}: UnloadConfirmDialogProps) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const guardedClose = useGuardedClose(onClose, submitting);
  const dialogRef = useRef<HTMLDivElement>(null);
  useFocusTrap(dialogRef, guardedClose);

  async function handleConfirm() {
    setError("");
    setSubmitting(true);
    try {
      await apiPost<PalletDetail>(`/api/pallets/${palletId}/unload/`, {
        location: locationCode,
      });
      onUnloaded(palletNumber, locationCode);
    } catch (err) {
      const apiErr = err as Partial<ApiError>;
      if (
        apiErr.status === 409 &&
        apiErr.code &&
        STALE_UNLOAD_CODES.has(apiErr.code)
      ) {
        onStaleConflict(
          `This pallet is no longer at ${locationCode}. The map has been refreshed.`
        );
        return;
      }
      setError(formatActionError(err));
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
        aria-labelledby="unload-dialog-title"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="unload-dialog-title">Confirm Unload</h2>
        <p>
          Unload pallet <strong>{palletNumber}</strong> from{" "}
          <strong>{locationCode}</strong>? The shuttle will return it to A1 and
          remove it from active stock.
        </p>

        {error && (
          <p className="error-alert" role="alert">
            {error}
          </p>
        )}

        <div className="dialog-actions">
          <button
            type="button"
            className="btn-secondary"
            onClick={guardedClose}
            disabled={submitting}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn-danger"
            data-testid="unload-confirm"
            onClick={() => void handleConfirm()}
            disabled={submitting}
          >
            {submitting ? "Unloading..." : "Confirm Unload"}
          </button>
        </div>
      </div>
    </div>
  );
}

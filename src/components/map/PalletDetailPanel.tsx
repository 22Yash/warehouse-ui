import { useCallback, useEffect, useState } from "react";
import { apiGet, type ApiError } from "../../api/client";
import type { PalletDetail, WarehouseLocation } from "../../types";

export interface SelectedCell {
  code: string;
  palletId: number;
}

interface PalletDetailPanelProps {
  selectedCell: SelectedCell;
  liveLocation: WarehouseLocation | undefined;
  onClose: () => void;
}

export function PalletDetailPanel({
  selectedCell,
  liveLocation,
  onClose,
}: PalletDetailPanelProps) {
  const [detail, setDetail] = useState<PalletDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  const isStale =
    liveLocation !== undefined &&
    (!liveLocation.occupied ||
      liveLocation.pallet?.id !== selectedCell.palletId);

  const fetchDetail = useCallback(
    (signal: AbortSignal) => {
      setLoading(true);
      setError("");
      apiGet<PalletDetail>(`/api/pallets/${selectedCell.palletId}/`, { signal })
        .then((data) => {
          setDetail(data);
        })
        .catch((err: unknown) => {
          if (signal.aborted) {
            return;
          }
          const apiErr = err as Partial<ApiError>;
          setError(apiErr.message || "Failed to load pallet details.");
        })
        .finally(() => {
          if (!signal.aborted) {
            setLoading(false);
          }
        });
    },
    [selectedCell.palletId]
  );

  useEffect(() => {
    if (isStale) {
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    fetchDetail(controller.signal);
    return () => controller.abort();
  }, [fetchDetail, isStale, retryCount]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <div className="panel-backdrop" onClick={onClose}>
      <aside
        className="pallet-panel"
        data-testid="pallet-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pallet-panel-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="panel-header">
          <h2 id="pallet-panel-title">Location {selectedCell.code}</h2>
          <button
            type="button"
            className="btn-secondary panel-close"
            onClick={onClose}
            aria-label="Close pallet details"
          >
            Close
          </button>
        </div>

        {isStale ? (
          <div className="panel-stale" role="status">
            <p>This pallet is no longer here</p>
          </div>
        ) : loading ? (
          <p className="panel-status" role="status">
            Loading pallet details...
          </p>
        ) : error ? (
          <div className="panel-error" role="alert">
            <p>{error}</p>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setRetryCount((c) => c + 1)}
            >
              Retry
            </button>
          </div>
        ) : detail ? (
          <>
            <dl className="detail-list">
              <dt>Pallet number</dt>
              <dd>{detail.pallet_number}</dd>

              <dt>Barcode</dt>
              <dd>{detail.barcode}</dd>

              <dt>Product</dt>
              <dd>{detail.product_name}</dd>

              <dt>Quantity</dt>
              <dd>{detail.quantity}</dd>

              <dt>Location</dt>
              <dd>{detail.location ?? selectedCell.code}</dd>

              <dt>Loaded by</dt>
              <dd>{detail.loaded_by}</dd>

              <dt>Loaded at</dt>
              <dd>{new Date(detail.loaded_at).toLocaleString()}</dd>
            </dl>

            {/* Unload controls placeholder (coming in WMS-042) */}
            <div
              className="panel-actions-placeholder"
              data-testid="unload-slot-placeholder"
            />
          </>
        ) : null}
      </aside>
    </div>
  );
}

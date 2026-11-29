import { useCallback, useRef, useState } from "react";
import { useAuth } from "../auth/AuthContext";
import { Toast } from "../components/layout/Toast";
import { Legend } from "../components/map/Legend";
import {
  PalletDetailPanel,
  type SelectedCell,
} from "../components/map/PalletDetailPanel";
import { WarehouseGrid } from "../components/map/WarehouseGrid";
import { LoadDialog } from "../components/stock/LoadDialog";
import { useLocations } from "../hooks/useLocations";
import type { WarehouseLocation } from "../types";

export function MapPage() {
  const { user } = useAuth();
  const {
    locations,
    initialLoading,
    initialError,
    connectionLost,
    lastUpdated,
    refetch,
  } = useLocations();

  const [selectedCell, setSelectedCell] = useState<SelectedCell | null>(null);
  const [loadOpen, setLoadOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [pageError, setPageError] = useState<string | null>(null);

  const lastTriggerRef = useRef<HTMLButtonElement | null>(null);

  const canOperateStock =
    user?.role === "TECHNICIAN" || user?.role === "ADMIN";

  const handleSelectOccupied = useCallback(
    (loc: WarehouseLocation, trigger: HTMLButtonElement) => {
      if (!loc.pallet) {
        return;
      }
      setPageError(null);
      lastTriggerRef.current = trigger;
      setSelectedCell({ code: loc.code, palletId: loc.pallet.id });
    },
    []
  );

  const handleClosePanel = useCallback(() => {
    setSelectedCell(null);
    window.requestAnimationFrame(() => {
      lastTriggerRef.current?.focus();
    });
  }, []);

  const handleCloseLoad = useCallback(() => {
    setLoadOpen(false);
  }, []);

  const handleDismissToast = useCallback(() => {
    setToastMessage(null);
  }, []);

  const handleLoaded = useCallback(
    (palletNumber: string, destinationCode: string) => {
      setLoadOpen(false);
      setPageError(null);
      setToastMessage(`Pallet ${palletNumber} loaded into ${destinationCode}`);
      refetch();
    },
    [refetch]
  );

  const handleUnloaded = useCallback(
    (palletNumber: string, locationCode: string) => {
      setSelectedCell(null);
      setPageError(null);
      setToastMessage(`Pallet ${palletNumber} unloaded from ${locationCode}`);
      refetch();
    },
    [refetch]
  );

  const handleStaleUnload = useCallback(
    (message: string) => {
      setSelectedCell(null);
      setPageError(message);
      refetch();
    },
    [refetch]
  );

  const liveSelectedLocation = selectedCell
    ? locations.find((loc) => loc.code === selectedCell.code)
    : undefined;

  return (
    <section className="map-page">
      <div className="map-toolbar">
        <div>
          <h1>Warehouse Map</h1>
          <p className="last-updated" data-testid="last-updated">
            Last updated:{" "}
            {lastUpdated ? lastUpdated.toLocaleTimeString() : "Never"}
          </p>
        </div>

        {canOperateStock && (
          <button
            type="button"
            className="btn-primary"
            data-testid="load-button"
            onClick={() => {
              setPageError(null);
              setLoadOpen(true);
            }}
          >
            Load
          </button>
        )}
      </div>

      <Toast message={toastMessage} onDismiss={handleDismissToast} />

      {pageError && (
        <div
          className="error-alert page-error-banner"
          role="alert"
          data-testid="error-banner"
        >
          <span>{pageError}</span>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => setPageError(null)}
          >
            Dismiss
          </button>
        </div>
      )}

      {connectionLost && (
        <div
          className="connection-banner"
          role="status"
          data-testid="connection-banner"
        >
          Connection lost, retrying...
        </div>
      )}

      {initialLoading ? (
        <div className="page-loading" role="status">
          Loading warehouse map...
        </div>
      ) : initialError && locations.length === 0 ? (
        <div className="error-alert" role="alert">
          <p>{initialError}</p>
          <button type="button" className="btn-secondary" onClick={refetch}>
            Retry
          </button>
        </div>
      ) : (
        <div className="map-workspace">
          <div className="map-main-area">
            <WarehouseGrid
              locations={locations}
              selectedCode={selectedCell?.code ?? null}
              onSelectOccupied={handleSelectOccupied}
            />
            <Legend />
          </div>

          {selectedCell && (
            <PalletDetailPanel
              selectedCell={selectedCell}
              liveLocation={liveSelectedLocation}
              canOperateStock={canOperateStock}
              onClose={handleClosePanel}
              onUnloaded={handleUnloaded}
              onStaleUnload={handleStaleUnload}
            />
          )}
        </div>
      )}

      {loadOpen && canOperateStock && (
        <LoadDialog
          locations={locations}
          onClose={handleCloseLoad}
          onLoaded={handleLoaded}
          onConflictRefresh={refetch}
        />
      )}
    </section>
  );
}

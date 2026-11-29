import { useCallback, useRef, useState } from "react";
import { Legend } from "../components/map/Legend";
import {
  PalletDetailPanel,
  type SelectedCell,
} from "../components/map/PalletDetailPanel";
import { WarehouseGrid } from "../components/map/WarehouseGrid";
import { useLocations } from "../hooks/useLocations";
import type { WarehouseLocation } from "../types";

export function MapPage() {
  const {
    locations,
    initialLoading,
    initialError,
    connectionLost,
    lastUpdated,
    refetch,
  } = useLocations();

  const [selectedCell, setSelectedCell] = useState<SelectedCell | null>(null);
  const lastTriggerRef = useRef<HTMLButtonElement | null>(null);

  const handleSelectOccupied = useCallback(
    (loc: WarehouseLocation, trigger: HTMLButtonElement) => {
      if (!loc.pallet) {
        return;
      }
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

        {/* Load controls placeholder (coming in WMS-033) */}
        <div
          className="map-actions-placeholder"
          data-testid="load-slot-placeholder"
        />
      </div>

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
              onClose={handleClosePanel}
            />
          )}
        </div>
      )}
    </section>
  );
}

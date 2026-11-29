import type { MouseEvent } from "react";
import type { WarehouseLocation } from "../../types";

interface WarehouseGridProps {
  locations: WarehouseLocation[];
  selectedCode: string | null;
  onSelectOccupied: (
    location: WarehouseLocation,
    trigger: HTMLButtonElement
  ) => void;
}

export function WarehouseGrid({
  locations,
  selectedCode,
  onSelectOccupied,
}: WarehouseGridProps) {
  function handleClick(
    loc: WarehouseLocation,
    event: MouseEvent<HTMLButtonElement>
  ) {
    if (loc.is_transfer_point || !loc.occupied || !loc.pallet) {
      return;
    }
    onSelectOccupied(loc, event.currentTarget);
  }

  return (
    <div
      className="warehouse-grid"
      role="region"
      aria-label="5 by 5 warehouse floor grid"
    >
      {locations.map((loc) => {
        if (loc.is_transfer_point) {
          return (
            <button
              key={loc.code}
              type="button"
              disabled
              data-testid={`cell-${loc.code}`}
              aria-label={`${loc.code}, transfer point`}
              className="grid-cell cell-transfer"
            >
              <span className="cell-code">{loc.code}</span>
              <span className="cell-state">Transfer point</span>
            </button>
          );
        }

        const isOccupied = loc.occupied && loc.pallet !== null;
        const isSelected = selectedCode === loc.code;
        const ariaLabel = isOccupied
          ? `${loc.code}, occupied, pallet ${loc.pallet!.pallet_number}`
          : `${loc.code}, free`;

        return (
          <button
            key={loc.code}
            type="button"
            data-testid={`cell-${loc.code}`}
            aria-label={ariaLabel}
            aria-pressed={isSelected}
            className={[
              "grid-cell",
              isOccupied ? "cell-occupied" : "cell-free",
              isSelected ? "cell-selected" : "",
            ]
              .filter(Boolean)
              .join(" ")}
            onClick={(e) => handleClick(loc, e)}
          >
            <span className="cell-code">{loc.code}</span>
            {isOccupied ? (
              <>
                <span className="cell-state">
                  <span className="cell-icon" aria-hidden="true">
                    ■
                  </span>{" "}
                  Occupied
                </span>
                <span className="cell-pallet">{loc.pallet!.pallet_number}</span>
              </>
            ) : (
              <span className="cell-state">Free</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

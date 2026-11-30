import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { apiPost, type ApiError } from "../../api/client";
import { formatActionError } from "../../api/errors";
import { useFocusTrap, useGuardedClose } from "../../hooks/useFocusTrap";
import type { PalletDetail, WarehouseLocation } from "../../types";

interface LoadDialogProps {
  locations: WarehouseLocation[];
  onClose: () => void;
  onLoaded: (palletNumber: string, destinationCode: string) => void;
  onConflictRefresh: () => void;
}

type FieldErrors = Partial<
  Record<
    "pallet_number" | "barcode" | "product_name" | "quantity" | "destination",
    string
  >
>;

const CONFLICT_CODES = new Set([
  "location_occupied",
  "duplicate_pallet_number",
  "duplicate_barcode",
  "conflict",
]);

function validateClient(values: {
  palletNumber: string;
  barcode: string;
  productName: string;
  quantityRaw: string;
  destination: string;
}): FieldErrors {
  const errors: FieldErrors = {};
  const pn = values.palletNumber.trim();
  const bc = values.barcode.trim();
  const prod = values.productName.trim();
  const qtyTrimmed = values.quantityRaw.trim();

  if (pn.length < 3 || pn.length > 30) {
    errors.pallet_number = "Pallet number must be 3 to 30 characters.";
  }
  if (bc.length < 3 || bc.length > 64) {
    errors.barcode = "Barcode must be 3 to 64 characters.";
  }
  if (prod.length < 1 || prod.length > 100) {
    errors.product_name = "Item/product name must be 1 to 100 characters.";
  }
  if (!/^\d+$/.test(qtyTrimmed)) {
    errors.quantity = "Quantity must be a whole number from 1 to 10,000.";
  } else {
    const qty = Number(qtyTrimmed);
    if (!Number.isInteger(qty) || qty < 1 || qty > 10_000) {
      errors.quantity = "Quantity must be between 1 and 10,000.";
    }
  }
  if (!values.destination) {
    errors.destination = "Select a destination storage location.";
  }

  return errors;
}

export function LoadDialog({
  locations,
  onClose,
  onLoaded,
  onConflictRefresh,
}: LoadDialogProps) {
  const freeCodesKey = locations
    .filter((loc) => !loc.is_transfer_point && !loc.occupied)
    .map((loc) => loc.code)
    .sort()
    .join(",");

  const freeCodes = useMemo(
    () => (freeCodesKey ? freeCodesKey.split(",") : []),
    [freeCodesKey]
  );

  const [palletNumber, setPalletNumber] = useState("");
  const [barcode, setBarcode] = useState("");
  const [productName, setProductName] = useState("");
  const [quantityRaw, setQuantityRaw] = useState("1");
  const [destination, setDestination] = useState("");

  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [destinationHint, setDestinationHint] = useState("");
  const [bannerError, setBannerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const guardedClose = useGuardedClose(onClose, submitting);
  const dialogRef = useRef<HTMLDivElement>(null);
  useFocusTrap(dialogRef, guardedClose);

  useEffect(() => {
    if (destination && !freeCodes.includes(destination)) {
      const taken = destination;
      setDestination("");
      setDestinationHint(`${taken} was just taken, choose another`);
    }
  }, [destination, freeCodes]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBannerError("");
    setDestinationHint("");

    const clientErrors = validateClient({
      palletNumber,
      barcode,
      productName,
      quantityRaw,
      destination,
    });
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    const payload = {
      pallet_number: palletNumber.trim(),
      barcode: barcode.trim(),
      product_name: productName.trim(),
      quantity: Number(quantityRaw.trim()),
      destination,
    };

    try {
      const created = await apiPost<PalletDetail>("/api/pallets/load/", payload);
      onLoaded(created.pallet_number, created.location ?? destination);
    } catch (err) {
      const apiErr = err as Partial<ApiError>;
      if (apiErr.status === 400) {
        if (apiErr.code === "validation_error" && apiErr.fields) {
          const mapped: FieldErrors = {};
          for (const [key, msgs] of Object.entries(apiErr.fields)) {
            if (Array.isArray(msgs) && msgs.length > 0) {
              mapped[key as keyof FieldErrors] = msgs[0];
            }
          }
          setFieldErrors(mapped);
          if (Object.keys(mapped).length === 0) {
            setBannerError(apiErr.message || "Validation failed.");
          }
        } else {
          setBannerError(apiErr.message || "Invalid load request.");
        }
      } else if (
        apiErr.status === 409 &&
        apiErr.code &&
        CONFLICT_CODES.has(apiErr.code)
      ) {
        setBannerError(
          apiErr.message || "Conflict detected. The map has been refreshed."
        );
        onConflictRefresh();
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
        data-testid="load-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="load-dialog-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="panel-header">
          <h2 id="load-dialog-title">Load Pallet</h2>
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
            <p className="error-alert" role="alert" data-testid="load-error">
              {bannerError}
            </p>
          )}

          <div className="form-field">
            <label htmlFor="load-pallet-number">Pallet number</label>
            <input
              id="load-pallet-number"
              data-testid="field-pallet-number"
              type="text"
              value={palletNumber}
              onChange={(e) => setPalletNumber(e.target.value)}
              disabled={submitting}
              maxLength={30}
              required
            />
            {fieldErrors.pallet_number && (
              <span className="field-error" role="alert">
                {fieldErrors.pallet_number}
              </span>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="load-barcode">Barcode</label>
            <input
              id="load-barcode"
              data-testid="field-barcode"
              type="text"
              value={barcode}
              onChange={(e) => setBarcode(e.target.value)}
              disabled={submitting}
              maxLength={64}
              required
            />
            {fieldErrors.barcode && (
              <span className="field-error" role="alert">
                {fieldErrors.barcode}
              </span>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="load-product">Item / product name</label>
            <input
              id="load-product"
              data-testid="field-product"
              type="text"
              value={productName}
              onChange={(e) => setProductName(e.target.value)}
              disabled={submitting}
              maxLength={100}
              required
            />
            {fieldErrors.product_name && (
              <span className="field-error" role="alert">
                {fieldErrors.product_name}
              </span>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="load-quantity">Quantity</label>
            <input
              id="load-quantity"
              data-testid="field-quantity"
              type="number"
              inputMode="numeric"
              min={1}
              max={10000}
              step={1}
              value={quantityRaw}
              onChange={(e) => setQuantityRaw(e.target.value)}
              disabled={submitting}
              required
            />
            {fieldErrors.quantity && (
              <span className="field-error" role="alert">
                {fieldErrors.quantity}
              </span>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="load-destination">Destination location</label>
            <select
              id="load-destination"
              data-testid="field-destination"
              value={destination}
              onChange={(e) => {
                setDestination(e.target.value);
                setDestinationHint("");
              }}
              disabled={submitting}
              required
            >
              <option value="">Select a free storage location</option>
              {freeCodes.map((code) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
            </select>
            {(destinationHint || fieldErrors.destination) && (
              <span className="field-error" role="alert">
                {destinationHint || fieldErrors.destination}
              </span>
            )}
          </div>

          <div className="dialog-actions">
            <button
              type="submit"
              className="btn-primary"
              data-testid="load-submit"
              disabled={submitting}
            >
              {submitting ? "Loading..." : "Load Pallet"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

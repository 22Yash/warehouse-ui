import { useMemo, useState } from "react";
import type { DashboardPallet } from "../../types";

interface PalletTableProps {
  pallets: DashboardPallet[];
}

type SortKey =
  | "pallet_number"
  | "barcode"
  | "product_name"
  | "quantity"
  | "location"
  | "loaded_at"
  | "loaded_by";

type SortDir = "asc" | "desc";

const COLUMNS: { key: SortKey; label: string }[] = [
  { key: "pallet_number", label: "Pallet #" },
  { key: "barcode", label: "Barcode" },
  { key: "product_name", label: "Product" },
  { key: "quantity", label: "Qty" },
  { key: "location", label: "Location" },
  { key: "loaded_at", label: "Loaded at" },
  { key: "loaded_by", label: "Loaded by" },
];

export function PalletTable({ pallets }: PalletTableProps) {
  const [filter, setFilter] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("location");
  const [sortDir, setSortDir] = useState<SortDir>("asc");

  function handleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  }

  const visiblePallets = useMemo(() => {
    const term = filter.trim().toLowerCase();
    const filtered = term
      ? pallets.filter(
          (p) =>
            p.location.toLowerCase().includes(term) ||
            p.product_name.toLowerCase().includes(term)
        )
      : pallets;

    return [...filtered].sort((a, b) => {
      const valA = a[sortKey];
      const valB = b[sortKey];
      let cmp = 0;
      if (typeof valA === "number" && typeof valB === "number") {
        cmp = valA - valB;
      } else {
        cmp = String(valA).localeCompare(String(valB));
      }
      return sortDir === "asc" ? cmp : -cmp;
    });
  }, [filter, pallets, sortDir, sortKey]);

  return (
    <section className="dashboard-card">
      <div className="section-header">
        <h2>In-Stock Pallets ({visiblePallets.length})</h2>
        <div className="filter-field">
          <label htmlFor="pallet-filter" className="sr-only">
            Filter by location or product
          </label>
          <input
            id="pallet-filter"
            type="search"
            placeholder="Filter by location or product..."
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
        </div>
      </div>

      {pallets.length === 0 ? (
        <p role="status">No pallets currently in stock.</p>
      ) : visiblePallets.length === 0 ? (
        <p role="status">No pallets match "{filter.trim()}".</p>
      ) : (
        <div className="table-scroll">
          <table className="data-table" data-testid="pallet-table">
            <thead>
              <tr>
                {COLUMNS.map((col) => {
                  const isSorted = sortKey === col.key;
                  const ariaSort = isSorted
                    ? sortDir === "asc"
                      ? "ascending"
                      : "descending"
                    : "none";
                  return (
                    <th key={col.key} scope="col" aria-sort={ariaSort}>
                      <button
                        type="button"
                        className="sort-header-btn"
                        onClick={() => handleSort(col.key)}
                      >
                        {col.label}
                        {isSorted ? (sortDir === "asc" ? " ▲" : " ▼") : ""}
                      </button>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {visiblePallets.map((p) => (
                <tr key={p.id}>
                  <td>{p.pallet_number}</td>
                  <td>{p.barcode}</td>
                  <td>{p.product_name}</td>
                  <td>{p.quantity}</td>
                  <td>{p.location}</td>
                  <td>{new Date(p.loaded_at).toLocaleString()}</td>
                  <td>{p.loaded_by}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

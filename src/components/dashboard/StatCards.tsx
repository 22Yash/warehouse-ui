import type { DashboardSummary } from "../../types";

interface StatCardsProps {
  summary: DashboardSummary | null;
}

export function StatCards({ summary }: StatCardsProps) {
  if (!summary) {
    return (
      <div className="status-page" role="status">
        No summary data available.
      </div>
    );
  }

  const oldestText = summary.oldest_pallet
    ? `${summary.oldest_pallet.pallet_number} (${new Date(
        summary.oldest_pallet.loaded_at
      ).toLocaleDateString()})`
    : "None";

  return (
    <div className="stat-grid" aria-label="Current warehouse summary">
      <article className="stat-card">
        <span className="stat-label">Occupied</span>
        <strong className="stat-value" data-testid="stat-occupied">
          {summary.occupied}
        </strong>
      </article>

      <article className="stat-card">
        <span className="stat-label">Free of capacity</span>
        <strong className="stat-value" data-testid="stat-free">
          {summary.free} / {summary.capacity}
        </strong>
      </article>

      <article className="stat-card">
        <span className="stat-label">Occupancy</span>
        <strong className="stat-value" data-testid="stat-percent">
          {summary.occupancy_percent}%
        </strong>
      </article>

      <article className="stat-card">
        <span className="stat-label">Total pallets</span>
        <strong className="stat-value" data-testid="stat-total-pallets">
          {summary.total_pallets}
        </strong>
      </article>

      <article className="stat-card">
        <span className="stat-label">Total quantity</span>
        <strong className="stat-value" data-testid="stat-total-quantity">
          {summary.total_quantity}
        </strong>
      </article>

      <article className="stat-card">
        <span className="stat-label">Oldest pallet</span>
        <strong className="stat-value stat-value-sm" data-testid="stat-oldest">
          {oldestText}
        </strong>
      </article>
    </div>
  );
}

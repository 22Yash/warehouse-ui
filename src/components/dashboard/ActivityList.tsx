import type { StockMovementItem } from "../../types";

interface ActivityListProps {
  activity: StockMovementItem[];
}

export function ActivityList({ activity }: ActivityListProps) {
  return (
    <section className="dashboard-card" data-testid="activity-list">
      <h2>Recent Activity</h2>
      {activity.length === 0 ? (
        <p role="status">No recent stock movements.</p>
      ) : (
        <ul className="activity-items">
          {activity.map((item) => (
            <li key={item.id} className="activity-item">
              <div className="activity-main">
                <span className="status-pill">{item.action}</span>
                <strong>{item.pallet_number}</strong>
                <span>
                  {item.from_location} → {item.to_location}
                </span>
              </div>
              <div className="activity-meta">
                <span>by {item.performed_by}</span>
                <span>{new Date(item.performed_at).toLocaleString()}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

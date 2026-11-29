export function Legend() {
  return (
    <aside className="map-legend" aria-label="Warehouse map legend">
      <h2 className="legend-title">Legend</h2>
      <ul className="legend-list">
        <li className="legend-item">
          <span className="legend-swatch swatch-free" aria-hidden="true" />
          <span>Free storage</span>
        </li>
        <li className="legend-item">
          <span className="legend-swatch swatch-occupied" aria-hidden="true">
            ■
          </span>
          <span>Occupied storage</span>
        </li>
        <li className="legend-item">
          <span className="legend-swatch swatch-transfer" aria-hidden="true">
            ⇄
          </span>
          <span>Transfer point (A1)</span>
        </li>
      </ul>
    </aside>
  );
}

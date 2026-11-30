import { useState } from "react";
import type { HistoryPoint } from "../../types";

interface OccupancyChartProps {
  history: HistoryPoint[];
  fallbackCapacity: number;
}

function formatDayLabel(isoDate: string, isLast: boolean): string {
  if (isLast) {
    return "Today";
  }
  const parts = isoDate.split("-");
  if (parts.length === 3) {
    return `${parts[1]}-${parts[2]}`;
  }
  return isoDate;
}

export function OccupancyChart({
  history,
  fallbackCapacity,
}: OccupancyChartProps) {
  const [viewAsTable, setViewAsTable] = useState(false);

  if (history.length === 0) {
    return (
      <section className="dashboard-card" data-testid="chart-occupancy">
        <h2>7-Day Occupancy History</h2>
        <p role="status">No historical occupancy data available.</p>
      </section>
    );
  }

  const maxCapacity = Math.max(
    1,
    fallbackCapacity,
    ...history.map((pt) => pt.capacity)
  );

  const svgWidth = 560;
  const svgHeight = 250;
  const padLeft = 36;
  const padRight = 16;
  const padTop = 26;
  const padBottom = 38;
  const plotWidth = svgWidth - padLeft - padRight;
  const plotHeight = svgHeight - padTop - padBottom;
  const slotWidth = plotWidth / history.length;
  const barWidth = Math.min(44, slotWidth * 0.62);

  const ticks = [0, Math.round(maxCapacity / 2), maxCapacity];

  return (
    <section className="dashboard-card" data-testid="chart-occupancy">
      <div className="section-header">
        <div>
          <h2>7-Day Occupancy History</h2>
          <p className="chart-subtitle">
            End-of-day occupied vs. free capacity (past 6 days + live Today)
          </p>
        </div>
        <button
          type="button"
          className="btn-secondary"
          onClick={() => setViewAsTable((v) => !v)}
          aria-pressed={viewAsTable}
        >
          {viewAsTable ? "View as chart" : "View as table"}
        </button>
      </div>

      {!viewAsTable && (
        <div className="chart-legend" aria-label="Chart legend">
          <span className="legend-item">
            <span className="chart-swatch swatch-occ" aria-hidden="true" />
            <span>Occupied (solid)</span>
          </span>
          <span className="legend-item">
            <span className="chart-swatch swatch-free-hatch" aria-hidden="true" />
            <span>Free capacity (striped)</span>
          </span>
        </div>
      )}

      {viewAsTable ? (
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">Date</th>
                <th scope="col">Occupied</th>
                <th scope="col">Free</th>
                <th scope="col">Capacity</th>
                <th scope="col">Source</th>
              </tr>
            </thead>
            <tbody>
              {history.map((pt, idx) => (
                <tr key={pt.date}>
                  <td>
                    {idx === history.length - 1
                      ? `${pt.date} (Today)`
                      : pt.date}
                  </td>
                  <td>{pt.occupied}</td>
                  <td>{pt.free}</td>
                  <td>{pt.capacity}</td>
                  <td>{pt.source}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="chart-scroll">
          <svg
            className="occupancy-svg"
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            role="img"
            aria-label={`Stacked bar chart of warehouse occupancy over 7 days up to capacity ${maxCapacity}`}
          >
            <defs>
              <pattern
                id="free-hatch"
                width="8"
                height="8"
                patternUnits="userSpaceOnUse"
                patternTransform="rotate(45)"
              >
                <rect width="8" height="8" fill="#dcfce7" />
                <line
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="8"
                  stroke="#15803d"
                  strokeWidth="3"
                />
              </pattern>
            </defs>

            {ticks.map((tick) => {
              const y = padTop + plotHeight - (tick / maxCapacity) * plotHeight;
              return (
                <g key={tick}>
                  <line
                    x1={padLeft}
                    y1={y}
                    x2={svgWidth - padRight}
                    y2={y}
                    stroke="#e5e7eb"
                    strokeWidth="1"
                  />
                  <text
                    x={padLeft - 6}
                    y={y + 4}
                    textAnchor="end"
                    fontSize="11"
                    fill="#374151"
                  >
                    {tick}
                  </text>
                </g>
              );
            })}

            <line
              x1={padLeft}
              y1={padTop + plotHeight}
              x2={svgWidth - padRight}
              y2={padTop + plotHeight}
              stroke="#6b7280"
              strokeWidth="1.5"
            />

            {history.map((pt, idx) => {
              const x = padLeft + idx * slotWidth + (slotWidth - barWidth) / 2;
              const occH = (pt.occupied / maxCapacity) * plotHeight;
              const freeH = (pt.free / maxCapacity) * plotHeight;
              const occY = padTop + plotHeight - occH;
              const freeY = occY - freeH;
              const topY = pt.free > 0 ? freeY : occY;
              const shortOccupied = pt.occupied > 0 && occH < 16;
              const shortFree = pt.free > 0 && freeH < 16;
              const label = formatDayLabel(pt.date, idx === history.length - 1);

              return (
                <g key={pt.date}>
                  {pt.free > 0 && (
                    <rect
                      x={x}
                      y={freeY}
                      width={barWidth}
                      height={freeH}
                      fill="url(#free-hatch)"
                      stroke="#15803d"
                      strokeWidth="1"
                    >
                      <title>{`${pt.date}: ${pt.occupied} occupied, ${pt.free} free (${pt.source})`}</title>
                    </rect>
                  )}
                  {pt.occupied > 0 && (
                    <rect
                      x={x}
                      y={occY}
                      width={barWidth}
                      height={occH}
                      fill="#b91c1c"
                      stroke="#7f1d1d"
                      strokeWidth="1"
                    >
                      <title>{`${pt.date}: ${pt.occupied} occupied, ${pt.free} free (${pt.source})`}</title>
                    </rect>
                  )}

                  {freeH >= 16 && (
                    <text
                      x={x + barWidth / 2}
                      y={freeY + freeH / 2 + 4}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="700"
                      fill="#14532d"
                    >
                      {pt.free}
                    </text>
                  )}

                  {occH >= 16 && (
                    <text
                      x={x + barWidth / 2}
                      y={occY + occH / 2 + 4}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="700"
                      fill="#ffffff"
                    >
                      {pt.occupied}
                    </text>
                  )}

                  {(shortOccupied || shortFree) && (
                    <text
                      x={x + barWidth / 2}
                      y={topY - 6}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="700"
                      fill={
                        shortOccupied && shortFree
                          ? "#374151"
                          : shortOccupied
                            ? "#991b1b"
                            : "#14532d"
                      }
                    >
                      {shortOccupied && shortFree
                        ? `${pt.occupied}/${pt.free}`
                        : shortOccupied
                          ? `${pt.occupied} occ`
                          : `${pt.free} free`}
                    </text>
                  )}

                  <text
                    x={x + barWidth / 2}
                    y={padTop + plotHeight + 18}
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight={idx === history.length - 1 ? "700" : "500"}
                    fill="#111827"
                  >
                    {label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      )}
    </section>
  );
}

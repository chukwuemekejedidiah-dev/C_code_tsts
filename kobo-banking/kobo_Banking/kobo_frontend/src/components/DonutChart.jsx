import React from "react";
import { COLORS, S } from "../styles/theme";
import { formatNaira } from "../utils/helpers";

export function DonutChart({ spendingCategories }) {
  const totalSpend = spendingCategories.reduce((sum, cat) => sum + cat.amount, 0);
  const RADIUS = 72;
  const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

  let accumulatedFraction = 0;
  const segments = spendingCategories.map((category) => {
    const fraction = category.amount / totalSpend;
    const dashLength = fraction * CIRCUMFERENCE;
    const dashOffset = -accumulatedFraction * CIRCUMFERENCE;
    accumulatedFraction += fraction;
    return { ...category, fraction, dashLength, dashOffset };
  });

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* donut */}
      <div style={{ display: "flex", justifyContent: "center" }}>
        <svg width="160" height="160" viewBox="0 0 188 188">
          <g transform="rotate(-90 94 94)">
            {segments.map((seg) => (
              <circle
                key={seg.category}
                cx="94" cy="94" r={RADIUS}
                fill="none"
                stroke={seg.color}
                strokeWidth="22"
                strokeDasharray={`${seg.dashLength} ${CIRCUMFERENCE - seg.dashLength}`}
                strokeDashoffset={seg.dashOffset}
              />
            ))}
          </g>
          <text x="94" y="90" textAnchor="middle"
            style={{ fontSize: 14, fontWeight: 700, fill: COLORS.ink, fontFamily: "'Inter', sans-serif" }}
          >
            {formatNaira(totalSpend, false)}
          </text>
          <text x="94" y="108" textAnchor="middle"
            style={{ fontSize: 10, fill: COLORS.mutedLight, fontFamily: "'Inter', sans-serif" }}
          >
            spent · June
          </text>
        </svg>
      </div>

      {/* legend — stacked vertically so it never overflows horizontally */}
      <div style={{ display: "grid", gap: 10 }}>
        {segments.map((seg) => (
          <div key={seg.category} style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
            <span style={{ width: 9, height: 9, borderRadius: 9, background: seg.color, flexShrink: 0 }} />
            <span style={{ flex: 1, fontSize: 13, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{seg.category}</span>
            <span style={{ fontSize: 12, color: COLORS.muted, flexShrink: 0 }}>{(seg.fraction * 100).toFixed(0)}%</span>
            <span className="tabular-nums" style={{ fontWeight: 600, fontSize: 13, flexShrink: 0, marginLeft: 4 }}>
              {formatNaira(seg.amount, false)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

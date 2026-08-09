import React from "react";
import { COLORS } from "../styles/theme";

const shimmerStyle = {
  background: `linear-gradient(90deg, ${COLORS.borderLight} 25%, #EFEEE8 37%, ${COLORS.borderLight} 63%)`,
  backgroundSize: "400% 100%",
  animation: "skeleton-shimmer 1.4s ease infinite",
  borderRadius: 8,
};

/** A single shimmering block - compose these for custom skeleton shapes. */
export function SkeletonBlock({ width = "100%", height = 14, style = {} }) {
  return <div style={{ ...shimmerStyle, width, height, ...style }} />;
}

/** Mimics a row of list content (avatar + two lines + trailing amount). */
export function SkeletonRows({ count = 3 }) {
  return (
    <div>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} style={{ display: "flex", alignItems: "center", gap: 14, padding: "14px 20px", borderBottom: i < count - 1 ? `1px solid ${COLORS.borderLight}` : "none" }}>
          <SkeletonBlock width={34} height={34} style={{ borderRadius: 10, flexShrink: 0 }} />
          <div style={{ flex: 1, display: "grid", gap: 6 }}>
            <SkeletonBlock width="45%" height={13} />
            <SkeletonBlock width="30%" height={11} />
          </div>
          <SkeletonBlock width={60} height={13} />
        </div>
      ))}
    </div>
  );
}

/** Mimics a grid of stat/summary cards. */
export function SkeletonCards({ count = 3 }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${count}, 1fr)`, gap: 16 }}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} style={{ background: "#fff", borderRadius: 18, padding: 22, border: `1px solid ${COLORS.border}` }}>
          <SkeletonBlock width={38} height={38} style={{ borderRadius: 12, marginBottom: 14 }} />
          <SkeletonBlock width="60%" height={20} style={{ marginBottom: 8 }} />
          <SkeletonBlock width="40%" height={12} />
        </div>
      ))}
    </div>
  );
}

import React from "react";
import { motion } from "framer-motion";
import { SHADOW, FONT } from "../styles/theme";

export function StatCard({ label, value, accentColor, icon: Icon, deltaLabel }) {
  return (
    <motion.div
      whileHover={{ y: -3, boxShadow: SHADOW.cardHover }}
      transition={{ duration: 0.2, ease: "easeOut" }}
      style={{
        background: "#fff", borderRadius: 18, padding: "22px 22px",
        border: "1px solid #E8E4DC", boxShadow: SHADOW.card,
        flex: 1, minWidth: 0,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
        <span style={{ width: 38, height: 38, borderRadius: 12, background: accentColor + "18", display: "grid", placeItems: "center" }}>
          <Icon size={17} color={accentColor} />
        </span>
        {deltaLabel && (
          <span style={{ fontSize: 11.5, fontWeight: 600, color: accentColor, background: accentColor + "14", padding: "3px 9px", borderRadius: 20, whiteSpace: "nowrap" }}>
            {deltaLabel}
          </span>
        )}
      </div>
      <div
        className="tabular-nums"
        style={{ fontSize: 22, fontWeight: 700, letterSpacing: "-0.03em", fontFamily: FONT.display, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
      >
        {value}
      </div>
      <div style={{ fontSize: 13, color: "#64748B", marginTop: 4 }}>{label}</div>
    </motion.div>
  );
}

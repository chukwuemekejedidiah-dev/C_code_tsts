import React, { useEffect } from "react";
import { motion } from "framer-motion";
import { Wallet } from "lucide-react";
import { COLORS, FONT } from "../styles/theme";

export function SplashScreen({ onDone }) {
  useEffect(() => {
    const t = setTimeout(onDone, 2200);
    return () => clearTimeout(t);
  }, [onDone]);

  return (
    <motion.div
      style={S.shell}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
    >
      <motion.div
        style={S.logoWrap}
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, ease: [0.2, 0.7, 0.2, 1] }}
      >
        <motion.div
          style={S.logoBox}
          animate={{ boxShadow: [
            "0 0 0px rgba(22,163,74,0)",
            "0 0 48px rgba(22,163,74,0.45)",
            "0 0 0px rgba(22,163,74,0)",
          ]}}
          transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
        >
          <Wallet size={34} color="#fff" strokeWidth={1.8} />
        </motion.div>

        <motion.div
          style={S.brandName}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0  }}
          transition={{ delay: 0.3, duration: 0.4 }}
        >
          Kɔbo
        </motion.div>

        <motion.div
          style={S.tagline}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.55, duration: 0.4 }}
        >
          open banking
        </motion.div>
      </motion.div>
    </motion.div>
  );
}

const S = {
  shell: {
    height: "100vh", width: "100%",
    background: COLORS.ink,
    display: "grid", placeItems: "center",
    fontFamily: FONT.body,
  },
  logoWrap: {
    display: "flex", flexDirection: "column",
    alignItems: "center", gap: 16,
  },
  logoBox: {
    width: 80, height: 80, borderRadius: 26,
    background: COLORS.green,
    display: "grid", placeItems: "center",
  },
  brandName: {
    fontFamily: FONT.display,
    fontSize: 38, fontWeight: 700,
    letterSpacing: "-0.04em",
    color: "#fff",
  },
  tagline: {
    fontSize: 12.5, color: COLORS.sidebarMuted,
    letterSpacing: "0.2em", textTransform: "uppercase",
  },
};

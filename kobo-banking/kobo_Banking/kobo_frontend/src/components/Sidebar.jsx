import React from "react";
import { motion } from "framer-motion";
import {
  Wallet, LayoutDashboard, Receipt, PieChart, Building2, UserCircle,
  Briefcase, Users, SendHorizontal, Calculator, Shield, ShieldCheck, FileCode2, Banknote,
  LogOut, ClipboardCheck,
} from "lucide-react";
import { S, COLORS, FONT } from "../styles/theme";
import { PERSONAL_NAV, BUSINESS_NAV, ADMIN_NAV } from "../config/navigation";

const NAV_ICONS = {
  overview:     LayoutDashboard,
  transactions: Receipt,
  loans:        Banknote,
  insights:     PieChart,
  banks:        Building2,
  consents:     ShieldCheck,
  business:     Briefcase,
  payroll:      Users,
  transfers:    SendHorizontal,
  tax:          Calculator,
  security:     Shield,
  contracts:    FileCode2,
  profile:      UserCircle,
  "admin-loans": ClipboardCheck,
};

// green for personal, blue for business, amber for back-office/admin
const MODE_ACCENT = {
  personal: COLORS.green,
  business: "#0EA5E9",
  admin:    "#F59E0B",
};

export function Sidebar({ activeTab, onNavigate, mode, onModeChange, accountType, mobileOpen, onClose, onLogout }) {
  const accent = MODE_ACCENT[mode] || COLORS.green;
  // if user set their type during signup, lock the nav to that type
  const lockedMode = accountType || null;
  const isAdmin = mode === "admin";
  const navItems = isAdmin ? ADMIN_NAV : (mode === "business" ? BUSINESS_NAV : PERSONAL_NAV);

  function handleNavigate(id) {
    onNavigate(id);
    if (onClose) onClose(); // close the drawer on mobile after picking a page
  }

  return (
    <>
      {mobileOpen && (
        <div className="sidebar-backdrop" onClick={onClose} />
      )}
      <aside
        className={`app-sidebar${mobileOpen ? " is-open" : ""}`}
        style={{ ...S.sidebar, display: "flex", flexDirection: "column", padding: "24px 16px", gap: 0 }}
      >
      {/* brand */}
      <div style={{ ...S.brandArea, marginBottom: 20 }}>
        <motion.div whileHover={{ scale: 1.06 }} style={{ ...S.brandLogo, background: accent }}>
          <Wallet size={19} strokeWidth={2.5} />
        </motion.div>
        <div>
          <div style={S.brandName}>Kɔbo</div>
          <div style={S.brandTagline}>{isAdmin ? "back office" : "open banking"}</div>
        </div>
      </div>

      {/* mode toggle — only shown when no account type was set at signup */}
      {!lockedMode && !isAdmin && (
        <div style={{ display: "flex", background: "rgba(255,255,255,0.07)", borderRadius: 12, padding: 3, marginBottom: 24 }}>
          {["personal", "business"].map(m => (
            <button
              key={m}
              onClick={() => onModeChange(m)}
              style={{
                flex: 1, padding: "7px 0", borderRadius: 10, border: "none",
                background: mode === m ? "#fff" : "transparent",
                color: mode === m ? COLORS.ink : COLORS.sidebarMuted,
                fontSize: 12, fontWeight: 600, cursor: "pointer",
                fontFamily: FONT.body, textTransform: "capitalize",
                transition: "all 0.18s",
              }}
            >
              {m}
            </button>
          ))}
        </div>
      )}
      {lockedMode && <div style={{ marginBottom: 20 }} />}

      {/* nav */}
      <nav style={{ display: "grid", gap: 2, flex: 1 }}>
        {navItems.map(item => {
          const Icon = NAV_ICONS[item.id];
          const isActive = activeTab === item.id;
          return (
            <motion.button
              key={item.id}
              onClick={() => handleNavigate(item.id)}
              whileHover={{ x: 3 }}
              whileTap={{ scale: 0.97 }}
              transition={{ duration: 0.15 }}
              style={{ ...S.navButton, ...(isActive ? S.navButtonActive : {}) }}
            >
              <Icon size={16} strokeWidth={isActive ? 2.4 : 2} />
              <span style={{ flex: 1, fontSize: 13.5 }}>{item.label}</span>
              {isActive && (
                <motion.span
                  layoutId="navActiveIndicator"
                  style={{ ...S.navActiveIndicator, background: accent }}
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                />
              )}
            </motion.button>
          );
        })}

        {/* profile always visible for personal/business — admins get a plain logout instead,
            since the Profile page renders customer-only data admins don't have */}
        <div style={{ height: 1, background: "rgba(255,255,255,0.08)", margin: "8px 4px" }} />
        {isAdmin ? (
          <motion.button
            onClick={() => { if (onClose) onClose(); if (onLogout) onLogout(); }}
            whileHover={{ x: 3 }}
            whileTap={{ scale: 0.97 }}
            transition={{ duration: 0.15 }}
            style={S.navButton}
          >
            <LogOut size={16} strokeWidth={2} />
            <span style={{ flex: 1, fontSize: 13.5 }}>Log out</span>
          </motion.button>
        ) : (() => {
          const isActive = activeTab === "profile";
          return (
            <motion.button
              onClick={() => handleNavigate("profile")}
              whileHover={{ x: 3 }}
              whileTap={{ scale: 0.97 }}
              transition={{ duration: 0.15 }}
              style={{ ...S.navButton, ...(isActive ? S.navButtonActive : {}) }}
            >
              <UserCircle size={16} strokeWidth={isActive ? 2.4 : 2} />
              <span style={{ flex: 1, fontSize: 13.5 }}>Profile</span>
              {isActive && (
                <motion.span
                  layoutId="navActiveIndicator"
                  style={{ ...S.navActiveIndicator, background: accent }}
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                />
              )}
            </motion.button>
          );
        })()}
      </nav>
      </aside>
    </>
  );
}

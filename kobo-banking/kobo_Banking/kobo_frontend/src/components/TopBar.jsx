import React, { useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Bell, Settings, X, Menu } from "lucide-react";
import { S, COLORS } from "../styles/theme";
import { useAuth } from "../context/AuthContext";
import * as notificationsApi from "../api/notifications";

const TYPE_DOT = {
  TRANSACTION: COLORS.green,
  SECURITY: COLORS.red,
  LOAN: COLORS.blue,
  CONSENT: "#8B5CF6",
  SYSTEM: "#F59E0B",
};

const PAGE_TITLES = {
  overview: "Your money, all in one place",
  transactions: "Transaction history",
  loans: "Loans",
  insights: "Spending insights",
  banks: "Your accounts",
  consents: "Connected apps",
  security: "Security",
  profile: "Your profile",
  transfers: "Move money",
  "admin-loans": "Loan applications",
};

function timeAgo(isoString) {
  const seconds = Math.floor((Date.now() - new Date(isoString).getTime()) / 1000);
  if (seconds < 60) return "Just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(isoString).toLocaleDateString();
}

function greetingForHour(hour) {
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export function TopBar({ onMenuClick, activeTab }) {
  const { customer } = useAuth();
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const loadNotifications = useCallback(async () => {
    try {
      const [recent, unread] = await Promise.all([
        notificationsApi.listNotifications({ page_size: 6 }),
        notificationsApi.listNotifications({ is_read: "false", page_size: 1 }),
      ]);
      setNotifications(recent.results || []);
      setUnreadCount(unread.count ?? 0);
    } catch {
      // Non-fatal - bell just shows no badge.
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications();
    const interval = setInterval(loadNotifications, 60000);
    return () => clearInterval(interval);
  }, [loadNotifications]);

  async function handleOpenNotification(notification) {
    if (!notification.is_read) {
      try {
        await notificationsApi.markAsRead(notification.id);
        setNotifications(prev => prev.map(n => n.id === notification.id ? { ...n, is_read: true } : n));
        setUnreadCount(c => Math.max(0, c - 1));
      } catch {
        // Non-fatal.
      }
    }
  }

  const initials = customer ? `${customer.first_name?.[0] || ""}${customer.last_name?.[0] || ""}`.toUpperCase() : "";
  const greeting = customer?.first_name ? `${greetingForHour(new Date().getHours())}, ${customer.first_name}` : greetingForHour(new Date().getHours());
  const pageTitle = PAGE_TITLES[activeTab] || "Your money, all in one place";

  return (
    <header style={S.topBar} className="top-bar">
      <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
        <button
          className="hamburger-btn"
          onClick={onMenuClick}
          aria-label="Open navigation menu"
          style={{
            width: 38, height: 38, borderRadius: 10, flexShrink: 0,
            background: COLORS.white, border: `1px solid ${COLORS.border}`,
            placeItems: "center", color: COLORS.ink, cursor: "pointer",
          }}
        >
          <Menu size={18} />
        </button>
        <div style={{ minWidth: 0 }}>
          <div style={S.pageGreeting}>{greeting}</div>
          <h1 style={{ ...S.pageTitle, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{pageTitle}</h1>
        </div>
      </div>

      <div style={S.topBarRight}>
        <div style={{ position: "relative" }}>
          <motion.button
            whileTap={{ scale: 0.93 }}
            style={S.iconButton}
            onClick={() => setNotifOpen((v) => !v)}
            aria-label="Notifications"
          >
            <Bell size={17} />
            {unreadCount > 0 && <span style={S.notificationBadge} />}
          </motion.button>

          <AnimatePresence>
            {notifOpen && (
              <>
                <motion.div
                  style={S.notifBackdrop}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setNotifOpen(false)}
                />
                <motion.div
                  style={S.notifPanel}
                  initial={{ opacity: 0, y: -8, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0,  scale: 1    }}
                  exit={{   opacity: 0, y: -8, scale: 0.97 }}
                  transition={{ duration: 0.18 }}
                >
                  <div style={S.notifHeader}>
                    <span style={S.notifTitle}>Notifications</span>
                    <button style={S.notifClose} onClick={() => setNotifOpen(false)}>
                      <X size={15} />
                    </button>
                  </div>

                  {loading && (
                    <div style={{ padding: "24px 20px", textAlign: "center", fontSize: 13, color: COLORS.mutedLight }}>Loading…</div>
                  )}

                  {!loading && notifications.length === 0 && (
                    <div style={{ padding: "24px 20px", textAlign: "center", fontSize: 13, color: COLORS.mutedLight }}>
                      No notifications yet.
                    </div>
                  )}

                  {!loading && notifications.map((n, i) => (
                    <motion.div
                      key={n.id}
                      initial={{ opacity: 0, x: 8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.05 }}
                      onClick={() => handleOpenNotification(n)}
                      style={{
                        ...S.notifRow,
                        cursor: "pointer",
                        opacity: n.is_read ? 0.6 : 1,
                        borderBottom: i < notifications.length - 1
                          ? `1px solid ${COLORS.borderLight}` : "none",
                      }}
                    >
                      <span style={{ ...S.notifDot, background: TYPE_DOT[n.notification_type] || COLORS.blue }} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={S.notifRowTitle}>{n.title}</div>
                        <div style={S.notifRowBody}>{n.message}</div>
                      </div>
                      <div style={S.notifTime}>{timeAgo(n.created_at)}</div>
                    </motion.div>
                  ))}
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>

        <motion.button whileTap={{ scale: 0.93 }} style={S.iconButton}>
          <Settings size={17} />
        </motion.button>

        <div style={S.avatarCircle}>{initials || "—"}</div>
      </div>
    </header>
  );
}

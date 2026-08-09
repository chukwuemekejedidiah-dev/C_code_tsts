import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Shield, Smartphone, Key, Bell, MonitorSmartphone, ChevronDown, ChevronUp,
  AlertTriangle, Lock, Eye, Database, Activity, Siren,
} from "lucide-react";
import { COLORS, FONT, SHADOW, S } from "../styles/theme";
import { useAuth } from "../context/AuthContext";
import * as authApi from "../api/auth";

function Toggle({ on, onChange }) {
  return (
    <motion.div
      onClick={() => onChange(!on)}
      style={{
        width: 44, height: 26, borderRadius: 13, cursor: "pointer",
        background: on ? COLORS.green : COLORS.borderLight,
        position: "relative", flexShrink: 0, transition: "background 0.2s",
      }}
    >
      <motion.div
        animate={{ x: on ? 20 : 2 }}
        transition={{ type: "spring", stiffness: 500, damping: 30 }}
        style={{ position: "absolute", top: 3, width: 20, height: 20, borderRadius: 10, background: "#fff", boxShadow: "0 1px 4px rgba(0,0,0,0.2)" }}
      />
    </motion.div>
  );
}

function SettingRow({ icon: Icon, color, title, subtitle, children }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "16px 20px", borderBottom: `1px solid ${COLORS.borderLight}` }}>
      <div style={{ width: 38, height: 38, borderRadius: 11, background: (color || COLORS.green) + "18", display: "grid", placeItems: "center", flexShrink: 0 }}>
        <Icon size={17} color={color || COLORS.green} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 600, fontSize: 14, color: COLORS.ink }}>{title}</div>
        <div style={{ fontSize: 12.5, color: COLORS.muted, marginTop: 2 }}>{subtitle}</div>
      </div>
      {children}
    </div>
  );
}

function TopicRow({ topic }) {
  const [open, setOpen] = useState(false);
  const Icon = topic.icon;
  return (
    <div style={{ border: `1px solid ${COLORS.border}`, borderRadius: 14, overflow: "hidden", marginBottom: 10 }}>
      <div
        onClick={() => setOpen(v => !v)}
        style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 18px", cursor: "pointer", background: "#fff" }}
      >
        <div style={{ width: 32, height: 32, borderRadius: 9, background: COLORS.ink + "0D", display: "grid", placeItems: "center", flexShrink: 0 }}>
          <Icon size={15} color={COLORS.ink} />
        </div>
        <span style={{ flex: 1, fontWeight: 600, fontSize: 14 }}>{topic.title}</span>
        {open ? <ChevronUp size={16} color={COLORS.muted} /> : <ChevronDown size={16} color={COLORS.muted} />}
      </div>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }}
            transition={{ duration: 0.22 }}
            style={{ overflow: "hidden" }}
          >
            <div style={{ background: "#FAFAF8", padding: "16px 18px 18px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
              <div>
                <div style={{ fontSize: 10, fontWeight: 700, color: COLORS.green, letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 8 }}>Frontend handles</div>
                <div style={{ fontSize: 13, color: COLORS.muted, lineHeight: 1.65 }}>{topic.frontend}</div>
              </div>
              <div>
                <div style={{ fontSize: 10, fontWeight: 700, color: "#0EA5E9", letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 8 }}>Backend / Infrastructure</div>
                <div style={{ fontSize: 13, color: COLORS.muted, lineHeight: 1.65 }}>{topic.backend}</div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

const SECURITY_TOPICS = [
  {
    icon: Lock, title: "Authentication Protection",
    frontend: "Session tokens stored in memory only. Auto-logout after 15 min inactivity. BVN-linked identity during onboarding.",
    backend: "OAuth 2.0 + JWT with short expiry. Refresh tokens rotated on each use. MFA enforced at login.",
  },
  {
    icon: Shield, title: "Data Encryption",
    frontend: "All network requests made over HTTPS (TLS 1.3). Sensitive fields masked in the UI.",
    backend: "AES-256 encryption at rest. Column-level encryption for BVN, account numbers, PINs. Keys managed via HSM.",
  },
  {
    icon: Key, title: "API Security",
    frontend: "No API keys stored client-side. All requests proxied through the backend.",
    backend: "Rate limiting per IP and per token. OAuth scopes limit what each integration can access. Mono webhooks verified with HMAC signatures.",
  },
  {
    icon: Eye, title: "Fraud Detection",
    frontend: "Unusual transaction amount shows a verification prompt. User can flag transactions directly in the app.",
    backend: "ML model scores each transaction in real time. Velocity checks flag >3 transfers in 5 min. Geo-anomaly detection triggers step-up auth.",
  },
  {
    icon: AlertTriangle, title: "Suspicious Transactions",
    frontend: "Instant push notification for any outgoing transfer. One-tap freeze option from the security section.",
    backend: "Transactions above ₦500k require additional verification. Suspicious patterns auto-quarantined pending review.",
  },
  {
    icon: Database, title: "Audit Logs",
    frontend: "Login history and device list shown in this section. Users can see every access event.",
    backend: "Immutable append-only log of every API call, with actor, timestamp, IP, and resource. 7-year retention per CBN directive.",
  },
  {
    icon: Activity, title: "Monitoring & Alerting",
    frontend: "In-app security alerts for failed logins and new device sign-ins.",
    backend: "SIEM integration (Splunk/Datadog). P99 API latency spike → auto-alert. Anomaly detection model runs every 5 min.",
  },
  {
    icon: Siren, title: "Incident Response",
    frontend: "Users can freeze their account immediately from the app. 24/7 support chat link surfaced on any security alert.",
    backend: "Runbook-based response. Compromised accounts isolated within 90 seconds. CBN and NDIC notified within 24h per regulation.",
  },
];

function ChangePasswordCard() {
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError(""); setSuccess(false);
    setLoading(true);
    try {
      await authApi.changePassword(oldPassword, newPassword, confirmPassword);
      setSuccess(true);
      setOldPassword(""); setNewPassword(""); setConfirmPassword("");
    } catch (err) {
      setError(err.message || "Couldn't change your password.");
    } finally {
      setLoading(false);
    }
  }

  const inputStyle = {
    width: "100%", padding: "10px 13px", borderRadius: 10,
    border: `1.5px solid ${COLORS.border}`, fontSize: 13.5,
    color: COLORS.ink, background: "#FAFAF8", outline: "none", boxSizing: "border-box",
  };

  return (
    <div style={{ background: "#fff", borderRadius: 18, border: `1px solid ${COLORS.border}`, boxShadow: SHADOW.card, marginBottom: 24, overflow: "hidden" }}>
      <div style={{ padding: "16px 20px", borderBottom: `1px solid ${COLORS.borderLight}` }}>
        <span style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: 15 }}>Change password</span>
      </div>
      <form onSubmit={submit} style={{ padding: 20, display: "grid", gap: 12 }}>
        <input type="password" placeholder="Current password" value={oldPassword} onChange={e => setOldPassword(e.target.value)} style={inputStyle} required />
        <input type="password" placeholder="New password (min 8 characters)" value={newPassword} onChange={e => setNewPassword(e.target.value)} minLength={8} style={inputStyle} required />
        <input type="password" placeholder="Confirm new password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} minLength={8} style={inputStyle} required />
        {error && <div style={{ fontSize: 13, color: "#B91C1C" }}>{error}</div>}
        {success && <div style={{ fontSize: 13, color: COLORS.green, fontWeight: 600 }}>Password changed successfully.</div>}
        <button type="submit" disabled={loading} style={{ padding: "11px", borderRadius: 12, border: "none", background: COLORS.ink, color: "#fff", fontWeight: 600, fontSize: 13.5, cursor: loading ? "wait" : "pointer" }}>
          {loading ? "Updating…" : "Update password"}
        </button>
      </form>
    </div>
  );
}

function TransactionPINCard() {
  const { customer, refreshCustomer } = useAuth();
  const hasPin = !!customer?.has_transaction_pin;

  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [oldPin, setOldPin] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const pinInputStyle = {
    width: "100%", padding: "10px 13px", borderRadius: 10,
    border: `1.5px solid ${COLORS.border}`, fontSize: 13.5, letterSpacing: "0.3em",
    color: COLORS.ink, background: "#FAFAF8", outline: "none", boxSizing: "border-box",
  };

  async function submit(e) {
    e.preventDefault();
    setError(""); setSuccess(false);
    setLoading(true);
    try {
      if (hasPin) {
        await authApi.changeTransactionPin(oldPin, pin, confirmPin);
      } else {
        await authApi.setTransactionPin(pin, confirmPin);
      }
      await refreshCustomer();
      setSuccess(true);
      setPin(""); setConfirmPin(""); setOldPin("");
    } catch (err) {
      setError(err.message || "Couldn't save your PIN.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ background: "#fff", borderRadius: 18, border: `1px solid ${COLORS.border}`, boxShadow: SHADOW.card, marginBottom: 24, overflow: "hidden" }}>
      <div style={{ padding: "16px 20px", borderBottom: `1px solid ${COLORS.borderLight}` }}>
        <span style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: 15 }}>Transaction PIN</span>
        <span style={{ display: "block", fontSize: 12, color: COLORS.mutedLight, marginTop: 2 }}>
          {hasPin ? "Required to authorize transfers and loan repayments." : "Set a 4-6 digit PIN to authorize transfers and loan repayments."}
        </span>
      </div>
      <form onSubmit={submit} style={{ padding: 20, display: "grid", gap: 12, maxWidth: 320 }}>
        {hasPin && (
          <input type="password" inputMode="numeric" placeholder="Current PIN" value={oldPin} onChange={e => setOldPin(e.target.value.replace(/\D/g, ""))} maxLength={6} style={pinInputStyle} required />
        )}
        <input type="password" inputMode="numeric" placeholder={hasPin ? "New PIN" : "Create PIN"} value={pin} onChange={e => setPin(e.target.value.replace(/\D/g, ""))} maxLength={6} style={pinInputStyle} required />
        <input type="password" inputMode="numeric" placeholder="Confirm PIN" value={confirmPin} onChange={e => setConfirmPin(e.target.value.replace(/\D/g, ""))} maxLength={6} style={pinInputStyle} required />
        {error && <div style={{ fontSize: 13, color: "#B91C1C" }}>{error}</div>}
        {success && <div style={{ fontSize: 13, color: COLORS.green, fontWeight: 600 }}>{hasPin ? "PIN changed successfully." : "PIN created successfully."}</div>}
        <button type="submit" disabled={loading} style={{ padding: "11px", borderRadius: 12, border: "none", background: COLORS.ink, color: "#fff", fontWeight: 600, fontSize: 13.5, cursor: loading ? "wait" : "pointer" }}>
          {loading ? "Saving…" : hasPin ? "Change PIN" : "Create PIN"}
        </button>
      </form>
    </div>
  );
}

function DeviceSessionsCard() {
  const [sessions, setSessions] = useState(null);
  const [error, setError] = useState("");
  const [revokingId, setRevokingId] = useState(null);

  async function load() {
    try {
      const data = await authApi.listSessions();
      setSessions(data);
    } catch (err) {
      setError(err.message || "Couldn't load your devices.");
    }
  }

  useEffect(() => { load(); }, []);

  async function revoke(id) {
    setRevokingId(id);
    try {
      await authApi.revokeSession(id);
      await load();
    } catch (err) {
      setError(err.message || "Couldn't sign out that device.");
    } finally {
      setRevokingId(null);
    }
  }

  return (
    <div style={{ background: "#fff", borderRadius: 18, border: `1px solid ${COLORS.border}`, boxShadow: SHADOW.card, marginBottom: 24, overflow: "hidden" }}>
      <div style={{ padding: "16px 20px", borderBottom: `1px solid ${COLORS.borderLight}` }}>
        <span style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: 15 }}>Active sessions</span>
        <span style={{ display: "block", fontSize: 12, color: COLORS.mutedLight, marginTop: 2 }}>
          Devices currently signed in to your account.
        </span>
      </div>

      {sessions === null && !error && (
        <div style={{ padding: 24, fontSize: 13, color: COLORS.mutedLight }}>Loading…</div>
      )}
      {error && <div style={{ padding: 20, fontSize: 13, color: "#B91C1C" }}>{error}</div>}
      {sessions?.length === 0 && (
        <div style={{ padding: 24, fontSize: 13, color: COLORS.mutedLight }}>No active sessions found.</div>
      )}

      {sessions?.map((s) => (
        <div key={s.id} style={{ display: "flex", alignItems: "center", gap: 14, padding: "16px 20px", borderBottom: `1px solid ${COLORS.borderLight}` }}>
          <div style={{ width: 38, height: 38, borderRadius: 11, background: COLORS.greenPale, display: "grid", placeItems: "center", flexShrink: 0 }}>
            <MonitorSmartphone size={17} color={COLORS.green} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 600, fontSize: 13.5 }}>{s.device_label || "Unknown device"}</div>
            <div style={{ fontSize: 12, color: COLORS.mutedLight, marginTop: 2 }}>
              {s.ip_address || "Unknown IP"} · signed in {new Date(s.created_at).toLocaleString()}
            </div>
          </div>
          <button
            onClick={() => revoke(s.id)}
            disabled={revokingId === s.id}
            style={{ padding: "8px 14px", borderRadius: 10, border: `1.5px solid ${COLORS.border}`, background: "transparent", fontSize: 12.5, fontWeight: 600, cursor: "pointer", color: COLORS.red, flexShrink: 0 }}
          >
            {revokingId === s.id ? "Signing out…" : "Sign out"}
          </button>
        </div>
      ))}
    </div>
  );
}

export function SecurityPage() {
  const [twoFA, setTwoFA]             = useState(true);
  const [biometric, setBiometric]     = useState(false);
  const [loginAlerts, setLoginAlerts] = useState(true);
  const [txnAlerts, setTxnAlerts]     = useState(true);
  const [freezeMode, setFreezeMode]   = useState(false);

  const score = twoFA && loginAlerts && biometric ? 98 : twoFA && loginAlerts ? 82 : 60;

  return (
    <div>
      <div style={S.pageHeader}>
        <h1 style={S.pageHeading}>Security</h1>
        <p style={S.pageSubheading}>Your account protection status and settings</p>
      </div>

      {/* security score */}
      <div style={{ background: COLORS.ink, borderRadius: 20, padding: "28px 32px", marginBottom: 24, display: "flex", alignItems: "center", gap: 32, position: "relative", overflow: "hidden", boxShadow: SHADOW.card }}>
        <div style={{ position: "absolute", top: -60, right: -40, width: 240, height: 240, borderRadius: "50%", background: "radial-gradient(circle, rgba(22,163,74,0.28), transparent 60%)", pointerEvents: "none" }} />
        <div style={{ width: 80, height: 80, borderRadius: "50%", border: "3.5px solid #16A34A", display: "grid", placeItems: "center", flexShrink: 0, position: "relative" }}>
          <div style={{ textAlign: "center" }}>
            <div style={{ fontFamily: FONT.display, fontSize: 26, fontWeight: 800, color: "#fff", lineHeight: 1 }}>{score}</div>
            <div style={{ fontSize: 9, color: "#9DB0C8", letterSpacing: "0.1em", textTransform: "uppercase", marginTop: 2 }}>score</div>
          </div>
        </div>
        <div style={{ position: "relative", flex: 1 }}>
          <div style={{ fontFamily: FONT.display, fontSize: 22, fontWeight: 700, color: "#fff", marginBottom: 6 }}>
            {score >= 90 ? "Excellent security" : score >= 75 ? "Good security" : "Needs attention"}
          </div>
          <div style={{ fontSize: 13.5, color: "#9DB0C8", lineHeight: 1.55 }}>
            {!biometric ? "Enable biometric login below to reach a perfect score." : "2FA, biometric login, and alerts are all active."}
          </div>
        </div>
        {freezeMode && (
          <div style={{ background: COLORS.red, color: "#fff", padding: "8px 18px", borderRadius: 10, fontSize: 13, fontWeight: 700, flexShrink: 0 }}>
            Account frozen
          </div>
        )}
      </div>

      {/* interactive security settings */}
      <div style={{ background: "#fff", borderRadius: 18, border: `1px solid ${COLORS.border}`, boxShadow: SHADOW.card, marginBottom: 24, overflow: "hidden" }}>
        <div style={{ padding: "16px 20px", borderBottom: `1px solid ${COLORS.borderLight}` }}>
          <span style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: 15 }}>Security settings</span>
          <span style={{ display: "block", fontSize: 12, color: COLORS.mutedLight, marginTop: 2 }}>
            Preview only - these preferences aren't wired to the backend yet, so they won't persist.
          </span>
        </div>
        <SettingRow icon={Key} color={COLORS.green} title="Two-Factor Authentication" subtitle="SMS OTP sent to your BVN-linked number on every login.">
          <Toggle on={twoFA} onChange={setTwoFA} />
        </SettingRow>
        <SettingRow icon={Smartphone} color="#8B5CF6" title="Biometric / Face ID" subtitle="Use fingerprint or Face ID to log in on this device.">
          <Toggle on={biometric} onChange={setBiometric} />
        </SettingRow>
        <SettingRow icon={Bell} color="#0EA5E9" title="Login alerts" subtitle="Get notified every time someone signs into your account.">
          <Toggle on={loginAlerts} onChange={setLoginAlerts} />
        </SettingRow>
        <SettingRow icon={MonitorSmartphone} color="#F59E0B" title="Transaction alerts" subtitle="Push notification on every outgoing transfer.">
          <Toggle on={txnAlerts} onChange={setTxnAlerts} />
        </SettingRow>
        <SettingRow icon={Shield} color={COLORS.red} title="Freeze account" subtitle="Instantly block all transfers and logins until you unfreeze.">
          <Toggle on={freezeMode} onChange={setFreezeMode} />
        </SettingRow>
      </div>

      <ChangePasswordCard />
      <TransactionPINCard />
      <DeviceSessionsCard />

      {/* what happens if hacked */}
      <div>
        <div style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: 20, marginBottom: 6 }}>What happens if Kɔbo gets hacked?</div>
        <p style={{ fontSize: 13.5, color: COLORS.muted, marginBottom: 20, lineHeight: 1.65 }}>
          Every section below explains our response at the <strong style={{ color: COLORS.green }}>frontend level</strong> (what the app handles now) and the <strong style={{ color: "#0EA5E9" }}>backend / infrastructure</strong> level (what gets added before production launch).
        </p>
        {SECURITY_TOPICS.map(t => <TopicRow key={t.title} topic={t} />)}
      </div>
    </div>
  );
}

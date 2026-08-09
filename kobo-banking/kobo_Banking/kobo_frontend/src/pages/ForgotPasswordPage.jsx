import React, { useState } from "react";
import { motion } from "framer-motion";
import { Wallet, ArrowLeft, CheckCircle } from "lucide-react";
import { COLORS, FONT } from "../styles/theme";
import * as authApi from "../api/auth";

export function ForgotPasswordPage({ onBack }) {
  const [mode, setMode]     = useState("request"); // "request" | "confirm"
  const [email, setEmail]   = useState("");
  const [sent, setSent]     = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError]   = useState("");

  const [uid, setUid]           = useState("");
  const [token, setToken]       = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [confirmed, setConfirmed] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      await authApi.requestPasswordReset(email);
      setSent(true);
    } catch (err) {
      // The backend intentionally returns success even for unknown emails
      // (to avoid leaking which addresses are registered), so a visible
      // error here only ever means a real problem - network, rate limit, etc.
      setError(err.message || "Couldn't send the reset link. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleConfirm(e) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      await authApi.confirmPasswordReset(uid, token, newPassword, confirmPassword);
      setConfirmed(true);
    } catch (err) {
      setError(err.message || "Couldn't reset your password. Check the code and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={S.shell}>
      <motion.div
        style={S.card}
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0  }}
        transition={{ duration: 0.35 }}
      >
        <div style={S.brandRow}>
          <div style={S.logoBox}><Wallet size={20} color="#fff" /></div>
          <span style={S.brandName}>Kɔbo</span>
        </div>

        {mode === "request" && !sent && (
          <>
            <div style={S.headingBlock}>
              <h1 style={S.heading}>Reset password</h1>
              <p style={S.sub}>Enter your email and we'll send you a reset link.</p>
            </div>

            <form onSubmit={handleSubmit} style={S.form}>
              <div style={S.fieldGroup}>
                <label style={S.label}>Email address</label>
                <input
                  style={S.input}
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <motion.button
                type="submit"
                whileTap={{ scale: 0.98 }}
                whileHover={{ filter: "brightness(1.07)" }}
                style={S.submitButton}
                disabled={loading}
              >
                {loading ? "Sending…" : "Send reset link"}
              </motion.button>
            </form>

            {error && <div style={{ fontSize: 13, color: "#B91C1C", marginTop: 14 }}>{error}</div>}

            <button
              type="button"
              onClick={() => { setMode("confirm"); setError(""); }}
              style={{ ...S.backButton, marginTop: 16 }}
            >
              I already have a reset code
            </button>
          </>
        )}

        {mode === "request" && sent && (
          <motion.div
            style={S.successBlock}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3 }}
          >
            <CheckCircle size={48} color={COLORS.green} strokeWidth={1.5} />
            <h2 style={S.successHeading}>Check your inbox</h2>
            <p style={S.successSub}>
              We sent a reset link to <strong>{email}</strong>.
              It expires in 15 minutes.
            </p>
            <button
              type="button"
              onClick={() => setMode("confirm")}
              style={{ ...S.backButton, marginTop: 4 }}
            >
              I already have a reset code
            </button>
          </motion.div>
        )}

        {mode === "confirm" && !confirmed && (
          <>
            <div style={S.headingBlock}>
              <h1 style={S.heading}>Enter reset code</h1>
              <p style={S.sub}>Paste the code and ID from your reset link, then choose a new password.</p>
            </div>

            <form onSubmit={handleConfirm} style={S.form}>
              <div style={S.fieldGroup}>
                <label style={S.label}>Reset ID (uid)</label>
                <input style={S.input} value={uid} onChange={(e) => setUid(e.target.value)} required />
              </div>
              <div style={S.fieldGroup}>
                <label style={S.label}>Reset token</label>
                <input style={S.input} value={token} onChange={(e) => setToken(e.target.value)} required />
              </div>
              <div style={S.fieldGroup}>
                <label style={S.label}>New password</label>
                <input style={S.input} type="password" minLength={8} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required />
              </div>
              <div style={S.fieldGroup}>
                <label style={S.label}>Confirm new password</label>
                <input style={S.input} type="password" minLength={8} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required />
              </div>

              <motion.button
                type="submit"
                whileTap={{ scale: 0.98 }}
                whileHover={{ filter: "brightness(1.07)" }}
                style={S.submitButton}
                disabled={loading}
              >
                {loading ? "Resetting…" : "Reset password"}
              </motion.button>
            </form>

            {error && <div style={{ fontSize: 13, color: "#B91C1C", marginTop: 14 }}>{error}</div>}

            <button
              type="button"
              onClick={() => { setMode("request"); setError(""); }}
              style={{ ...S.backButton, marginTop: 16 }}
            >
              I need a new reset link instead
            </button>
          </>
        )}

        {mode === "confirm" && confirmed && (
          <motion.div
            style={S.successBlock}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3 }}
          >
            <CheckCircle size={48} color={COLORS.green} strokeWidth={1.5} />
            <h2 style={S.successHeading}>Password reset</h2>
            <p style={S.successSub}>Your password has been changed. You can now sign in with your new password.</p>
          </motion.div>
        )}

        <button style={S.backButton} onClick={onBack}>
          <ArrowLeft size={15} /> Back to sign in
        </button>
      </motion.div>
      <div style={S.brandMark}>Kɔbo · open banking</div>
    </div>
  );
}

const S = {
  shell: {
    height: "100vh", width: "100%",
    background: "#F8F6F1",
    display: "grid", placeItems: "center",
    fontFamily: FONT.body,
  },
  card: {
    background: "#fff", borderRadius: 28,
    padding: "48px 44px 40px",
    width: "100%", maxWidth: 420,
    boxShadow: "0 8px 48px rgba(10,22,40,0.1), 0 1px 3px rgba(10,22,40,0.06)",
  },
  brandRow:  { display: "flex", alignItems: "center", gap: 10, marginBottom: 36 },
  logoBox:   { width: 38, height: 38, borderRadius: 11, background: COLORS.green, display: "grid", placeItems: "center" },
  brandName: { fontFamily: FONT.display, fontWeight: 700, fontSize: 20, letterSpacing: "-0.025em", color: COLORS.ink },
  headingBlock: { marginBottom: 28 },
  heading:   { fontFamily: FONT.display, fontSize: 26, fontWeight: 700, letterSpacing: "-0.035em", margin: "0 0 6px", color: COLORS.ink },
  sub:       { fontSize: 14, color: COLORS.muted, margin: 0, lineHeight: 1.6 },
  form:      { display: "flex", flexDirection: "column", gap: 20 },
  fieldGroup: { display: "flex", flexDirection: "column", gap: 7 },
  label:     { fontSize: 13, fontWeight: 600, color: COLORS.ink },
  input: {
    width: "100%", padding: "11px 14px", borderRadius: 12,
    border: `1.5px solid ${COLORS.border}`, fontSize: 14,
    color: COLORS.ink, background: "#FAFAF8", outline: "none",
    fontFamily: FONT.body, boxSizing: "border-box",
  },
  submitButton: {
    width: "100%", padding: "13px", borderRadius: 13, border: "none",
    background: COLORS.ink, color: "#fff", fontSize: 15, fontWeight: 600,
    cursor: "pointer", fontFamily: FONT.body,
  },
  successBlock: {
    display: "flex", flexDirection: "column", alignItems: "center",
    textAlign: "center", gap: 14, padding: "8px 0 24px",
  },
  successHeading: { fontFamily: FONT.display, fontSize: 22, fontWeight: 700, margin: 0, color: COLORS.ink },
  successSub:     { fontSize: 14, color: COLORS.muted, margin: 0, lineHeight: 1.65 },
  backButton: {
    display: "flex", alignItems: "center", gap: 6,
    background: "none", border: "none", cursor: "pointer",
    color: COLORS.muted, fontSize: 13.5, fontWeight: 500,
    marginTop: 24, padding: 0, fontFamily: FONT.body,
  },
  brandMark: { position: "fixed", bottom: 24, fontSize: 12, color: "#94A3B8", letterSpacing: "0.06em" },
};

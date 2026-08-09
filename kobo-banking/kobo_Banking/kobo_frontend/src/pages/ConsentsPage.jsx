import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ShieldCheck, ShieldOff, Plus, X, Building2 } from "lucide-react";
import { S, COLORS, SHADOW } from "../styles/theme";
import { useAuth } from "../context/AuthContext";
import * as consentsApi from "../api/consents";
import { SectionHeader } from "../components/SectionHeader";
import { SkeletonRows } from "../components/Skeleton";

const SCOPE_LABELS = {
  ACCOUNT_INFO: "Account information",
  TRANSACTION_HISTORY: "Transaction history",
  BALANCE: "Balance",
};

export function ConsentsPage() {
  const { accounts } = useAuth();
  const [consents, setConsents] = useState(null);
  const [fintechs, setFintechs] = useState([]);
  const [showGrantModal, setShowGrantModal] = useState(false);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);

  async function load() {
    try {
      const [consentsData, fintechsData] = await Promise.all([
        consentsApi.listConsents(),
        consentsApi.listFintechs(),
      ]);
      setConsents(consentsData.results || []);
      setFintechs(fintechsData.results || []);
    } catch (err) {
      setError(err.message || "Couldn't load consents.");
      setConsents([]);
    }
  }

  useEffect(() => { load(); }, []);

  async function handleRevoke(id) {
    setBusyId(id);
    try {
      await consentsApi.revokeConsent(id);
      await load();
    } catch (err) {
      setError(err.message || "Couldn't revoke consent.");
    } finally {
      setBusyId(null);
    }
  }

  const activeConsents = (consents || []).filter(c => c.status === "ACTIVE");
  const otherConsents = (consents || []).filter(c => c.status !== "ACTIVE");

  return (
    <div style={{ display: "grid", gap: 32 }}>
      <div style={S.pageHeader}>
        <h1 style={S.pageHeading}>Consents</h1>
        <p style={S.pageSubheading}>Control which third-party apps can access your Kɔbo accounts</p>
      </div>

      {error && (
        <div style={{ background: "#FEF2F2", border: "1px solid #FECACA", borderRadius: 12, padding: "10px 14px", fontSize: 13, color: "#B91C1C" }}>
          {error}
        </div>
      )}

      <section>
        <SectionHeader
          title="Active access"
          subtitle={`${activeConsents.length} app${activeConsents.length !== 1 ? "s" : ""} currently connected`}
          actionLabel="Grant new access"
          onAction={() => setShowGrantModal(true)}
        />

        {consents === null ? (
          <div style={{ background: "#fff", borderRadius: 16, border: `1px solid ${COLORS.border}`, overflow: "hidden" }}>
            <SkeletonRows count={2} />
          </div>
        ) : activeConsents.length === 0 ? (
          <EmptyCard text="No third-party apps have access to your accounts yet." />
        ) : (
          <div style={{ display: "grid", gap: 12 }}>
            {activeConsents.map(consent => (
              <ConsentCard key={consent.id} consent={consent} busy={busyId === consent.id} onRevoke={() => handleRevoke(consent.id)} />
            ))}
          </div>
        )}
      </section>

      {otherConsents.length > 0 && (
        <section>
          <SectionHeader title="Past access" subtitle="Revoked or expired consents" />
          <div style={{ display: "grid", gap: 12 }}>
            {otherConsents.map(consent => (
              <ConsentCard key={consent.id} consent={consent} revoked />
            ))}
          </div>
        </section>
      )}

      <AnimatePresence>
        {showGrantModal && (
          <GrantConsentModal
            fintechs={fintechs}
            accounts={accounts}
            onClose={() => setShowGrantModal(false)}
            onGranted={() => { setShowGrantModal(false); load(); }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function ConsentCard({ consent, revoked, busy, onRevoke }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      style={{ ...S.bankCard, opacity: revoked ? 0.6 : 1 }}
    >
      <div style={S.bankCardHeader}>
        <span style={{ width: 36, height: 36, borderRadius: 10, background: "#EEF2FF", display: "grid", placeItems: "center" }}>
          <Building2 size={18} color="#4F46E5" />
        </span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={S.bankName}>{consent.fintech_name}</div>
          <div style={S.bankAccountMeta}>{consent.purpose}</div>
        </div>
        {!revoked && (
          <button
            onClick={onRevoke}
            disabled={busy}
            style={{ display: "flex", alignItems: "center", gap: 6, background: "#FEF2F2", color: "#B91C1C", border: "none", borderRadius: 10, padding: "8px 12px", fontSize: 12.5, fontWeight: 600, cursor: busy ? "wait" : "pointer" }}
          >
            <ShieldOff size={13} /> {busy ? "Revoking…" : "Revoke"}
          </button>
        )}
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 8 }}>
        {(consent.scopes || []).map(scope => (
          <span key={scope} style={{ fontSize: 11.5, fontWeight: 600, color: COLORS.muted, background: "#F3F3F0", padding: "4px 10px", borderRadius: 999 }}>
            {SCOPE_LABELS[scope] || scope}
          </span>
        ))}
      </div>

      <div style={S.consentInfoRow}>
        <ShieldCheck size={13} color={revoked ? COLORS.mutedLight : COLORS.green} />
        {revoked ? `${consent.status.charAt(0) + consent.status.slice(1).toLowerCase()}` : `Expires ${new Date(consent.expires_at).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" })}`}
      </div>
    </motion.div>
  );
}

function GrantConsentModal({ fintechs, accounts, onClose, onGranted }) {
  const [fintechId, setFintechId] = useState(fintechs[0]?.id || "");
  const [accountNumbers, setAccountNumbers] = useState([]);
  const [scopes, setScopes] = useState(["ACCOUNT_INFO"]);
  const [purpose, setPurpose] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function toggleAccount(num) {
    setAccountNumbers(prev => prev.includes(num) ? prev.filter(n => n !== num) : [...prev, num]);
  }
  function toggleScope(s) {
    setScopes(prev => prev.includes(s) ? prev.filter(x => x !== s) : [...prev, s]);
  }

  async function submit(e) {
    e.preventDefault();
    setError("");
    if (!fintechId || !accountNumbers.length || !scopes.length || !purpose.trim()) {
      setError("Please fill in every field.");
      return;
    }
    setLoading(true);
    try {
      await consentsApi.grantConsent({ fintech_id: fintechId, account_numbers: accountNumbers, scopes, purpose });
      onGranted();
    } catch (err) {
      setError(err.message || "Couldn't grant access.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      onClick={onClose}
      style={{ position: "fixed", inset: 0, background: "rgba(10,22,40,0.5)", zIndex: 100, display: "grid", placeItems: "center", padding: 20 }}
    >
      <motion.form
        onSubmit={submit}
        initial={{ opacity: 0, y: 20, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12 }}
        onClick={e => e.stopPropagation()}
        style={{ background: "#fff", borderRadius: 20, padding: 28, width: "100%", maxWidth: 440, display: "grid", gap: 16, boxShadow: SHADOW.cardHover }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>Grant new access</h3>
          <button type="button" onClick={onClose} style={{ background: "#F3F3F0", border: "none", borderRadius: 8, width: 30, height: 30, cursor: "pointer" }}><X size={15} /></button>
        </div>

        {fintechs.length === 0 ? (
          <div style={{ fontSize: 13.5, color: COLORS.muted }}>No fintech apps are available right now.</div>
        ) : (
          <>
            <Field label="App">
              <select value={fintechId} onChange={e => setFintechId(e.target.value)} style={inputStyle}>
                {fintechs.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
              </select>
            </Field>

            <Field label="Accounts to share">
              <div style={{ display: "grid", gap: 8 }}>
                {accounts.map(a => (
                  <label key={a.id} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13.5 }}>
                    <input type="checkbox" checked={accountNumbers.includes(a.account_number)} onChange={() => toggleAccount(a.account_number)} />
                    {a.account_type} · {a.account_number}
                  </label>
                ))}
              </div>
            </Field>

            <Field label="Permissions">
              <div style={{ display: "grid", gap: 8 }}>
                {Object.entries(SCOPE_LABELS).map(([key, label]) => (
                  <label key={key} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13.5 }}>
                    <input type="checkbox" checked={scopes.includes(key)} onChange={() => toggleScope(key)} />
                    {label}
                  </label>
                ))}
              </div>
            </Field>

            <Field label="Purpose">
              <input value={purpose} onChange={e => setPurpose(e.target.value)} placeholder="e.g. Budgeting app access" style={inputStyle} />
            </Field>
          </>
        )}

        {error && <div style={{ fontSize: 13, color: "#B91C1C" }}>{error}</div>}

        <button type="submit" disabled={loading || !fintechs.length} style={{ padding: "12px", borderRadius: 12, border: "none", background: COLORS.ink, color: "#fff", fontWeight: 600, cursor: "pointer" }}>
          {loading ? "Granting…" : "Grant access"}
        </button>
      </motion.form>
    </motion.div>
  );
}

const inputStyle = {
  width: "100%", padding: "10px 13px", borderRadius: 10,
  border: `1.5px solid ${COLORS.border}`, fontSize: 13.5,
  color: COLORS.ink, background: "#FAFAF8", outline: "none",
  boxSizing: "border-box",
};

function Field({ label, children }) {
  return (
    <div style={{ display: "grid", gap: 6 }}>
      <label style={{ fontSize: 12.5, fontWeight: 600, color: COLORS.ink }}>{label}</label>
      {children}
    </div>
  );
}

function EmptyCard({ text }) {
  return (
    <div style={{ padding: "32px 16px", textAlign: "center", color: COLORS.muted, fontSize: 13.5, background: "#fff", borderRadius: 16, border: `1px solid ${COLORS.border}` }}>
      <Plus size={20} color={COLORS.mutedLight} style={{ marginBottom: 8 }} />
      <div>{text}</div>
    </div>
  );
}

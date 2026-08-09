import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Shield, CheckCircle, ChevronRight, AlertCircle, Wallet, Loader2 } from "lucide-react";
import { COLORS, FONT } from "../styles/theme";
import { useAuth } from "../context/AuthContext";

// Two-step identity flow: Enter BVN & NIN → Consent → Confirmed.
// BVN/NIN are format-validated client-side (11 digits each) before
// the registration call is made. The mock_verification service on the
// backend does simulated identity bureau lookup — no Mono required.
const STEP_LABELS = ["Enter BVN & NIN", "Consent"];

export function BvnVerificationPage({ onVerified, onSubmitRegistration }) {
  const { accounts } = useAuth();

  // Restore BVN/NIN if the user previously typed them (e.g. after a
  // hot-module reload or accidental back-navigation).
  const [step, setStep]     = useState("bvn");
  const [bvn, setBvn]       = useState(() => sessionStorage.getItem("kobo_bvn_draft") || "");
  const [nin, setNin]       = useState(() => sessionStorage.getItem("kobo_nin_draft") || "");
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError]   = useState("");

  // Keep drafts in sessionStorage so a page refresh doesn't wipe the fields.
  useEffect(() => { sessionStorage.setItem("kobo_bvn_draft", bvn); }, [bvn]);
  useEffect(() => { sessionStorage.setItem("kobo_nin_draft", nin); }, [nin]);

  function handleBvnSubmit(e) {
    e.preventDefault();
    setError("");
    if (bvn.length !== 11) {
      setError("Your BVN must be exactly 11 digits. Dial *565*0# on your registered number to retrieve it.");
      return;
    }
    if (nin.length !== 11) {
      setError("Your NIN must be exactly 11 digits. Dial *346# to retrieve it.");
      return;
    }
    setStep("consent");
  }

  async function handleConsentSubmit() {
    setLoading(true);
    setError("");
    try {
      await onSubmitRegistration({ bvn, nin });
      // Clean up drafts on success.
      sessionStorage.removeItem("kobo_bvn_draft");
      sessionStorage.removeItem("kobo_nin_draft");
      setStep("confirmed");
    } catch (err) {
      setError(
        err.message ||
        "We couldn't create your account. Please check your details and try again."
      );
    } finally {
      setLoading(false);
    }
  }

  const stepIndex = { bvn: 0, consent: 1, confirmed: 2 }[step];

  return (
    <div style={styles.shell}>
      <motion.div
        style={styles.card}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        {/* Brand */}
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 26 }}>
          <div style={{ width: 38, height: 38, borderRadius: 11, background: COLORS.green, display: "grid", placeItems: "center" }}>
            <Wallet size={19} color="#fff" />
          </div>
          <span style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: 20, letterSpacing: "-0.025em" }}>Kɔbo</span>
        </div>

        {/* Step progress — hidden on the confirmed screen */}
        {step !== "confirmed" && (
          <div style={{ display: "flex", alignItems: "center", marginBottom: 30 }}>
            {STEP_LABELS.map((label, i) => (
              <React.Fragment key={label}>
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 5 }}>
                  <div style={{
                    width: 11, height: 11, borderRadius: "50%",
                    background: i < stepIndex ? COLORS.green : i === stepIndex ? COLORS.ink : COLORS.border,
                    border: i === stepIndex ? `2px solid ${COLORS.green}` : "none",
                    transition: "background 0.25s",
                  }} />
                  <span style={{ fontSize: 10.5, fontWeight: 600, color: i <= stepIndex ? COLORS.ink : COLORS.mutedLight, whiteSpace: "nowrap" }}>
                    {label}
                  </span>
                </div>
                {i < STEP_LABELS.length - 1 && (
                  <div style={{ flex: 1, height: 2, margin: "0 5px 18px", background: i < stepIndex ? COLORS.green : COLORS.border, transition: "background 0.25s" }} />
                )}
              </React.Fragment>
            ))}
          </div>
        )}

        <AnimatePresence mode="wait">

          {/* ── Step 1: Enter BVN & NIN ── */}
          {step === "bvn" && (
            <motion.div key="bvn" {...slideIn}>
              <div style={styles.iconBox}>
                <Shield size={26} color={COLORS.green} strokeWidth={1.8} />
              </div>
              <h2 style={styles.heading}>Verify your identity</h2>
              <p style={styles.sub}>
                Your BVN and NIN let us confirm who you are and keep your account
                secure. We do <strong>not</strong> gain access to your funds.
              </p>

              <form onSubmit={handleBvnSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <div>
                  <label style={styles.label}>BVN (Bank Verification Number)</label>
                  <input
                    style={styles.input}
                    placeholder="Enter your 11-digit BVN"
                    value={bvn}
                    onChange={e => {
                      if (/^\d*$/.test(e.target.value) && e.target.value.length <= 11) {
                        setBvn(e.target.value);
                      }
                    }}
                    inputMode="numeric"
                    autoComplete="off"
                  />
                  <p style={styles.hint}>Dial <strong>*565*0#</strong> on your registered number to get your BVN.</p>
                </div>

                <div>
                  <label style={styles.label}>NIN (National Identification Number)</label>
                  <input
                    style={styles.input}
                    placeholder="Enter your 11-digit NIN"
                    value={nin}
                    onChange={e => {
                      if (/^\d*$/.test(e.target.value) && e.target.value.length <= 11) {
                        setNin(e.target.value);
                      }
                    }}
                    inputMode="numeric"
                    autoComplete="off"
                  />
                  <p style={styles.hint}>Dial <strong>*346#</strong> to retrieve your NIN.</p>
                </div>

                {error && <ErrorBox msg={error} />}

                <PrimaryBtn type="submit" loading={false}>
                  Continue
                </PrimaryBtn>
              </form>
            </motion.div>
          )}

          {/* ── Step 2: Consent ── */}
          {step === "consent" && (
            <motion.div key="consent" {...slideIn}>
              <div style={{ ...styles.iconBox, background: "#EFF6FF", border: "1.5px solid #BFDBFE" }}>
                <Shield size={26} color={COLORS.blue} strokeWidth={1.8} />
              </div>
              <h2 style={styles.heading}>One last step</h2>
              <p style={styles.sub}>
                Please review the details below and give your consent before we
                create your account.
              </p>

              <div style={{ display: "grid", gap: 9, marginBottom: 20 }}>
                {[
                  `BVN ending ···${bvn.slice(-4)}`,
                  `NIN ending ···${nin.slice(-4)}`,
                ].map(item => (
                  <div key={item} style={{ display: "flex", alignItems: "center", gap: 9 }}>
                    <CheckCircle size={15} color={COLORS.green} />
                    <span style={{ fontSize: 13.5 }}>{item}</span>
                  </div>
                ))}
              </div>

              <label style={{ display: "flex", alignItems: "flex-start", gap: 10, marginBottom: 20, cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={agreed}
                  onChange={e => setAgreed(e.target.checked)}
                  style={{ accentColor: COLORS.green, width: 16, height: 16, flexShrink: 0, marginTop: 2 }}
                />
                <span style={{ fontSize: 13, lineHeight: 1.6, color: COLORS.ink }}>
                  I consent to Kɔbo verifying my BVN and NIN for identity
                  purposes only. No funds will be accessed without my
                  transaction PIN.
                </span>
              </label>

              {error && <ErrorBox msg={error} />}

              <div style={{ display: "flex", gap: 10 }}>
                <button
                  type="button"
                  onClick={() => { setStep("bvn"); setError(""); }}
                  disabled={loading}
                  style={{
                    flex: 1, padding: "13px", borderRadius: 13,
                    border: `1.5px solid ${COLORS.border}`,
                    background: "transparent", fontSize: 14, fontWeight: 600,
                    cursor: "pointer", fontFamily: FONT.body, color: COLORS.ink,
                  }}
                >
                  Back
                </button>
                <PrimaryBtn
                  onClick={handleConsentSubmit}
                  loading={loading}
                  disabled={!agreed}
                  style={{ flex: 2 }}
                >
                  {loading ? "Creating account…" : "Authorise & create account"}
                </PrimaryBtn>
              </div>
            </motion.div>
          )}

          {/* ── Step 3: Confirmed ── */}
          {step === "confirmed" && (
            <motion.div key="confirmed" {...slideIn} style={{ textAlign: "center" }}>
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 260, damping: 18, delay: 0.1 }}
                style={{ display: "flex", justifyContent: "center", marginBottom: 16 }}
              >
                <CheckCircle size={56} color={COLORS.green} strokeWidth={1.4} />
              </motion.div>

              <h2 style={{ ...styles.heading, textAlign: "center" }}>Identity verified!</h2>
              <p style={{ ...styles.sub, textAlign: "center", marginBottom: 20 }}>
                Your Kɔbo account is ready. Your BVN and NIN have been
                verified and your first account number has been generated.
              </p>

              {/* Account card */}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                style={{
                  background: `linear-gradient(135deg, ${COLORS.ink} 0%, #1a3a5c 100%)`,
                  borderRadius: 20, padding: "28px 28px 24px",
                  color: "#fff", textAlign: "left", marginBottom: 28,
                  boxShadow: `0 16px 40px -12px rgba(10,22,40,0.5)`,
                  position: "relative", overflow: "hidden",
                }}
              >
                <div style={{ position: "absolute", top: -40, right: -40, width: 160, height: 160, borderRadius: "50%", background: "rgba(22,163,74,0.15)" }} />
                <div style={{ position: "absolute", bottom: -20, left: 20, width: 100, height: 100, borderRadius: "50%", background: "rgba(14,165,233,0.1)" }} />

                <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.12em", opacity: 0.6, textTransform: "uppercase", marginBottom: 4 }}>
                  {accounts[0]?.account_type || "Savings"} Account
                </div>
                <div style={{ fontSize: 26, fontWeight: 800, letterSpacing: "0.06em", marginBottom: 8, fontFamily: FONT.display }}>
                  {accounts[0]?.account_number || "—"}
                </div>
                <div style={{ fontSize: 12, opacity: 0.65 }}>{accounts[0]?.account_name || ""}</div>
                <div style={{ marginTop: 24, display: "flex", alignItems: "center", gap: 6 }}>
                  <CheckCircle size={14} color={COLORS.green} />
                  <span style={{ fontSize: 12, opacity: 0.9, color: "#86EFAC" }}>BVN &amp; NIN verified</span>
                </div>
              </motion.div>

              <PrimaryBtn onClick={onVerified}>
                Continue to dashboard
              </PrimaryBtn>
            </motion.div>
          )}

        </AnimatePresence>
      </motion.div>

      <p style={{ marginTop: 20, fontSize: 12, color: "#94A3B8", letterSpacing: "0.04em", textAlign: "center" }}>
        256-bit encrypted · Protected by your transaction PIN
      </p>
    </div>
  );
}

// ── Reusable sub-components ──────────────────────────────────────────────────

function ErrorBox({ msg }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      style={{
        display: "flex", alignItems: "flex-start", gap: 9,
        background: "#FFF1F2", color: COLORS.red,
        fontSize: 13, padding: "11px 14px", borderRadius: 10,
        border: `1px solid #FECDD3`, lineHeight: 1.5,
      }}
    >
      <AlertCircle size={15} style={{ flexShrink: 0, marginTop: 1 }} />
      <span>{msg}</span>
    </motion.div>
  );
}

function PrimaryBtn({ children, onClick, type = "button", loading, disabled, style: extraStyle }) {
  const isDisabled = loading || disabled;
  return (
    <motion.button
      type={type}
      whileTap={!isDisabled ? { scale: 0.98 } : {}}
      onClick={onClick}
      disabled={isDisabled}
      style={{
        width: "100%", padding: "13px", borderRadius: 13, border: "none",
        background: isDisabled ? COLORS.border : COLORS.ink,
        color: isDisabled ? COLORS.muted : "#fff",
        fontSize: 15, fontWeight: 600,
        cursor: isDisabled ? "not-allowed" : "pointer",
        fontFamily: FONT.body,
        display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
        transition: "background 0.2s",
        ...extraStyle,
      }}
    >
      {loading
        ? <Loader2 size={16} style={{ animation: "spin 0.9s linear infinite" }} />
        : null}
      {children}
      {!loading && !isDisabled && <ChevronRight size={16} />}
    </motion.button>
  );
}

const slideIn = {
  initial:    { opacity: 0, x: 22 },
  animate:    { opacity: 1, x: 0  },
  exit:       { opacity: 0, x: -22 },
  transition: { duration: 0.2 },
};

const styles = {
  shell: {
    minHeight: "100vh", width: "100%", background: "#F8F6F1",
    display: "grid", placeItems: "center",
    fontFamily: FONT.body, padding: "32px 16px", boxSizing: "border-box",
  },
  card: {
    background: "#fff", borderRadius: 28,
    padding: "44px 42px 40px",
    width: "100%", maxWidth: 450,
    boxShadow: "0 8px 48px rgba(10,22,40,0.1), 0 1px 3px rgba(10,22,40,0.06)",
  },
  iconBox: {
    width: 58, height: 58, borderRadius: 17,
    background: "#ECFDF5", border: "1.5px solid #BBEFCF",
    display: "grid", placeItems: "center", marginBottom: 18,
  },
  heading: {
    fontFamily: FONT.display, fontSize: 23, fontWeight: 700,
    letterSpacing: "-0.03em", margin: "0 0 10px", color: COLORS.ink,
  },
  sub: { fontSize: 13.5, color: COLORS.muted, margin: "0 0 22px", lineHeight: 1.65 },
  label: { display: "block", fontSize: 13, fontWeight: 600, color: COLORS.ink, marginBottom: 7 },
  input: {
    width: "100%", padding: "11px 14px", borderRadius: 12,
    border: `1.5px solid ${COLORS.border}`, fontSize: 14,
    color: COLORS.ink, background: "#FAFAF8", outline: "none",
    fontFamily: FONT.body, boxSizing: "border-box",
    transition: "border-color 0.15s",
  },
  hint: { fontSize: 12, color: COLORS.mutedLight, marginTop: 6 },
};

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Eye, EyeOff, Wallet, Building2, User, ChevronRight } from "lucide-react";
import { COLORS, FONT } from "../styles/theme";

export function AuthPage({ onLogin, onSignup, onForgot, initialTab = "login" }) {
  const [tab, setTab] = useState(initialTab);
  const [policyView, setPolicyView] = useState(null); // null | "tos" | "privacy"

  return (
    <div style={S.shell}>
      <motion.div
        style={S.card}
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
      >
        <div style={S.brandRow}>
          <div style={S.logoBox}><Wallet size={20} color="#fff" /></div>
          <span style={S.brandName}>Kɔbo</span>
        </div>

        <div style={S.tabRow}>
          {["login", "signup"].map(t => (
            <button key={t} onClick={() => setTab(t)} style={{ ...S.tabBtn, ...(tab === t ? S.tabActive : {}) }}>
              {t === "login" ? "Sign in" : "Create account"}
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          {tab === "login"
            ? <LoginForm key="login" onLogin={onLogin} onForgot={onForgot} />
            : <SignupForm key="signup" onSignup={onSignup} onShowPolicy={setPolicyView} />
          }
        </AnimatePresence>
      </motion.div>

      <AnimatePresence>
        {policyView && (
          <PolicyModal type={policyView} onClose={() => setPolicyView(null)} />
        )}
      </AnimatePresence>
    </div>
  );
}

function PolicyModal({ type, onClose }) {
  const isTos = type === "tos";
  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      onClick={onClose}
      style={{ position: "fixed", inset: 0, background: "rgba(10,22,40,0.6)", backdropFilter: "blur(4px)", zIndex: 100, display: "grid", placeItems: "center", padding: "20px" }}
    >
      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 16, scale: 0.97 }}
        onClick={e => e.stopPropagation()}
        style={{ background: "#fff", borderRadius: 22, width: "100%", maxWidth: 560, maxHeight: "80vh", display: "flex", flexDirection: "column", overflow: "hidden", boxShadow: "0 24px 64px rgba(10,22,40,0.22)" }}
      >
        <div style={{ padding: "22px 28px 16px", borderBottom: `1px solid ${COLORS.border}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: 18 }}>{isTos ? "Terms of Service" : "Privacy Policy"}</div>
            <div style={{ fontSize: 12, color: COLORS.muted, marginTop: 2 }}>Kɔbo · Demonstration product</div>
          </div>
          <button onClick={onClose} style={{ background: "#F3F3F0", border: "none", borderRadius: 10, width: 34, height: 34, cursor: "pointer", fontSize: 18, color: COLORS.muted, display: "grid", placeItems: "center" }}>×</button>
        </div>
        <div style={{ overflowY: "auto", padding: "20px 28px 28px", fontSize: 13.5, color: COLORS.ink, lineHeight: 1.75 }}>
          {isTos ? <TosContent /> : <PrivacyContent />}
        </div>
      </motion.div>
    </motion.div>
  );
}

function TosContent() {
  const section = (title, body) => (
    <div style={{ marginBottom: 20 }}>
      <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 6, color: COLORS.ink }}>{title}</div>
      <div style={{ color: COLORS.muted }}>{body}</div>
    </div>
  );
  return (
    <>
      <div style={{ background: "#FFFBEB", border: "1px solid #FDE68A", borderRadius: 12, padding: "12px 14px", fontSize: 12.5, color: "#92400E", lineHeight: 1.6, marginBottom: 20 }}>
        Kɔbo is currently a demonstration product under active development and is not a licensed deposit-taking institution. This document describes how the product actually works today, for evaluation purposes.
      </div>
      {section("1. What Kɔbo Is", "Kɔbo is a digital banking demo: it maintains its own internal ledger, and money you deposit, transfer, or borrow moves between Kɔbo accounts on that ledger. It is not currently connected to external Nigerian bank rails (like NIP) or a licensed core banking processor.")}
      {section("2. Eligibility", "You must be at least 18 years old to create an account.")}
      {section("3. Identity Information", "During sign-up you provide your BVN and NIN. Kɔbo validates that these are correctly formatted and stores them against your profile; live verification against an external identity bureau is not yet integrated. Do not treat verification badges shown in the app as confirmation from a third-party identity provider.")}
      {section("4. Account Security", "Your account is protected by your login password and, once set, a separate transaction PIN required to authorize transfers and loan repayments. You are responsible for keeping both confidential.")}
      {section("5. Money Movement", "Transfers, deposits, withdrawals, and loan repayments are recorded transactions on Kɔbo's internal ledger between Kɔbo accounts. Every transaction is logged and viewable in your transaction history.")}
      {section("6. Loans", "Loan eligibility, interest, and repayment schedules shown in the app are calculated from real account data and product terms, and are not offers of credit from a licensed lender.")}
      {section("7. Limitation of Liability", "This is a demonstration product. It is provided as-is, without warranty, and should not be used to hold or manage real funds you cannot afford to lose access to.")}
      {section("8. Changes", "These terms may change as the product develops. Continued use after a change constitutes acceptance of the update.")}
    </>
  );
}

function PrivacyContent() {
  const section = (title, body) => (
    <div style={{ marginBottom: 20 }}>
      <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 6, color: COLORS.ink }}>{title}</div>
      <div style={{ color: COLORS.muted }}>{body}</div>
    </div>
  );
  return (
    <>
      <div style={{ background: "#FFFBEB", border: "1px solid #FDE68A", borderRadius: 12, padding: "12px 14px", fontSize: 12.5, color: "#92400E", lineHeight: 1.6, marginBottom: 20 }}>
        Kɔbo is a demonstration product. This policy describes what data is actually collected and how it is actually used today.
      </div>
      {section("1. Data We Collect", "Identity data you provide at sign-up (name, email, phone, date of birth, address, BVN, NIN); account and transaction data generated by using the app; and basic device/session data (IP address, user agent, login timestamps) used for account security.")}
      {section("2. How We Use Your Data", "To create and operate your account, calculate loan eligibility and insights from your real transaction history, secure your account (device sessions, audit logs, transaction PIN), and send in-app notifications. We do not sell your data.")}
      {section("3. Data Sharing", "As this is a demonstration product, your data is not currently shared with external identity or credit bureaus - see the Terms of Service for what identity verification actually consists of today.")}
      {section("4. Data Storage", "Passwords and transaction PINs are stored as one-way hashes, never in plain text. Sensitive fields are handled according to standard secure-coding practice for this environment; this is not a substitute for a formal third-party security audit.")}
      {section("5. Your Data, Your Control", "You can review your profile, security devices, and full transaction and audit history from within the app at any time.")}
      {section("6. Changes", "We'll update this policy as the product evolves and note material changes here.")}
    </>
  );
}

function LoginForm({ onLogin, onForgot }) {
  const [step, setStep] = useState("type"); // "type" | "credentials"
  const [accountType, setAccountType] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function submit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await onLogin(email, password, accountType);
    } catch (err) {
      setError(err.message || "Couldn't sign in. Check your details and try again.");
    } finally {
      setLoading(false);
    }
  }

  if (step === "type") {
    return (
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} transition={{ duration: 0.22 }}>
        <p style={S.sub}>Welcome back. Which account are you signing into?</p>
        <div style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 24 }}>
          {[
            { id: "personal", Icon: User,      title: "Personal",  desc: "Your individual banking dashboard" },
            { id: "business", Icon: Building2, title: "Business",  desc: "Your business and payroll dashboard" },
          ].map(({ id, Icon, title, desc }) => (
            <div
              key={id}
              onClick={() => setAccountType(id)}
              style={{
                display: "flex", alignItems: "center", gap: 14, padding: "16px 18px", borderRadius: 14, cursor: "pointer",
                border: `2px solid ${accountType === id ? COLORS.green : COLORS.border}`,
                background: accountType === id ? COLORS.greenPale : "#fff",
                transition: "all 0.15s",
              }}
            >
              <div style={{ width: 40, height: 40, borderRadius: 12, background: accountType === id ? COLORS.green : "#F3F3F0", display: "grid", placeItems: "center", flexShrink: 0, transition: "background 0.15s" }}>
                <Icon size={18} color={accountType === id ? "#fff" : COLORS.muted} />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: 14 }}>{title}</div>
                <div style={{ fontSize: 12.5, color: COLORS.muted, marginTop: 2 }}>{desc}</div>
              </div>
              {accountType === id && <ChevronRight size={16} color={COLORS.green} />}
            </div>
          ))}
        </div>
        <motion.button
          whileTap={{ scale: 0.98 }}
          disabled={!accountType}
          onClick={() => accountType && setStep("credentials")}
          style={{ ...S.submitBtn, background: accountType ? COLORS.ink : COLORS.border, color: accountType ? "#fff" : COLORS.muted, cursor: accountType ? "pointer" : "not-allowed" }}
        >
          Continue
        </motion.button>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      transition={{ duration: 0.22 }}
    >
      <p style={S.sub}>Welcome back. Pick up right where you left off.</p>

      {error && (
        <div style={{ background: "#FEF2F2", border: "1px solid #FECACA", borderRadius: 12, padding: "10px 14px", fontSize: 13, color: "#B91C1C", marginBottom: 16 }}>
          {error}
        </div>
      )}

      <form onSubmit={submit} style={S.form}>
        <div style={S.fieldGroup}>
          <label style={S.label}>Email</label>
          <input style={S.input} type="email" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} required />
        </div>

        <div style={S.fieldGroup}>
          <label style={S.label}>Password</label>
          <div style={{ position: "relative" }}>
            <input
              style={{ ...S.input, paddingRight: 44 }}
              type={showPass ? "text" : "password"}
              placeholder="Your password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
            />
            <button type="button" onClick={() => setShowPass(v => !v)} style={S.eyeBtn}>
              {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        <div style={{ textAlign: "right", marginTop: -6 }}>
          <span onClick={onForgot} style={S.link}>Forgot password?</span>
        </div>

        <div style={{ display: "flex", gap: 10 }}>
          <button type="button" onClick={() => setStep("type")} style={{ flex: 1, padding: "12px", borderRadius: 12, border: `1.5px solid ${COLORS.border}`, background: "transparent", fontSize: 14, fontWeight: 600, cursor: "pointer", fontFamily: FONT.body }}>Back</button>
          <motion.button type="submit" whileTap={{ scale: 0.98 }} disabled={loading} style={{ ...S.submitBtn, flex: 2 }}>
            {loading ? "Signing in…" : "Sign in"}
          </motion.button>
        </div>
      </form>
    </motion.div>
  );
}

function SignupForm({ onSignup, onShowPolicy }) {
  const [step, setStep] = useState("type"); // "type" | "details" | "business"
  const [accountType, setAccountType] = useState("");
  const [form, setForm] = useState({ firstName: "", lastName: "", phone: "", email: "", password: "", dateOfBirth: "", address: "" });
  const [biz, setBiz] = useState({ name: "", rc: "", type: "" });
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const set    = key => e => setForm(f => ({ ...f, [key]: e.target.value }));
  const setBizF = key => e => setBiz(b => ({ ...b, [key]: e.target.value }));

  function submitDetails(e) {
    e.preventDefault();
    setError("");
    if (accountType === "business") { setStep("business"); return; }
    // Personal accounts still need BVN/NIN, collected on the next screen -
    // hand off there rather than registering yet.
    onSignup(accountType, { ...form, business: null });
  }

  function submitBusiness(e) {
    e.preventDefault();
    setError("");
    onSignup(accountType, { ...form, business: { ...biz } });
  }

  // step 1 — account type selection
  if (step === "type") {
    return (
      <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.22 }}>
        <p style={S.sub}>Who is this account for?</p>
        <div style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 24 }}>
          {[
            { id: "personal", Icon: User,      title: "Personal",        desc: "For individuals managing their own finances"    },
            { id: "business", Icon: Building2, title: "Business",        desc: "For companies, freelancers, and organisations"  },
          ].map(({ id, Icon, title, desc }) => (
            <div
              key={id}
              onClick={() => setAccountType(id)}
              style={{
                display: "flex", alignItems: "center", gap: 14, padding: "16px 18px", borderRadius: 14, cursor: "pointer",
                border: `2px solid ${accountType === id ? COLORS.green : COLORS.border}`,
                background: accountType === id ? COLORS.greenPale : "#fff",
                transition: "all 0.15s",
              }}
            >
              <div style={{ width: 40, height: 40, borderRadius: 12, background: accountType === id ? COLORS.green : COLORS.canvasDark, display: "grid", placeItems: "center", flexShrink: 0, transition: "background 0.15s" }}>
                <Icon size={18} color={accountType === id ? "#fff" : COLORS.muted} />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: 14 }}>{title}</div>
                <div style={{ fontSize: 12.5, color: COLORS.muted, marginTop: 2 }}>{desc}</div>
              </div>
              {accountType === id && <ChevronRight size={16} color={COLORS.green} />}
            </div>
          ))}
        </div>
        <motion.button
          whileTap={{ scale: 0.98 }}
          disabled={!accountType}
          onClick={() => accountType && setStep("details")}
          style={{ ...S.submitBtn, background: accountType ? COLORS.ink : COLORS.border, color: accountType ? "#fff" : COLORS.muted, cursor: accountType ? "pointer" : "not-allowed" }}
        >
          Continue
        </motion.button>
      </motion.div>
    );
  }

  // step 2 — personal details
  if (step === "details") {
    return (
      <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.22 }}>
        <p style={S.sub}>Create your {accountType} account.</p>
        <form onSubmit={submitDetails} style={S.form}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
            <div style={S.fieldGroup}>
              <label style={S.label}>First name</label>
              <input style={S.input} placeholder="Tunde" value={form.firstName} onChange={set("firstName")} required />
            </div>
            <div style={S.fieldGroup}>
              <label style={S.label}>Last name</label>
              <input style={S.input} placeholder="Adeyemi" value={form.lastName} onChange={set("lastName")} required />
            </div>
          </div>
          <div style={S.fieldGroup}>
            <label style={S.label}>Phone number</label>
            <div style={{ position: "relative" }}>
              <span style={{ position: "absolute", left: 13, top: "50%", transform: "translateY(-50%)", fontSize: 13.5, fontWeight: 600, color: COLORS.muted }}>+234</span>
              <input style={{ ...S.input, paddingLeft: 52 }} placeholder="8012345678" value={form.phone} onChange={set("phone")} inputMode="tel" required />
            </div>
          </div>
          <div style={S.fieldGroup}>
            <label style={S.label}>Email address</label>
            <input style={S.input} type="email" placeholder="you@example.com" value={form.email} onChange={set("email")} required />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
            <div style={S.fieldGroup}>
              <label style={S.label}>Date of birth</label>
              <input style={S.input} type="date" value={form.dateOfBirth} onChange={set("dateOfBirth")} required />
            </div>
            <div style={S.fieldGroup}>
              <label style={S.label}>Password</label>
              <div style={{ position: "relative" }}>
                <input style={{ ...S.input, paddingRight: 44 }} type={showPass ? "text" : "password"} placeholder="At least 8 characters" value={form.password} onChange={set("password")} minLength={8} required />
                <button type="button" onClick={() => setShowPass(v => !v)} style={S.eyeBtn}>
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
          </div>
          <div style={S.fieldGroup}>
            <label style={S.label}>Residential address</label>
            <input style={S.input} placeholder="e.g. 12 Admiralty Way, Lekki, Lagos" value={form.address} onChange={set("address")} required />
          </div>
          <p style={{ fontSize: 12, color: COLORS.mutedLight, margin: 0, lineHeight: 1.65 }}>
            By continuing you agree to our{" "}
            <span style={S.link} onClick={() => onShowPolicy("tos")}>Terms of Service</span> and{" "}
            <span style={S.link} onClick={() => onShowPolicy("privacy")}>Privacy Policy</span>.
          </p>
          <div style={{ display: "flex", gap: 10 }}>
            <button type="button" onClick={() => setStep("type")} style={{ flex: 1, padding: "12px", borderRadius: 12, border: `1.5px solid ${COLORS.border}`, background: "transparent", fontSize: 14, fontWeight: 600, cursor: "pointer", fontFamily: FONT.body }}>Back</button>
            <motion.button type="submit" whileTap={{ scale: 0.98 }} disabled={loading} style={{ ...S.submitBtn, flex: 2 }}>
              {loading ? "Creating account…" : accountType === "business" ? "Next: Verify Business" : "Create account"}
            </motion.button>
          </div>
        </form>
      </motion.div>
    );
  }

  // step 3 — business verification (CAC)
  return (
    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.22 }}>
      <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 6 }}>
        <Building2 size={16} color={COLORS.green} />
        <span style={{ fontSize: 12, fontWeight: 700, color: COLORS.green, textTransform: "uppercase", letterSpacing: "0.08em" }}>Business Verification</span>
      </div>
      <p style={S.sub}>We need to verify your business with the CAC (Corporate Affairs Commission).</p>
      <form onSubmit={submitBusiness} style={S.form}>
        <div style={S.fieldGroup}>
          <label style={S.label}>Registered business name</label>
          <input style={S.input} placeholder="e.g. Kɔbo Technologies Ltd" value={biz.name} onChange={setBizF("name")} required />
        </div>
        <div style={S.fieldGroup}>
          <label style={S.label}>CAC Registration number (RC)</label>
          <input style={S.input} placeholder="e.g. RC 1204847" value={biz.rc} onChange={setBizF("rc")} required />
        </div>
        <div style={S.fieldGroup}>
          <label style={S.label}>Business type</label>
          <select style={{ ...S.input, cursor: "pointer" }} value={biz.type} onChange={setBizF("type")} required>
            <option value="">Select type</option>
            <option>Limited Liability Company (Ltd)</option>
            <option>Business Name (Sole Proprietor)</option>
            <option>Partnership</option>
            <option>NGO / Non-profit</option>
          </select>
        </div>
        <div style={{ background: "#EFF6FF", border: "1px solid #BFDBFE", borderRadius: 12, padding: "12px 14px", fontSize: 12.5, color: "#1E40AF", lineHeight: 1.6 }}>
          Your business account is created immediately using the details you provide. Live CAC registry verification isn't connected yet.
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <button type="button" onClick={() => setStep("details")} style={{ flex: 1, padding: "12px", borderRadius: 12, border: `1.5px solid ${COLORS.border}`, background: "transparent", fontSize: 14, fontWeight: 600, cursor: "pointer", fontFamily: FONT.body }}>Back</button>
          <motion.button type="submit" whileTap={{ scale: 0.98 }} disabled={loading} style={{ ...S.submitBtn, flex: 2 }}>
            {loading ? "Creating business account…" : "Submit & create account"}
          </motion.button>
        </div>
      </form>
    </motion.div>
  );
}

const S = {
  shell: {
    minHeight: "100vh", width: "100%", background: "#F8F6F1",
    display: "grid", placeItems: "center",
    fontFamily: FONT.body, padding: "32px 16px", boxSizing: "border-box",
  },
  card: {
    background: "#fff", borderRadius: 28,
    padding: "44px 44px 40px",
    width: "100%", maxWidth: 480,
    boxShadow: "0 8px 48px rgba(10,22,40,0.1), 0 1px 3px rgba(10,22,40,0.06)",
  },
  brandRow: { display: "flex", alignItems: "center", gap: 10, marginBottom: 28 },
  logoBox: { width: 38, height: 38, borderRadius: 11, background: COLORS.green, display: "grid", placeItems: "center" },
  brandName: { fontFamily: FONT.display, fontWeight: 700, fontSize: 20, letterSpacing: "-0.025em", color: COLORS.ink },
  tabRow: {
    display: "flex", background: "#F3F3F0", borderRadius: 14,
    padding: 4, gap: 4, marginBottom: 24,
  },
  tabBtn: {
    flex: 1, padding: "9px 0", borderRadius: 11, border: "none",
    background: "transparent", cursor: "pointer",
    fontSize: 14, fontWeight: 500, color: COLORS.muted, fontFamily: FONT.body,
    transition: "all 0.18s",
  },
  tabActive: {
    background: "#fff", color: COLORS.ink, fontWeight: 600,
    boxShadow: "0 1px 6px rgba(10,22,40,0.1)",
  },
  sub: { fontSize: 14, color: COLORS.muted, margin: "0 0 22px", lineHeight: 1.6 },
  form: { display: "flex", flexDirection: "column", gap: 18 },
  fieldGroup: { display: "flex", flexDirection: "column", gap: 7 },
  label: { fontSize: 13, fontWeight: 600, color: COLORS.ink },
  input: {
    width: "100%", padding: "11px 14px", borderRadius: 12,
    border: `1.5px solid ${COLORS.border}`, fontSize: 14,
    color: COLORS.ink, background: "#FAFAF8", outline: "none",
    fontFamily: FONT.body, boxSizing: "border-box",
  },
  eyeBtn: {
    position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)",
    background: "none", border: "none", cursor: "pointer",
    color: COLORS.mutedLight, display: "grid", placeItems: "center", padding: 0,
  },
  link: { color: COLORS.green, fontWeight: 600, cursor: "pointer", fontSize: 13 },
  submitBtn: {
    width: "100%", padding: "13px", borderRadius: 13, border: "none",
    background: COLORS.ink, color: "#fff", fontSize: 15, fontWeight: 600,
    cursor: "pointer", fontFamily: FONT.body,
  },
  canvasDark: { background: "#F3F3F0" },
};

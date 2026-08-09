import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { TrendingUp, Users, FileText, Landmark, Plus, Building2, ArrowDownCircle, ArrowUpCircle, X } from "lucide-react";
import { COLORS, FONT, SHADOW, S } from "../styles/theme";
import { formatNaira, formatTransactionForDisplay } from "../utils/helpers";
import * as businessApi from "../api/business";
import { TransactionRow } from "../components/TransactionRow";
import { SkeletonRows, SkeletonCards, SkeletonBlock } from "../components/Skeleton";

const BLUE = "#0EA5E9";
const DARK_BLUE = "#0C1F3A";

const BIZ_TYPES = [
  "Limited Liability Company (Ltd)",
  "Business Name (Sole Proprietor)",
  "Partnership",
  "NGO / Non-profit",
];

export function BusinessPage({ businesses, selectedBusiness, onSelectBusiness, onBusinessCreated }) {
  if (!businesses || businesses.length === 0) {
    return <RegisterBusinessForm onCreated={onBusinessCreated} />;
  }
  if (!selectedBusiness) {
    return <div style={{ padding: 40, textAlign: "center", color: COLORS.muted }}>Loading…</div>;
  }
  return <BusinessDashboard businesses={businesses} business={selectedBusiness} onSelectBusiness={onSelectBusiness} />;
}

function BusinessDashboard({ businesses, business, onSelectBusiness }) {
  const [dashboard, setDashboard] = useState(null);
  const [accounts, setAccounts] = useState(null);
  const [transactions, setTransactions] = useState(null);
  const [error, setError] = useState("");
  const [fundAction, setFundAction] = useState(null); // null | "deposit" | "withdraw"

  async function load() {
    try {
      const [dash, accts] = await Promise.all([
        businessApi.getDashboard(business.id),
        businessApi.listBusinessAccounts(business.id),
      ]);
      setDashboard(dash);
      setAccounts(accts.results || []);
      const primary = (accts.results || []).find(a => a.is_primary) || accts.results?.[0];
      if (primary) {
        const history = await businessApi.getBusinessHistory(business.id, primary.account_number);
        setTransactions((history.results || []).slice(0, 6).map(t => formatTransactionForDisplay(t, primary.id)));
      } else {
        setTransactions([]);
      }
    } catch (err) {
      setError(err.message || "Couldn't load business dashboard.");
      setAccounts([]); setTransactions([]);
    }
  }

  useEffect(() => {
    let cancelled = false;
    async function run() {
      try {
        const [dash, accts] = await Promise.all([
          businessApi.getDashboard(business.id),
          businessApi.listBusinessAccounts(business.id),
        ]);
        if (cancelled) return;
        setDashboard(dash);
        setAccounts(accts.results || []);
        const primary = (accts.results || []).find(a => a.is_primary) || accts.results?.[0];
        if (primary) {
          const history = await businessApi.getBusinessHistory(business.id, primary.account_number);
          if (!cancelled) setTransactions((history.results || []).slice(0, 6).map(t => formatTransactionForDisplay(t, primary.id)));
        } else if (!cancelled) {
          setTransactions([]);
        }
      } catch (err) {
        if (!cancelled) { setError(err.message || "Couldn't load business dashboard."); setAccounts([]); setTransactions([]); }
      }
    }
    run();
    return () => { cancelled = true; };
  }, [business.id]);

  const totalBalance = (accounts || []).reduce((s, a) => s + Number(a.available_balance), 0);

  return (
    <div>
      <div style={{ ...S.pageHeader, display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 12 }}>
        <div>
          <div style={{ fontSize: 11, fontWeight: 700, color: BLUE, letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 4 }}>Business Account</div>
          <h1 style={{ ...S.pageHeading, margin: 0 }}>{business.name}</h1>
          <p style={{ ...S.pageSubheading, marginTop: 4 }}>{business.cac_registration_number} · {accounts === null ? "loading accounts…" : `${accounts.length} account${accounts.length !== 1 ? "s" : ""}`}</p>
        </div>
        {businesses.length > 1 && (
          <select value={business.id} onChange={e => onSelectBusiness(e.target.value)} style={{ padding: "8px 12px", borderRadius: 10, border: `1.5px solid ${COLORS.border}`, fontSize: 13 }}>
            {businesses.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        )}
        <div style={{ display: "flex", gap: 10 }}>
          <FundActionBtn icon={ArrowDownCircle} onClick={() => setFundAction("deposit")}>Fund account</FundActionBtn>
          <FundActionBtn icon={ArrowUpCircle} onClick={() => setFundAction("withdraw")}>Withdraw</FundActionBtn>
        </div>
      </div>

      {error && <div style={{ background: "#FEF2F2", border: "1px solid #FECACA", borderRadius: 12, padding: "10px 14px", fontSize: 13, color: "#B91C1C", marginBottom: 20 }}>{error}</div>}

      <motion.div
        initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
        style={{ position: "relative", background: DARK_BLUE, color: "#fff", borderRadius: 24, padding: "40px 44px", overflow: "hidden", marginBottom: 28 }}
      >
        <div style={{ position: "absolute", top: -80, right: 40, width: 320, height: 320, borderRadius: "50%", background: `radial-gradient(circle, ${BLUE}40, transparent 60%)`, pointerEvents: "none" }} />
        <div style={{ position: "relative", zIndex: 1 }}>
          <div style={{ fontSize: 12.5, color: "#7FB3D3", fontWeight: 500 }}>Total business balance</div>
          <div style={{ fontFamily: FONT.display, fontSize: 46, fontWeight: 700, letterSpacing: "-0.04em", margin: "8px 0 4px", lineHeight: 1 }}>
            {formatNaira(totalBalance)}
          </div>
        </div>
      </motion.div>

      {dashboard === null ? (
        <div style={{ marginBottom: 28 }}><SkeletonCards count={3} /></div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16, marginBottom: 28 }}>
          <StatTile icon={Users} color="#8B5CF6" label="Active employees" value={dashboard?.active_employee_count ?? "—"} />
          <StatTile icon={FileText} color="#F59E0B" label="Pending tax/pension" value={dashboard?.pending_tax_records_count ?? "—"} />
          <StatTile icon={TrendingUp} color={BLUE} label="Active contracts" value={dashboard?.active_contracts_count ?? "—"} />
        </div>
      )}

      <div style={{ ...S.chartCard, marginBottom: 28 }}>
        <div style={{ ...S.chartCardTitle, marginBottom: 18 }}>Accounts</div>
        {accounts === null ? (
          <div style={{ display: "grid", gap: 10 }}>
            <SkeletonBlock height={40} />
            <SkeletonBlock height={40} />
          </div>
        ) : accounts.length === 0 ? (
          <div style={{ fontSize: 13, color: COLORS.muted }}>No business accounts yet.</div>
        ) : accounts.map(acct => {
          const pct = totalBalance > 0 ? (Number(acct.available_balance) / totalBalance) * 100 : 0;
          return (
            <div key={acct.id} style={{ marginBottom: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 7 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <div style={{ width: 30, height: 30, borderRadius: 8, background: BLUE, display: "grid", placeItems: "center" }}>
                    <Building2 size={14} color="#fff" />
                  </div>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600 }}>{acct.account_type} · {acct.account_number}</div>
                  </div>
                </div>
                <div style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: 13.5 }}>{formatNaira(acct.available_balance, false)}</div>
              </div>
              <div style={{ height: 4, background: COLORS.borderLight, borderRadius: 4, overflow: "hidden" }}>
                <motion.div initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.9 }} style={{ height: "100%", background: BLUE, borderRadius: 4 }} />
              </div>
            </div>
          );
        })}
      </div>

      <div style={S.transactionListCard}>
        <div style={{ padding: "16px 22px 14px", borderBottom: `1px solid ${COLORS.borderLight}` }}>
          <span style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: 16 }}>Recent Transactions</span>
        </div>
        {transactions === null ? (
          <SkeletonRows count={3} />
        ) : transactions.length === 0 ? (
          <div style={{ padding: 24, textAlign: "center", color: COLORS.muted, fontSize: 13.5 }}>No transactions yet.</div>
        ) : (
          transactions.map(t => <TransactionRow key={t.id} transaction={t} />)
        )}
      </div>

      <AnimatePresence>
        {fundAction && accounts && accounts.length > 0 && (
          <BusinessFundModal
            action={fundAction}
            business={business}
            accounts={accounts}
            onClose={() => setFundAction(null)}
            onDone={async () => { setFundAction(null); await load(); }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function FundActionBtn({ icon: Icon, onClick, children }) {
  return (
    <button
      onClick={onClick}
      style={{
        display: "flex", alignItems: "center", gap: 7, padding: "9px 16px", borderRadius: 12,
        fontSize: 13, fontWeight: 600, cursor: "pointer", border: `1.5px solid ${COLORS.border}`,
        background: "#fff", color: COLORS.ink,
      }}
    >
      <Icon size={15} /> {children}
    </button>
  );
}

function BusinessFundModal({ action, business, accounts, onClose, onDone }) {
  const isDeposit = action === "deposit";
  const [accountNumber, setAccountNumber] = useState(accounts[0]?.account_number || "");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const selectedAccount = accounts.find(a => a.account_number === accountNumber);
  const amountNum = parseFloat(String(amount).replace(/,/g, "")) || 0;

  async function submit(e) {
    e.preventDefault();
    setLoading(true); setError("");
    try {
      if (isDeposit) {
        await businessApi.businessDeposit(business.id, accountNumber, amountNum, description || "Deposit");
      } else {
        await businessApi.businessWithdraw(business.id, accountNumber, amountNum, description || "Withdrawal");
      }
      await onDone();
    } catch (err) {
      setError(err.message || `Couldn't complete this ${isDeposit ? "deposit" : "withdrawal"}.`);
    } finally { setLoading(false); }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      onClick={onClose}
      style={{ position: "fixed", inset: 0, background: "rgba(10,22,40,0.5)", zIndex: 100, display: "grid", placeItems: "center", padding: 20 }}
    >
      <motion.div
        initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }}
        onClick={e => e.stopPropagation()}
        style={{ background: "#fff", borderRadius: 20, padding: 26, width: "100%", maxWidth: 420, boxShadow: SHADOW.cardHover }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700, fontFamily: FONT.display }}>
            {isDeposit ? "Fund business account" : "Withdraw funds"}
          </h3>
          <button onClick={onClose} style={{ background: "#F3F3F0", border: "none", borderRadius: 8, width: 30, height: 30, cursor: "pointer" }}><X size={15} /></button>
        </div>

        <form onSubmit={submit} style={{ display: "grid", gap: 10 }}>
          <label style={{ fontSize: 12.5, fontWeight: 600 }}>Account</label>
          <select value={accountNumber} onChange={e => setAccountNumber(e.target.value)} style={fundInputStyle}>
            {accounts.map(a => (
              <option key={a.id} value={a.account_number}>
                {a.account_type} · {a.account_number} · {formatNaira(a.available_balance, false)}
              </option>
            ))}
          </select>

          <label style={{ fontSize: 12.5, fontWeight: 600 }}>Amount</label>
          <input
            type="text" inputMode="numeric" value={amount}
            onChange={e => setAmount(e.target.value.replace(/[^0-9.]/g, ""))}
            placeholder="0.00" style={fundInputStyle} required
          />

          <label style={{ fontSize: 12.5, fontWeight: 600 }}>Description (optional)</label>
          <input value={description} onChange={e => setDescription(e.target.value)} style={fundInputStyle} />

          {!isDeposit && selectedAccount && amountNum > Number(selectedAccount.available_balance) && (
            <div style={{ fontSize: 12.5, color: "#B91C1C" }}>Amount exceeds available balance.</div>
          )}
          {error && <div style={{ fontSize: 13, color: "#B91C1C" }}>{error}</div>}

          <button
            type="submit"
            disabled={loading || amountNum <= 0}
            style={{ padding: "11px", borderRadius: 12, border: "none", background: DARK_BLUE, color: "#fff", fontWeight: 600, cursor: "pointer", marginTop: 4 }}
          >
            {loading ? "Processing…" : isDeposit ? "Fund account" : "Withdraw"}
          </button>
        </form>
      </motion.div>
    </motion.div>
  );
}

const fundInputStyle = {
  width: "100%", padding: "10px 13px", borderRadius: 10, border: `1.5px solid ${COLORS.border}`,
  fontSize: 13.5, background: "#FAFAF8", outline: "none", boxSizing: "border-box",
};

function StatTile({ icon: Icon, color, label, value }) {
  return (
    <div style={{ background: "#fff", borderRadius: 18, padding: "22px", border: `1px solid ${COLORS.border}`, boxShadow: SHADOW.card }}>
      <div style={{ width: 36, height: 36, borderRadius: 11, background: color + "18", display: "grid", placeItems: "center", marginBottom: 12 }}>
        <Icon size={16} color={color} />
      </div>
      <div style={{ fontFamily: FONT.display, fontSize: 22, fontWeight: 700 }}>{value}</div>
      <div style={{ fontSize: 13, color: COLORS.muted, marginTop: 4 }}>{label}</div>
    </div>
  );
}

function RegisterBusinessForm({ onCreated }) {
  const [form, setForm] = useState({ name: "", cac: "", type: BIZ_TYPES[0], email: "", phone: "", address: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const set = key => e => setForm(f => ({ ...f, [key]: e.target.value }));
  const TYPE_MAP = { [BIZ_TYPES[0]]: "LIMITED_LIABILITY", [BIZ_TYPES[1]]: "SOLE_PROPRIETORSHIP", [BIZ_TYPES[2]]: "PARTNERSHIP", [BIZ_TYPES[3]]: "NGO" };

  async function submit(e) {
    e.preventDefault();
    setError(""); setLoading(true);
    try {
      await businessApi.registerBusiness({
        name: form.name, cac_registration_number: form.cac, business_type: TYPE_MAP[form.type],
        contact_email: form.email, contact_phone: `+234${form.phone.replace(/^0/, "")}`, address: form.address,
      });
      await onCreated();
    } catch (err) {
      setError(err.message || "Couldn't register your business.");
    } finally {
      setLoading(false);
    }
  }

  const inputStyle = { width: "100%", padding: "11px 14px", borderRadius: 12, border: `1.5px solid ${COLORS.border}`, fontSize: 14, background: "#FAFAF8", outline: "none", boxSizing: "border-box" };

  return (
    <div style={{ maxWidth: 480, margin: "40px auto" }}>
      <div style={{ textAlign: "center", marginBottom: 24 }}>
        <Plus size={28} color={BLUE} style={{ marginBottom: 8 }} />
        <h2 style={{ fontFamily: FONT.display, fontSize: 20, fontWeight: 700 }}>Register your business</h2>
        <p style={{ fontSize: 13.5, color: COLORS.muted, marginTop: 4 }}>Set up a business account to unlock payroll, contracts, and business banking.</p>
      </div>
      <form onSubmit={submit} style={{ display: "grid", gap: 12, background: "#fff", padding: 24, borderRadius: 18, border: `1px solid ${COLORS.border}` }}>
        <input placeholder="Business name" value={form.name} onChange={set("name")} style={inputStyle} required />
        <input placeholder="CAC registration number" value={form.cac} onChange={set("cac")} style={inputStyle} required />
        <select value={form.type} onChange={set("type")} style={inputStyle}>
          {BIZ_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <input type="email" placeholder="Business email" value={form.email} onChange={set("email")} style={inputStyle} required />
        <input placeholder="Business phone" value={form.phone} onChange={set("phone")} style={inputStyle} required />
        <input placeholder="Business address" value={form.address} onChange={set("address")} style={inputStyle} required />
        {error && <div style={{ fontSize: 13, color: "#B91C1C" }}>{error}</div>}
        <button type="submit" disabled={loading} style={{ padding: "12px", borderRadius: 12, border: "none", background: DARK_BLUE, color: "#fff", fontWeight: 600, cursor: "pointer" }}>
          {loading ? "Registering…" : "Register business"}
        </button>
      </form>
    </div>
  );
}

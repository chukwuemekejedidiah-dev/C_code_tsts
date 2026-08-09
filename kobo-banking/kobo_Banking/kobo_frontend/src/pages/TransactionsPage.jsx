import React, { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search, ArrowDownCircle, ArrowUpCircle, X } from "lucide-react";
import { S, COLORS, FONT, SHADOW } from "../styles/theme";
import { useAuth } from "../context/AuthContext";
import * as transactionsApi from "../api/transactions";
import { formatTransactionForDisplay, formatNaira } from "../utils/helpers";
import { TransactionRow } from "../components/TransactionRow";
import { SkeletonRows } from "../components/Skeleton";

const listItemVariants = {
  hidden:  { opacity: 0, x: -10 },
  visible: { opacity: 1, x: 0   },
};

export function TransactionsPage() {
  const { accounts, refreshAccounts } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [accountFilter, setAccountFilter] = useState("all");
  const [transactions, setTransactions] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [fundAction, setFundAction] = useState(null); // null | "deposit" | "withdraw"

  function reload() {
    setLoading(true);
    load();
  }

  useEffect(() => {
    let cancelled = false;
    load(cancelled);
    return () => { cancelled = true; };
  }, [accounts]); // eslint-disable-line react-hooks/exhaustive-deps

  async function load() {
    if (!accounts.length) { setTransactions([]); setLoading(false); return; }
    setLoading(true);
    setError("");
    try {
      const results = await Promise.all(
        accounts.map(a => transactionsApi.getHistory(a.account_number))
      );
      const merged = results
        .flatMap((r, i) => (r.results || []).map(t => ({
          ...formatTransactionForDisplay(t, accounts[i].id),
          accountNumber: accounts[i].account_number,
        })))
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      setTransactions(merged);
    } catch (err) {
      setError(err.message || "Couldn't load transactions.");
    } finally {
      setLoading(false);
    }
  }

  const filtered = useMemo(() => {
    if (!transactions) return [];
    const q = searchQuery.toLowerCase();
    return transactions.filter(t => {
      const matchesSearch = !q || t.description.toLowerCase().includes(q) || t.category.toLowerCase().includes(q);
      const matchesAccount = accountFilter === "all" || t.accountNumber === accountFilter;
      return matchesSearch && matchesAccount;
    });
  }, [transactions, searchQuery, accountFilter]);

  const hasResults = filtered.length > 0;

  return (
    <div style={{ display: "grid", gap: 28 }}>

      <div style={S.pageHeader}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 12 }}>
          <div>
            <h1 style={S.pageHeading}>Transactions</h1>
            <p style={S.pageSubheading}>All activity across your Kɔbo accounts</p>
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            <FundActionBtn icon={ArrowDownCircle} onClick={() => setFundAction("deposit")}>Deposit</FundActionBtn>
            <FundActionBtn icon={ArrowUpCircle} onClick={() => setFundAction("withdraw")}>Withdraw</FundActionBtn>
          </div>
        </div>
      </div>

      <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        <div style={{ ...S.searchRow, flex: 1, minWidth: 220 }}>
          <Search size={16} color={COLORS.mutedLight} />
          <input
            style={S.searchInput}
            placeholder="Search by description or category…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        {accounts.length > 1 && (
          <select
            value={accountFilter}
            onChange={e => setAccountFilter(e.target.value)}
            style={{ padding: "0 14px", borderRadius: 12, border: `1.5px solid ${COLORS.border}`, background: "#fff", fontSize: 13.5, color: COLORS.ink }}
          >
            <option value="all">All accounts</option>
            {accounts.map(a => <option key={a.id} value={a.account_number}>{a.account_type} · {a.account_number}</option>)}
          </select>
        )}
      </div>

      <div style={S.transactionListCard}>
        <div style={S.transactionListHeader}>
          <span style={{ flex: 1 }}>Description</span>
          <span style={{ width: 130 }}>Category</span>
          <span style={{ width: 150, textAlign: "right" }}>Amount</span>
        </div>

        {loading && <SkeletonRows count={5} />}

        {!loading && error && (
          <div style={{ padding: 32, textAlign: "center", color: "#B91C1C", fontSize: 13.5 }}>{error}</div>
        )}

        {!loading && !error && (
          <AnimatePresence>
            {!hasResults && (
              <motion.div
                style={S.emptyState}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{   opacity: 0, y: 8 }}
              >
                <Search size={26} color="#C4CEDC" />
                <div style={{ fontWeight: 600, marginTop: 12, fontSize: 15 }}>
                  {transactions && transactions.length === 0 ? "No transactions yet" : `No results for "${searchQuery}"`}
                </div>
                <div style={{ color: COLORS.mutedLight, fontSize: 13, marginTop: 4 }}>
                  {transactions && transactions.length === 0
                    ? "Deposits, withdrawals, and transfers will show up here."
                    : "Try a different search term."}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        )}

        {!loading && !error && hasResults && (
          <motion.div
            initial="hidden"
            animate="visible"
            variants={{ visible: { transition: { staggerChildren: 0.05 } } }}
          >
            {filtered.map((transaction) => (
              <motion.div key={transaction.id} variants={listItemVariants}>
                <TransactionRow transaction={transaction} showCategory />
              </motion.div>
            ))}
          </motion.div>
        )}
      </div>

      <AnimatePresence>
        {fundAction && (
          <FundAccountModal
            action={fundAction}
            accounts={accounts}
            onClose={() => setFundAction(null)}
            onDone={async () => { setFundAction(null); await refreshAccounts(); reload(); }}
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

function FundAccountModal({ action, accounts, onClose, onDone }) {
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
        await transactionsApi.deposit(accountNumber, amountNum, description || "Deposit");
      } else {
        await transactionsApi.withdraw(accountNumber, amountNum, description || "Withdrawal");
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
            {isDeposit ? "Deposit funds" : "Withdraw funds"}
          </h3>
          <button onClick={onClose} style={{ background: "#F3F3F0", border: "none", borderRadius: 8, width: 30, height: 30, cursor: "pointer" }}><X size={15} /></button>
        </div>

        <form onSubmit={submit} style={{ display: "grid", gap: 10 }}>
          <label style={{ fontSize: 12.5, fontWeight: 600 }}>Account</label>
          <select value={accountNumber} onChange={e => setAccountNumber(e.target.value)} style={modalInputStyle}>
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
            placeholder="0.00" style={modalInputStyle} required
          />

          <label style={{ fontSize: 12.5, fontWeight: 600 }}>Description (optional)</label>
          <input value={description} onChange={e => setDescription(e.target.value)} style={modalInputStyle} />

          {!isDeposit && selectedAccount && amountNum > Number(selectedAccount.available_balance) && (
            <div style={{ fontSize: 12.5, color: "#B91C1C" }}>Amount exceeds available balance.</div>
          )}
          {error && <div style={{ fontSize: 13, color: "#B91C1C" }}>{error}</div>}

          <button
            type="submit"
            disabled={loading || amountNum <= 0}
            style={{ padding: "11px", borderRadius: 12, border: "none", background: COLORS.ink, color: "#fff", fontWeight: 600, cursor: "pointer", marginTop: 4 }}
          >
            {loading ? "Processing…" : isDeposit ? "Deposit" : "Withdraw"}
          </button>
        </form>
      </motion.div>
    </motion.div>
  );
}

const modalInputStyle = {
  width: "100%", padding: "10px 13px", borderRadius: 10, border: `1.5px solid ${COLORS.border}`,
  fontSize: 13.5, background: "#FAFAF8", outline: "none", boxSizing: "border-box",
};

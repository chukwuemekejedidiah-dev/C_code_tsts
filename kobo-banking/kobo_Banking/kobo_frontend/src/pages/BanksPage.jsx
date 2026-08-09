import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ShieldCheck, PiggyBank, Wallet, Globe2, ChevronDown } from "lucide-react";
import { S, COLORS, SHADOW } from "../styles/theme";
import { formatNaira, formatTransactionForDisplay } from "../utils/helpers";
import { useAuth } from "../context/AuthContext";
import * as transactionsApi from "../api/transactions";
import { SectionHeader } from "../components/SectionHeader";
import { TransactionRow } from "../components/TransactionRow";

const cardVariants = {
  hidden:  { opacity: 0, y: 14 },
  visible: { opacity: 1, y: 0  },
};

const ACCOUNT_TYPE_META = {
  SAVINGS:     { label: "Savings",     Icon: PiggyBank, color: "#16A34A" },
  CURRENT:     { label: "Current",     Icon: Wallet,     color: "#2563EB" },
  DOMICILIARY: { label: "Domiciliary", Icon: Globe2,     color: "#7C3AED" },
};

const STATUS_COLORS = {
  ACTIVE: COLORS.green,
  DORMANT: "#D97706",
  FROZEN: "#DC2626",
  CLOSED: COLORS.mutedLight,
};

export function BanksPage({ onNavigate }) {
  const { accounts, refreshAccounts } = useAuth();
  const [expandedId, setExpandedId] = useState(null);

  useEffect(() => { refreshAccounts(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div style={{ display: "grid", gap: 36 }}>

      <div style={S.pageHeader}>
        <h1 style={S.pageHeading}>Accounts</h1>
        <p style={S.pageSubheading}>Your Kɔbo Savings, Current, and Domiciliary accounts</p>
      </div>

      <section>
        <SectionHeader
          title="Your accounts"
          subtitle={`${accounts.length} account${accounts.length !== 1 ? "s" : ""} at Kɔbo`}
          actionLabel="Manage consents"
          onAction={() => onNavigate && onNavigate("consents")}
        />

        {accounts.length === 0 ? (
          <div style={{ padding: "32px 16px", textAlign: "center", color: COLORS.muted, fontSize: 13.5, background: "#fff", borderRadius: 16, border: `1px solid ${COLORS.border}` }}>
            No accounts yet.
          </div>
        ) : (
          <div style={{ display: "grid", gap: 16 }}>
            {accounts.map((account, index) => {
              const meta = ACCOUNT_TYPE_META[account.account_type] || ACCOUNT_TYPE_META.SAVINGS;
              const isExpanded = expandedId === account.id;

              return (
                <motion.div
                  key={account.id}
                  variants={cardVariants}
                  initial="hidden"
                  animate="visible"
                  transition={{ delay: index * 0.07, duration: 0.3 }}
                  style={{ ...S.bankCard, cursor: "pointer" }}
                  onClick={() => setExpandedId(isExpanded ? null : account.id)}
                >
                  <div style={S.bankCardHeader}>
                    <span style={{ width: 36, height: 36, borderRadius: 10, background: meta.color + "1A", display: "grid", placeItems: "center", flexShrink: 0 }}>
                      <meta.Icon size={18} color={meta.color} />
                    </span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={S.bankName}>{meta.label} Account</div>
                      <div style={S.bankAccountMeta}>{account.currency} · {account.account_number}</div>
                    </div>
                    <span style={{ ...S.liveStatusTag, background: (STATUS_COLORS[account.status] || COLORS.muted) + "1A", color: STATUS_COLORS[account.status] || COLORS.muted }}>
                      <span className="live-pulse-dot" style={{ background: STATUS_COLORS[account.status] || COLORS.muted }} />
                      {account.status}
                    </span>
                    <motion.span animate={{ rotate: isExpanded ? 180 : 0 }} style={{ marginLeft: 6, display: "grid", placeItems: "center" }}>
                      <ChevronDown size={16} color={COLORS.muted} />
                    </motion.span>
                  </div>

                  <div style={S.bankBalanceAmount} className="tabular-nums">
                    {formatNaira(account.available_balance)}
                  </div>

                  <div style={{ display: "flex", gap: 16, fontSize: 12.5, color: COLORS.muted, marginBottom: isExpanded ? 16 : 0 }}>
                    <span>Ledger: {formatNaira(account.ledger_balance)}</span>
                    {account.is_primary && (
                      <span style={S.consentInfoRow}>
                        <ShieldCheck size={13} color={COLORS.green} /> Primary account
                      </span>
                    )}
                  </div>

                  {isExpanded && (
                    <div onClick={e => e.stopPropagation()}>
                      <AccountHistory account={account} />
                    </div>
                  )}
                </motion.div>
              );
            })}
          </div>
        )}
      </section>

    </div>
  );
}

function AccountHistory({ account }) {
  const [transactions, setTransactions] = useState(null);

  useEffect(() => {
    let cancelled = false;
    transactionsApi.getHistory(account.account_number)
      .then(data => { if (!cancelled) setTransactions((data.results || []).map(t => formatTransactionForDisplay(t, account.id))); })
      .catch(() => { if (!cancelled) setTransactions([]); });
    return () => { cancelled = true; };
  }, [account.account_number, account.id]);

  return (
    <div style={{ borderTop: `1px solid ${COLORS.border}`, paddingTop: 12 }}>
      <div style={{ fontSize: 12, fontWeight: 700, color: COLORS.muted, textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 8 }}>
        Recent transactions
      </div>
      {transactions === null ? (
        <div style={{ fontSize: 13, color: COLORS.muted, padding: "8px 0" }}>Loading…</div>
      ) : transactions.length === 0 ? (
        <div style={{ fontSize: 13, color: COLORS.muted, padding: "8px 0" }}>No transactions on this account yet.</div>
      ) : (
        transactions.slice(0, 5).map(t => <TransactionRow key={t.id} transaction={t} />)
      )}
    </div>
  );
}

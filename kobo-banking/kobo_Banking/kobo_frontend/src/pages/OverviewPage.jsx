import React, { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ArrowDownLeft, ArrowUpRight, Send, PiggyBank, Wallet, Globe2, Banknote, ShieldCheck, TrendingDown } from "lucide-react";
import { S, COLORS, SHADOW } from "../styles/theme";
import { useAuth } from "../context/AuthContext";
import * as transactionsApi from "../api/transactions";
import * as loansApi from "../api/loans";
import { formatNaira, formatTransactionForDisplay } from "../utils/helpers";
import { useCountUp } from "../hooks/useCountUp";
import { SectionHeader } from "../components/SectionHeader";
import { StatCard } from "../components/StatCard";
import { Pill } from "../components/Pill";
import { TransactionRow } from "../components/TransactionRow";

const cardVariants = {
  hidden:  { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0  },
};

const ACCOUNT_TYPE_META = {
  SAVINGS:      { label: "Savings",      Icon: PiggyBank, color: "#16A34A" },
  CURRENT:      { label: "Current",      Icon: Wallet,     color: "#2563EB" },
  DOMICILIARY:  { label: "Domiciliary",  Icon: Globe2,     color: "#7C3AED" },
};

export function OverviewPage({ onNavigate }) {
  const { accounts, customer } = useAuth();
  const [recentTransactions, setRecentTransactions] = useState([]);
  const [loadingActivity, setLoadingActivity] = useState(true);
  const [currentLoan, setCurrentLoan] = useState(undefined); // undefined = loading

  const totalBalance = useMemo(
    () => accounts.reduce((sum, a) => sum + Number(a.available_balance), 0),
    [accounts]
  );
  const animatedTotalBalance = useCountUp(totalBalance);

  useEffect(() => {
    loansApi.getCurrentLoan().then(setCurrentLoan).catch(() => setCurrentLoan(null));
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadActivity() {
      if (!accounts.length) { setLoadingActivity(false); return; }
      setLoadingActivity(true);
      try {
        const results = await Promise.all(
          accounts.map(a => transactionsApi.getHistory(a.account_number).catch(() => ({ results: [] })))
        );
        if (cancelled) return;
        const merged = results
          .flatMap((r, i) => (r.results || []).map(t => formatTransactionForDisplay(t, accounts[i].id)))
          .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        setRecentTransactions(merged.slice(0, 5));
      } finally {
        if (!cancelled) setLoadingActivity(false);
      }
    }

    loadActivity();
    return () => { cancelled = true; };
  }, [accounts]);

  const totalMoneyIn = recentTransactions.filter(t => !t.isOutgoing).reduce((s, t) => s + t.amount, 0);
  const totalMoneyOut = recentTransactions.filter(t => t.isOutgoing).reduce((s, t) => s + t.amount, 0);

  return (
    <div style={{ display: "grid", gap: 32 }}>

      <motion.section
        style={S.heroCard}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0  }}
        transition={{ duration: 0.35 }}
      >
        <div style={S.heroGlowOrbGreen} />
        <div style={S.heroGlowOrbBlue} />

        <div style={{ position: "relative", zIndex: 1 }}>
          <div style={S.heroLabel}>
            Total balance · {accounts.length} account{accounts.length !== 1 ? "s" : ""}
            {customer?.first_name ? ` · ${customer.first_name}` : ""}
          </div>
          <div style={S.heroBalanceNumber} className="tabular-nums">
            {formatNaira(animatedTotalBalance)}
          </div>
          <div style={S.heroActionsRow}>
            <Pill icon={ArrowDownLeft} accentColor={COLORS.green} label="Money in (recent)" value={formatNaira(totalMoneyIn, false)} />
            <Pill icon={ArrowUpRight} accentColor="#FB7185" label="Money out (recent)" value={formatNaira(totalMoneyOut, false)} />
            <motion.button
              whileHover={{ filter: "brightness(1.08)" }}
              whileTap={{ scale: 0.96 }}
              style={S.moveMoneyCta}
              onClick={() => onNavigate("transfers")}
            >
              <Send size={15} /> Move money
            </motion.button>
            <motion.button
              whileHover={{ filter: "brightness(1.08)" }}
              whileTap={{ scale: 0.96 }}
              style={{ ...S.moveMoneyCta, background: "rgba(255,255,255,0.12)" }}
              onClick={() => onNavigate("loans")}
            >
              <Banknote size={15} /> Get a loan
            </motion.button>
          </div>
        </div>

        <div style={S.bankCardFan}>
          {accounts.slice(0, 5).map((account, index) => {
            const meta = ACCOUNT_TYPE_META[account.account_type] || ACCOUNT_TYPE_META.SAVINGS;
            return (
              <motion.div
                key={account.id}
                whileHover={{ y: -12, zIndex: 10 }}
                transition={{ duration: 0.22 }}
                style={{
                  ...S.miniCard,
                  background: meta.color,
                  marginLeft: index === 0 ? 0 : -38,
                  zIndex: index,
                  position: "relative",
                }}
              >
                <div style={S.miniCardBankName}>{meta.label}</div>
                <div style={S.miniCardAccountNumber}>{account.account_number}</div>
                <div style={S.miniCardBalance} className="tabular-nums">
                  {formatNaira(account.available_balance, false)}
                </div>
              </motion.div>
            );
          })}
        </div>
      </motion.section>

      <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
        <StatCard
          label="Outstanding loan"
          value={currentLoan === undefined ? "…" : currentLoan ? formatNaira(currentLoan.outstanding_balance ?? currentLoan.amount_requested, false) : formatNaira(0, false)}
          accentColor={currentLoan ? "#F59E0B" : COLORS.green}
          icon={currentLoan ? TrendingDown : Banknote}
          deltaLabel={currentLoan ? currentLoan.status.replace("_", " ") : "None active"}
        />
        <StatCard
          label="Verification status"
          value={customer?.is_bvn_verified && customer?.is_nin_verified ? "Verified" : "In progress"}
          accentColor={customer?.is_bvn_verified && customer?.is_nin_verified ? COLORS.green : "#F59E0B"}
          icon={ShieldCheck}
          deltaLabel={customer?.tier?.replace("_", " ") || "Tier 1"}
        />
      </div>

      <section>
        <SectionHeader title="Accounts" actionLabel="Manage" onAction={() => onNavigate("banks")} />
        {accounts.length === 0 ? (
          <EmptyState text="No accounts yet." />
        ) : (
          <div style={S.bankGrid}>
            {accounts.map((account, index) => {
              const meta = ACCOUNT_TYPE_META[account.account_type] || ACCOUNT_TYPE_META.SAVINGS;
              const portfolioPercentage = totalBalance > 0 ? (Number(account.available_balance) / totalBalance) * 100 : 0;

              return (
                <motion.div
                  key={account.id}
                  variants={cardVariants}
                  initial="hidden"
                  animate="visible"
                  transition={{ delay: index * 0.07, duration: 0.3 }}
                  whileHover={{ y: -4, boxShadow: SHADOW.cardHover }}
                  style={S.bankCard}
                >
                  <div style={S.bankCardHeader}>
                    <span style={{ width: 36, height: 36, borderRadius: 10, background: meta.color + "1A", display: "grid", placeItems: "center" }}>
                      <meta.Icon size={18} color={meta.color} />
                    </span>
                    <div>
                      <div style={S.bankName}>{meta.label} Account</div>
                      <div style={S.bankAccountMeta}>{account.currency} · {account.account_number}</div>
                    </div>
                  </div>

                  <div style={S.bankBalanceAmount} className="tabular-nums">
                    {formatNaira(account.available_balance)}
                  </div>

                  <div style={S.shareBarTrack}>
                    <div className="bar-grow" style={{ ...S.shareBarFill, width: `${portfolioPercentage}%`, background: meta.color }} />
                  </div>

                  <div style={S.sharePercentageLabel}>
                    {portfolioPercentage.toFixed(1)}% of total portfolio
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </section>

      <section>
        <SectionHeader title="Recent activity" actionLabel="See all" onAction={() => onNavigate("transactions")} />
        <div style={S.transactionListCard}>
          {loadingActivity ? (
            <div style={{ padding: 24, textAlign: "center", color: COLORS.muted, fontSize: 13.5 }}>Loading activity…</div>
          ) : recentTransactions.length === 0 ? (
            <EmptyState text="No transactions yet. Once you deposit, withdraw, or transfer, it'll show up here." />
          ) : (
            recentTransactions.map((transaction, index) => (
              <motion.div
                key={transaction.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0  }}
                transition={{ delay: index * 0.06 }}
              >
                <TransactionRow transaction={transaction} />
              </motion.div>
            ))
          )}
        </div>
      </section>

    </div>
  );
}

function EmptyState({ text }) {
  return (
    <div style={{ padding: "32px 16px", textAlign: "center", color: COLORS.muted, fontSize: 13.5, background: "#fff", borderRadius: 16, border: `1px solid ${COLORS.border}` }}>
      {text}
    </div>
  );
}

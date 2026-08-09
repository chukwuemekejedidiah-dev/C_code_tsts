import React, { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { TrendingUp, TrendingDown, Wallet, PieChart } from "lucide-react";
import { S, COLORS, SHADOW } from "../styles/theme";
import { formatNaira, formatTransactionForDisplay } from "../utils/helpers";
import { useAuth } from "../context/AuthContext";
import * as transactionsApi from "../api/transactions";
import { StatCard } from "../components/StatCard";
import { DonutChart } from "../components/DonutChart";
import { SkeletonCards, SkeletonBlock } from "../components/Skeleton";

const cardVariants = {
  hidden:  { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0  },
};

const TYPE_COLORS = {
  Deposit: COLORS.green,
  Withdrawal: "#F59E0B",
  Transfer: "#2563EB",
  Payroll: "#7C3AED",
};

export function InsightsPage() {
  const { accounts } = useAuth();
  const [transactions, setTransactions] = useState(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!accounts.length) { setTransactions([]); return; }
      const results = await Promise.all(
        accounts.map(a => transactionsApi.getHistory(a.account_number).catch(() => ({ results: [] })))
      );
      if (cancelled) return;
      const merged = results.flatMap((r, i) => (r.results || []).map(t => formatTransactionForDisplay(t, accounts[i].id)));
      setTransactions(merged);
    }
    load();
    return () => { cancelled = true; };
  }, [accounts]);

  const { totalMoneyIn, totalMoneyOut, byType } = useMemo(() => {
    if (!transactions) return { totalMoneyIn: 0, totalMoneyOut: 0, byType: [] };
    let inflow = 0, outflow = 0;
    const typeTotals = {};
    for (const t of transactions) {
      if (t.isOutgoing) outflow += t.amount; else inflow += t.amount;
      typeTotals[t.category] = (typeTotals[t.category] || 0) + t.amount;
    }
    const byType = Object.entries(typeTotals)
      .map(([category, amount]) => ({ category, amount, color: TYPE_COLORS[category] || COLORS.muted }))
      .sort((a, b) => b.amount - a.amount);
    return { totalMoneyIn: inflow, totalMoneyOut: outflow, byType };
  }, [transactions]);

  const netCashFlow   = totalMoneyIn - totalMoneyOut;
  const isNetPositive = netCashFlow >= 0;
  const largestAmount = byType[0]?.amount || 1;
  const loading = transactions === null;
  const hasData = (transactions?.length || 0) > 0;

  return (
    <div style={{ display: "grid", gap: 28 }}>

      <div style={S.pageHeader}>
        <h1 style={S.pageHeading}>Insights</h1>
        <p style={S.pageSubheading}>Money movement across all your Kɔbo accounts</p>
      </div>

      {loading ? (
        <SkeletonCards count={3} />
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16 }}>
          <StatCard label="Money in" value={formatNaira(totalMoneyIn, false)} accentColor={COLORS.green} icon={TrendingUp} />
          <StatCard label="Money out" value={formatNaira(totalMoneyOut, false)} accentColor={COLORS.red} icon={TrendingDown} />
          <StatCard
            label="Net flow"
            value={(isNetPositive ? "+" : "−") + formatNaira(Math.abs(netCashFlow), false)}
            accentColor={isNetPositive ? COLORS.blue : COLORS.red}
            icon={Wallet}
          />
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>

        <motion.div
          variants={cardVariants} initial="hidden" animate="visible"
          transition={{ delay: 0.1, duration: 0.3 }}
          whileHover={{ y: -3, boxShadow: SHADOW.cardHover }}
          style={S.chartCard}
        >
          <div style={S.chartCardTitle}>Breakdown by type</div>
          {loading ? (
            <div style={{ marginTop: 22 }}><SkeletonBlock height={160} style={{ borderRadius: 16 }} /></div>
          ) : !hasData ? (
            <EmptyNote text="No transactions yet - this fills in once you start moving money." />
          ) : (
            <DonutChart spendingCategories={byType} />
          )}
        </motion.div>

        <motion.div
          variants={cardVariants} initial="hidden" animate="visible"
          transition={{ delay: 0.18, duration: 0.3 }}
          whileHover={{ y: -3, boxShadow: SHADOW.cardHover }}
          style={S.chartCard}
        >
          <div style={S.chartCardTitle}>Top activity types</div>

          {loading ? (
            <div style={{ marginTop: 22, display: "grid", gap: 14 }}>
              <SkeletonBlock height={30} />
              <SkeletonBlock height={30} />
              <SkeletonBlock height={30} />
            </div>
          ) : !hasData ? (
            <EmptyNote text="Nothing to show yet." />
          ) : (
            <div style={{ display: "grid", gap: 18, marginTop: 4 }}>
              {byType.map((entry) => {
                const barWidthPercent = (entry.amount / largestAmount) * 100;
                return (
                  <div key={entry.category}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                      <span style={{ fontSize: 13.5 }}>{entry.category}</span>
                      <span className="tabular-nums" style={{ fontSize: 13, fontWeight: 600 }}>
                        {formatNaira(entry.amount, false)}
                      </span>
                    </div>
                    <div style={S.shareBarTrack}>
                      <div className="bar-grow" style={{ ...S.shareBarFill, width: `${barWidthPercent}%`, background: entry.color }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </motion.div>

      </div>
    </div>
  );
}

function EmptyNote({ text }) {
  return (
    <div style={{ display: "flex", gap: 10, alignItems: "flex-start", marginTop: 22, padding: "12px 14px", borderRadius: 12, background: "#F3F3F0", fontSize: 13, color: COLORS.muted, lineHeight: 1.55 }}>
      <PieChart size={15} color={COLORS.mutedLight} style={{ flexShrink: 0, marginTop: 1 }} />
      <span>{text}</span>
    </div>
  );
}

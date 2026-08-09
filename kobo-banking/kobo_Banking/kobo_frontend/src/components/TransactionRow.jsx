import React from "react";
import { motion } from "framer-motion";
import { ArrowUpRight, ArrowDownLeft } from "lucide-react";
import { S, COLORS } from "../styles/theme";
import { formatNaira } from "../utils/helpers";

// transaction is the normalized shape from formatTransactionForDisplay:
// { description, category, amount, timestamp, isOutgoing, status }
export function TransactionRow({ transaction, showCategory = false }) {
  const isOutgoing = transaction.isOutgoing;
  const isFailed = transaction.status === "FAILED";

  return (
    <motion.div
      whileHover={{ background: "#FAFAF7" }}
      transition={{ duration: 0.12 }}
      style={S.transactionRow}
    >
      <span style={{
        ...S.transactionIconBox,
        background: isOutgoing ? COLORS.redPale : COLORS.greenPale,
      }}>
        {isOutgoing
          ? <ArrowUpRight size={16} color={COLORS.red} />
          : <ArrowDownLeft size={16} color={COLORS.green} />
        }
      </span>

      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={S.transactionName}>{transaction.description}</div>
        <div style={S.transactionMeta}>
          {transaction.category} · {transaction.timestamp}
          {isFailed && <span style={{ color: COLORS.red, fontWeight: 600 }}> · Failed</span>}
        </div>
      </div>

      {showCategory && (
        <div style={{ width: 130, flexShrink: 0 }}>
          <span style={S.transactionCategory}>{transaction.category}</span>
        </div>
      )}

      <div
        className="tabular-nums"
        style={{
          ...S.transactionAmount,
          width: showCategory ? 150 : "auto",
          color: isFailed ? COLORS.mutedLight : isOutgoing ? COLORS.ink : "#15803D",
        }}
      >
        {isOutgoing ? "−" : "+"}{formatNaira(transaction.amount)}
      </div>
    </motion.div>
  );
}

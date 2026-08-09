export function formatNaira(amount, showDecimals = true) {
  const places = showDecimals ? 2 : 0;
  const value = Number(amount) || 0;
  return "₦" + value.toLocaleString("en-NG", {
    minimumFractionDigits: places,
    maximumFractionDigits: places,
  });
}

export function formatTimestamp(isoString) {
  if (!isoString) return "";
  const date = new Date(isoString);
  const now = new Date();
  const isToday = date.toDateString() === now.toDateString();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday = date.toDateString() === yesterday.toDateString();

  const time = date.toLocaleTimeString("en-NG", { hour: "2-digit", minute: "2-digit" });
  if (isToday) return `Today, ${time}`;
  if (isYesterday) return `Yesterday, ${time}`;
  return date.toLocaleDateString("en-NG", { day: "numeric", month: "short" }) + `, ${time}`;
}

const TRANSACTION_TYPE_LABELS = {
  DEPOSIT: "Deposit",
  WITHDRAWAL: "Withdrawal",
  TRANSFER: "Transfer",
  PAYROLL: "Payroll",
};

/**
 * Normalizes a raw backend Transaction record (personal or business)
 * into the shape the UI components render, relative to the account
 * currently being viewed. `viewedAccountId` is the account's UUID
 * (its `id` field), since that's what source_account/destination_account
 * reference - not the human-readable account_number.
 */
export function formatTransactionForDisplay(txn, viewedAccountId) {
  let outgoing;
  if (txn.transaction_type === "DEPOSIT") outgoing = false;
  else if (txn.transaction_type === "WITHDRAWAL") outgoing = true;
  else if (txn.transaction_type === "PAYROLL") outgoing = true;
  else outgoing = txn.source_account === viewedAccountId;

  return {
    id: txn.id,
    description: txn.description || TRANSACTION_TYPE_LABELS[txn.transaction_type] || "Transaction",
    category: TRANSACTION_TYPE_LABELS[txn.transaction_type] || txn.transaction_type,
    amount: Number(txn.amount),
    timestamp: formatTimestamp(txn.created_at),
    createdAt: txn.created_at,
    isOutgoing: outgoing,
    status: txn.status,
    reference: txn.reference,
  };
}

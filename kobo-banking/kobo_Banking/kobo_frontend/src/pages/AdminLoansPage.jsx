import React, { useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X, CheckCircle2, XCircle, Banknote, Filter, ChevronRight, RefreshCcw,
} from "lucide-react";
import { COLORS, FONT, SHADOW, S } from "../styles/theme";
import { formatNaira, formatTimestamp } from "../utils/helpers";
import * as loansApi from "../api/loans";
import { SkeletonRows } from "../components/Skeleton";

const STATUS_OPTIONS = [
  "", "SUBMITTED", "PENDING_REVIEW", "ELIGIBLE", "APPROVED", "DISBURSED",
  "ACTIVE", "OVERDUE", "COMPLETED", "REJECTED", "CANCELLED",
];

const LOAN_TYPE_OPTIONS = [
  "", "PERSONAL", "SALARY_ADVANCE", "BUSINESS", "EDUCATION", "EMERGENCY", "VEHICLE",
];

const STATUS_COLOR = {
  SUBMITTED: COLORS.blue, PENDING_REVIEW: COLORS.blue, ELIGIBLE: COLORS.blue,
  APPROVED: COLORS.green, DISBURSED: COLORS.green, ACTIVE: COLORS.green,
  OVERDUE: COLORS.red, REJECTED: COLORS.red,
  COMPLETED: COLORS.ink, CANCELLED: COLORS.mutedLight,
};

function StatusBadge({ status }) {
  const color = STATUS_COLOR[status] || COLORS.muted;
  return (
    <span style={{
      display: "inline-block", fontSize: 11, fontWeight: 700, letterSpacing: "0.02em",
      color, background: color + "18", padding: "4px 10px", borderRadius: 20,
      textTransform: "capitalize", whiteSpace: "nowrap",
    }}>
      {status?.replace(/_/g, " ").toLowerCase()}
    </span>
  );
}

export function AdminLoansPage() {
  const [loans, setLoans] = useState(null);
  const [count, setCount] = useState(0);
  const [statusFilter, setStatusFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [error, setError] = useState("");
  const [selectedLoanId, setSelectedLoanId] = useState(null);

  const load = useCallback(async () => {
    setError("");
    try {
      const params = {};
      if (statusFilter) params.status = statusFilter;
      if (typeFilter) params.loan_type = typeFilter;
      const data = await loansApi.adminListLoans(params);
      setLoans(data.results || []);
      setCount(data.count ?? (data.results || []).length);
    } catch (err) {
      setError(err.message || "Couldn't load loan applications.");
      setLoans([]);
    }
  }, [statusFilter, typeFilter]);

  useEffect(() => { load(); }, [load]);

  return (
    <div style={{ display: "grid", gap: 24 }}>
      <div style={{ ...S.pageHeader, display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 12 }}>
        <div>
          <h1 style={S.pageHeading}>Loan applications</h1>
          <p style={S.pageSubheading}>{loans === null ? "Loading…" : `${count} loan${count !== 1 ? "s" : ""} in the system`}</p>
        </div>
        <button onClick={load} style={refreshBtnStyle}>
          <RefreshCcw size={13} /> Refresh
        </button>
      </div>

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, color: COLORS.muted, fontSize: 12.5, fontWeight: 600 }}>
          <Filter size={13} /> Filter
        </div>
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} style={selectStyle}>
          <option value="">All statuses</option>
          {STATUS_OPTIONS.filter(Boolean).map(s => (
            <option key={s} value={s}>{s.replace(/_/g, " ")}</option>
          ))}
        </select>
        <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)} style={selectStyle}>
          <option value="">All loan types</option>
          {LOAN_TYPE_OPTIONS.filter(Boolean).map(t => (
            <option key={t} value={t}>{t.replace(/_/g, " ")}</option>
          ))}
        </select>
      </div>

      {error && <div style={{ background: "#FEF2F2", border: "1px solid #FECACA", borderRadius: 12, padding: "10px 14px", fontSize: 13, color: "#B91C1C" }}>{error}</div>}

      <div style={{ background: "#fff", borderRadius: 16, border: `1px solid ${COLORS.border}`, overflow: "hidden" }}>
        {loans === null ? (
          <SkeletonRows count={5} />
        ) : loans.length === 0 ? (
          <div style={{ padding: 40, textAlign: "center", color: COLORS.muted, fontSize: 13.5 }}>No loan applications match this filter.</div>
        ) : (
          loans.map((l, i) => (
            <button
              key={l.id}
              onClick={() => setSelectedLoanId(l.id)}
              style={{
                display: "flex", alignItems: "center", gap: 14, padding: "14px 20px", width: "100%",
                border: "none", background: "transparent", cursor: "pointer", textAlign: "left",
                borderBottom: i < loans.length - 1 ? `1px solid ${COLORS.borderLight}` : "none",
              }}
            >
              <div style={{ width: 34, height: 34, borderRadius: 10, background: "#FFFBEB", display: "grid", placeItems: "center", flexShrink: 0 }}>
                <Banknote size={15} color="#D97706" />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 600, fontSize: 13.5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {l.product_name || l.loan_type} · {l.reference}
                </div>
                <div style={{ fontSize: 12, color: COLORS.muted }}>
                  {formatTimestamp(l.created_at)} · {l.tenor_months} months
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontWeight: 700, fontSize: 13.5 }}>{formatNaira(l.amount_approved ?? l.amount_requested, false)}</div>
                <div style={{ marginTop: 4 }}><StatusBadge status={l.status} /></div>
              </div>
              <ChevronRight size={16} color={COLORS.mutedLight} />
            </button>
          ))
        )}
      </div>

      <AnimatePresence>
        {selectedLoanId && (
          <AdminLoanDetailModal
            loanId={selectedLoanId}
            onClose={() => setSelectedLoanId(null)}
            onChanged={() => { load(); }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function AdminLoanDetailModal({ loanId, onClose, onChanged }) {
  const [loan, setLoan] = useState(null);
  const [error, setError] = useState("");
  const [actionMode, setActionMode] = useState(null); // null | "approve" | "reject"
  const [approvedAmount, setApprovedAmount] = useState("");
  const [note, setNote] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setError("");
    try {
      const data = await loansApi.adminGetLoan(loanId);
      setLoan(data);
      setApprovedAmount(data.amount_approved || data.amount_requested || "");
    } catch (err) {
      setError(err.message || "Couldn't load loan detail.");
    }
  }, [loanId]);

  useEffect(() => { load(); }, [load]);

  async function handleApprove(e) {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      await loansApi.adminApproveLoan(loanId, approvedAmount, note);
      await load();
      setActionMode(null);
      onChanged();
    } catch (err) {
      setError(err.message || "Couldn't approve this loan.");
    } finally { setBusy(false); }
  }

  async function handleReject(e) {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      await loansApi.adminRejectLoan(loanId, reason);
      await load();
      setActionMode(null);
      onChanged();
    } catch (err) {
      setError(err.message || "Couldn't reject this loan.");
    } finally { setBusy(false); }
  }

  async function handleDisburse() {
    setBusy(true); setError("");
    try {
      await loansApi.adminDisburseLoan(loanId);
      await load();
      onChanged();
    } catch (err) {
      setError(err.message || "Couldn't disburse this loan.");
    } finally { setBusy(false); }
  }

  const rows = loan ? [
    { label: "Reference", value: loan.reference },
    { label: "Purpose", value: loan.purpose || "—" },
    { label: "Account", value: loan.account_number || "—" },
    { label: "Amount requested", value: formatNaira(loan.amount_requested) },
    { label: "Amount approved", value: loan.amount_approved ? formatNaira(loan.amount_approved) : "—" },
    { label: "Tenor", value: `${loan.tenor_months} months` },
    { label: "Interest", value: `${loan.interest_rate ?? "—"}% (${loan.interest_type?.replace(/_/g, " ").toLowerCase() || "—"})` },
    { label: "Repayment frequency", value: loan.repayment_frequency?.replace(/_/g, " ").toLowerCase() || "—" },
    { label: "Processing fee", value: loan.processing_fee ? formatNaira(loan.processing_fee) : "—" },
    { label: "Total repayable", value: loan.total_repayable ? formatNaira(loan.total_repayable) : "—" },
    { label: "Outstanding balance", value: loan.outstanding_balance ? formatNaira(loan.outstanding_balance) : "—" },
    { label: "Risk level", value: loan.risk_level || "—" },
    { label: "Credit score", value: loan.credit_score ?? "—" },
    { label: "Debt-to-income", value: loan.debt_to_income_ratio ? `${loan.debt_to_income_ratio}%` : "—" },
    { label: "Rejection reason", value: loan.rejection_reason || "—" },
    { label: "Submitted", value: loan.submitted_at ? formatTimestamp(loan.submitted_at) : "—" },
    { label: "Reviewed", value: loan.reviewed_at ? formatTimestamp(loan.reviewed_at) : "—" },
    { label: "Approved", value: loan.approved_at ? formatTimestamp(loan.approved_at) : "—" },
    { label: "Disbursed", value: loan.disbursed_at ? formatTimestamp(loan.disbursed_at) : "—" },
    { label: "Due", value: loan.due_at ? formatTimestamp(loan.due_at) : "—" },
  ] : [];

  const canApproveOrReject = loan && ["SUBMITTED", "PENDING_REVIEW", "ELIGIBLE"].includes(loan.status);
  const canDisburse = loan && loan.status === "APPROVED";

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      onClick={onClose}
      style={{ position: "fixed", inset: 0, background: "rgba(10,22,40,0.5)", zIndex: 100, display: "grid", placeItems: "center", padding: 20 }}
    >
      <motion.div
        initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }}
        onClick={e => e.stopPropagation()}
        style={{ background: "#fff", borderRadius: 20, padding: 26, width: "100%", maxWidth: 480, maxHeight: "85vh", overflowY: "auto", boxShadow: SHADOW.cardHover }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700, fontFamily: FONT.display }}>
              {loan?.product?.name || loan?.loan_type || "Loan"}
            </h3>
            {loan && <div style={{ marginTop: 6 }}><StatusBadge status={loan.status} /></div>}
          </div>
          <button onClick={onClose} style={{ background: "#F3F3F0", border: "none", borderRadius: 8, width: 30, height: 30, cursor: "pointer", flexShrink: 0 }}><X size={15} /></button>
        </div>

        {!loan && !error && <SkeletonRows count={4} />}
        {error && <div style={{ fontSize: 13, color: "#B91C1C", marginBottom: 12 }}>{error}</div>}

        {loan && (
          <>
            <div style={{ display: "grid", gap: 0, marginBottom: 18, border: `1px solid ${COLORS.borderLight}`, borderRadius: 14, overflow: "hidden" }}>
              {rows.map((r, i) => (
                <div key={r.label} style={{ display: "flex", justifyContent: "space-between", gap: 10, padding: "10px 14px", borderBottom: i < rows.length - 1 ? `1px solid ${COLORS.borderLight}` : "none" }}>
                  <span style={{ fontSize: 12.5, color: COLORS.muted }}>{r.label}</span>
                  <span style={{ fontSize: 12.5, fontWeight: 600, textAlign: "right", textTransform: r.label === "Risk level" ? "capitalize" : "none" }}>{r.value}</span>
                </div>
              ))}
            </div>

            {actionMode === "approve" && (
              <form onSubmit={handleApprove} style={{ display: "grid", gap: 10, marginBottom: 14 }}>
                <label style={{ fontSize: 12.5, fontWeight: 600 }}>Approved amount</label>
                <input type="number" min="1" step="0.01" value={approvedAmount} onChange={e => setApprovedAmount(e.target.value)} style={inputStyle} required />
                <label style={{ fontSize: 12.5, fontWeight: 600 }}>Note (optional)</label>
                <input value={note} onChange={e => setNote(e.target.value)} style={inputStyle} maxLength={255} />
                <div style={{ display: "flex", gap: 10 }}>
                  <button type="button" onClick={() => setActionMode(null)} style={secondaryBtnStyle}>Cancel</button>
                  <button type="submit" disabled={busy} style={{ ...primaryBtnStyle, background: COLORS.green }}>{busy ? "Approving…" : "Confirm approval"}</button>
                </div>
              </form>
            )}

            {actionMode === "reject" && (
              <form onSubmit={handleReject} style={{ display: "grid", gap: 10, marginBottom: 14 }}>
                <label style={{ fontSize: 12.5, fontWeight: 600 }}>Reason for rejection</label>
                <input value={reason} onChange={e => setReason(e.target.value)} style={inputStyle} maxLength={255} required />
                <div style={{ display: "flex", gap: 10 }}>
                  <button type="button" onClick={() => setActionMode(null)} style={secondaryBtnStyle}>Cancel</button>
                  <button type="submit" disabled={busy} style={{ ...primaryBtnStyle, background: COLORS.red }}>{busy ? "Rejecting…" : "Confirm rejection"}</button>
                </div>
              </form>
            )}

            {!actionMode && (
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                {canApproveOrReject && (
                  <>
                    <button onClick={() => setActionMode("approve")} style={{ ...primaryBtnStyle, background: COLORS.green, flex: 1 }}>
                      <CheckCircle2 size={14} /> Approve
                    </button>
                    <button onClick={() => setActionMode("reject")} style={{ ...primaryBtnStyle, background: COLORS.red, flex: 1 }}>
                      <XCircle size={14} /> Reject
                    </button>
                  </>
                )}
                {canDisburse && (
                  <button onClick={handleDisburse} disabled={busy} style={{ ...primaryBtnStyle, background: COLORS.ink, flex: 1 }}>
                    <Banknote size={14} /> {busy ? "Disbursing…" : "Disburse"}
                  </button>
                )}
                {!canApproveOrReject && !canDisburse && (
                  <div style={{ fontSize: 12.5, color: COLORS.muted, padding: "6px 2px" }}>No back-office action available for this status.</div>
                )}
              </div>
            )}
          </>
        )}
      </motion.div>
    </motion.div>
  );
}

const selectStyle = {
  padding: "8px 12px", borderRadius: 10, border: `1.5px solid ${COLORS.border}`,
  fontSize: 12.5, background: "#fff", color: COLORS.ink, outline: "none", cursor: "pointer",
};

const refreshBtnStyle = {
  display: "flex", alignItems: "center", gap: 7, padding: "9px 16px", borderRadius: 12,
  fontSize: 13, fontWeight: 600, cursor: "pointer", border: `1.5px solid ${COLORS.border}`,
  background: "#fff", color: COLORS.ink,
};

const inputStyle = {
  width: "100%", padding: "10px 13px", borderRadius: 10, border: `1.5px solid ${COLORS.border}`,
  fontSize: 13.5, background: "#FAFAF8", outline: "none", boxSizing: "border-box",
};

const primaryBtnStyle = {
  display: "flex", alignItems: "center", justifyContent: "center", gap: 7,
  padding: "11px", borderRadius: 12, border: "none", color: "#fff",
  fontWeight: 600, fontSize: 13, cursor: "pointer",
};

const secondaryBtnStyle = {
  flex: 1, padding: "11px", borderRadius: 12, border: `1.5px solid ${COLORS.border}`,
  background: "#fff", color: COLORS.ink, fontWeight: 600, fontSize: 13, cursor: "pointer",
};

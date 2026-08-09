import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, CheckCircle2, Circle, Clock, XCircle } from "lucide-react";
import { COLORS, FONT, SHADOW } from "../../styles/theme";
import { formatNaira } from "../../utils/helpers";
import { useAuth } from "../../context/AuthContext";
import * as loansApi from "../../api/loans";

const STATUS_META = {
  DRAFT:           { label: "Draft",           color: COLORS.mutedLight },
  SUBMITTED:       { label: "Submitted",       color: COLORS.blue },
  PENDING_REVIEW:  { label: "Pending Review",  color: COLORS.blue },
  ELIGIBLE:        { label: "Under Review",    color: COLORS.blue },
  REJECTED:        { label: "Rejected",        color: COLORS.red },
  APPROVED:        { label: "Approved",        color: COLORS.green },
  DISBURSED:       { label: "Disbursed",       color: COLORS.green },
  ACTIVE:          { label: "Active",          color: COLORS.green },
  OVERDUE:         { label: "Overdue",         color: COLORS.red },
  COMPLETED:       { label: "Completed",       color: COLORS.ink },
  CANCELLED:       { label: "Cancelled",       color: COLORS.mutedLight },
};

const SCHEDULE_STATUS_ICON = {
  PENDING:         { icon: Circle,        color: COLORS.mutedLight },
  PARTIALLY_PAID:  { icon: Clock,         color: COLORS.blue },
  PAID:            { icon: CheckCircle2,  color: COLORS.green },
  OVERDUE:         { icon: XCircle,       color: COLORS.red },
};

export function LoanDetailView({ loanId, onBack, onChanged }) {
  const { accounts } = useAuth();

  const [loan, setLoan] = useState(null);
  const [schedule, setSchedule] = useState([]);
  const [repayments, setRepayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [repayAccount, setRepayAccount] = useState("");
  const [repayAmount, setRepayAmount] = useState("");
  const [repaying, setRepaying] = useState(false);
  const [repayError, setRepayError] = useState("");
  const [cancelling, setCancelling] = useState(false);

  async function load() {
    setLoading(true);
    setError("");
    try {
      const [loanData, scheduleData, repaymentsData] = await Promise.all([
        loansApi.getLoan(loanId),
        loansApi.getSchedule(loanId),
        loansApi.getRepayments(loanId).catch(() => ({ results: [] })),
      ]);
      setLoan(loanData);
      setSchedule(scheduleData.results || scheduleData || []);
      setRepayments(repaymentsData.results || repaymentsData || []);
    } catch (err) {
      setError(err.message || "Couldn't load this loan.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, [loanId]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (accounts.length && !repayAccount) setRepayAccount(accounts[0].id);
  }, [accounts]); // eslint-disable-line react-hooks/exhaustive-deps

  const nextInstallment = schedule.find(s => s.status === "PENDING" || s.status === "PARTIALLY_PAID" || s.status === "OVERDUE");

  useEffect(() => {
    if (nextInstallment && !repayAmount) setRepayAmount(String(nextInstallment.balance_due));
  }, [nextInstallment]); // eslint-disable-line react-hooks/exhaustive-deps

  async function handleRepay() {
    setRepayError("");
    const amountNum = parseFloat(repayAmount);
    if (!amountNum || amountNum <= 0) { setRepayError("Enter a valid amount."); return; }

    setRepaying(true);
    try {
      await loansApi.repay(loanId, repayAccount, amountNum);
      await load();
      onChanged?.();
    } catch (err) {
      setRepayError(err.message || "Repayment failed. Please try again.");
    } finally {
      setRepaying(false);
    }
  }

  async function handleCancel() {
    setCancelling(true);
    try {
      await loansApi.cancelLoan(loanId);
      await load();
      onChanged?.();
    } catch (err) {
      setError(err.message || "Couldn't cancel this application.");
    } finally {
      setCancelling(false);
    }
  }

  if (loading) {
    return <div style={{ padding: 40, textAlign: "center", color: COLORS.muted, fontSize: 13.5 }}>Loading loan…</div>;
  }

  if (error || !loan) {
    return (
      <div style={{ display: "grid", gap: 20 }}>
        <BackButton onBack={onBack} />
        <div style={{ padding: 32, textAlign: "center", color: "#B91C1C", fontSize: 13.5 }}>{error || "Loan not found."}</div>
      </div>
    );
  }

  const statusMeta = STATUS_META[loan.status] || { label: loan.status, color: COLORS.muted };
  const progressPct = loan.total_repayable > 0
    ? Math.min(100, Math.round((Number(loan.total_repaid) / Number(loan.total_repayable)) * 100))
    : 0;

  const canCancel = ["SUBMITTED", "PENDING_REVIEW", "ELIGIBLE"].includes(loan.status);
  const canRepay = ["ACTIVE", "OVERDUE"].includes(loan.status);

  return (
    <div style={{ display: "grid", gap: 24, maxWidth: 760 }}>
      <BackButton onBack={onBack} />

      <div style={{ background: COLORS.ink, color: "#fff", borderRadius: 22, padding: "30px 32px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12 }}>
          <div>
            <div style={{ fontSize: 12, color: "#9DB0C8" }}>{loan.reference}</div>
            <div style={{ fontFamily: FONT.display, fontSize: 24, fontWeight: 700, marginTop: 4 }}>
              {loan.product?.name || loan.loan_type}
            </div>
          </div>
          <span style={{
            padding: "6px 14px", borderRadius: 20, fontSize: 12.5, fontWeight: 600,
            background: "rgba(255,255,255,0.12)", color: "#fff", display: "flex", alignItems: "center", gap: 6,
          }}>
            <span style={{ width: 7, height: 7, borderRadius: 7, background: statusMeta.color }} />
            {statusMeta.label}
          </span>
        </div>

        {(loan.status === "ACTIVE" || loan.status === "OVERDUE" || loan.status === "COMPLETED") && (
          <div style={{ marginTop: 26 }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, color: "#9DB0C8", marginBottom: 8 }}>
              <span>Repaid {formatNaira(loan.total_repaid)}</span>
              <span>of {formatNaira(loan.total_repayable)}</span>
            </div>
            <div style={{ height: 8, borderRadius: 8, background: "rgba(255,255,255,0.12)", overflow: "hidden" }}>
              <motion.div
                initial={{ width: 0 }} animate={{ width: `${progressPct}%` }}
                transition={{ duration: 0.8, ease: "easeOut" }}
                style={{ height: "100%", background: COLORS.green, borderRadius: 8 }}
              />
            </div>
            <div style={{ fontSize: 26, fontWeight: 700, fontFamily: FONT.display, marginTop: 16 }}>
              {formatNaira(loan.outstanding_balance)} <span style={{ fontSize: 13, fontWeight: 500, color: "#9DB0C8" }}>outstanding</span>
            </div>
          </div>
        )}

        {loan.status === "REJECTED" && loan.rejection_reason && (
          <div style={{ marginTop: 18, fontSize: 13.5, color: "#FCA5A5" }}>Reason: {loan.rejection_reason}</div>
        )}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 12 }}>
        <MiniStat label="Requested" value={formatNaira(loan.amount_requested)} />
        <MiniStat label="Approved" value={loan.amount_approved ? formatNaira(loan.amount_approved) : "—"} />
        <MiniStat label="Tenor" value={`${loan.tenor_months} months`} />
        <MiniStat label="Interest rate" value={`${loan.interest_rate}% p.a.`} />
      </div>

      {canRepay && (
        <div style={{ background: "#fff", borderRadius: 18, border: `1px solid ${COLORS.border}`, boxShadow: SHADOW.card, padding: 24 }}>
          <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 16 }}>Make a repayment</div>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <select value={repayAccount} onChange={e => setRepayAccount(e.target.value)} style={inputStyle}>
              {accounts.map(a => (
                <option key={a.id} value={a.id}>{a.account_type} · {a.account_number} · {formatNaira(a.available_balance, false)}</option>
              ))}
            </select>
            <input
              value={repayAmount}
              onChange={e => setRepayAmount(e.target.value.replace(/[^0-9.]/g, ""))}
              placeholder="Amount"
              style={{ ...inputStyle, width: 160 }}
            />
            <button onClick={handleRepay} disabled={repaying} style={primaryButtonStyle(repaying)}>
              {repaying ? "Processing…" : "Repay"}
            </button>
          </div>
          {nextInstallment && (
            <div style={{ fontSize: 12.5, color: COLORS.muted, marginTop: 10 }}>
              Next installment due {nextInstallment.due_date}: {formatNaira(nextInstallment.balance_due)}
            </div>
          )}
          {repayError && <div style={{ fontSize: 12.5, color: "#B91C1C", marginTop: 10 }}>{repayError}</div>}
        </div>
      )}

      {canCancel && (
        <button
          onClick={handleCancel}
          disabled={cancelling}
          style={{ justifySelf: "start", padding: "10px 18px", borderRadius: 12, border: `1.5px solid ${COLORS.border}`, background: "transparent", fontSize: 13.5, fontWeight: 600, cursor: "pointer", color: COLORS.red }}
        >
          {cancelling ? "Cancelling…" : "Cancel application"}
        </button>
      )}

      {schedule.length > 0 && (
        <div>
          <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 12 }}>Repayment schedule</div>
          <div style={{ background: "#fff", borderRadius: 18, border: `1px solid ${COLORS.border}`, boxShadow: SHADOW.card, overflow: "hidden" }}>
            {schedule.map((item) => {
              const meta = SCHEDULE_STATUS_ICON[item.status] || SCHEDULE_STATUS_ICON.PENDING;
              const Icon = meta.icon;
              return (
                <div key={item.id} style={{ display: "flex", alignItems: "center", gap: 14, padding: "14px 20px", borderBottom: `1px solid ${COLORS.borderLight}` }}>
                  <Icon size={17} color={meta.color} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: 13.5 }}>Installment {item.installment_number}</div>
                    <div style={{ fontSize: 12, color: COLORS.mutedLight }}>Due {item.due_date}</div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontWeight: 700, fontSize: 13.5 }}>{formatNaira(item.total_due)}</div>
                    <div style={{ fontSize: 11.5, color: meta.color, fontWeight: 600 }}>{item.status.replace("_", " ")}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {repayments.length > 0 && (
        <div>
          <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 12 }}>Repayment history</div>
          <div style={{ background: "#fff", borderRadius: 18, border: `1px solid ${COLORS.border}`, boxShadow: SHADOW.card, overflow: "hidden" }}>
            {repayments.map((r) => (
              <div key={r.id} style={{ display: "flex", justifyContent: "space-between", padding: "14px 20px", borderBottom: `1px solid ${COLORS.borderLight}`, fontSize: 13.5 }}>
                <span style={{ color: COLORS.muted }}>{r.reference}</span>
                <span style={{ fontWeight: 700 }}>{formatNaira(r.amount)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function BackButton({ onBack }) {
  return (
    <button onClick={onBack} style={{ display: "flex", alignItems: "center", gap: 6, background: "none", border: "none", color: COLORS.muted, fontSize: 13.5, fontWeight: 600, cursor: "pointer", padding: 0, width: "fit-content" }}>
      <ArrowLeft size={15} /> Back to loans
    </button>
  );
}

function MiniStat({ label, value }) {
  return (
    <div style={{ background: "#fff", borderRadius: 14, border: `1px solid ${COLORS.border}`, padding: "14px 16px" }}>
      <div style={{ fontSize: 11.5, color: COLORS.mutedLight, marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: 15, fontWeight: 700 }}>{value}</div>
    </div>
  );
}

const inputStyle = {
  padding: "11px 14px", borderRadius: 12, border: `1.5px solid ${COLORS.border}`,
  fontSize: 13.5, color: COLORS.ink, background: "#FAFAF8", outline: "none",
};

function primaryButtonStyle(disabled) {
  return {
    padding: "11px 22px", borderRadius: 12, border: "none",
    background: disabled ? COLORS.border : COLORS.ink, color: disabled ? COLORS.muted : "#fff",
    fontSize: 13.5, fontWeight: 600, cursor: disabled ? "not-allowed" : "pointer",
  };
}

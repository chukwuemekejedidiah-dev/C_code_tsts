import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, ArrowRight, CheckCircle, XCircle } from "lucide-react";
import { COLORS, FONT } from "../../styles/theme";
import { formatNaira } from "../../utils/helpers";
import { useAuth } from "../../context/AuthContext";
import * as loansApi from "../../api/loans";

const fadeSlide = {
  initial: { opacity: 0, x: 16 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -16 },
  transition: { duration: 0.18 },
};

export function LoanApplyFlow({ product, onDone, onCancel }) {
  const { accounts } = useAuth();

  const [step, setStep] = useState(1);
  const [amount, setAmount] = useState("");
  const [tenor, setTenor] = useState(product.min_tenor_months);
  const [purpose, setPurpose] = useState("");
  const [account, setAccount] = useState(accounts[0]?.id || "");

  const [quote, setQuote] = useState(null);
  const [quoteLoading, setQuoteLoading] = useState(false);

  const [eligibility, setEligibility] = useState(null);
  const [checkingEligibility, setCheckingEligibility] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [result, setResult] = useState(null); // the created loan, on success

  const amountNum = parseFloat(amount.replace(/,/g, "")) || 0;
  const canStep1 = amountNum >= Number(product.min_amount) && amountNum <= Number(product.max_amount);

  useEffect(() => {
    if (!canStep1) { setQuote(null); return; }
    let cancelled = false;
    setQuoteLoading(true);
    const timer = setTimeout(() => {
      loansApi.calculate(product.loan_type, amountNum, tenor)
        .then(q => { if (!cancelled) setQuote(q); })
        .catch(() => { if (!cancelled) setQuote(null); })
        .finally(() => { if (!cancelled) setQuoteLoading(false); });
    }, 350);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [amountNum, tenor, canStep1, product.loan_type]);

  function handleAmount(e) {
    const raw = e.target.value.replace(/[^0-9]/g, "");
    setAmount(raw ? Number(raw).toLocaleString() : "");
  }

  async function goToEligibility() {
    setStep(2);
    setCheckingEligibility(true);
    try {
      const result = await loansApi.checkEligibility(product.loan_type, amountNum, tenor);
      setEligibility(result);
    } catch (err) {
      setEligibility({ is_eligible: false, reasons: [err.message || "Couldn't check eligibility."] });
    } finally {
      setCheckingEligibility(false);
    }
  }

  async function submit() {
    setSubmitting(true);
    setSubmitError("");
    try {
      const loan = await loansApi.apply({
        loan_type: product.loan_type,
        account_id: account,
        amount: amountNum,
        tenor_months: tenor,
        purpose,
      });
      setResult(loan);
      setStep(4);
    } catch (err) {
      setSubmitError(err.message || "Application failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div style={{ display: "grid", gap: 24, maxWidth: 560 }}>
      <button onClick={onCancel} style={{ display: "flex", alignItems: "center", gap: 6, background: "none", border: "none", color: COLORS.muted, fontSize: 13.5, fontWeight: 600, cursor: "pointer", padding: 0, width: "fit-content" }}>
        <ArrowLeft size={15} /> Back
      </button>

      <div>
        <h1 style={{ fontFamily: FONT.display, fontSize: 22, fontWeight: 700, margin: 0 }}>{product.name}</h1>
        <p style={{ fontSize: 13, color: COLORS.mutedLight, marginTop: 4 }}>{product.description}</p>
      </div>

      <div style={{ background: "#fff", borderRadius: 20, border: `1px solid ${COLORS.border}`, padding: 28 }}>
        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div key="s1" {...fadeSlide}>
              <FieldLabel>How much do you need?</FieldLabel>
              <div style={{ position: "relative", marginBottom: 8 }}>
                <span style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", fontWeight: 700 }}>₦</span>
                <input value={amount} onChange={handleAmount} inputMode="numeric" style={{ ...inputStyle, paddingLeft: 30, fontSize: 20, fontWeight: 700 }} placeholder="0" />
              </div>
              <div style={{ fontSize: 12, color: COLORS.mutedLight, marginBottom: 20 }}>
                Between {formatNaira(product.min_amount, false)} and {formatNaira(product.max_amount, false)}
              </div>

              <FieldLabel>Tenor: {tenor} month{tenor > 1 ? "s" : ""}</FieldLabel>
              <input
                type="range"
                min={product.min_tenor_months}
                max={product.max_tenor_months}
                value={tenor}
                onChange={e => setTenor(Number(e.target.value))}
                style={{ width: "100%", marginBottom: 20 }}
              />

              {canStep1 && (
                <div style={{ background: "#FAFAF8", borderRadius: 14, padding: 16, marginBottom: 20 }}>
                  {quoteLoading && <div style={{ fontSize: 12.5, color: COLORS.mutedLight }}>Calculating…</div>}
                  {!quoteLoading && quote && (
                    <>
                      <SummaryRow label="Monthly installment" value={formatNaira(quote.installment_amount)} />
                      <SummaryRow label="Total interest" value={formatNaira(quote.total_interest)} />
                      <SummaryRow label="Total repayable" value={formatNaira(quote.total_repayable)} />
                      <SummaryRow label="Processing fee" value={formatNaira(quote.processing_fee)} />
                    </>
                  )}
                </div>
              )}

              <PrimaryBtn disabled={!canStep1} onClick={goToEligibility}>Continue</PrimaryBtn>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div key="s2" {...fadeSlide}>
              <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 16 }}>Checking eligibility…</div>

              {checkingEligibility && (
                <div style={{ fontSize: 13.5, color: COLORS.muted, padding: "20px 0" }}>Reviewing your account and identity verification…</div>
              )}

              {!checkingEligibility && eligibility && eligibility.is_eligible && (
                <>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, color: COLORS.green, marginBottom: 16 }}>
                    <CheckCircle size={20} /> <span style={{ fontWeight: 600, fontSize: 14 }}>You're eligible for this loan</span>
                  </div>
                  <SummaryRow label="Estimated credit score" value={eligibility.credit_score} />
                  <SummaryRow label="Risk band" value={eligibility.risk_level} />
                  <div style={{ height: 16 }} />
                  <PrimaryBtn onClick={() => setStep(3)}>Continue</PrimaryBtn>
                </>
              )}

              {!checkingEligibility && eligibility && !eligibility.is_eligible && (
                <>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, color: COLORS.red, marginBottom: 12 }}>
                    <XCircle size={20} /> <span style={{ fontWeight: 600, fontSize: 14 }}>Not eligible right now</span>
                  </div>
                  <ul style={{ margin: 0, paddingLeft: 20, fontSize: 13, color: COLORS.muted, display: "grid", gap: 6 }}>
                    {eligibility.reasons.map((reason, i) => <li key={i}>{reason}</li>)}
                  </ul>
                  <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
                    <SecondaryBtn onClick={() => setStep(1)}>Adjust amount</SecondaryBtn>
                    <SecondaryBtn onClick={onCancel}>Close</SecondaryBtn>
                  </div>
                </>
              )}
            </motion.div>
          )}

          {step === 3 && (
            <motion.div key="s3" {...fadeSlide}>
              <FieldLabel>Disbursement account</FieldLabel>
              <select value={account} onChange={e => setAccount(e.target.value)} style={inputStyle}>
                {accounts.map(a => (
                  <option key={a.id} value={a.id}>{a.account_type} · {a.account_number}</option>
                ))}
              </select>

              <FieldLabel style={{ marginTop: 20 }}>What's this loan for?</FieldLabel>
              <input value={purpose} onChange={e => setPurpose(e.target.value)} placeholder="e.g. Home renovation" style={inputStyle} />

              <div style={{ background: "#FAFAF8", borderRadius: 14, padding: 16, margin: "20px 0" }}>
                <SummaryRow label="Amount" value={formatNaira(amountNum)} />
                <SummaryRow label="Tenor" value={`${tenor} months`} />
                {quote && <SummaryRow label="Total repayable" value={formatNaira(quote.total_repayable)} />}
              </div>

              {submitError && <div style={{ fontSize: 13, color: "#B91C1C", marginBottom: 12 }}>{submitError}</div>}

              <div style={{ display: "flex", gap: 10 }}>
                <SecondaryBtn onClick={() => setStep(2)}>Back</SecondaryBtn>
                <PrimaryBtn disabled={submitting || !purpose || !account} onClick={submit}>
                  {submitting ? "Submitting…" : "Submit application"}
                </PrimaryBtn>
              </div>
            </motion.div>
          )}

          {step === 4 && result && (
            <motion.div key="s4" {...fadeSlide} style={{ textAlign: "center" }}>
              <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 260, damping: 18 }} style={{ display: "flex", justifyContent: "center", marginBottom: 16 }}>
                <CheckCircle size={56} color={COLORS.green} strokeWidth={1.4} />
              </motion.div>
              <div style={{ fontSize: 19, fontWeight: 700, marginBottom: 6 }}>Application submitted</div>
              <div style={{ fontSize: 13.5, color: COLORS.muted, marginBottom: 4 }}>
                Your {product.name} application for {formatNaira(amountNum)} is being reviewed.
              </div>
              <div style={{ fontSize: 12, color: COLORS.mutedLight, marginBottom: 24 }}>Ref: {result.reference}</div>
              <PrimaryBtn onClick={() => onDone(result)}>View my loan</PrimaryBtn>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function FieldLabel({ children, style }) {
  return <label style={{ display: "block", fontSize: 12.5, fontWeight: 600, color: COLORS.ink, marginBottom: 7, ...style }}>{children}</label>;
}

function SummaryRow({ label, value }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", fontSize: 13.5 }}>
      <span style={{ color: COLORS.muted }}>{label}</span>
      <span style={{ fontWeight: 600 }}>{value}</span>
    </div>
  );
}

function PrimaryBtn({ children, onClick, disabled }) {
  return (
    <motion.button
      whileTap={!disabled ? { scale: 0.98 } : {}}
      onClick={onClick}
      disabled={disabled}
      style={{
        width: "100%", padding: "13px", borderRadius: 13, border: "none", marginTop: 8,
        background: disabled ? COLORS.border : COLORS.ink, color: disabled ? COLORS.muted : "#fff",
        fontSize: 14.5, fontWeight: 600, cursor: disabled ? "not-allowed" : "pointer",
        display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
      }}
    >
      {children} {!disabled && <ArrowRight size={15} />}
    </motion.button>
  );
}

function SecondaryBtn({ children, onClick }) {
  return (
    <button type="button" onClick={onClick} style={{ flex: 1, padding: "12px", borderRadius: 12, border: `1.5px solid ${COLORS.border}`, background: "transparent", fontSize: 14, fontWeight: 600, cursor: "pointer" }}>
      {children}
    </button>
  );
}

const inputStyle = {
  width: "100%", padding: "11px 14px", borderRadius: 12,
  border: `1.5px solid ${COLORS.border}`, fontSize: 14,
  color: COLORS.ink, background: "#FAFAF8", outline: "none",
  boxSizing: "border-box", marginBottom: 4,
};

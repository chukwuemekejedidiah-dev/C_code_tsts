import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Banknote, Briefcase, GraduationCap, Siren, Wallet2, Car } from "lucide-react";
import { COLORS, FONT, SHADOW, S } from "../styles/theme";
import { formatNaira } from "../utils/helpers";
import * as loansApi from "../api/loans";
import { LoanApplyFlow } from "./loans/LoanApplyFlow";
import { LoanDetailView } from "./loans/LoanDetailView";

const PRODUCT_ICONS = {
  PERSONAL: Wallet2,
  SALARY_ADVANCE: Banknote,
  BUSINESS: Briefcase,
  EDUCATION: GraduationCap,
  EMERGENCY: Siren,
  VEHICLE: Car,
};

const STATUS_COLOR = {
  ELIGIBLE: COLORS.blue, SUBMITTED: COLORS.blue, PENDING_REVIEW: COLORS.blue,
  APPROVED: COLORS.green, DISBURSED: COLORS.green, ACTIVE: COLORS.green,
  OVERDUE: COLORS.red, REJECTED: COLORS.red, COMPLETED: COLORS.ink, CANCELLED: COLORS.mutedLight,
};

export function LoansPage() {
  const [view, setView] = useState("hub"); // "hub" | "apply" | "detail"
  const [products, setProducts] = useState([]);
  const [currentLoan, setCurrentLoan] = useState(undefined); // undefined = loading, null = none
  const [history, setHistory] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [selectedLoanId, setSelectedLoanId] = useState(null);
  const [error, setError] = useState("");

  async function loadHub() {
    setError("");
    try {
      const [productsData, current, historyData] = await Promise.all([
        loansApi.listProducts(),
        loansApi.getCurrentLoan(),
        loansApi.listLoans({ page_size: 10 }),
      ]);
      setProducts(productsData.results || productsData || []);
      setCurrentLoan(current);
      setHistory((historyData.results || []).filter(l => !current || l.id !== current.id));
    } catch (err) {
      setError(err.message || "Couldn't load loans.");
      setCurrentLoan(null);
    }
  }

  useEffect(() => { loadHub(); }, []);

  if (view === "apply" && selectedProduct) {
    return (
      <LoanApplyFlow
        product={selectedProduct}
        onCancel={() => setView("hub")}
        onDone={(loan) => { setSelectedLoanId(loan.id); setView("detail"); loadHub(); }}
      />
    );
  }

  if (view === "detail" && selectedLoanId) {
    return (
      <LoanDetailView
        loanId={selectedLoanId}
        onBack={() => { setView("hub"); loadHub(); }}
        onChanged={loadHub}
      />
    );
  }

  return (
    <div style={{ display: "grid", gap: 28 }}>
      <div style={S.pageHeader}>
        <h1 style={S.pageHeading}>Loans</h1>
        <p style={S.pageSubheading}>Borrow with transparent rates and no hidden fees</p>
      </div>

      {error && <div style={{ fontSize: 13.5, color: "#B91C1C" }}>{error}</div>}

      {currentLoan === undefined && (
        <div style={{ padding: 32, textAlign: "center", color: COLORS.muted, fontSize: 13.5 }}>Loading…</div>
      )}

      {currentLoan && (
        <CurrentLoanCard loan={currentLoan} onView={() => { setSelectedLoanId(currentLoan.id); setView("detail"); }} />
      )}

      {currentLoan === null && (
        <div>
          <div style={S.sectionHeaderRow}>
            <div>
              <h2 style={S.sectionTitle}>Choose a loan</h2>
              <div style={S.sectionSubtitle}>Pick the product that fits what you need</div>
            </div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 16 }}>
            {products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onApply={() => { setSelectedProduct(product); setView("apply"); }}
              />
            ))}
          </div>
        </div>
      )}

      {history.length > 0 && (
        <div>
          <div style={S.sectionHeaderRow}>
            <div>
              <h2 style={S.sectionTitle}>Loan history</h2>
              <div style={S.sectionSubtitle}>Past and previous applications</div>
            </div>
          </div>
          <div style={S.transactionListCard}>
            {history.map((loan) => (
              <button
                key={loan.id}
                onClick={() => { setSelectedLoanId(loan.id); setView("detail"); }}
                style={{ ...S.transactionRow, width: "100%", background: "none", border: "none", borderBottom: `1px solid ${COLORS.borderLight}`, cursor: "pointer", textAlign: "left" }}
              >
                <div style={{ flex: 1 }}>
                  <div style={S.transactionName}>{loan.product_name || loan.loan_type}</div>
                  <div style={S.transactionMeta}>{loan.reference}</div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={S.transactionAmount}>{formatNaira(loan.amount_requested)}</div>
                  <div style={{ fontSize: 11.5, fontWeight: 600, color: STATUS_COLOR[loan.status] || COLORS.muted }}>
                    {loan.status.replace("_", " ")}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function CurrentLoanCard({ loan, onView }) {
  const progressPct = loan.total_repayable > 0
    ? Math.min(100, Math.round((Number(loan.total_repaid) / Number(loan.total_repayable)) * 100))
    : 0;

  const showsProgress = ["ACTIVE", "OVERDUE", "COMPLETED"].includes(loan.status);

  return (
    <motion.button
      onClick={onView}
      whileHover={{ y: -2 }}
      style={{
        textAlign: "left", cursor: "pointer", border: "none",
        background: COLORS.ink, color: "#fff", borderRadius: 22, padding: "28px 30px",
        display: "grid", gap: 16,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <div style={{ fontSize: 12, color: "#9DB0C8" }}>Your loan · {loan.reference}</div>
          <div style={{ fontFamily: FONT.display, fontSize: 21, fontWeight: 700, marginTop: 4 }}>
            {loan.product?.name || loan.loan_type}
          </div>
        </div>
        <span style={{ padding: "6px 14px", borderRadius: 20, fontSize: 12, fontWeight: 600, background: "rgba(255,255,255,0.12)" }}>
          {loan.status.replace("_", " ")}
        </span>
      </div>

      {showsProgress ? (
        <>
          <div style={{ height: 8, borderRadius: 8, background: "rgba(255,255,255,0.12)", overflow: "hidden" }}>
            <div style={{ height: "100%", width: `${progressPct}%`, background: COLORS.green, borderRadius: 8 }} />
          </div>
          <div style={{ fontSize: 24, fontWeight: 700, fontFamily: FONT.display }}>
            {formatNaira(loan.outstanding_balance)} <span style={{ fontSize: 13, fontWeight: 500, color: "#9DB0C8" }}>outstanding</span>
          </div>
        </>
      ) : (
        <div style={{ fontSize: 13.5, color: "#9DB0C8" }}>
          {formatNaira(loan.amount_requested)} requested · we'll notify you once it's reviewed.
        </div>
      )}
    </motion.button>
  );
}

function ProductCard({ product, onApply }) {
  const Icon = PRODUCT_ICONS[product.loan_type] || Wallet2;
  return (
    <motion.div whileHover={{ y: -3, boxShadow: SHADOW.cardHover }} style={{ background: "#fff", borderRadius: 18, border: `1px solid ${COLORS.border}`, boxShadow: SHADOW.card, padding: 22, display: "grid", gap: 12 }}>
      <span style={{ width: 40, height: 40, borderRadius: 12, background: COLORS.greenPale, display: "grid", placeItems: "center" }}>
        <Icon size={18} color={COLORS.green} />
      </span>
      <div>
        <div style={{ fontWeight: 700, fontSize: 15 }}>{product.name}</div>
        <div style={{ fontSize: 12.5, color: COLORS.mutedLight, marginTop: 3 }}>{product.description}</div>
      </div>
      <div style={{ fontSize: 12.5, color: COLORS.muted }}>
        {formatNaira(product.min_amount, false)} – {formatNaira(product.max_amount, false)} · {product.interest_rate}% p.a.
      </div>
      <button
        onClick={onApply}
        style={{ padding: "10px", borderRadius: 12, border: "none", background: COLORS.ink, color: "#fff", fontSize: 13.5, fontWeight: 600, cursor: "pointer" }}
      >
        Apply now
      </button>
    </motion.div>
  );
}

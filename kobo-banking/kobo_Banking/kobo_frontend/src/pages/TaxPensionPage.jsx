import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Plus, CheckCircle, X } from "lucide-react";
import { COLORS, FONT, SHADOW, S } from "../styles/theme";
import { formatNaira } from "../utils/helpers";
import * as businessApi from "../api/business";
import { SkeletonRows } from "../components/Skeleton";

const RECORD_TYPES = ["PAYE", "PENSION", "VAT", "NHF", "WHT"];

export function TaxPensionPage({ business }) {
  const [records, setRecords] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [error, setError] = useState("");
  const [remittingId, setRemittingId] = useState(null);

  async function load() {
    if (!business) return;
    try {
      const data = await businessApi.listTaxPensionRecords(business.id);
      setRecords(data.results || []);
    } catch (err) {
      setError(err.message || "Couldn't load tax & pension records.");
    }
  }

  useEffect(() => { load(); }, [business?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  async function remit(id) {
    setRemittingId(id);
    try {
      await businessApi.remitTaxPensionRecord(business.id, id);
      await load();
    } catch (err) {
      setError(err.message || "Couldn't mark as remitted.");
    } finally {
      setRemittingId(null);
    }
  }

  if (!business) return <div style={{ padding: 40, textAlign: "center", color: COLORS.muted }}>Register a business first from the Business tab.</div>;

  return (
    <div style={{ display: "grid", gap: 24 }}>
      <div style={{ ...S.pageHeader, display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
        <div>
          <h1 style={S.pageHeading}>Tax & Pension</h1>
          <p style={S.pageSubheading}>PAYE, pension, VAT, and other statutory records for {business.name}</p>
        </div>
        <button onClick={() => setShowModal(true)} style={{ display: "flex", alignItems: "center", gap: 7, padding: "9px 16px", borderRadius: 12, fontSize: 13, fontWeight: 600, border: "none", background: COLORS.ink, color: "#fff", cursor: "pointer" }}>
          <Plus size={14} /> New record
        </button>
      </div>

      {error && <div style={{ background: "#FEF2F2", border: "1px solid #FECACA", borderRadius: 12, padding: "10px 14px", fontSize: 13, color: "#B91C1C" }}>{error}</div>}

      <div style={{ background: "#fff", borderRadius: 16, border: `1px solid ${COLORS.border}`, overflow: "hidden" }}>
        {records === null ? (
          <SkeletonRows count={3} />
        ) : records.length === 0 ? (
          <div style={{ padding: 24, textAlign: "center", color: COLORS.muted, fontSize: 13.5 }}>No records yet.</div>
        ) : (
          records.map((r, i) => (
            <div key={r.id} style={{ display: "flex", alignItems: "center", gap: 14, padding: "14px 20px", borderBottom: i < records.length - 1 ? `1px solid ${COLORS.borderLight}` : "none" }}>
              <div style={{ width: 34, height: 34, borderRadius: 10, background: "#FEF3C7", display: "grid", placeItems: "center", fontWeight: 700, fontSize: 11, color: "#D97706" }}>
                {r.record_type}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600, fontSize: 13.5 }}>{r.period}</div>
                <div style={{ fontSize: 12, color: COLORS.muted }}>{r.status}</div>
              </div>
              <div style={{ fontWeight: 700, fontSize: 13.5, marginRight: 12 }}>{formatNaira(r.amount, false)}</div>
              {r.status === "PENDING" && (
                <button onClick={() => remit(r.id)} disabled={remittingId === r.id} style={{ display: "flex", alignItems: "center", gap: 6, background: COLORS.greenPale, color: COLORS.green, border: "none", borderRadius: 10, padding: "8px 12px", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>
                  <CheckCircle size={13} /> {remittingId === r.id ? "Marking…" : "Mark remitted"}
                </button>
              )}
            </div>
          ))
        )}
      </div>

      {showModal && <NewRecordModal business={business} onClose={() => setShowModal(false)} onCreated={() => { setShowModal(false); load(); }} />}
    </div>
  );
}

function NewRecordModal({ business, onClose, onCreated }) {
  const [recordType, setRecordType] = useState(RECORD_TYPES[0]);
  const [period, setPeriod] = useState("");
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function submit(e) {
    e.preventDefault();
    setLoading(true); setError("");
    try {
      await businessApi.createTaxPensionRecord(business.id, { record_type: recordType, period, amount });
      onCreated();
    } catch (err) {
      setError(err.message || "Couldn't create record.");
    } finally { setLoading(false); }
  }

  const inputStyle = { width: "100%", padding: "10px 13px", borderRadius: 10, border: `1.5px solid ${COLORS.border}`, fontSize: 13.5, background: "#FAFAF8", outline: "none", boxSizing: "border-box" };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(10,22,40,0.5)", zIndex: 100, display: "grid", placeItems: "center", padding: 20 }}>
      <motion.form onSubmit={submit} onClick={e => e.stopPropagation()} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} style={{ background: "#fff", borderRadius: 20, padding: 26, width: "100%", maxWidth: 400, display: "grid", gap: 12, boxShadow: SHADOW.cardHover }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700 }}>New tax/pension record</h3>
          <button type="button" onClick={onClose} style={{ background: "#F3F3F0", border: "none", borderRadius: 8, width: 30, height: 30, cursor: "pointer" }}><X size={15} /></button>
        </div>
        <select value={recordType} onChange={e => setRecordType(e.target.value)} style={inputStyle}>
          {RECORD_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <input placeholder="Period (YYYY-MM)" value={period} onChange={e => setPeriod(e.target.value)} style={inputStyle} required />
        <input type="number" placeholder="Amount" value={amount} onChange={e => setAmount(e.target.value)} style={inputStyle} required />
        {error && <div style={{ fontSize: 13, color: "#B91C1C" }}>{error}</div>}
        <button type="submit" disabled={loading} style={{ padding: "11px", borderRadius: 12, border: "none", background: COLORS.ink, color: "#fff", fontWeight: 600, cursor: "pointer" }}>
          {loading ? "Creating…" : "Create record"}
        </button>
      </motion.form>
    </motion.div>
  );
}

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Plus, X, FileText } from "lucide-react";
import { COLORS, FONT, SHADOW, S } from "../styles/theme";
import { formatNaira } from "../utils/helpers";
import * as businessApi from "../api/business";
import { SkeletonRows } from "../components/Skeleton";

const CONTRACT_TYPES = ["EMPLOYMENT", "SERVICE", "VENDOR", "PARTNERSHIP", "OTHER"];
const STATUSES = ["DRAFT", "ACTIVE", "EXPIRED", "TERMINATED"];

const STATUS_COLORS = { DRAFT: COLORS.mutedLight, ACTIVE: COLORS.green, EXPIRED: "#D97706", TERMINATED: "#DC2626" };

export function ContractsPage({ business }) {
  const [contracts, setContracts] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [error, setError] = useState("");

  async function load() {
    if (!business) return;
    try {
      const data = await businessApi.listContracts(business.id);
      setContracts(data.results || []);
    } catch (err) {
      setError(err.message || "Couldn't load contracts.");
    }
  }

  useEffect(() => { load(); }, [business?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  async function updateStatus(id, status) {
    try {
      await businessApi.updateContract(business.id, id, { status });
      await load();
    } catch (err) {
      setError(err.message || "Couldn't update contract.");
    }
  }

  if (!business) return <div style={{ padding: 40, textAlign: "center", color: COLORS.muted }}>Register a business first from the Business tab.</div>;

  return (
    <div style={{ display: "grid", gap: 24 }}>
      <div style={{ ...S.pageHeader, display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
        <div>
          <h1 style={S.pageHeading}>Contracts</h1>
          <p style={S.pageSubheading}>Vendor, service, and partnership agreements for {business.name}</p>
        </div>
        <button onClick={() => setShowModal(true)} style={{ display: "flex", alignItems: "center", gap: 7, padding: "9px 16px", borderRadius: 12, fontSize: 13, fontWeight: 600, border: "none", background: COLORS.ink, color: "#fff", cursor: "pointer" }}>
          <Plus size={14} /> New contract
        </button>
      </div>

      {error && <div style={{ background: "#FEF2F2", border: "1px solid #FECACA", borderRadius: 12, padding: "10px 14px", fontSize: 13, color: "#B91C1C" }}>{error}</div>}

      <div style={{ display: "grid", gap: 12 }}>
        {contracts === null ? (
          <div style={{ background: "#fff", borderRadius: 16, border: `1px solid ${COLORS.border}`, overflow: "hidden" }}>
            <SkeletonRows count={3} />
          </div>
        ) : contracts.length === 0 ? (
          <div style={{ padding: "32px 16px", textAlign: "center", color: COLORS.muted, fontSize: 13.5, background: "#fff", borderRadius: 16, border: `1px solid ${COLORS.border}` }}>No contracts yet.</div>
        ) : (
          contracts.map(c => (
            <div key={c.id} style={{ background: "#fff", borderRadius: 16, border: `1px solid ${COLORS.border}`, padding: 20 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
                <div style={{ display: "flex", gap: 12 }}>
                  <div style={{ width: 36, height: 36, borderRadius: 10, background: "#F3F3F0", display: "grid", placeItems: "center", flexShrink: 0 }}>
                    <FileText size={16} color={COLORS.muted} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14.5 }}>{c.title}</div>
                    <div style={{ fontSize: 12.5, color: COLORS.muted, marginTop: 2 }}>{c.counterparty_name} · {c.contract_type}</div>
                  </div>
                </div>
                <select value={c.status} onChange={e => updateStatus(c.id, e.target.value)} style={{ fontSize: 11.5, fontWeight: 600, color: STATUS_COLORS[c.status], background: STATUS_COLORS[c.status] + "18", border: "none", borderRadius: 20, padding: "5px 10px" }}>
                  {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div style={{ display: "flex", gap: 20, marginTop: 14, fontSize: 12.5, color: COLORS.muted }}>
                {c.value && <span>Value: {formatNaira(c.value, false)}</span>}
                <span>Starts: {c.start_date}</span>
                {c.end_date && <span>Ends: {c.end_date}</span>}
              </div>
            </div>
          ))
        )}
      </div>

      {showModal && <NewContractModal business={business} onClose={() => setShowModal(false)} onCreated={() => { setShowModal(false); load(); }} />}
    </div>
  );
}

function NewContractModal({ business, onClose, onCreated }) {
  const [form, setForm] = useState({ title: "", counterparty_name: "", contract_type: CONTRACT_TYPES[0], value: "", start_date: "", end_date: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setLoading(true); setError("");
    try {
      await businessApi.createContract(business.id, { ...form, value: form.value || null, end_date: form.end_date || null });
      onCreated();
    } catch (err) {
      setError(err.message || "Couldn't create contract.");
    } finally { setLoading(false); }
  }

  const inputStyle = { width: "100%", padding: "10px 13px", borderRadius: 10, border: `1.5px solid ${COLORS.border}`, fontSize: 13.5, background: "#FAFAF8", outline: "none", boxSizing: "border-box" };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(10,22,40,0.5)", zIndex: 100, display: "grid", placeItems: "center", padding: 20 }}>
      <motion.form onSubmit={submit} onClick={e => e.stopPropagation()} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} style={{ background: "#fff", borderRadius: 20, padding: 26, width: "100%", maxWidth: 420, display: "grid", gap: 10, boxShadow: SHADOW.cardHover }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700 }}>New contract</h3>
          <button type="button" onClick={onClose} style={{ background: "#F3F3F0", border: "none", borderRadius: 8, width: 30, height: 30, cursor: "pointer" }}><X size={15} /></button>
        </div>
        <input placeholder="Title" value={form.title} onChange={set("title")} style={inputStyle} required />
        <input placeholder="Counterparty name" value={form.counterparty_name} onChange={set("counterparty_name")} style={inputStyle} required />
        <select value={form.contract_type} onChange={set("contract_type")} style={inputStyle}>
          {CONTRACT_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <input type="number" placeholder="Value (optional)" value={form.value} onChange={set("value")} style={inputStyle} />
        <label style={{ fontSize: 12.5, fontWeight: 600 }}>Start date</label>
        <input type="date" value={form.start_date} onChange={set("start_date")} style={inputStyle} required />
        <label style={{ fontSize: 12.5, fontWeight: 600 }}>End date (optional)</label>
        <input type="date" value={form.end_date} onChange={set("end_date")} style={inputStyle} />
        {error && <div style={{ fontSize: 13, color: "#B91C1C" }}>{error}</div>}
        <button type="submit" disabled={loading} style={{ padding: "11px", borderRadius: 12, border: "none", background: COLORS.ink, color: "#fff", fontWeight: 600, cursor: "pointer" }}>
          {loading ? "Creating…" : "Create contract"}
        </button>
      </motion.form>
    </motion.div>
  );
}

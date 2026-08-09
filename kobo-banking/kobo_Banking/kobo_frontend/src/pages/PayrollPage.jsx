import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Plus, Users, PlayCircle, X, Pencil, Trash2 } from "lucide-react";
import { COLORS, FONT, SHADOW, S } from "../styles/theme";
import { formatNaira } from "../utils/helpers";
import * as businessApi from "../api/business";
import { SkeletonRows } from "../components/Skeleton";

export function PayrollPage({ business }) {
  const [employees, setEmployees] = useState(null);
  const [runs, setRuns] = useState(null);
  const [showEmployeeModal, setShowEmployeeModal] = useState(false);
  const [showRunModal, setShowRunModal] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState("");
  const [processingId, setProcessingId] = useState(null);

  async function load() {
    if (!business) return;
    try {
      const [empData, runData] = await Promise.all([
        businessApi.listEmployees(business.id),
        businessApi.listPayrollRuns(business.id),
      ]);
      setEmployees(empData.results || []);
      setRuns(runData.results || []);
    } catch (err) {
      setError(err.message || "Couldn't load payroll data.");
    }
  }

  useEffect(() => { load(); }, [business?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  async function processRun(runId) {
    setProcessingId(runId);
    setError("");
    try {
      await businessApi.processPayrollRun(business.id, runId);
      await load();
    } catch (err) {
      setError(err.message || "Couldn't process payroll run.");
    } finally {
      setProcessingId(null);
    }
  }

  async function removeEmployee(employeeId) {
    if (!window.confirm("Remove this employee? This can't be undone.")) return;
    setDeletingId(employeeId);
    setError("");
    try {
      await businessApi.deleteEmployee(business.id, employeeId);
      await load();
    } catch (err) {
      setError(err.message || "Couldn't remove employee.");
    } finally {
      setDeletingId(null);
    }
  }

  if (!business) return <EmptyBusinessState />;

  return (
    <div style={{ display: "grid", gap: 28 }}>
      <div style={{ ...S.pageHeader, display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 12 }}>
        <div>
          <h1 style={S.pageHeading}>Payroll</h1>
          <p style={S.pageSubheading}>{employees === null ? "Loading…" : `${employees.length} employee${employees.length !== 1 ? "s" : ""} at ${business.name}`}</p>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <ActionBtn onClick={() => setShowEmployeeModal(true)} icon={Users}>Add employee</ActionBtn>
          <ActionBtn onClick={() => setShowRunModal(true)} icon={Plus} primary>New payroll run</ActionBtn>
        </div>
      </div>

      {error && <div style={{ background: "#FEF2F2", border: "1px solid #FECACA", borderRadius: 12, padding: "10px 14px", fontSize: 13, color: "#B91C1C" }}>{error}</div>}

      <section>
        <div style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: 16, marginBottom: 12 }}>Employees</div>
        <div style={{ background: "#fff", borderRadius: 16, border: `1px solid ${COLORS.border}`, overflow: "hidden" }}>
          {employees === null ? (
            <SkeletonRows count={3} />
          ) : employees.length === 0 ? (
            <div style={{ padding: 24, textAlign: "center", color: COLORS.muted, fontSize: 13.5 }}>No employees yet.</div>
          ) : (
            employees.map((e, i) => (
              <div key={e.id} style={{ display: "flex", alignItems: "center", gap: 14, padding: "14px 20px", borderBottom: i < employees.length - 1 ? `1px solid ${COLORS.borderLight}` : "none" }}>
                <div style={{ width: 34, height: 34, borderRadius: 10, background: "#EEF2FF", display: "grid", placeItems: "center", fontWeight: 700, fontSize: 12, color: "#4F46E5" }}>
                  {e.first_name[0]}{e.last_name[0]}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: 13.5 }}>{e.full_name}</div>
                  <div style={{ fontSize: 12, color: COLORS.muted }}>{e.job_title || "—"} · {e.employment_status}</div>
                </div>
                <div style={{ fontWeight: 700, fontSize: 13.5 }}>{formatNaira(e.monthly_salary, false)}/mo</div>
                <button onClick={() => setEditingEmployee(e)} title="Edit" style={rowIconBtnStyle}>
                  <Pencil size={13} color={COLORS.muted} />
                </button>
                <button
                  onClick={() => removeEmployee(e.id)}
                  disabled={deletingId === e.id}
                  title="Remove"
                  style={rowIconBtnStyle}
                >
                  <Trash2 size={13} color={COLORS.red} />
                </button>
              </div>
            ))
          )}
        </div>
      </section>

      <section>
        <div style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: 16, marginBottom: 12 }}>Payroll runs</div>
        <div style={{ background: "#fff", borderRadius: 16, border: `1px solid ${COLORS.border}`, overflow: "hidden" }}>
          {runs === null ? (
            <SkeletonRows count={2} />
          ) : runs.length === 0 ? (
            <div style={{ padding: 24, textAlign: "center", color: COLORS.muted, fontSize: 13.5 }}>No payroll runs yet.</div>
          ) : (
            runs.map((r, i) => (
              <div key={r.id} style={{ display: "flex", alignItems: "center", gap: 14, padding: "14px 20px", borderBottom: i < runs.length - 1 ? `1px solid ${COLORS.borderLight}` : "none" }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: 13.5 }}>{r.period_start} → {r.period_end}</div>
                  <div style={{ fontSize: 12, color: COLORS.muted }}>{r.status} · {formatNaira(r.total_net, false)} net</div>
                </div>
                {r.status === "DRAFT" && (
                  <button onClick={() => processRun(r.id)} disabled={processingId === r.id} style={{ display: "flex", alignItems: "center", gap: 6, background: COLORS.ink, color: "#fff", border: "none", borderRadius: 10, padding: "8px 14px", fontSize: 12.5, fontWeight: 600, cursor: "pointer" }}>
                    <PlayCircle size={13} /> {processingId === r.id ? "Processing…" : "Process"}
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </section>

      {showEmployeeModal && <AddEmployeeModal business={business} onClose={() => setShowEmployeeModal(false)} onCreated={() => { setShowEmployeeModal(false); load(); }} />}
      {editingEmployee && <EditEmployeeModal business={business} employee={editingEmployee} onClose={() => setEditingEmployee(null)} onSaved={() => { setEditingEmployee(null); load(); }} />}
      {showRunModal && <NewRunModal business={business} onClose={() => setShowRunModal(false)} onCreated={() => { setShowRunModal(false); load(); }} />}
    </div>
  );
}

function AddEmployeeModal({ business, onClose, onCreated }) {
  const [form, setForm] = useState({ first_name: "", last_name: "", email: "", job_title: "", monthly_salary: "", bank_name: "", bank_account_number: "", date_joined: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setLoading(true); setError("");
    try {
      await businessApi.createEmployee(business.id, form);
      onCreated();
    } catch (err) {
      setError(err.message || "Couldn't add employee.");
    } finally { setLoading(false); }
  }

  return (
    <ModalShell title="Add employee" onClose={onClose}>
      <form onSubmit={submit} style={{ display: "grid", gap: 10 }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          <input placeholder="First name" value={form.first_name} onChange={set("first_name")} style={inputStyle} required />
          <input placeholder="Last name" value={form.last_name} onChange={set("last_name")} style={inputStyle} required />
        </div>
        <input type="email" placeholder="Email" value={form.email} onChange={set("email")} style={inputStyle} required />
        <input placeholder="Job title" value={form.job_title} onChange={set("job_title")} style={inputStyle} />
        <input type="number" placeholder="Monthly salary" value={form.monthly_salary} onChange={set("monthly_salary")} style={inputStyle} required />
        <input placeholder="Bank name" value={form.bank_name} onChange={set("bank_name")} style={inputStyle} required />
        <input placeholder="Bank account number" value={form.bank_account_number} onChange={set("bank_account_number")} style={inputStyle} required />
        <input type="date" value={form.date_joined} onChange={set("date_joined")} style={inputStyle} required />
        {error && <div style={{ fontSize: 13, color: "#B91C1C" }}>{error}</div>}
        <button type="submit" disabled={loading} style={submitStyle}>{loading ? "Adding…" : "Add employee"}</button>
      </form>
    </ModalShell>
  );
}

function EditEmployeeModal({ business, employee, onClose, onSaved }) {
  const EMPLOYMENT_STATUSES = ["ACTIVE", "SUSPENDED", "TERMINATED"];
  const [form, setForm] = useState({
    first_name: employee.first_name || "",
    last_name: employee.last_name || "",
    email: employee.email || "",
    job_title: employee.job_title || "",
    department: employee.department || "",
    monthly_salary: employee.monthly_salary || "",
    bank_name: employee.bank_name || "",
    bank_account_number: employee.bank_account_number || "",
    employment_status: employee.employment_status || "ACTIVE",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setLoading(true); setError("");
    try {
      await businessApi.updateEmployee(business.id, employee.id, form);
      onSaved();
    } catch (err) {
      setError(err.message || "Couldn't update employee.");
    } finally { setLoading(false); }
  }

  return (
    <ModalShell title="Edit employee" onClose={onClose}>
      <form onSubmit={submit} style={{ display: "grid", gap: 10 }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          <input placeholder="First name" value={form.first_name} onChange={set("first_name")} style={inputStyle} required />
          <input placeholder="Last name" value={form.last_name} onChange={set("last_name")} style={inputStyle} required />
        </div>
        <input type="email" placeholder="Email" value={form.email} onChange={set("email")} style={inputStyle} required />
        <input placeholder="Job title" value={form.job_title} onChange={set("job_title")} style={inputStyle} />
        <input placeholder="Department" value={form.department} onChange={set("department")} style={inputStyle} />
        <input type="number" placeholder="Monthly salary" value={form.monthly_salary} onChange={set("monthly_salary")} style={inputStyle} required />
        <input placeholder="Bank name" value={form.bank_name} onChange={set("bank_name")} style={inputStyle} required />
        <input placeholder="Bank account number" value={form.bank_account_number} onChange={set("bank_account_number")} style={inputStyle} required />
        <label style={{ fontSize: 12.5, fontWeight: 600 }}>Employment status</label>
        <select value={form.employment_status} onChange={set("employment_status")} style={inputStyle}>
          {EMPLOYMENT_STATUSES.map(s => <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</option>)}
        </select>
        {error && <div style={{ fontSize: 13, color: "#B91C1C" }}>{error}</div>}
        <button type="submit" disabled={loading} style={submitStyle}>{loading ? "Saving…" : "Save changes"}</button>
      </form>
    </ModalShell>
  );
}

function NewRunModal({ business, onClose, onCreated }) {
  const [periodStart, setPeriodStart] = useState("");
  const [periodEnd, setPeriodEnd] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function submit(e) {
    e.preventDefault();
    setLoading(true); setError("");
    try {
      await businessApi.createPayrollRun(business.id, { period_start: periodStart, period_end: periodEnd });
      onCreated();
    } catch (err) {
      setError(err.message || "Couldn't create payroll run.");
    } finally { setLoading(false); }
  }

  return (
    <ModalShell title="New payroll run" onClose={onClose}>
      <form onSubmit={submit} style={{ display: "grid", gap: 10 }}>
        <label style={{ fontSize: 12.5, fontWeight: 600 }}>Period start</label>
        <input type="date" value={periodStart} onChange={e => setPeriodStart(e.target.value)} style={inputStyle} required />
        <label style={{ fontSize: 12.5, fontWeight: 600 }}>Period end</label>
        <input type="date" value={periodEnd} onChange={e => setPeriodEnd(e.target.value)} style={inputStyle} required />
        {error && <div style={{ fontSize: 13, color: "#B91C1C" }}>{error}</div>}
        <button type="submit" disabled={loading} style={submitStyle}>{loading ? "Creating…" : "Create run"}</button>
      </form>
    </ModalShell>
  );
}

function ModalShell({ title, onClose, children }) {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(10,22,40,0.5)", zIndex: 100, display: "grid", placeItems: "center", padding: 20 }}>
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} onClick={e => e.stopPropagation()} style={{ background: "#fff", borderRadius: 20, padding: 26, width: "100%", maxWidth: 420, boxShadow: SHADOW.cardHover }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700 }}>{title}</h3>
          <button onClick={onClose} style={{ background: "#F3F3F0", border: "none", borderRadius: 8, width: 30, height: 30, cursor: "pointer" }}><X size={15} /></button>
        </div>
        {children}
      </motion.div>
    </motion.div>
  );
}

function ActionBtn({ onClick, icon: Icon, children, primary }) {
  return (
    <button onClick={onClick} style={{ display: "flex", alignItems: "center", gap: 7, padding: "9px 16px", borderRadius: 12, fontSize: 13, fontWeight: 600, cursor: "pointer", border: primary ? "none" : `1.5px solid ${COLORS.border}`, background: primary ? COLORS.ink : "#fff", color: primary ? "#fff" : COLORS.ink }}>
      <Icon size={14} /> {children}
    </button>
  );
}

function EmptyBusinessState() {
  return <div style={{ padding: 40, textAlign: "center", color: COLORS.muted, fontSize: 14 }}>Register a business first from the Business tab.</div>;
}

const inputStyle = { width: "100%", padding: "10px 13px", borderRadius: 10, border: `1.5px solid ${COLORS.border}`, fontSize: 13.5, background: "#FAFAF8", outline: "none", boxSizing: "border-box" };
const submitStyle = { padding: "11px", borderRadius: 12, border: "none", background: COLORS.ink, color: "#fff", fontWeight: 600, cursor: "pointer" };
const rowIconBtnStyle = { width: 30, height: 30, borderRadius: 9, border: `1px solid ${COLORS.borderLight}`, background: "#fff", display: "grid", placeItems: "center", cursor: "pointer", flexShrink: 0 };

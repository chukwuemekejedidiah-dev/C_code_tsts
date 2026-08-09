import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  LogOut, Shield, ChevronRight, User, CreditCard, Users2,
  BadgeCheck, Mail, Phone, Fingerprint, Pencil, X,
} from "lucide-react";
import { COLORS, FONT, SHADOW } from "../styles/theme";
import { useAuth } from "../context/AuthContext";
import { formatNaira } from "../utils/helpers";
import * as customersApi from "../api/customers";

const GENDER_OPTIONS = ["MALE", "FEMALE", "OTHER"];

const TIER_LABEL = {
  TIER_1: "Tier 1",
  TIER_2: "Tier 2",
  TIER_3: "Tier 3",
};

export function ProfilePage({ onLogout, onNavigate }) {
  const { customer, user, accounts, refreshCustomer } = useAuth();
  const [open, setOpen] = useState("info"); // "info" | "kin" | "banks"
  const [editSection, setEditSection] = useState(null); // null | "info" | "kin"

  function toggle(id) { setOpen(o => o === id ? null : id); }

  const fullName = customer ? [customer.first_name, customer.middle_name, customer.last_name].filter(Boolean).join(" ") : "—";
  const initials = customer ? `${customer.first_name?.[0] || ""}${customer.last_name?.[0] || ""}`.toUpperCase() : "—";
  const customerId = customer?.id ? customer.id.split("-")[0].toUpperCase() : "—";

  const verifications = [
    { label: "Email", verified: !!user?.is_email_verified, icon: Mail },
    { label: "Phone", verified: !!user?.is_phone_verified, icon: Phone },
    { label: "BVN", verified: !!customer?.is_bvn_verified, icon: BadgeCheck },
    { label: "NIN", verified: !!customer?.is_nin_verified, icon: Fingerprint },
  ];
  const fullyVerified = verifications.every(v => v.verified);

  const infoRows = [
    { label: "First name", value: customer?.first_name || "—" },
    { label: "Middle name", value: customer?.middle_name || "—" },
    { label: "Last name", value: customer?.last_name || "—" },
    { label: "Email", value: user?.email || "—" },
    { label: "Phone", value: customer?.phone_number || "—" },
    { label: "Date of birth", value: customer?.date_of_birth || "—" },
    { label: "Gender", value: customer?.gender ? customer.gender.charAt(0) + customer.gender.slice(1).toLowerCase() : "—" },
    { label: "Occupation", value: customer?.occupation || "—" },
    { label: "Address", value: customer?.address || "—" },
  ];

  const kinRows = [
    { label: "Full name", value: customer?.next_of_kin_name || "Not added" },
    { label: "Phone number", value: customer?.next_of_kin_phone || "Not added" },
    { label: "Relationship", value: customer?.next_of_kin_relationship || "Not added" },
  ];

  return (
    <div style={{ display: "grid", gap: 22, maxWidth: 600 }}>

      {/* identity card */}
      <div style={{ background: COLORS.ink, borderRadius: 22, padding: "28px 28px", boxShadow: SHADOW.card, position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", top: -60, right: -40, width: 220, height: 220, borderRadius: "50%", background: "radial-gradient(circle, rgba(22,163,74,0.25), transparent 60%)", pointerEvents: "none" }} />
        <div style={{ position: "relative", display: "flex", alignItems: "center", gap: 20, marginBottom: 20 }}>
          <div style={{ width: 64, height: 64, borderRadius: 18, background: "rgba(255,255,255,0.12)", color: "#fff", display: "grid", placeItems: "center", fontWeight: 700, fontSize: 20, flexShrink: 0, fontFamily: FONT.display }}>
            {initials}
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 700, fontSize: 18, letterSpacing: "-0.02em", color: "#fff", marginBottom: 3 }}>{fullName}</div>
            <div style={{ fontSize: 13, color: "#9DB0C8" }}>{user?.email || "—"}</div>
          </div>
        </div>

        <div style={{ position: "relative", display: "flex", flexWrap: "wrap", gap: 10 }}>
          <InfoPill label="Customer ID" value={customerId} />
          <InfoPill label="Tier" value={TIER_LABEL[customer?.tier] || "Tier 1"} />
          <InfoPill
            label="Verification"
            value={fullyVerified ? "Fully verified" : "In progress"}
            accent={fullyVerified ? COLORS.green : "#F59E0B"}
          />
        </div>
      </div>

      {/* verification badges */}
      <div style={{ background: "#fff", borderRadius: 18, border: `1px solid ${COLORS.border}`, boxShadow: SHADOW.card, padding: "18px 20px" }}>
        <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 14 }}>Identity verification</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))", gap: 12 }}>
          {verifications.map(v => (
            <div key={v.label} style={{ display: "flex", alignItems: "center", gap: 9 }}>
              <span style={{
                width: 30, height: 30, borderRadius: 9, flexShrink: 0, display: "grid", placeItems: "center",
                background: v.verified ? COLORS.greenPale : COLORS.canvasDark,
              }}>
                <v.icon size={14} color={v.verified ? COLORS.green : COLORS.mutedLight} />
              </span>
              <div>
                <div style={{ fontSize: 12.5, fontWeight: 600 }}>{v.label}</div>
                <div style={{ fontSize: 11, color: v.verified ? COLORS.green : COLORS.mutedLight, fontWeight: 600 }}>
                  {v.verified ? "Verified" : "Not verified"}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Account section */}
      <SectionHeader>Account</SectionHeader>

      <AccordionCard
        id="info" open={open === "info"} onToggle={() => toggle("info")}
        icon={User} label="Personal information" sub="Name, contact details, address"
        onEdit={() => { setOpen("info"); setEditSection("info"); }}
      >
        {editSection === "info" ? (
          <EditInfoForm
            customer={customer}
            onCancel={() => setEditSection(null)}
            onSaved={async () => { await refreshCustomer(); setEditSection(null); }}
          />
        ) : (
          <div style={{ display: "grid", gap: 0 }}>
            {infoRows.map((row, i) => (
              <div key={row.label} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 20px", borderBottom: i < infoRows.length - 1 ? `1px solid ${COLORS.borderLight}` : "none" }}>
                <span style={{ fontSize: 13, color: COLORS.muted }}>{row.label}</span>
                <span style={{ fontSize: 13.5, fontWeight: 600, color: COLORS.ink, textAlign: "right", maxWidth: "60%" }}>{row.value}</span>
              </div>
            ))}
          </div>
        )}
      </AccordionCard>

      <AccordionCard
        id="kin" open={open === "kin"} onToggle={() => toggle("kin")}
        icon={Users2} label="Next of kin" sub="Who we contact in an emergency"
        onEdit={() => { setOpen("kin"); setEditSection("kin"); }}
      >
        {editSection === "kin" ? (
          <EditKinForm
            customer={customer}
            onCancel={() => setEditSection(null)}
            onSaved={async () => { await refreshCustomer(); setEditSection(null); }}
          />
        ) : (
          <div style={{ display: "grid", gap: 0 }}>
            {kinRows.map((row, i) => (
              <div key={row.label} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 20px", borderBottom: i < kinRows.length - 1 ? `1px solid ${COLORS.borderLight}` : "none" }}>
                <span style={{ fontSize: 13, color: COLORS.muted }}>{row.label}</span>
                <span style={{ fontSize: 13.5, fontWeight: 600, color: COLORS.ink }}>{row.value}</span>
              </div>
            ))}
          </div>
        )}
      </AccordionCard>

      <AccordionCard
        id="banks" open={open === "banks"} onToggle={() => toggle("banks")}
        icon={CreditCard} label="Your accounts" sub={`${accounts.length} account${accounts.length !== 1 ? "s" : ""} at Kɔbo`}
      >
        <div>
          {accounts.length === 0 ? (
            <div style={{ padding: "16px 20px", fontSize: 13, color: COLORS.muted }}>No accounts yet.</div>
          ) : (
            accounts.map((account, i) => (
              <div key={account.id} style={{ display: "flex", alignItems: "center", gap: 14, padding: "13px 20px", borderBottom: i < accounts.length - 1 ? `1px solid ${COLORS.borderLight}` : "none" }}>
                <div style={{ width: 36, height: 36, borderRadius: 10, background: COLORS.ink, display: "grid", placeItems: "center", flexShrink: 0 }}>
                  <span style={{ color: "#fff", fontWeight: 700, fontSize: 11 }}>{account.account_type[0]}</span>
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: 13.5 }}>{account.account_type} Account</div>
                  <div style={{ fontSize: 12, color: COLORS.muted, marginTop: 1 }}>{account.account_number} · {account.currency}</div>
                </div>
                <div style={{ fontWeight: 700, fontSize: 13 }}>{formatNaira(account.available_balance, false)}</div>
              </div>
            ))
          )}
        </div>
      </AccordionCard>

      {/* Security summary - links to the real Security page rather than duplicating it */}
      <SectionHeader>Security</SectionHeader>

      <motion.button
        whileHover={{ y: -2 }}
        onClick={() => onNavigate?.("security")}
        style={{ display: "flex", alignItems: "center", gap: 14, background: "#fff", border: `1px solid ${COLORS.border}`, boxShadow: SHADOW.card, borderRadius: 18, padding: "16px 20px", cursor: "pointer", textAlign: "left" }}
      >
        <span style={{ width: 38, height: 38, borderRadius: 11, background: COLORS.greenPale, display: "grid", placeItems: "center", flexShrink: 0 }}>
          <Shield size={17} color={COLORS.green} />
        </span>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 600, fontSize: 14 }}>Security & privacy</div>
          <div style={{ fontSize: 12, color: COLORS.mutedLight, marginTop: 2 }}>
            {customer?.has_transaction_pin ? "Transaction PIN active" : "Set up your transaction PIN"} · manage devices, password, and sessions
          </div>
        </div>
        <ChevronRight size={16} color={COLORS.mutedLight} />
      </motion.button>

      {/* logout */}
      <motion.button
        whileTap={{ scale: 0.97 }}
        whileHover={{ background: "#FFF1F2" }}
        style={{ display: "flex", alignItems: "center", gap: 9, background: "#fff", border: `1.5px solid ${COLORS.red}22`, borderRadius: 14, padding: "13px 20px", fontSize: 14, fontWeight: 600, color: COLORS.red, cursor: "pointer", fontFamily: FONT.body, transition: "background 0.15s", width: "fit-content" }}
        onClick={onLogout}
      >
        <LogOut size={16} />
        Sign out
      </motion.button>
    </div>
  );
}

function InfoPill({ label, value, accent }) {
  return (
    <div style={{ background: "rgba(255,255,255,0.08)", borderRadius: 12, padding: "8px 14px" }}>
      <div style={{ fontSize: 10.5, color: "#9DB0C8", textTransform: "uppercase", letterSpacing: "0.06em" }}>{label}</div>
      <div style={{ fontSize: 13.5, fontWeight: 700, color: accent || "#fff", marginTop: 2 }}>{value}</div>
    </div>
  );
}

function SectionHeader({ children }) {
  return <div style={{ fontSize: 11.5, fontWeight: 700, color: COLORS.muted, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: -8 }}>{children}</div>;
}

function AccordionCard({ id, open, onToggle, icon: Icon, label, sub, children, onEdit }) {
  return (
    <div style={{ background: "#fff", borderRadius: 18, border: `1px solid ${COLORS.border}`, boxShadow: SHADOW.card, overflow: "hidden" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "15px 20px" }}>
        <div onClick={onToggle} style={{ display: "flex", alignItems: "center", gap: 14, flex: 1, cursor: "pointer", minWidth: 0 }}>
          <span style={{ width: 36, height: 36, borderRadius: 10, background: COLORS.canvasDark, display: "grid", placeItems: "center", flexShrink: 0 }}>
            <Icon size={16} color={COLORS.muted} />
          </span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 600, fontSize: 14 }}>{label}</div>
            <div style={{ fontSize: 12, color: COLORS.mutedLight, marginTop: 2 }}>{sub}</div>
          </div>
        </div>
        {onEdit && (
          <button
            onClick={(e) => { e.stopPropagation(); onEdit(); }}
            title="Edit"
            style={{ width: 30, height: 30, borderRadius: 9, border: `1px solid ${COLORS.borderLight}`, background: "#fff", display: "grid", placeItems: "center", cursor: "pointer", flexShrink: 0 }}
          >
            <Pencil size={13} color={COLORS.muted} />
          </button>
        )}
        <motion.div onClick={onToggle} animate={{ rotate: open ? 90 : 0 }} transition={{ duration: 0.18 }} style={{ cursor: "pointer" }}>
          <ChevronRight size={16} color={COLORS.mutedLight} />
        </motion.div>
      </div>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22 }} style={{ overflow: "hidden", borderTop: `1px solid ${COLORS.borderLight}` }}>
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function EditInfoForm({ customer, onCancel, onSaved }) {
  const [form, setForm] = useState({
    phone_number: customer?.phone_number || "",
    address: customer?.address || "",
    gender: customer?.gender || "",
    occupation: customer?.occupation || "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setLoading(true); setError("");
    try {
      await customersApi.updateMyProfile(form);
      await onSaved();
    } catch (err) {
      setError(err.message || "Couldn't update your details.");
    } finally { setLoading(false); }
  }

  return (
    <form onSubmit={submit} style={{ display: "grid", gap: 10, padding: "16px 20px" }}>
      <FormLabel>Phone number</FormLabel>
      <input value={form.phone_number} onChange={set("phone_number")} style={fieldStyle} />
      <FormLabel>Address</FormLabel>
      <input value={form.address} onChange={set("address")} style={fieldStyle} />
      <FormLabel>Gender</FormLabel>
      <select value={form.gender} onChange={set("gender")} style={fieldStyle}>
        <option value="">Select gender</option>
        {GENDER_OPTIONS.map(g => <option key={g} value={g}>{g.charAt(0) + g.slice(1).toLowerCase()}</option>)}
      </select>
      <FormLabel>Occupation</FormLabel>
      <input value={form.occupation} onChange={set("occupation")} style={fieldStyle} />
      {error && <div style={{ fontSize: 13, color: "#B91C1C" }}>{error}</div>}
      <div style={{ display: "flex", gap: 10, marginTop: 4 }}>
        <button type="button" onClick={onCancel} style={cancelBtnStyle}>Cancel</button>
        <button type="submit" disabled={loading} style={saveBtnStyle}>{loading ? "Saving…" : "Save changes"}</button>
      </div>
    </form>
  );
}

function EditKinForm({ customer, onCancel, onSaved }) {
  const [form, setForm] = useState({
    next_of_kin_name: customer?.next_of_kin_name || "",
    next_of_kin_phone: customer?.next_of_kin_phone || "",
    next_of_kin_relationship: customer?.next_of_kin_relationship || "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setLoading(true); setError("");
    try {
      await customersApi.updateMyProfile(form);
      await onSaved();
    } catch (err) {
      setError(err.message || "Couldn't update next of kin.");
    } finally { setLoading(false); }
  }

  return (
    <form onSubmit={submit} style={{ display: "grid", gap: 10, padding: "16px 20px" }}>
      <FormLabel>Full name</FormLabel>
      <input value={form.next_of_kin_name} onChange={set("next_of_kin_name")} style={fieldStyle} />
      <FormLabel>Phone number</FormLabel>
      <input value={form.next_of_kin_phone} onChange={set("next_of_kin_phone")} style={fieldStyle} />
      <FormLabel>Relationship</FormLabel>
      <input value={form.next_of_kin_relationship} onChange={set("next_of_kin_relationship")} style={fieldStyle} />
      {error && <div style={{ fontSize: 13, color: "#B91C1C" }}>{error}</div>}
      <div style={{ display: "flex", gap: 10, marginTop: 4 }}>
        <button type="button" onClick={onCancel} style={cancelBtnStyle}>Cancel</button>
        <button type="submit" disabled={loading} style={saveBtnStyle}>{loading ? "Saving…" : "Save changes"}</button>
      </div>
    </form>
  );
}

function FormLabel({ children }) {
  return <label style={{ fontSize: 12, fontWeight: 600, color: COLORS.muted }}>{children}</label>;
}

const fieldStyle = {
  width: "100%", padding: "10px 13px", borderRadius: 10, border: `1.5px solid ${COLORS.border}`,
  fontSize: 13.5, background: "#FAFAF8", outline: "none", boxSizing: "border-box",
};

const cancelBtnStyle = {
  flex: 1, padding: "11px", borderRadius: 12, border: `1.5px solid ${COLORS.border}`,
  background: "#fff", color: COLORS.ink, fontWeight: 600, fontSize: 13, cursor: "pointer",
};

const saveBtnStyle = {
  flex: 2, padding: "11px", borderRadius: 12, border: "none",
  background: COLORS.ink, color: "#fff", fontWeight: 600, fontSize: 13, cursor: "pointer",
};

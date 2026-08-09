import React, { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, CheckCircle, Users, Hash, Star, Trash2, Pencil, Plus, X } from "lucide-react";
import { COLORS, FONT, SHADOW, S } from "../styles/theme";
import { formatNaira } from "../utils/helpers";
import { useAuth } from "../context/AuthContext";
import * as transactionsApi from "../api/transactions";
import * as beneficiariesApi from "../api/beneficiaries";
import * as businessApi from "../api/business";

// Kobo only moves money between Kobo accounts today - there's no
// external-bank NIP rail in the backend yet, so this only supports
// transferring to another Kobo account number (your own, a saved
// beneficiary's, or anyone else's 10-digit Kobo account number).
export function TransferPage({ business }) {
  const isBusiness = !!business;
  const { accounts: personalAccounts, refreshAccounts, customer } = useAuth();

  const [businessAccounts, setBusinessAccounts] = useState([]);
  const accounts = isBusiness ? businessAccounts : personalAccounts;

  const [step, setStep]                 = useState(1);
  const [sourceAccount, setSourceAccount] = useState("");
  const [destMode, setDestMode]         = useState("beneficiary"); // "beneficiary" | "manual"
  const [beneficiaries, setBeneficiaries] = useState([]);
  const [selectedBeneficiary, setSelectedBeneficiary] = useState(null);
  const [destAccount, setDestAccount]   = useState("");
  const [amount, setAmount]             = useState("");
  const [narration, setNarration]       = useState("");
  const [pin, setPin]                   = useState("");
  const [submitting, setSubmitting]     = useState(false);
  const [error, setError]               = useState("");
  const [done, setDone]                 = useState(false);
  const [reference, setReference]       = useState("");
  const [manageOpen, setManageOpen]     = useState(false);

  function reloadBeneficiaries() {
    if (isBusiness) {
      businessApi.listBusinessBeneficiaries(business.id).then(d => setBeneficiaries(d.results || [])).catch(() => {});
    } else {
      beneficiariesApi.listBeneficiaries().then(d => setBeneficiaries(d.results || [])).catch(() => {});
    }
  }

  useEffect(() => {
    if (isBusiness) {
      businessApi.listBusinessAccounts(business.id).then(d => setBusinessAccounts(d.results || [])).catch(() => {});
    } else {
      refreshAccounts();
    }
  }, [isBusiness, business?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (accounts.length && !sourceAccount) setSourceAccount(accounts[0].account_number);
  }, [accounts]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    reloadBeneficiaries();
  }, [isBusiness, business?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const selectedSourceAccount = accounts.find(a => a.account_number === sourceAccount);
  const amountNum = parseFloat(amount.replace(/,/g, "")) || 0;
  const effectiveDest = destMode === "beneficiary" ? selectedBeneficiary?.account_number : destAccount;

  const canStep1 = !!sourceAccount && !!effectiveDest && effectiveDest.length === 10;
  const canStep2 = amountNum > 0 && selectedSourceAccount && amountNum <= Number(selectedSourceAccount.available_balance);

  function handleAmount(e) {
    const raw = e.target.value.replace(/[^0-9]/g, "");
    setAmount(raw ? Number(raw).toLocaleString() : "");
  }

  const requiresPin = !isBusiness && !!customer?.has_transaction_pin;
  const canConfirm = !requiresPin || pin.length >= 4;

  async function confirm() {
    setSubmitting(true);
    setError("");
    try {
      const result = isBusiness
        ? await businessApi.businessTransfer(business.id, sourceAccount, effectiveDest, amountNum, narration || "Transfer")
        : await transactionsApi.transfer(sourceAccount, effectiveDest, amountNum, narration || "Transfer", pin);
      setReference(result.reference);
      setStep(4);
      setDone(true);
      if (!isBusiness) refreshAccounts();
      else businessApi.listBusinessAccounts(business.id).then(d => setBusinessAccounts(d.results || []));
    } catch (err) {
      setError(err.message || "Transfer failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  function reset() {
    setStep(1); setDestMode("beneficiary"); setSelectedBeneficiary(null); setDestAccount("");
    setAmount(""); setNarration(""); setPin(""); setDone(false); setError(""); setReference("");
  }

  if (isBusiness && !business) {
    return <EmptyBusinessState />;
  }

  return (
    <div style={{ display: "grid", gap: 28, maxWidth: 560 }}>
      <div style={S.pageHeader}>
        <h1 style={S.pageHeading}>{isBusiness ? "Send Money" : "Transfer"}</h1>
        <p style={S.pageSubheading}>Move money to any Kɔbo account</p>
      </div>

      <div style={{ background: "#fff", borderRadius: 20, border: `1px solid ${COLORS.border}`, padding: 28 }}>
        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div key="s1" {...fadeSlide}>
              <FieldLabel>From</FieldLabel>
              <select value={sourceAccount} onChange={e => setSourceAccount(e.target.value)} style={selectStyle}>
                {accounts.map(a => (
                  <option key={a.id} value={a.account_number}>
                    {a.account_type} · {a.account_number} · {formatNaira(a.available_balance, false)}
                  </option>
                ))}
              </select>

              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 20, marginBottom: 7 }}>
                <FieldLabel style={{ marginBottom: 0 }}>To</FieldLabel>
                <button
                  type="button"
                  onClick={() => setManageOpen(true)}
                  style={{ display: "flex", alignItems: "center", gap: 5, background: "none", border: "none", cursor: "pointer", fontSize: 12, fontWeight: 600, color: COLORS.blue, padding: 0 }}
                >
                  <Users size={12} /> Manage beneficiaries
                </button>
              </div>
              <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
                <ModeButton active={destMode === "beneficiary"} onClick={() => setDestMode("beneficiary")} icon={Users} label="Saved beneficiary" />
                <ModeButton active={destMode === "manual"} onClick={() => setDestMode("manual")} icon={Hash} label="Account number" />
              </div>

              {destMode === "beneficiary" ? (
                beneficiaries.length === 0 ? (
                  <div style={{ fontSize: 13, color: COLORS.muted, padding: "12px 0" }}>No saved beneficiaries yet - use "Account number" instead.</div>
                ) : (
                  <select
                    value={selectedBeneficiary?.id || ""}
                    onChange={e => setSelectedBeneficiary(beneficiaries.find(b => b.id === e.target.value) || null)}
                    style={selectStyle}
                  >
                    <option value="">Select a beneficiary</option>
                    {beneficiaries.map(b => (
                      <option key={b.id} value={b.id}>{b.nickname || b.account_name} · {b.account_number}</option>
                    ))}
                  </select>
                )
              ) : (
                <input
                  value={destAccount}
                  onChange={e => setDestAccount(e.target.value.replace(/\D/g, "").slice(0, 10))}
                  placeholder="10-digit Kɔbo account number"
                  inputMode="numeric"
                  style={selectStyle}
                />
              )}

              <PrimaryBtn disabled={!canStep1} onClick={() => setStep(2)}>Continue</PrimaryBtn>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div key="s2" {...fadeSlide}>
              <FieldLabel>Amount</FieldLabel>
              <div style={{ position: "relative", marginBottom: 8 }}>
                <span style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", fontWeight: 700, color: COLORS.ink }}>₦</span>
                <input value={amount} onChange={handleAmount} inputMode="numeric" style={{ ...selectStyle, paddingLeft: 30, fontSize: 20, fontWeight: 700 }} placeholder="0" />
              </div>
              <div style={{ fontSize: 12.5, color: COLORS.muted, marginBottom: 20 }}>
                Available: {selectedSourceAccount ? formatNaira(selectedSourceAccount.available_balance) : "—"}
              </div>

              <FieldLabel>Narration (optional)</FieldLabel>
              <input value={narration} onChange={e => setNarration(e.target.value)} placeholder="What's this for?" style={selectStyle} />

              <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
                <SecondaryBtn onClick={() => setStep(1)}>Back</SecondaryBtn>
                <PrimaryBtn disabled={!canStep2} onClick={() => setStep(3)}>Continue</PrimaryBtn>
              </div>
              {amountNum > 0 && !canStep2 && (
                <div style={{ fontSize: 12.5, color: "#B91C1C", marginTop: 10 }}>Amount exceeds available balance.</div>
              )}
            </motion.div>
          )}

          {step === 3 && (
            <motion.div key="s3" {...fadeSlide}>
              <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 16 }}>Confirm transfer</div>
              <SummaryRow label="From" value={`${selectedSourceAccount?.account_type} · ${sourceAccount}`} />
              <SummaryRow label="To" value={effectiveDest} />
              <SummaryRow label="Amount" value={formatNaira(amountNum)} />
              {narration && <SummaryRow label="Narration" value={narration} />}

              {requiresPin && (
                <div style={{ marginTop: 16 }}>
                  <FieldLabel>Transaction PIN</FieldLabel>
                  <input
                    type="password" inputMode="numeric" maxLength={6}
                    value={pin} onChange={e => setPin(e.target.value.replace(/\D/g, ""))}
                    placeholder="Enter your PIN"
                    style={{ ...selectStyle, letterSpacing: "0.3em" }}
                  />
                </div>
              )}

              {error && <div style={{ fontSize: 13, color: "#B91C1C", marginTop: 12 }}>{error}</div>}

              <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
                <SecondaryBtn onClick={() => setStep(2)}>Back</SecondaryBtn>
                <PrimaryBtn disabled={submitting || !canConfirm} onClick={confirm}>{submitting ? "Sending…" : "Send money"}</PrimaryBtn>
              </div>
            </motion.div>
          )}

          {step === 4 && done && (
            <motion.div key="s4" {...fadeSlide} style={{ textAlign: "center" }}>
              <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 260, damping: 18 }} style={{ display: "flex", justifyContent: "center", marginBottom: 16 }}>
                <CheckCircle size={56} color={COLORS.green} strokeWidth={1.4} />
              </motion.div>
              <div style={{ fontSize: 19, fontWeight: 700, marginBottom: 6 }}>Transfer successful</div>
              <div style={{ fontSize: 13.5, color: COLORS.muted, marginBottom: 4 }}>{formatNaira(amountNum)} sent to {effectiveDest}</div>
              <div style={{ fontSize: 12, color: COLORS.mutedLight, marginBottom: 24 }}>Ref: {reference}</div>
              <PrimaryBtn onClick={reset}>Make another transfer</PrimaryBtn>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {manageOpen && (
          <ManageBeneficiariesModal
            isBusiness={isBusiness}
            business={business}
            beneficiaries={beneficiaries}
            onClose={() => setManageOpen(false)}
            onChanged={reloadBeneficiaries}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function EmptyBusinessState() {
  return (
    <div style={{ padding: 40, textAlign: "center", color: COLORS.muted, fontSize: 14 }}>
      Register a business first to send money from a business account.
    </div>
  );
}

function ManageBeneficiariesModal({ isBusiness, business, beneficiaries, onClose, onChanged }) {
  const [view, setView] = useState("list"); // "list" | "add"
  const [editingId, setEditingId] = useState(null);
  const [editNickname, setEditNickname] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");

  async function toggleFavorite(b) {
    setBusyId(b.id); setError("");
    try {
      if (isBusiness) await businessApi.updateBusinessBeneficiary(business.id, b.id, { is_favorite: !b.is_favorite });
      else await beneficiariesApi.updateBeneficiary(b.id, { is_favorite: !b.is_favorite });
      onChanged();
    } catch (err) {
      setError(err.message || "Couldn't update beneficiary.");
    } finally { setBusyId(null); }
  }

  function startEdit(b) {
    setEditingId(b.id);
    setEditNickname(b.nickname || "");
  }

  async function saveNickname(b) {
    setBusyId(b.id); setError("");
    try {
      if (isBusiness) await businessApi.updateBusinessBeneficiary(business.id, b.id, { nickname: editNickname });
      else await beneficiariesApi.updateBeneficiary(b.id, { nickname: editNickname });
      setEditingId(null);
      onChanged();
    } catch (err) {
      setError(err.message || "Couldn't rename beneficiary.");
    } finally { setBusyId(null); }
  }

  async function removeBeneficiary(b) {
    setBusyId(b.id); setError("");
    try {
      if (isBusiness) await businessApi.deleteBusinessBeneficiary(business.id, b.id);
      else await beneficiariesApi.deleteBeneficiary(b.id);
      onChanged();
    } catch (err) {
      setError(err.message || "Couldn't remove beneficiary.");
    } finally { setBusyId(null); }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      onClick={onClose}
      style={{ position: "fixed", inset: 0, background: "rgba(10,22,40,0.5)", zIndex: 100, display: "grid", placeItems: "center", padding: 20 }}
    >
      <motion.div
        initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }}
        onClick={e => e.stopPropagation()}
        style={{ background: "#fff", borderRadius: 20, padding: 26, width: "100%", maxWidth: 440, maxHeight: "82vh", overflowY: "auto", boxShadow: SHADOW.cardHover }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700, fontFamily: FONT.display }}>
            {view === "add" ? "Add beneficiary" : "Beneficiaries"}
          </h3>
          <button onClick={onClose} style={{ background: "#F3F3F0", border: "none", borderRadius: 8, width: 30, height: 30, cursor: "pointer" }}><X size={15} /></button>
        </div>

        {error && <div style={{ fontSize: 13, color: "#B91C1C", marginBottom: 12 }}>{error}</div>}

        {view === "list" && (
          <>
            <button
              type="button"
              onClick={() => setView("add")}
              style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 7, width: "100%", padding: "10px", borderRadius: 12, border: `1.5px dashed ${COLORS.border}`, background: "#FAFAF8", color: COLORS.ink, fontSize: 13, fontWeight: 600, cursor: "pointer", marginBottom: 14 }}
            >
              <Plus size={14} /> Add new beneficiary
            </button>

            {beneficiaries.length === 0 ? (
              <div style={{ padding: "20px 0", textAlign: "center", color: COLORS.muted, fontSize: 13.5 }}>No saved beneficiaries yet.</div>
            ) : (
              <div style={{ border: `1px solid ${COLORS.borderLight}`, borderRadius: 14, overflow: "hidden" }}>
                {beneficiaries.map((b, i) => (
                  <div key={b.id} style={{ padding: "12px 14px", borderBottom: i < beneficiaries.length - 1 ? `1px solid ${COLORS.borderLight}` : "none" }}>
                    {editingId === b.id ? (
                      <div style={{ display: "flex", gap: 8 }}>
                        <input value={editNickname} onChange={e => setEditNickname(e.target.value)} style={{ ...inputStyle, marginBottom: 0, flex: 1 }} autoFocus />
                        <button onClick={() => saveNickname(b)} disabled={busyId === b.id} style={smallBtnStyle(COLORS.green)}>Save</button>
                        <button onClick={() => setEditingId(null)} style={smallBtnStyle(COLORS.muted, true)}>Cancel</button>
                      </div>
                    ) : (
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 600, fontSize: 13.5 }}>
                            {b.nickname || b.account_name}
                            {b.is_favorite && <Star size={12} color="#F59E0B" fill="#F59E0B" />}
                          </div>
                          <div style={{ fontSize: 12, color: COLORS.muted }}>{b.account_number} · {b.bank_name}</div>
                        </div>
                        <button onClick={() => toggleFavorite(b)} disabled={busyId === b.id} title="Toggle favorite" style={iconBtnStyle}>
                          <Star size={14} color={b.is_favorite ? "#F59E0B" : COLORS.mutedLight} fill={b.is_favorite ? "#F59E0B" : "none"} />
                        </button>
                        <button onClick={() => startEdit(b)} disabled={busyId === b.id} title="Rename" style={iconBtnStyle}>
                          <Pencil size={13} color={COLORS.muted} />
                        </button>
                        <button onClick={() => removeBeneficiary(b)} disabled={busyId === b.id} title="Remove" style={iconBtnStyle}>
                          <Trash2 size={13} color={COLORS.red} />
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {view === "add" && (
          <AddBeneficiaryForm
            isBusiness={isBusiness}
            business={business}
            onDone={() => { setView("list"); onChanged(); }}
            onCancel={() => setView("list")}
          />
        )}
      </motion.div>
    </motion.div>
  );
}

function AddBeneficiaryForm({ isBusiness, business, onDone, onCancel }) {
  const [form, setForm] = useState({ nickname: "", account_number: "", bank_name: "", bank_code: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setLoading(true); setError("");
    try {
      if (isBusiness) await businessApi.createBusinessBeneficiary(business.id, form);
      else await beneficiariesApi.createBeneficiary(form);
      onDone();
    } catch (err) {
      setError(err.message || "Couldn't add beneficiary.");
    } finally { setLoading(false); }
  }

  return (
    <form onSubmit={submit} style={{ display: "grid", gap: 10 }}>
      <FieldLabel>Nickname</FieldLabel>
      <input value={form.nickname} onChange={set("nickname")} placeholder="e.g. Landlord" style={inputStyle} required />
      <FieldLabel>Account number</FieldLabel>
      <input value={form.account_number} onChange={e => setForm(f => ({ ...f, account_number: e.target.value.replace(/\D/g, "").slice(0, 10) }))} placeholder="10-digit account number" inputMode="numeric" style={inputStyle} required />
      <FieldLabel>Bank name</FieldLabel>
      <input value={form.bank_name} onChange={set("bank_name")} placeholder="e.g. Kɔbo MFB" style={inputStyle} required />
      <FieldLabel>Bank code</FieldLabel>
      <input value={form.bank_code} onChange={set("bank_code")} placeholder="Bank sort code" style={inputStyle} required />
      {error && <div style={{ fontSize: 13, color: "#B91C1C" }}>{error}</div>}
      <div style={{ display: "flex", gap: 10, marginTop: 4 }}>
        <SecondaryBtn onClick={onCancel}>Cancel</SecondaryBtn>
        <button type="submit" disabled={loading} style={{ flex: 2, padding: "12px", borderRadius: 12, border: "none", background: COLORS.ink, color: "#fff", fontSize: 14, fontWeight: 600, cursor: "pointer" }}>
          {loading ? "Adding…" : "Add beneficiary"}
        </button>
      </div>
    </form>
  );
}

function FieldLabel({ children, style }) {
  return <label style={{ display: "block", fontSize: 12.5, fontWeight: 600, color: COLORS.ink, marginBottom: 7, ...style }}>{children}</label>;
}

function ModeButton({ active, onClick, icon: Icon, label }) {
  return (
    <button
      type="button" onClick={onClick}
      style={{
        flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
        padding: "9px 10px", borderRadius: 10, cursor: "pointer", fontSize: 12.5, fontWeight: 600,
        border: `1.5px solid ${active ? COLORS.green : COLORS.border}`,
        background: active ? COLORS.greenPale : "#fff", color: active ? COLORS.green : COLORS.muted,
      }}
    >
      <Icon size={13} /> {label}
    </button>
  );
}

function SummaryRow({ label, value }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", padding: "10px 0", borderBottom: `1px solid ${COLORS.border}`, fontSize: 13.5 }}>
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

const selectStyle = {
  width: "100%", padding: "11px 14px", borderRadius: 12,
  border: `1.5px solid ${COLORS.border}`, fontSize: 14,
  color: COLORS.ink, background: "#FAFAF8", outline: "none",
  boxSizing: "border-box", marginBottom: 4,
};

const inputStyle = {
  width: "100%", padding: "10px 13px", borderRadius: 10,
  border: `1.5px solid ${COLORS.border}`, fontSize: 13.5,
  background: "#FAFAF8", outline: "none", boxSizing: "border-box", marginBottom: 4,
};

const iconBtnStyle = {
  width: 30, height: 30, borderRadius: 9, border: `1px solid ${COLORS.borderLight}`,
  background: "#fff", display: "grid", placeItems: "center", cursor: "pointer", flexShrink: 0,
};

function smallBtnStyle(color, ghost = false) {
  return {
    padding: "8px 12px", borderRadius: 9, fontSize: 12, fontWeight: 600, cursor: "pointer",
    border: ghost ? `1px solid ${COLORS.border}` : "none",
    background: ghost ? "#fff" : color, color: ghost ? COLORS.muted : "#fff",
  };
}

const fadeSlide = {
  initial: { opacity: 0, x: 16 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -16 },
  transition: { duration: 0.18 },
};

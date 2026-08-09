import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  ArrowRight, ShieldCheck, Zap, PiggyBank, LineChart, Fingerprint, Landmark,
  Lock, Smartphone, KeyRound, Eye, ChevronRight, Menu, X, ArrowUpRight, ArrowDownLeft,
} from "lucide-react";
import { COLORS, FONT, SHADOW } from "../styles/theme";

const fadeUp = {
  hidden:  { opacity: 0, y: 22 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] } },
};

function Reveal({ children, delay = 0, style }) {
  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: "-60px" }}
      variants={fadeUp}
      transition={{ delay }}
      style={style}
    >
      {children}
    </motion.div>
  );
}

export function LandingPage({ onGetStarted, onLogin }) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    function onScroll() { setScrolled(window.scrollY > 8); }
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  function scrollTo(id) {
    setMobileNavOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <div style={{ background: COLORS.canvas, color: COLORS.ink, fontFamily: FONT.body, minHeight: "100vh", overflowX: "hidden" }}>

      {/* ---------------- NAV ---------------- */}
      <div style={{
        position: "sticky", top: 0, zIndex: 50,
        background: scrolled ? "rgba(248,246,241,0.85)" : "transparent",
        backdropFilter: scrolled ? "blur(14px)" : "none",
        borderBottom: scrolled ? `1px solid ${COLORS.border}` : "1px solid transparent",
        transition: "all 0.25s ease",
      }}>
        <div style={{ maxWidth: 1180, margin: "0 auto", padding: "16px 28px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ width: 34, height: 34, borderRadius: 10, background: COLORS.green, display: "grid", placeItems: "center", color: "#fff", fontFamily: FONT.display, fontWeight: 700, fontSize: 16 }}>K</span>
            <span style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: 19, letterSpacing: "-0.02em" }}>Kɔbo</span>
          </div>

          <nav style={{ display: "flex", gap: 30, fontSize: 13.5, fontWeight: 600, color: COLORS.muted }} className="landing-nav-links">
            <button onClick={() => scrollTo("features")} style={navLinkStyle}>Features</button>
            <button onClick={() => scrollTo("security")} style={navLinkStyle}>Security</button>
            <button onClick={() => scrollTo("loans")} style={navLinkStyle}>Loans</button>
            <button onClick={() => scrollTo("faq")} style={navLinkStyle}>FAQ</button>
          </nav>

          <div style={{ display: "flex", alignItems: "center", gap: 10 }} className="landing-nav-actions">
            <button onClick={onLogin} style={{ padding: "9px 16px", borderRadius: 11, border: "none", background: "transparent", fontSize: 13.5, fontWeight: 600, color: COLORS.ink, cursor: "pointer" }}>
              Log in
            </button>
            <motion.button whileHover={{ filter: "brightness(1.1)" }} whileTap={{ scale: 0.97 }} onClick={onGetStarted} style={{ padding: "10px 18px", borderRadius: 11, border: "none", background: COLORS.ink, color: "#fff", fontSize: 13.5, fontWeight: 600, cursor: "pointer" }}>
              Get started
            </motion.button>
          </div>

          <button className="landing-hamburger" onClick={() => setMobileNavOpen(v => !v)} style={{ display: "none", background: "none", border: "none", cursor: "pointer" }}>
            {mobileNavOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>

        {mobileNavOpen && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} style={{ padding: "0 28px 20px", display: "grid", gap: 14 }}>
            <button onClick={() => scrollTo("features")} style={mobileNavLinkStyle}>Features</button>
            <button onClick={() => scrollTo("security")} style={mobileNavLinkStyle}>Security</button>
            <button onClick={() => scrollTo("loans")} style={mobileNavLinkStyle}>Loans</button>
            <button onClick={() => scrollTo("faq")} style={mobileNavLinkStyle}>FAQ</button>
            <div style={{ display: "flex", gap: 10, marginTop: 6 }}>
              <button onClick={onLogin} style={{ flex: 1, padding: "11px", borderRadius: 11, border: `1.5px solid ${COLORS.border}`, background: "#fff", fontWeight: 600, fontSize: 13.5 }}>Log in</button>
              <button onClick={onGetStarted} style={{ flex: 1, padding: "11px", borderRadius: 11, border: "none", background: COLORS.ink, color: "#fff", fontWeight: 600, fontSize: 13.5 }}>Get started</button>
            </div>
          </motion.div>
        )}
      </div>

      {/* ---------------- HERO ---------------- */}
      <section style={{ maxWidth: 1180, margin: "0 auto", padding: "64px 28px 40px", display: "grid", gridTemplateColumns: "1.05fr 0.95fr", gap: 56, alignItems: "center" }} className="landing-hero-grid">
        <div>
          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}
            style={{ display: "inline-flex", alignItems: "center", gap: 7, background: COLORS.greenPale, color: COLORS.green, padding: "7px 14px", borderRadius: 20, fontSize: 12.5, fontWeight: 700, marginBottom: 22 }}>
            <span style={{ width: 6, height: 6, borderRadius: 6, background: COLORS.green }} />
            Now onboarding early customers
          </motion.div>

          <motion.h1 initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.08 }}
            style={{ fontFamily: FONT.display, fontSize: "clamp(34px, 4.2vw, 54px)", fontWeight: 700, lineHeight: 1.05, letterSpacing: "-0.03em", margin: "0 0 20px" }}>
            Banking made smarter.<br />Your money, connected<br />and protected.
          </motion.h1>

          <motion.p initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.16 }}
            style={{ fontSize: 16.5, color: COLORS.muted, lineHeight: 1.6, maxWidth: 460, marginBottom: 32 }}>
            Kɔbo brings your accounts, transfers, and lending into one secure place —
            built with real identity verification, transaction PINs, and audit-logged
            security from day one.
          </motion.p>

          <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.24 }}
            style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 36 }}>
            <motion.button whileHover={{ filter: "brightness(1.1)" }} whileTap={{ scale: 0.97 }} onClick={onGetStarted}
              style={{ display: "flex", alignItems: "center", gap: 8, padding: "14px 24px", borderRadius: 13, border: "none", background: COLORS.ink, color: "#fff", fontSize: 15, fontWeight: 600, cursor: "pointer" }}>
              Create free account <ArrowRight size={16} />
            </motion.button>
            <button onClick={() => scrollTo("features")}
              style={{ padding: "14px 22px", borderRadius: 13, border: `1.5px solid ${COLORS.border}`, background: "#fff", fontSize: 15, fontWeight: 600, cursor: "pointer", color: COLORS.ink }}>
              See how it works
            </button>
          </motion.div>

          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6, delay: 0.32 }}
            style={{ display: "flex", gap: 26, flexWrap: "wrap" }}>
            <TrustStat value="256-bit" label="Encryption in transit" />
            <TrustStat value="4-6 digit" label="Transaction PIN on every transfer" />
            <TrustStat value="Full" label="Audit trail on every action" />
          </motion.div>
        </div>

        <motion.div initial={{ opacity: 0, y: 24, rotate: -1 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ duration: 0.7, delay: 0.2 }}>
          <DashboardPreview />
        </motion.div>
      </section>

      {/* ---------------- TRUST STRIP ---------------- */}
      <Reveal>
        <section style={{ maxWidth: 1180, margin: "0 auto", padding: "24px 28px 56px" }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16 }} className="landing-4-col">
            <TrustCard icon={Fingerprint} title="Real identity checks" body="BVN and NIN verification before you can move money." />
            <TrustCard icon={Lock} title="PIN-protected transfers" body="Every transfer and loan repayment is authorized by your PIN." />
            <TrustCard icon={Eye} title="Full activity visibility" body="Every login, device, and transaction is logged and reviewable." />
            <TrustCard icon={KeyRound} title="Session control" body="See every signed-in device and revoke access instantly." />
          </div>
        </section>
      </Reveal>

      {/* ---------------- FEATURES ---------------- */}
      <section id="features" style={{ maxWidth: 1180, margin: "0 auto", padding: "56px 28px" }}>
        <Reveal>
          <SectionKicker>Everything in one place</SectionKicker>
          <h2 style={sectionHeadingStyle}>One account, every part of your money</h2>
        </Reveal>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 20, marginTop: 40 }} className="landing-3-col">
          {FEATURES.map((f, i) => (
            <Reveal key={f.title} delay={i * 0.06}>
              <FeatureCard {...f} />
            </Reveal>
          ))}
        </div>
      </section>

      {/* ---------------- HOW IT WORKS ---------------- */}
      <section style={{ background: "#fff", borderTop: `1px solid ${COLORS.border}`, borderBottom: `1px solid ${COLORS.border}` }}>
        <div style={{ maxWidth: 1180, margin: "0 auto", padding: "64px 28px" }}>
          <Reveal>
            <SectionKicker>Getting started</SectionKicker>
            <h2 style={sectionHeadingStyle}>Open an account in minutes</h2>
          </Reveal>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 24, marginTop: 44 }} className="landing-4-col">
            {STEPS.map((s, i) => (
              <Reveal key={s.title} delay={i * 0.08}>
                <div>
                  <div style={{ fontFamily: FONT.display, fontSize: 34, fontWeight: 700, color: COLORS.border, marginBottom: 10, lineHeight: 1 }}>0{i + 1}</div>
                  <div style={{ fontWeight: 700, fontSize: 15.5, marginBottom: 6 }}>{s.title}</div>
                  <div style={{ fontSize: 13.5, color: COLORS.muted, lineHeight: 1.55 }}>{s.body}</div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------- SECURITY ---------------- */}
      <section id="security" style={{ maxWidth: 1180, margin: "0 auto", padding: "64px 28px" }}>
        <div style={{ display: "grid", gridTemplateColumns: "0.85fr 1.15fr", gap: 56, alignItems: "center" }} className="landing-hero-grid">
          <Reveal>
            <SectionKicker>Security</SectionKicker>
            <h2 style={sectionHeadingStyle}>Security you can actually see</h2>
            <p style={{ fontSize: 15, color: COLORS.muted, lineHeight: 1.65, marginTop: 16, marginBottom: 28, maxWidth: 440 }}>
              No vague promises — every safeguard here is something you can open
              and check for yourself in your Security settings.
            </p>
            <div style={{ display: "grid", gap: 18 }}>
              {SECURITY_POINTS.map(p => (
                <div key={p.title} style={{ display: "flex", gap: 14 }}>
                  <span style={{ width: 34, height: 34, borderRadius: 10, background: COLORS.greenPale, display: "grid", placeItems: "center", flexShrink: 0 }}>
                    <p.icon size={16} color={COLORS.green} />
                  </span>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{p.title}</div>
                    <div style={{ fontSize: 13, color: COLORS.muted, marginTop: 2 }}>{p.body}</div>
                  </div>
                </div>
              ))}
            </div>
          </Reveal>

          <Reveal delay={0.1}>
            <SecurityPreviewCard />
          </Reveal>
        </div>
      </section>

      {/* ---------------- LOANS ---------------- */}
      <section id="loans" style={{ background: COLORS.ink, color: "#fff" }}>
        <div style={{ maxWidth: 1180, margin: "0 auto", padding: "64px 28px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: 56, alignItems: "center" }} className="landing-hero-grid">
          <Reveal>
            <span style={{ fontSize: 12.5, fontWeight: 700, color: "#7FE0A6", letterSpacing: "0.1em", textTransform: "uppercase" }}>Lending</span>
            <h2 style={{ fontFamily: FONT.display, fontSize: "clamp(26px, 3vw, 36px)", fontWeight: 700, letterSpacing: "-0.02em", margin: "12px 0 16px" }}>
              Loans with the math shown upfront
            </h2>
            <p style={{ fontSize: 15, color: "#9DB0C8", lineHeight: 1.65, marginBottom: 28, maxWidth: 420 }}>
              See your exact repayment schedule before you apply. Every rate,
              fee, and installment is calculated from real terms — never a guess.
            </p>
            <div style={{ display: "grid", gap: 16 }}>
              <LoanPoint text="Instant eligibility check based on your real account activity" />
              <LoanPoint text="Flat or reducing-balance interest, your choice, shown transparently" />
              <LoanPoint text="Full repayment schedule and history for every loan" />
            </div>
          </Reveal>

          <Reveal delay={0.1}>
            <LoanPreviewCard />
          </Reveal>
        </div>
      </section>

      {/* ---------------- FAQ ---------------- */}
      <section id="faq" style={{ maxWidth: 800, margin: "0 auto", padding: "64px 28px" }}>
        <Reveal>
          <SectionKicker>Questions</SectionKicker>
          <h2 style={sectionHeadingStyle}>Frequently asked</h2>
        </Reveal>
        <div style={{ marginTop: 32 }}>
          {FAQ.map((item, i) => <FaqItem key={item.q} {...item} delay={i * 0.05} />)}
        </div>
      </section>

      {/* ---------------- FINAL CTA ---------------- */}
      <Reveal>
        <section style={{ maxWidth: 1180, margin: "0 auto", padding: "20px 28px 80px" }}>
          <div style={{ background: COLORS.green, borderRadius: 28, padding: "56px 40px", textAlign: "center", position: "relative", overflow: "hidden" }}>
            <div style={{ position: "absolute", top: -100, right: -60, width: 320, height: 320, borderRadius: "50%", background: "rgba(255,255,255,0.12)" }} />
            <h2 style={{ fontFamily: FONT.display, fontSize: "clamp(26px, 3.4vw, 38px)", fontWeight: 700, color: "#fff", letterSpacing: "-0.02em", margin: "0 0 14px", position: "relative" }}>
              Start banking smarter today
            </h2>
            <p style={{ color: "rgba(255,255,255,0.85)", fontSize: 15.5, marginBottom: 28, position: "relative" }}>
              Free to open. No hidden fees on your first account.
            </p>
            <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }} onClick={onGetStarted}
              style={{ position: "relative", display: "inline-flex", alignItems: "center", gap: 8, padding: "15px 30px", borderRadius: 13, border: "none", background: "#fff", color: COLORS.green, fontSize: 15.5, fontWeight: 700, cursor: "pointer" }}>
              Create your account <ArrowRight size={17} />
            </motion.button>
          </div>
        </section>
      </Reveal>

      {/* ---------------- FOOTER ---------------- */}
      <footer style={{ borderTop: `1px solid ${COLORS.border}`, padding: "40px 28px" }}>
        <div style={{ maxWidth: 1180, margin: "0 auto", display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 24 }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 10 }}>
              <span style={{ width: 26, height: 26, borderRadius: 8, background: COLORS.green, display: "grid", placeItems: "center", color: "#fff", fontFamily: FONT.display, fontWeight: 700, fontSize: 13 }}>K</span>
              <span style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: 15 }}>Kɔbo</span>
            </div>
            <div style={{ fontSize: 12.5, color: COLORS.mutedLight, maxWidth: 260, lineHeight: 1.6 }}>
              Digital banking built for real financial control.
            </div>
          </div>
          <FooterCol title="Product" links={["Features", "Security", "Loans"]} />
          <FooterCol title="Company" links={["About", "Careers", "Contact"]} />
          <FooterCol title="Legal" links={["Privacy Policy", "Terms of Service"]} />
        </div>
        <div style={{ maxWidth: 1180, margin: "28px auto 0", paddingTop: 20, borderTop: `1px solid ${COLORS.borderLight}`, fontSize: 12, color: COLORS.mutedLight }}>
          © {new Date().getFullYear()} Kɔbo. All rights reserved.
        </div>
      </footer>

      <style>{`
        @media (max-width: 900px) {
          .landing-nav-links, .landing-nav-actions { display: none !important; }
          .landing-hamburger { display: block !important; }
          .landing-hero-grid { grid-template-columns: 1fr !important; }
          .landing-3-col { grid-template-columns: 1fr !important; }
          .landing-4-col { grid-template-columns: repeat(2, 1fr) !important; }
        }
        @media (max-width: 520px) {
          .landing-4-col { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}

// ---------------------------------------------------------------------------

const navLinkStyle = { background: "none", border: "none", cursor: "pointer", fontFamily: "inherit", fontSize: "inherit", fontWeight: "inherit", color: "inherit" };
const mobileNavLinkStyle = { textAlign: "left", background: "none", border: "none", cursor: "pointer", fontSize: 15, fontWeight: 600, color: COLORS.ink, padding: "8px 0" };

function TrustStat({ value, label }) {
  return (
    <div>
      <div style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: 17 }}>{value}</div>
      <div style={{ fontSize: 12, color: COLORS.mutedLight, marginTop: 2 }}>{label}</div>
    </div>
  );
}

function TrustCard({ icon: Icon, title, body }) {
  return (
    <div style={{ background: "#fff", border: `1px solid ${COLORS.border}`, borderRadius: 18, padding: 22 }}>
      <span style={{ width: 36, height: 36, borderRadius: 11, background: COLORS.canvasDark, display: "grid", placeItems: "center", marginBottom: 14 }}>
        <Icon size={16} color={COLORS.ink} />
      </span>
      <div style={{ fontWeight: 700, fontSize: 14.5, marginBottom: 5 }}>{title}</div>
      <div style={{ fontSize: 12.5, color: COLORS.muted, lineHeight: 1.55 }}>{body}</div>
    </div>
  );
}

function SectionKicker({ children }) {
  return <div style={{ fontSize: 12.5, fontWeight: 700, color: COLORS.green, letterSpacing: "0.1em", textTransform: "uppercase" }}>{children}</div>;
}

const sectionHeadingStyle = {
  fontFamily: FONT.display, fontSize: "clamp(26px, 3.2vw, 38px)",
  fontWeight: 700, letterSpacing: "-0.02em", margin: "12px 0 0",
};

function FeatureCard({ icon: Icon, title, body, color }) {
  return (
    <motion.div whileHover={{ y: -4, boxShadow: SHADOW.cardHover }}
      style={{ background: "#fff", border: `1px solid ${COLORS.border}`, borderRadius: 20, padding: 26, boxShadow: SHADOW.card }}>
      <span style={{ width: 42, height: 42, borderRadius: 13, background: color + "18", display: "grid", placeItems: "center", marginBottom: 18 }}>
        <Icon size={19} color={color} />
      </span>
      <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 8 }}>{title}</div>
      <div style={{ fontSize: 13.5, color: COLORS.muted, lineHeight: 1.6 }}>{body}</div>
    </motion.div>
  );
}

const FEATURES = [
  { icon: Landmark,  title: "Savings & current accounts", body: "Open savings, current, and domiciliary accounts with real account numbers.", color: COLORS.green },
  { icon: Zap,       title: "Instant transfers",           body: "Move money between Kɔbo accounts instantly, protected by your transaction PIN.", color: COLORS.blue },
  { icon: PiggyBank, title: "Transparent loans",           body: "Apply, see your eligibility, and get a full repayment schedule before you accept.", color: "#F59E0B" },
  { icon: LineChart, title: "Spending insights",           body: "Real charts built from your real transaction history — no placeholder numbers.", color: "#8B5CF6" },
  { icon: ShieldCheck, title: "Consent control",           body: "See and revoke exactly which apps can access your account data, any time.", color: COLORS.red },
  { icon: Smartphone, title: "Device management",          body: "View every signed-in device and sign any of them out remotely.", color: "#0EA5E9" },
];

const STEPS = [
  { title: "Create your account", body: "Sign up with your basic details in under two minutes." },
  { title: "Verify your identity", body: "Confirm your BVN and NIN to unlock full account features." },
  { title: "Fund your account", body: "Add money and get your account number instantly." },
  { title: "Start banking", body: "Send money, apply for loans, and track your spending." },
];

const SECURITY_POINTS = [
  { icon: Fingerprint, title: "Identity verification", body: "BVN and NIN checks are required before your account is fully active." },
  { icon: Lock, title: "Transaction PIN", body: "A separate PIN — not your password — authorizes every transfer and repayment." },
  { icon: KeyRound, title: "Session & device control", body: "Review every login and sign out any device you don't recognize." },
];

function SecurityPreviewCard() {
  return (
    <div style={{ background: COLORS.ink, borderRadius: 24, padding: 30, color: "#fff" }}>
      <div style={{ fontSize: 12, color: "#9DB0C8", marginBottom: 18 }}>Security · Active sessions</div>
      {[
        { device: "Chrome on macOS", loc: "Lagos, NG", active: true },
        { device: "Safari on iPhone", loc: "Lagos, NG", active: true },
      ].map((s, i) => (
        <div key={i} style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 0", borderBottom: i === 0 ? "1px solid rgba(255,255,255,0.1)" : "none" }}>
          <span style={{ width: 32, height: 32, borderRadius: 9, background: "rgba(255,255,255,0.08)", display: "grid", placeItems: "center" }}>
            <Smartphone size={14} />
          </span>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 13, fontWeight: 600 }}>{s.device}</div>
            <div style={{ fontSize: 11.5, color: "#9DB0C8" }}>{s.loc}</div>
          </div>
          <span style={{ fontSize: 11, fontWeight: 600, color: COLORS.green, display: "flex", alignItems: "center", gap: 5 }}>
            <span style={{ width: 6, height: 6, borderRadius: 6, background: COLORS.green }} /> Active
          </span>
        </div>
      ))}
    </div>
  );
}

function LoanPoint({ text }) {
  return (
    <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
      <span style={{ width: 20, height: 20, borderRadius: 6, background: "rgba(22,163,74,0.25)", display: "grid", placeItems: "center", flexShrink: 0, marginTop: 1 }}>
        <ChevronRight size={12} color="#7FE0A6" />
      </span>
      <span style={{ fontSize: 14, color: "#D7E1EE", lineHeight: 1.55 }}>{text}</span>
    </div>
  );
}

function LoanPreviewCard() {
  return (
    <div style={{ background: "#fff", borderRadius: 24, padding: 28, color: COLORS.ink }}>
      <div style={{ fontSize: 12, color: COLORS.mutedLight, marginBottom: 4 }}>Personal Loan</div>
      <div style={{ fontFamily: FONT.display, fontSize: 30, fontWeight: 700, marginBottom: 20 }}>₦250,000</div>
      {[
        ["Monthly installment", "₦23,847"],
        ["Interest rate", "24% p.a."],
        ["Tenor", "12 months"],
        ["Total repayable", "₦286,164"],
      ].map(([label, value]) => (
        <div key={label} style={{ display: "flex", justifyContent: "space-between", padding: "9px 0", borderBottom: `1px solid ${COLORS.borderLight}`, fontSize: 13.5 }}>
          <span style={{ color: COLORS.muted }}>{label}</span>
          <span style={{ fontWeight: 700 }}>{value}</span>
        </div>
      ))}
      <div style={{ fontSize: 11, color: COLORS.mutedLight, marginTop: 14 }}>Illustrative example. Your terms depend on your loan product and eligibility.</div>
    </div>
  );
}

function FaqItem({ q, a, delay }) {
  const [open, setOpen] = useState(false);
  return (
    <Reveal delay={delay}>
      <div style={{ borderBottom: `1px solid ${COLORS.border}` }}>
        <button onClick={() => setOpen(o => !o)} style={{ width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center", padding: "18px 0", background: "none", border: "none", cursor: "pointer", textAlign: "left" }}>
          <span style={{ fontWeight: 600, fontSize: 15 }}>{q}</span>
          <motion.span animate={{ rotate: open ? 45 : 0 }}><X size={16} style={{ transform: "rotate(45deg)" }} /></motion.span>
        </button>
        {open && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} style={{ overflow: "hidden" }}>
            <p style={{ fontSize: 13.5, color: COLORS.muted, lineHeight: 1.65, paddingBottom: 18, margin: 0 }}>{a}</p>
          </motion.div>
        )}
      </div>
    </Reveal>
  );
}

const FAQ = [
  { q: "Is my money safe with Kɔbo?", a: "Every account requires identity verification, every transfer requires your transaction PIN, and every action is logged so you can review your account activity at any time." },
  { q: "What do I need to sign up?", a: "Your basic details, phone number, and email to get started. Full account features unlock once you verify your BVN and NIN." },
  { q: "How do loans work?", a: "You can check your eligibility and see your full repayment schedule — interest, fees, and all — before you submit an application." },
  { q: "Can I use Kɔbo for my business?", a: "Yes. Kɔbo supports business accounts alongside your personal account, with payroll, contracts, and tax & pension tracking." },
];

function FooterCol({ title, links }) {
  return (
    <div>
      <div style={{ fontSize: 12, fontWeight: 700, color: COLORS.ink, marginBottom: 12 }}>{title}</div>
      <div style={{ display: "grid", gap: 9 }}>
        {links.map(l => <span key={l} style={{ fontSize: 12.5, color: COLORS.muted, cursor: "pointer" }}>{l}</span>)}
      </div>
    </div>
  );
}

function DashboardPreview() {
  return (
    <div style={{ position: "relative" }}>
      <div style={{ position: "absolute", top: -30, right: -30, width: 260, height: 260, borderRadius: "50%", background: "radial-gradient(circle, rgba(22,163,74,0.18), transparent 65%)", pointerEvents: "none" }} />
      <div style={{ position: "relative", background: COLORS.ink, borderRadius: 26, padding: 28, color: "#fff", boxShadow: "0 30px 70px rgba(10,22,40,0.35)" }}>
        <div style={{ fontSize: 12, color: "#9DB0C8", marginBottom: 6 }}>Total balance</div>
        <div style={{ fontFamily: FONT.display, fontSize: 34, fontWeight: 700, marginBottom: 22 }}>₦1,248,930</div>
        <div style={{ display: "flex", gap: 10, marginBottom: 24 }}>
          <div style={{ flex: 1, background: "rgba(255,255,255,0.08)", borderRadius: 12, padding: "10px 14px", fontSize: 12.5, fontWeight: 600, display: "flex", alignItems: "center", gap: 6 }}>
            <ArrowUpRight size={13} color="#7FE0A6" /> Send
          </div>
          <div style={{ flex: 1, background: "rgba(255,255,255,0.08)", borderRadius: 12, padding: "10px 14px", fontSize: 12.5, fontWeight: 600, display: "flex", alignItems: "center", gap: 6 }}>
            <ArrowDownLeft size={13} color="#7FE0A6" /> Request
          </div>
        </div>
        <div style={{ background: "rgba(255,255,255,0.06)", borderRadius: 16, padding: 4 }}>
          {[
            { name: "Transfer to Ada L.", amt: "-₦15,000", icon: ArrowUpRight },
            { name: "Salary deposit", amt: "+₦450,000", icon: ArrowDownLeft },
            { name: "Loan repayment", amt: "-₦23,847", icon: ArrowUpRight },
          ].map((t, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 14px" }}>
              <span style={{ width: 30, height: 30, borderRadius: 9, background: "rgba(255,255,255,0.08)", display: "grid", placeItems: "center" }}>
                <t.icon size={13} />
              </span>
              <span style={{ flex: 1, fontSize: 13 }}>{t.name}</span>
              <span style={{ fontSize: 13, fontWeight: 700 }}>{t.amt}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

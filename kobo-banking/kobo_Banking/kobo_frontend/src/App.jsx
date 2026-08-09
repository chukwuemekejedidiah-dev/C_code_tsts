import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle, AlertCircle } from "lucide-react";

import { S, COLORS } from "./styles/theme";
import { useAuth } from "./context/AuthContext";
import * as businessApi from "./api/business";

import { Sidebar }             from "./components/Sidebar";
import { TopBar }              from "./components/TopBar";
import { SplashScreen }        from "./pages/SplashScreen";
import { LandingPage }         from "./pages/LandingPage";
import { AuthPage }            from "./pages/AuthPage";
import { ForgotPasswordPage }  from "./pages/ForgotPasswordPage";
import { BvnVerificationPage } from "./pages/BvnVerificationPage";
import { OverviewPage }        from "./pages/OverviewPage";
import { TransactionsPage }    from "./pages/TransactionsPage";
import { InsightsPage }        from "./pages/InsightsPage";
import { BanksPage }           from "./pages/BanksPage";
import { ConsentsPage }        from "./pages/ConsentsPage";
import { ProfilePage }         from "./pages/ProfilePage";
import { BusinessPage }        from "./pages/BusinessPage";
import { PayrollPage }         from "./pages/PayrollPage";
import { TransferPage }        from "./pages/TransferPage";
import { TaxPensionPage }      from "./pages/TaxPensionPage";
import { SecurityPage }        from "./pages/SecurityPage";
import { ContractsPage }       from "./pages/ContractsPage";
import { LoansPage }           from "./pages/LoansPage";
import { AdminLoansPage }      from "./pages/AdminLoansPage";

const pageVariants = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0  },
  exit:    { opacity: 0, y: -8 },
};

const BIZ_TYPE_MAP = {
  "Limited Liability Company (Ltd)": "LIMITED_LIABILITY",
  "Business Name (Sole Proprietor)": "SOLE_PROPRIETORSHIP",
  "Partnership":    "PARTNERSHIP",
  "NGO / Non-profit": "NGO",
};

// ── sessionStorage helpers for pendingSignup ────────────────────────────────
// pendingSignup holds the personal-details form data collected on the
// AuthPage. We persist it to sessionStorage so that a page refresh or
// a Vite HMR reload during development does NOT lose the data and
// cause "Signup details were lost — please start again."
const PENDING_KEY = "kobo_pending_signup";

function savePending(data) {
  if (data) {
    sessionStorage.setItem(PENDING_KEY, JSON.stringify(data));
  } else {
    sessionStorage.removeItem(PENDING_KEY);
  }
}

function loadPending() {
  try {
    const raw = sessionStorage.getItem(PENDING_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
// ─────────────────────────────────────────────────────────────────────────────

export default function App() {
  const { isAuthenticated, bootstrapping, login, register, logout, customer, user } = useAuth();

  const [phase, setPhase]             = useState("splash");
  const [authTab, setAuthTab]         = useState("login");
  const [accountType, setAccountType] = useState(null);
  const [mode, setMode]               = useState("personal");
  const [activeTab, setActiveTab]     = useState("overview");
  const [toast, setToast]             = useState(null);
  const [toastKind, setToastKind]     = useState("success");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Initialise from sessionStorage so HMR / F5 during the BVN step
  // doesn't silently discard what the user already typed in AuthPage.
  const [pendingSignup, setPendingSignup] = useState(loadPending);
  const [businesses, setBusinesses]       = useState([]);
  const [selectedBusinessId, setSelectedBusinessId] = useState(null);

  // Once bootstrap resolves, skip the onboarding flow for a returning user.
  React.useEffect(() => {
    if (!bootstrapping && isAuthenticated && phase === "splash") {
      if (user?.role === "ADMIN") {
        setAccountType("admin");
        setMode("admin");
        setActiveTab("admin-loans");
      } else {
        setAccountType("personal");
      }
      setPhase("app");
    }
  }, [bootstrapping, isAuthenticated]); // eslint-disable-line react-hooks/exhaustive-deps

  function showToast(msg, kind = "success") {
    setToastKind(kind);
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  }

  function switchMode(m) {
    setMode(m);
    setActiveTab(m === "business" ? "business" : "overview");
  }

  async function refreshBusinesses() {
    try {
      const data = await businessApi.listBusinesses();
      const list = data.results || [];
      setBusinesses(list);
      if (list.length && !selectedBusinessId) setSelectedBusinessId(list[0].id);
      return list;
    } catch {
      return [];
    }
  }

  async function handleLogin(email, password, type) {
    const { user: loggedInUser, customer: loggedInCustomer } = await login(email, password);

    if (loggedInUser?.role === "ADMIN") {
      setAccountType("admin");
      setMode("admin");
      setActiveTab("admin-loans");
      setPhase("app");
      showToast(`Welcome back, ${loggedInUser.username || loggedInUser.email}`);
      return;
    }

    setAccountType(type || "personal");

    if (type === "business") {
      const list = await refreshBusinesses();
      if (!list.length) {
        showToast("You don't have a business yet — set one up from the Business tab.");
        setMode("personal");
        setActiveTab("overview");
      } else {
        setMode("business");
        setActiveTab("business");
      }
    } else {
      setMode("personal");
      setActiveTab("overview");
    }

    setPhase("app");
    showToast(`Welcome back, ${loggedInCustomer?.first_name || ""}`.trim());
  }

  // Signup collects personal details on AuthPage, then hands off to
  // BvnVerificationPage where the actual registration call fires
  // (the backend needs BVN + NIN in the same request as everything else).
  function handleSignup(type, formData) {
    const data = { type, ...formData };
    setAccountType(type);
    setPendingSignup(data);
    savePending(data);           // survive HMR / F5
    setPhase("bvn");
  }

  async function handleSubmitRegistration({ bvn, nin }) {
    // Try memory first, fall back to sessionStorage.
    const pending = pendingSignup || loadPending();

    if (!pending) {
      throw new Error(
        "Your sign-up details were not found — please go back and fill them in again."
      );
    }

    // Build a URL-safe username from the email local-part + 4 random digits.
    const username =
      `${pending.email.split("@")[0].replace(/[^a-zA-Z0-9_.]/g, "")}` +
      `${Math.floor(1000 + Math.random() * 9000)}`;

    const payload = {
      username,
      email:        pending.email,
      password:     pending.password,
      phone_number: `+234${pending.phone.replace(/^0/, "")}`,
      first_name:   pending.firstName,
      last_name:    pending.lastName,
      date_of_birth: pending.dateOfBirth,
      address:      pending.address,
      bvn,
      nin,
    };

    // register() throws ApiError on any backend failure — the caller
    // (BvnVerificationPage.handleConsentSubmit) catches it and shows
    // it in the inline ErrorBox.
    await register(payload);

    // Clear persisted draft now that the account exists.
    savePending(null);
    setPendingSignup(null);

    // Optional: register the business if this was a business signup.
    if (pending.type === "business" && pending.business?.name) {
      try {
        await businessApi.registerBusiness({
          name:                    pending.business.name,
          cac_registration_number: pending.business.rc,
          business_type:           BIZ_TYPE_MAP[pending.business.type] || "OTHER",
          contact_email:           pending.email,
          contact_phone:           `+234${pending.phone.replace(/^0/, "")}`,
          address:                 pending.address,
        });
        await refreshBusinesses();
      } catch (err) {
        // Personal account was created — let them retry business from the tab.
        showToast(
          err.message || "Business registration failed — retry from the Business tab.",
          "error"
        );
      }
    }
  }

  function handleBvnVerified() {
    setMode(accountType === "business" ? "business" : "personal");
    setActiveTab(accountType === "business" ? "business" : "overview");
    setPhase("app");
    showToast("Identity verified! Welcome to Kɔbo.");
  }

  async function handleLogout() {
    await logout();
    savePending(null);
    setPhase("auth");
    setActiveTab("overview");
    setMode("personal");
    setAccountType(null);
    setPendingSignup(null);
    setBusinesses([]);
    setSelectedBusinessId(null);
  }

  const selectedBusiness = businesses.find(b => b.id === selectedBusinessId) || null;

  function renderPage() {
    switch (activeTab) {
      case "admin-loans":  return <AdminLoansPage />;
      case "transactions": return <TransactionsPage />;
      case "loans":        return <LoansPage />;
      case "insights":     return <InsightsPage />;
      case "banks":        return <BanksPage onNavigate={setActiveTab} />;
      case "consents":     return <ConsentsPage />;
      case "business":     return (
        <BusinessPage
          businesses={businesses}
          selectedBusiness={selectedBusiness}
          onSelectBusiness={setSelectedBusinessId}
          onBusinessCreated={refreshBusinesses}
        />
      );
      case "payroll":   return <PayrollPage business={selectedBusiness} />;
      case "transfers": return <TransferPage business={mode === "business" ? selectedBusiness : null} />;
      case "tax":       return <TaxPensionPage business={selectedBusiness} />;
      case "security":  return <SecurityPage />;
      case "contracts": return <ContractsPage business={selectedBusiness} />;
      case "profile":   return <ProfilePage onLogout={handleLogout} onNavigate={setActiveTab} />;
      default:          return <OverviewPage onNavigate={setActiveTab} />;
    }
  }

  if (bootstrapping) {
    return <SplashScreen key="splash-boot" onDone={() => {}} />;
  }

  return (
    <>
      <AnimatePresence mode="wait">
        {phase === "splash" && (
          <SplashScreen key="splash" onDone={() => setPhase("landing")} />
        )}
        {phase === "landing" && (
          <LandingPage
            key="landing"
            onGetStarted={() => { setAuthTab("signup"); setPhase("auth"); }}
            onLogin={() => { setAuthTab("login"); setPhase("auth"); }}
          />
        )}
        {phase === "auth" && (
          <AuthPage
            key="auth"
            onLogin={handleLogin}
            onSignup={handleSignup}
            onForgot={() => setPhase("forgot")}
            initialTab={authTab}
          />
        )}
        {phase === "forgot" && (
          <ForgotPasswordPage key="forgot" onBack={() => setPhase("auth")} />
        )}
        {phase === "bvn" && (
          <BvnVerificationPage
            key="bvn"
            onVerified={handleBvnVerified}
            onSubmitRegistration={handleSubmitRegistration}
          />
        )}
        {phase === "app" && (
          <div key="app" style={S.appShell}>
            <Sidebar
              activeTab={activeTab}
              onNavigate={setActiveTab}
              mode={mode}
              onModeChange={switchMode}
              accountType={accountType}
              mobileOpen={sidebarOpen}
              onClose={() => setSidebarOpen(false)}
              onLogout={handleLogout}
            />
            <div style={S.mainColumn}>
              <TopBar onMenuClick={() => setSidebarOpen(true)} activeTab={activeTab} />
              <div style={S.pageScrollArea} className="page-scroll-area">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeTab}
                    variants={pageVariants}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    transition={{ duration: 0.2, ease: "easeOut" }}
                  >
                    {renderPage()}
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>
        )}
      </AnimatePresence>

      {/* Global toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            style={{
              ...S.toast,
              ...(toastKind === "error"
                ? { background: "#FEF2F2", color: "#B91C1C", boxShadow: "0 8px 32px rgba(185,28,28,0.15)" }
                : {}),
            }}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0  }}
            exit={{   opacity: 0, y: 16  }}
            transition={{ duration: 0.22 }}
          >
            {toastKind === "error"
              ? <AlertCircle size={16} color="#B91C1C" />
              : <CheckCircle size={16} color={COLORS.green} />}
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

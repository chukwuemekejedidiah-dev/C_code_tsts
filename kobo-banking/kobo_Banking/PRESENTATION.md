# Kɔbo — Open Banking Platform
### Career Quest Lagos 2026 · Aptech

---

## Quick Start (one command)

Open **PowerShell** in the `kobo_Banking` folder and run:

```powershell
.\start.ps1
```

This will:
1. Apply any pending database migrations
2. Start the Django backend on **http://127.0.0.1:8000**
3. Start the Vite frontend on **http://localhost:5173**
4. Open the app in your browser automatically

> Close the two terminal windows that open to stop both servers.

---

## Manual Start (if the script doesn't work)

**Terminal 1 — Backend**
```powershell
cd kobo_backend
.venv\Scripts\python manage.py migrate
.venv\Scripts\python manage.py runserver
```

**Terminal 2 — Frontend**
```powershell
cd kobo_frontend
npm run dev
```

Then open **http://localhost:5173** in your browser.

---

## First-time Setup

If this is the first time running the project on this machine:

```powershell
# Backend — create venv and install dependencies
cd kobo_backend
python -m venv .venv
.venv\Scripts\pip install -r requirements.txt

# Apply migrations and create an admin user
.venv\Scripts\python manage.py migrate
.venv\Scripts\python manage.py createsuperuser

# Frontend — install Node dependencies
cd ..\kobo_frontend
npm install
```

Make sure `kobo_backend\.env` exists. Copy from the example if needed:
```powershell
Copy-Item kobo_backend\.env.example kobo_backend\.env
```
Then fill in your PostgreSQL credentials in `.env`.

---

## Demo Walkthrough (for the judges)

### 1 — Registration & Identity Verification
- Click **Create account** → fill in personal details
- Enter any valid 11-digit BVN and NIN (e.g. BVN: `12345678901`, NIN: `98765432101`)
- The system runs simulated identity verification (no external API needed)
- Account is created instantly with a generated account number

### 2 — Dashboard
- Real-time balance display with animated counter
- Portfolio breakdown across all accounts
- Recent transaction activity feed

### 3 — Transfer Money
- Navigate to **Transfers** → send money to any other Kɔbo account number
- Transaction PIN required to authorise
- Both sender and recipient get in-app notifications instantly

### 4 — Deposit / Withdraw
- Open the **Transactions** page → Fund account
- Full audit trail on every movement

### 5 — Loans
- Navigate to **Loans** → view available products
- System calculates real eligibility based on account history
- Full amortisation schedule shown before applying

### 6 — Security
- Change password, set/change transaction PIN
- View active login sessions (devices) and revoke any remotely

### 7 — Admin Back Office
- Create a superuser and log in at **http://127.0.0.1:8000/admin/**
- Or log in on the app with the admin credentials — you'll land on the
  loan management dashboard to approve / reject / disburse loans

---

## Architecture Overview

```
kobo_frontend/          React + Vite SPA
  src/
    api/                Thin fetch wrapper (auto token refresh, error normalisation)
    context/            AuthContext — global auth + account state
    pages/              One file per screen
    components/         Sidebar, TopBar, shared UI pieces
    styles/theme.js     Design tokens (colours, fonts, shadows)

kobo_backend/           Django 5 + Django REST Framework
  apps/
    authentication/     JWT auth, BVN/NIN verification, transaction PIN, sessions
    customers/          Customer KYC profile
    accounts/           Bank accounts (Savings, Current, Domiciliary)
    transactions/       Atomic ledger: deposit, withdraw, transfer
    loans/              Full loan lifecycle: apply → approve → disburse → repay
    notifications/      In-app notification system
    audit/              Immutable audit log for every sensitive action
    business/           Business banking, payroll, contracts
    consents/           Open banking consent management
  config/
    settings.py         JWT, Argon2 hashing, CORS, throttling, security headers
```

### Key technical features

| Feature | Implementation |
|---------|---------------|
| Authentication | JWT (access 30 min + rotating refresh 7 days) |
| Password hashing | Argon2 (state-of-the-art, resistant to GPU attacks) |
| Transaction safety | `SELECT FOR UPDATE` row-locking prevents race conditions |
| Identity verification | Simulated BVN/NIN bureau (deterministic mock, swap-ready for Mono/NIBSS) |
| Loan calculator | Flat-rate and reducing-balance amortisation |
| Credit scoring | In-house risk model (income history, account age, repayment history) |
| Error handling | Consistent `{"error": {"message": "...", "status_code": N}}` envelope |
| Rate limiting | Per-endpoint throttling (login: 10/min, registration: 5/hr) |
| Session management | Per-device sessions, individual remote revocation |
| Audit trail | Every sensitive action logged with IP, user-agent, timestamp |

---

## Test Credentials

After running `createsuperuser`:

| Role | Email | Password |
|------|-------|----------|
| Admin | (whatever you set) | (whatever you set) |
| Customer | Register on the app | Your chosen password |

**Sample BVN / NIN for demos:** any 11-digit number, e.g.
- BVN: `12345678901`
- NIN: `23456789012`

---

*Built with Django · React · PostgreSQL · JWT · Argon2*

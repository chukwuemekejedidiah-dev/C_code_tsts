# Kobo Backend

Open Banking API for Kobo. Django 6 + Django REST Framework + JWT auth.

## Setup

```bash
# 1. Create and activate a virtual environment
python3 -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate

# 2. Install dependencies
pip install -r requirements.txt

# 3. Configure environment variables
cp .env.example .env
# then edit .env - at minimum, set a real SECRET_KEY:
python -c "from django.core.management.utils import get_random_secret_key; print(get_random_secret_key())"

# 4. Run migrations
python manage.py migrate

# 5. (Optional) Create an admin user
python manage.py createsuperuser

# 6. Start the dev server
python manage.py runserver
```

The API is served at `http://127.0.0.1:8000/api/v1/`. The Django admin is at
`http://127.0.0.1:8000/admin/`.

## Project layout

Each domain lives in its own app under `apps/`, following the same internal
structure: `models.py`, `serializers.py`, `services.py` (business logic),
`permissions.py`, `views.py`, `urls.py`, `exceptions.py`.

| App | Responsibility |
|---|---|
| `users` | Custom `User` model (auth identity, role, verification flags) |
| `authentication` | Registration, login, logout, token refresh, password change |
| `customers` | Customer profile (name, BVN/NIN, address, verification) |
| `accounts` | Bank accounts (savings/current/domiciliary) and balances |
| `transactions` | Deposits, withdrawals, transfers, and ledger history |
| `beneficiaries` | Saved transfer recipients |
| `fintechs` | Third-party apps that can request Open Banking consent |
| `consents` | Customer-granted access from a fintech to specific accounts |
| `notifications` | In-app notifications |
| `audit` | Immutable audit trail, written internally by other apps |
| `common` | Shared pagination and exception-handling utilities |

## Notes

- All money-movement business logic lives in `apps/transactions/services.py`
  (`LedgerService`) - views only handle HTTP concerns and ownership checks.
- All API errors are returned in a consistent shape:
  `{"error": {"message": ..., "status_code": ...}}`.
- JWT access tokens expire after 30 minutes; refresh tokens after 7 days and
  rotate (with blacklisting) on every use.

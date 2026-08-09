"""
Mono integration service layer.

Handles:
  - Code exchange: swap the short-lived authorization code that Mono
    Connect returns on the frontend for a permanent account_id/token.
  - BVN lookup: hit Mono's identity endpoint to verify a BVN and return
    the bureau-confirmed name + DOB.
  - Linked-account management: store and retrieve the account_id tokens
    that belong to a customer.

Secret key never leaves the server — only the public key is exposed in
the frontend bundle (via VITE_MONO_PUBLIC_KEY in .env).
"""

import requests
from django.conf import settings


MONO_BASE = getattr(settings, "MONO_BASE_URL", "https://api.withmono.com")
MONO_SECRET = getattr(settings, "MONO_SECRET_KEY", "")


def _headers():
    return {
        "mono-sec-key": MONO_SECRET,
        "Content-Type": "application/json",
    }


def exchange_code(code: str) -> dict:
    """
    POST /account/auth  →  { id (account_id), ... }
    Returns the raw Mono response dict.
    """
    resp = requests.post(
        f"{MONO_BASE}/account/auth",
        json={"code": code},
        headers=_headers(),
        timeout=15,
    )
    resp.raise_for_status()
    return resp.json()


def get_account_details(account_id: str) -> dict:
    """
    GET /accounts/{id}  →  account metadata + balance.
    """
    resp = requests.get(
        f"{MONO_BASE}/accounts/{account_id}",
        headers=_headers(),
        timeout=15,
    )
    resp.raise_for_status()
    return resp.json()


def lookup_bvn(bvn: str) -> dict:
    """
    POST /v1/lookup/bvn/identity
    Returns { full_name, date_of_birth, phone_number, bvn, ... }
    from Mono's BVN identity bureau.
    """
    resp = requests.post(
        f"{MONO_BASE}/v1/lookup/bvn/identity",
        json={"bvn": bvn},
        headers=_headers(),
        timeout=20,
    )
    resp.raise_for_status()
    return resp.json()

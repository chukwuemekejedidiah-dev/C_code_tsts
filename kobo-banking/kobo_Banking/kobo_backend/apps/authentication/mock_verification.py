"""
Mock BVN / NIN verification service.

Replaces the deferred Mono integration for development and staging.
Every correctly-formatted BVN/NIN is "verified" against a small bank
of simulated identity records that mirror what a real bureau response
looks like.  The lookup logic is deterministic (same BVN always returns
the same record) so repeated registrations with the same number produce
consistent data and trigger the uniqueness guard in the validators
rather than silently creating duplicate profiles.

Production swap-out plan
------------------------
When the live provider (Mono / NIBSS) is ready, replace the two public
functions — verify_bvn() and verify_nin() — with real HTTP calls.
Nothing else in the codebase needs to change; all callers go through
these two functions only.
"""

from __future__ import annotations

import hashlib
from dataclasses import dataclass
from datetime import date
from typing import Optional


# ---------------------------------------------------------------------------
# Result dataclasses
# ---------------------------------------------------------------------------

@dataclass
class BvnVerificationResult:
    verified: bool
    first_name: str
    last_name: str
    middle_name: str
    date_of_birth: date
    phone_number: str          # E.164 format, e.g. +2348012345678
    gender: str                # "MALE" | "FEMALE"
    state_of_origin: str
    lga: str
    nationality: str
    provider: str = "mock"     # swap to "mono" in production
    raw: Optional[dict] = None # full provider payload (mock builds this too)


@dataclass
class NinVerificationResult:
    verified: bool
    first_name: str
    last_name: str
    middle_name: str
    date_of_birth: date
    phone_number: str
    gender: str
    state_of_origin: str
    lga: str
    nationality: str
    provider: str = "mock"
    raw: Optional[dict] = None


# ---------------------------------------------------------------------------
# Simulated identity pool
# ---------------------------------------------------------------------------
# Nigerian first names, last names, states, LGAs used to build records.

_FIRST_NAMES_M = [
    "Emeka", "Tunde", "Chukwuemeka", "Babatunde", "Obinna",
    "Yusuf", "Ibrahim", "Adebayo", "Chibuike", "Femi",
    "Oluwaseun", "Abdullahi", "Chidubem", "Kayode", "Segun",
]
_FIRST_NAMES_F = [
    "Ngozi", "Fatima", "Adaeze", "Aminat", "Chiamaka",
    "Oluwakemi", "Halima", "Chisom", "Blessing", "Toluwalope",
    "Aisha", "Ifunanya", "Ronke", "Zainab", "Uchenna",
]
_LAST_NAMES = [
    "Okonkwo", "Adeyemi", "Nwosu", "Bello", "Okafor",
    "Adeleke", "Chukwu", "Musa", "Eze", "Abiodun",
    "Igwe", "Lawal", "Obiora", "Suleiman", "Adeola",
    "Danjuma", "Osei", "Amadi", "Gbenga", "Nnamdi",
]
_MIDDLE_NAMES = [
    "Chukwuebuka", "Oluwafemi", "Abdulrahman", "Ikechukwu", "Olawale",
    "Chiamaka", "Temitope", "Usman", "Amarachi", "Boluwatife",
    "", "", "", "",  # some people have no middle name
]
_STATES = [
    "Lagos", "Kano", "Rivers", "Abuja", "Ogun",
    "Anambra", "Kaduna", "Delta", "Edo", "Imo",
]
_LGAS = [
    "Alimosho", "Surulere", "Ikeja", "Eti-Osa", "Kosofe",
    "Kano Municipal", "Fagge", "Dala", "Gwale", "Tarauni",
    "Port Harcourt", "Obio-Akpor", "Ikwerre", "Bonny", "Etche",
    "Abuja Municipal", "Bwari", "Gwagwalada", "Kuje", "Abaji",
]
_AREA_CODES = ["0701", "0802", "0803", "0805", "0806", "0807", "0810", "0813", "0814", "0815", "0816", "0903", "0906", "0909"]


# ---------------------------------------------------------------------------
# Deterministic pseudo-random helpers
# ---------------------------------------------------------------------------

def _seed(number: str) -> int:
    """Turn a BVN/NIN string into a stable integer seed."""
    digest = hashlib.sha256(number.encode()).digest()
    return int.from_bytes(digest[:8], "big")


def _pick(seed: int, lst: list, offset: int = 0):
    return lst[(seed + offset) % len(lst)]


def _dob_from_seed(seed: int) -> date:
    year  = 1970 + (seed % 35)          # born between 1970 and 2004
    month = 1   + ((seed >> 4) % 12)
    day   = 1   + ((seed >> 8) % 28)    # max 28 keeps every month valid
    return date(year, month, day)


def _phone_from_seed(seed: int) -> str:
    area = _pick(seed, _AREA_CODES, 3)
    suffix = str((seed >> 12) % 100_000_000).zfill(8)
    local = area + suffix[:8]
    # normalise to E.164
    return "+234" + local[1:]


# ---------------------------------------------------------------------------
# Public API
# ---------------------------------------------------------------------------

def verify_bvn(bvn: str) -> BvnVerificationResult:
    """
    Simulate a BVN identity bureau lookup.

    Returns a BvnVerificationResult whose .verified is always True for
    a correctly-formatted 11-digit number (format validation already
    happened in validators.py before we are called).

    In production, replace this function body with a real HTTP call to
    the provider and map its response onto BvnVerificationResult.
    """
    seed = _seed(bvn)
    gender = "MALE" if seed % 2 == 0 else "FEMALE"
    first_names = _FIRST_NAMES_M if gender == "MALE" else _FIRST_NAMES_F

    first_name  = _pick(seed, first_names, 0)
    last_name   = _pick(seed, _LAST_NAMES, 1)
    middle_name = _pick(seed, _MIDDLE_NAMES, 2)
    dob         = _dob_from_seed(seed)
    phone       = _phone_from_seed(seed)
    state       = _pick(seed, _STATES, 4)
    lga         = _pick(seed, _LGAS, 5)

    raw = {
        "bvn": bvn,
        "firstName": first_name,
        "lastName": last_name,
        "middleName": middle_name,
        "dateOfBirth": dob.strftime("%d-%b-%Y"),
        "phoneNumber1": phone,
        "gender": gender.capitalize(),
        "stateOfOrigin": state,
        "lgaOfOrigin": lga,
        "nationality": "Nigerian",
        "watchListed": False,
        "enrollmentBank": "058",    # GTBank code — mock value
        "enrollmentBranch": "MAIN",
    }

    return BvnVerificationResult(
        verified=True,
        first_name=first_name,
        last_name=last_name,
        middle_name=middle_name,
        date_of_birth=dob,
        phone_number=phone,
        gender=gender,
        state_of_origin=state,
        lga=lga,
        nationality="Nigerian",
        provider="mock",
        raw=raw,
    )


def verify_nin(nin: str) -> NinVerificationResult:
    """
    Simulate a NIN identity bureau lookup.

    Same deterministic approach as verify_bvn() — same NIN always
    returns the same record.  Replace with a real NIBSS / Mono call
    in production.
    """
    # Use a slightly different seed offset so the same numeric string
    # doesn't produce identical records for BVN and NIN.
    seed = _seed(nin + "nin")
    gender = "MALE" if seed % 2 == 0 else "FEMALE"
    first_names = _FIRST_NAMES_M if gender == "MALE" else _FIRST_NAMES_F

    first_name  = _pick(seed, first_names, 0)
    last_name   = _pick(seed, _LAST_NAMES, 1)
    middle_name = _pick(seed, _MIDDLE_NAMES, 2)
    dob         = _dob_from_seed(seed)
    phone       = _phone_from_seed(seed)
    state       = _pick(seed, _STATES, 4)
    lga         = _pick(seed, _LGAS, 5)

    raw = {
        "nin": nin,
        "firstname": first_name,
        "surname": last_name,
        "middlename": middle_name,
        "birthdate": dob.strftime("%d-%m-%Y"),
        "phone": phone,
        "gender": "m" if gender == "MALE" else "f",
        "residence_state": state,
        "residence_lga": lga,
        "nationality": "NGA",
        "photo": "",     # base64 — omitted in mock
    }

    return NinVerificationResult(
        verified=True,
        first_name=first_name,
        last_name=last_name,
        middle_name=middle_name,
        date_of_birth=dob,
        phone_number=phone,
        gender=gender,
        state_of_origin=state,
        lga=lga,
        nationality="Nigerian",
        provider="mock",
        raw=raw,
    )

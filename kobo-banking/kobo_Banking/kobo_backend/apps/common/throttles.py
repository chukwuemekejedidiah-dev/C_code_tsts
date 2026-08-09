from rest_framework.throttling import SimpleRateThrottle


class _IPScopedRateThrottle(SimpleRateThrottle):
    """
    Base class for throttles keyed purely on client IP, regardless of
    whether the request is authenticated. Used for endpoints reachable
    by anonymous users (login, registration, password reset) where
    keying by user would be meaningless or trivially bypassable
    (an attacker without valid credentials has no "user" yet).
    """

    def get_cache_key(self, request, view):
        return self.cache_format % {
            "scope": self.scope,
            "ident": self.get_ident(request),
        }


class LoginRateThrottle(_IPScopedRateThrottle):
    """
    Throttles login attempts by client IP - the whole point is to
    slow down brute-force credential guessing before an attacker has
    valid credentials to identify a user by.
    """
    scope = "login"


class RegistrationRateThrottle(_IPScopedRateThrottle):
    """Slows down automated bulk account creation / abuse."""
    scope = "registration"


class PasswordResetRateThrottle(_IPScopedRateThrottle):
    """
    Throttles password-reset requests by IP, so an attacker can't use
    the endpoint to spam a victim's inbox/phone or enumerate accounts
    by timing.
    """
    scope = "password_reset"


class VerificationRateThrottle(_IPScopedRateThrottle):
    """
    Throttles OTP / BVN / NIN verification attempts - these guard
    identity data and must not be brute-forceable.
    """
    scope = "verification"


class TransactionPINRateThrottle(SimpleRateThrottle):
    """
    Throttles transaction PIN attempts (repayments, transfers, PIN
    changes) by authenticated user, so a stolen session token can't be
    used to brute-force a 4-6 digit PIN.
    """
    scope = "transaction_pin"

    def get_cache_key(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return None
        return self.cache_format % {
            "scope": self.scope,
            "ident": request.user.pk,
        }

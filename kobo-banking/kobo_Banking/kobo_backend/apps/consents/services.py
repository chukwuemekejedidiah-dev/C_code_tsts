from django.utils import timezone

from apps.audit.services import AuditService
from apps.audit.models import AuditLog

from .exceptions import (
    ConsentNotFoundException,
    InvalidScopeException,
    DuplicateActiveConsentException,
)
from .models import Consent


VALID_SCOPES = {choice for choice, _ in Consent.Scope.choices}


class ConsentService:

    @staticmethod
    def grant_consent(customer, fintech, accounts, scopes, purpose, days=90, request=None):
        """
        Creates a new consent linking a customer's accounts to a
        fintech, for the given scopes, expiring in `days` days.
        """

        invalid = set(scopes) - VALID_SCOPES
        if invalid:
            raise InvalidScopeException(f"Unknown scopes: {', '.join(invalid)}")

        if Consent.objects.filter(
            customer=customer,
            fintech=fintech,
            status=Consent.Status.ACTIVE,
        ).exists():
            raise DuplicateActiveConsentException()

        consent = Consent.objects.create(
            customer=customer,
            fintech=fintech,
            scopes=",".join(scopes),
            purpose=purpose,
            expires_at=Consent.default_expiry(days=days),
        )
        consent.accounts.set(accounts)

        AuditService.log(
            action=AuditLog.Action.CONSENT_GRANTED,
            user=customer.user,
            description=f"Consent granted to {fintech.name}",
            metadata={"consent_id": str(consent.id), "scopes": scopes},
            request=request,
        )

        return consent

    @staticmethod
    def revoke_consent(customer, consent_id, request=None):
        try:
            consent = Consent.objects.get(id=consent_id, customer=customer)
        except Consent.DoesNotExist:
            raise ConsentNotFoundException()

        consent.status = Consent.Status.REVOKED
        consent.revoked_at = timezone.now()
        consent.save(update_fields=["status", "revoked_at", "updated_at"])

        AuditService.log(
            action=AuditLog.Action.CONSENT_REVOKED,
            user=customer.user,
            description=f"Consent revoked for {consent.fintech.name}",
            metadata={"consent_id": str(consent.id)},
            request=request,
        )

        return consent

    @staticmethod
    def list_customer_consents(customer):
        return Consent.objects.filter(customer=customer)

    @staticmethod
    def has_valid_consent(fintech, account, scope):
        """
        Used by fintech-facing (API-key authenticated) endpoints to
        check permission before returning any customer data. Returns
        True only if there is an ACTIVE, non-expired consent covering
        this exact account and scope.
        """

        return Consent.objects.filter(
            fintech=fintech,
            accounts=account,
            status=Consent.Status.ACTIVE,
            expires_at__gt=timezone.now(),
            scopes__contains=scope,
        ).exists()

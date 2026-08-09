import uuid

from django.conf import settings
from django.db import models


class AuditLog(models.Model):
    """
    A permanent record of important actions taken in the system
    (login, registration, money movements, account status changes...).

    In banking/fintech this is often a regulatory requirement (CBN
    and NDPR both expect you to be able to show who did what, when).
    Audit logs should never be edited or deleted - see ModelAdmin
    below, which makes them read-only in the Django admin.
    """

    class Action(models.TextChoices):
        USER_REGISTERED = "USER_REGISTERED", "User Registered"
        USER_LOGIN = "USER_LOGIN", "User Login"
        PASSWORD_CHANGED = "PASSWORD_CHANGED", "Password Changed"
        PASSWORD_RESET_REQUESTED = "PASSWORD_RESET_REQUESTED", "Password Reset Requested"
        PASSWORD_RESET_COMPLETED = "PASSWORD_RESET_COMPLETED", "Password Reset Completed"
        TRANSACTION_PIN_SET = "TRANSACTION_PIN_SET", "Transaction PIN Set"
        TRANSACTION_PIN_CHANGED = "TRANSACTION_PIN_CHANGED", "Transaction PIN Changed"
        SESSION_REVOKED = "SESSION_REVOKED", "Session Revoked"
        ACCOUNT_FROZEN = "ACCOUNT_FROZEN", "Account Frozen"
        ACCOUNT_ACTIVATED = "ACCOUNT_ACTIVATED", "Account Activated"
        ACCOUNT_CLOSED = "ACCOUNT_CLOSED", "Account Closed"
        DEPOSIT = "DEPOSIT", "Deposit"
        WITHDRAWAL = "WITHDRAWAL", "Withdrawal"
        TRANSFER = "TRANSFER", "Transfer"
        BENEFICIARY_ADDED = "BENEFICIARY_ADDED", "Beneficiary Added"
        BENEFICIARY_UPDATED = "BENEFICIARY_UPDATED", "Beneficiary Updated"
        BENEFICIARY_REMOVED = "BENEFICIARY_REMOVED", "Beneficiary Removed"
        CONSENT_GRANTED = "CONSENT_GRANTED", "Consent Granted"
        CONSENT_REVOKED = "CONSENT_REVOKED", "Consent Revoked"
        BUSINESS_REGISTERED = "BUSINESS_REGISTERED", "Business Registered"
        PAYROLL_PROCESSED = "PAYROLL_PROCESSED", "Payroll Processed"
        LOAN_APPLIED = "LOAN_APPLIED", "Loan Applied"
        LOAN_APPROVED = "LOAN_APPROVED", "Loan Approved"
        LOAN_REJECTED = "LOAN_REJECTED", "Loan Rejected"
        LOAN_DISBURSED = "LOAN_DISBURSED", "Loan Disbursed"
        LOAN_REPAID = "LOAN_REPAID", "Loan Repaid"
        LOAN_CANCELLED = "LOAN_CANCELLED", "Loan Cancelled"

    id = models.UUIDField(
        primary_key=True,
        default=uuid.uuid4,
        editable=False,
    )

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="audit_logs",
    )

    action = models.CharField(
        max_length=30,
        choices=Action.choices,
    )

    # Free-text description, e.g. "Transferred 5000.00 to 0123456789"
    description = models.CharField(max_length=255, blank=True)

    # Extra structured detail, e.g. {"amount": "5000.00", "reference": "TXN-..."}
    metadata = models.JSONField(default=dict, blank=True)

    ip_address = models.GenericIPAddressField(null=True, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "audit_logs"
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["user"]),
            models.Index(fields=["action"]),
            models.Index(fields=["created_at"]),
        ]

    def __str__(self):
        return f"{self.action} - {self.user} - {self.created_at:%Y-%m-%d %H:%M}"

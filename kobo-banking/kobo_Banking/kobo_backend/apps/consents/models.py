import uuid
from datetime import timedelta

from django.db import models
from django.utils import timezone

from apps.accounts.models import Account
from apps.customers.models import Customer
from apps.fintechs.models import Fintech


class Consent(models.Model):
    """
    Represents a customer's authorization for a fintech application
    to access banking data or initiate payments.

    A consent must be ACTIVE and not expired before it can be used.
    """

    class Scope(models.TextChoices):
        ACCOUNT_INFO = "ACCOUNT_INFO", "View Account Information"
        TRANSACTION_HISTORY = "TRANSACTION_HISTORY", "View Transaction History"
        PAYMENT_INITIATION = "PAYMENT_INITIATION", "Initiate Payments"

    class Status(models.TextChoices):
        ACTIVE = "ACTIVE", "Active"
        REVOKED = "REVOKED", "Revoked"
        EXPIRED = "EXPIRED", "Expired"

    id = models.UUIDField(
        primary_key=True,
        default=uuid.uuid4,
        editable=False,
    )

    customer = models.ForeignKey(
        Customer,
        on_delete=models.CASCADE,
        related_name="consents",
    )

    fintech = models.ForeignKey(
        Fintech,
        on_delete=models.CASCADE,
        related_name="consents",
    )

    accounts = models.ManyToManyField(
        Account,
        related_name="consents",
    )

    scopes = models.CharField(
        max_length=255,
        help_text=(
            "Comma-separated scopes "
            "(e.g. ACCOUNT_INFO,TRANSACTION_HISTORY)"
        ),
    )

    purpose = models.CharField(
        max_length=255,
        default="",
        blank=True,
        help_text="Reason the customer granted this consent.",
    )

    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.ACTIVE,
    )

    expires_at = models.DateTimeField()

    revoked_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    updated_at = models.DateTimeField(
        auto_now=True,
    )

    class Meta:

        db_table = "consents"

        ordering = [
            "-created_at",
        ]

        indexes = [
            models.Index(fields=["customer", "fintech"]),
            models.Index(fields=["status"]),
            models.Index(fields=["expires_at"]),
            models.Index(fields=["created_at"]),
        ]

        constraints = [
            models.UniqueConstraint(
                fields=[
                    "customer",
                    "fintech",
                    "status",
                ],
                condition=models.Q(status="ACTIVE"),
                name="unique_active_consent",
            )
        ]

    def get_scopes(self):
        """
        Returns the scopes as a list.
        """

        return [
            scope.strip()
            for scope in self.scopes.split(",")
            if scope.strip()
        ]

    def has_scope(self, scope):
        """
        Checks whether this consent grants a specific scope.
        """

        return scope in self.get_scopes()

    def is_expired(self):
        """
        Returns True if the consent has expired.
        """

        return timezone.now() >= self.expires_at

    def is_valid(self):
        """
        Returns True only if the consent is active
        and has not expired.
        """

        return (
            self.status == self.Status.ACTIVE
            and not self.is_expired()
        )

    def revoke(self):
        """
        Revokes the consent.
        """

        self.status = self.Status.REVOKED
        self.revoked_at = timezone.now()

        self.save(
            update_fields=[
                "status",
                "revoked_at",
                "updated_at",
            ]
        )

    @staticmethod
    def default_expiry(days=90):
        """
        Returns the default expiry date for a new consent.
        """

        return timezone.now() + timedelta(days=days)

    def __str__(self):
        return (
            f"{self.customer.user.email} -> "
            f"{self.fintech.name} "
            f"({self.status})"
        )
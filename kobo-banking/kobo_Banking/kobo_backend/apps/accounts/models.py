import uuid

from django.db import models

from apps.customers.models import Customer

from decimal import Decimal



class Account(models.Model):

    class AccountType(models.TextChoices):
        SAVINGS = "SAVINGS", "Savings"
        CURRENT = "CURRENT", "Current"
        DOMICILIARY = "DOMICILIARY", "Domiciliary"

    class AccountStatus(models.TextChoices):
        ACTIVE = "ACTIVE", "Active"
        DORMANT = "DORMANT", "Dormant"
        FROZEN = "FROZEN", "Frozen"
        CLOSED = "CLOSED", "Closed"

    class Currency(models.TextChoices):
        NGN = "NGN", "Nigerian Naira"
        USD = "USD", "US Dollar"
        GBP = "GBP", "British Pound"
        EUR = "EUR", "Euro"

    id = models.UUIDField(
        primary_key=True,
        default=uuid.uuid4,
        editable=False,
    )

    customer = models.ForeignKey(
        Customer,
        on_delete=models.CASCADE,
        related_name="accounts",
    )

    account_number = models.CharField(
        max_length=10,
        unique=True,
    )


    account_name = models.CharField(
         max_length=255,
         editable=False,
    )

    account_type = models.CharField(
        max_length=20,
        choices=AccountType.choices,
        default=AccountType.SAVINGS,
    )

    currency = models.CharField(
        max_length=3,
        choices=Currency.choices,
        default=Currency.NGN,
    )

    available_balance = models.DecimalField(
        max_digits=18,
        decimal_places=2,
        default=Decimal("0.00")
    )

    ledger_balance = models.DecimalField(
        max_digits=18,
        decimal_places=2,
        default=Decimal("0.00")
    )

    status = models.CharField(
        max_length=20,
        choices=AccountStatus.choices,
        default=AccountStatus.ACTIVE,
    )

    is_primary = models.BooleanField(
        default=False,
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    updated_at = models.DateTimeField(
        auto_now=True,
    )

    is_debit_blocked = models.BooleanField(
        default=False,
    )

    is_credit_blocked = models.BooleanField(
        default=False,
   )

    daily_transfer_limit = models.DecimalField(
       max_digits=18,
       decimal_places=2,
       default=Decimal("500000.00"),
    )

    daily_withdrawal_limit = models.DecimalField(
        max_digits=18,
        decimal_places=2,
        default=Decimal("500000.00"),
    )

    last_transaction_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    class Meta:
        db_table = "accounts"

        ordering = [
            "-created_at",
        ]

        indexes = [
            models.Index(fields=["account_number"]),
            models.Index(fields=["customer"]),
            models.Index(fields=["status"]),
            models.Index(fields=["account_type"]),
        ]

        constraints = [
            models.UniqueConstraint(
                fields=["customer"],
                condition=models.Q(is_primary=True),
                name="unique_primary_account_per_customer",
            )
        ]

    def __str__(self):
        return f"{self.account_number} - {self.account_name}"
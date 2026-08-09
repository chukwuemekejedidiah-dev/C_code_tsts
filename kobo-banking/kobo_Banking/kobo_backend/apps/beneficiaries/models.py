import uuid

from django.db import models

from apps.customers.models import Customer


class Beneficiary(models.Model):

    id = models.UUIDField(
        primary_key=True,
        default=uuid.uuid4,
        editable=False,
    )

    customer = models.ForeignKey(
        Customer,
        on_delete=models.CASCADE,
        related_name="beneficiaries",
    )

    nickname = models.CharField(
        max_length=100,
    )

    account_name = models.CharField(
        max_length=255,
    )

    account_number = models.CharField(
        max_length=10,
        db_index=True,
    )

    bank_name = models.CharField(
        max_length=100,
    )

    bank_code = models.CharField(
        max_length=10,
        db_index=True,
    )

    is_favorite = models.BooleanField(
        default=False,
    )

    is_verified = models.BooleanField(
        default=False,
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    updated_at = models.DateTimeField(
        auto_now=True,
    )

    class Meta:

        db_table = "beneficiaries"

        ordering = [
            "-is_favorite",
            "nickname",
        ]

        indexes = [
            models.Index(fields=["customer"]),
            models.Index(fields=["account_number"]),
            models.Index(fields=["bank_code"]),
            models.Index(fields=["created_at"]),
        ]

        constraints = [
            models.UniqueConstraint(
                fields=[
                    "customer",
                    "account_number",
                    "bank_code",
                ],
                name="unique_customer_beneficiary",
            )
        ]

    def __str__(self):
        return (
            f"{self.nickname} - "
            f"{self.bank_name} "
            f"({self.account_number})"
        )
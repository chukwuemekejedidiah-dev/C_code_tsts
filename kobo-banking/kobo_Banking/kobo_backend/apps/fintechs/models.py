import hashlib
import secrets
import uuid

from django.db import models


class Fintech(models.Model):

    class Status(models.TextChoices):
        PENDING = "PENDING", "Pending Approval"
        ACTIVE = "ACTIVE", "Active"
        SUSPENDED = "SUSPENDED", "Suspended"
        REVOKED = "REVOKED", "Revoked"

    id = models.UUIDField(
        primary_key=True,
        default=uuid.uuid4,
        editable=False,
    )

    name = models.CharField(
        max_length=255,
        unique=True,
    )

    cac_registration_number = models.CharField(
        max_length=50,
        unique=True,
    )

    cbn_license_number = models.CharField(
        max_length=50,
        blank=True,
    )

    contact_email = models.EmailField(
        unique=True,
    )

    website = models.URLField(
        blank=True,
    )

    callback_url = models.URLField(
        blank=True,
    )

    description = models.TextField(
        blank=True,
    )

    client_id = models.CharField(
        max_length=64,
        unique=True,
        editable=False,
        default="",
    )

    api_key = models.CharField(
        max_length=128,
        unique=True,
        editable=False,
    )

    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.PENDING,
    )

    is_deleted = models.BooleanField(
        default=False,
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    updated_at = models.DateTimeField(
        auto_now=True,
    )

    class Meta:

        db_table = "fintechs"

        ordering = [
            "name",
        ]

        indexes = [
            models.Index(fields=["status"]),
            models.Index(fields=["contact_email"]),
            models.Index(fields=["client_id"]),
        ]

    @property
    def is_active(self):
        return (
            self.status == self.Status.ACTIVE
            and not self.is_deleted
        )

    def generate_credentials(self):
        """
        Generates a client_id and API key.

        Returns:
            raw_api_key
        """

        raw_key = secrets.token_urlsafe(48)

        self.client_id = secrets.token_hex(16)

        self.api_key = hashlib.sha256(
            raw_key.encode()
        ).hexdigest()

        return raw_key

    def save(self, *args, **kwargs):

        if not self.client_id or not self.api_key:
            self.generate_credentials()

        super().save(*args, **kwargs)

    def __str__(self):
        return self.name
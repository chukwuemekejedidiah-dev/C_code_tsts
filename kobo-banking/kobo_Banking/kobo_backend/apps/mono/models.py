import uuid
from django.conf import settings
from django.db import models


class MonoLinkedAccount(models.Model):
    """
    Stores the Mono account_id returned after a successful code exchange.
    One customer can have multiple linked external accounts.
    """

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="mono_linked_accounts",
    )

    # The permanent account identifier Mono gives after code exchange.
    mono_account_id = models.CharField(max_length=64, unique=True)

    # Cached metadata from Mono — refreshed on demand, not authoritative.
    institution_name = models.CharField(max_length=128, blank=True)
    account_name = models.CharField(max_length=200, blank=True)
    account_number = models.CharField(max_length=20, blank=True)
    account_type = models.CharField(max_length=50, blank=True)
    currency = models.CharField(max_length=5, default="NGN")

    linked_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "mono_linked_accounts"
        ordering = ["-linked_at"]

    def __str__(self):
        return f"{self.institution_name} {self.account_number} ({self.user})"

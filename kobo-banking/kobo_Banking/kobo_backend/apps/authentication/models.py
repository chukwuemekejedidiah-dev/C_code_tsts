import uuid

from django.conf import settings
from django.db import models


class LoginSession(models.Model):
    """
    One row per successful login, tied to the refresh token's JTI so
    that "revoke this device" can actually blacklist that specific
    refresh token (via SimpleJWT's token_blacklist app) rather than
    just being a cosmetic list.
    """

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="login_sessions",
    )

    refresh_token_jti = models.CharField(max_length=255, db_index=True)

    device_label = models.CharField(max_length=150, blank=True)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    user_agent = models.CharField(max_length=255, blank=True)

    is_current_marker = models.BooleanField(default=False)  # set per-request, not persisted meaningfully

    created_at = models.DateTimeField(auto_now_add=True)
    last_seen_at = models.DateTimeField(auto_now_add=True)
    revoked_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "login_sessions"
        ordering = ["-last_seen_at"]
        indexes = [
            models.Index(fields=["user"]),
            models.Index(fields=["refresh_token_jti"]),
        ]

    @property
    def is_active(self) -> bool:
        return self.revoked_at is None

    def __str__(self):
        return f"{self.user} - {self.device_label or 'Unknown device'}"

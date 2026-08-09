import uuid

from django.conf import settings
from django.db import models


class Notification(models.Model):
    """
    An in-app notification for a user, e.g. "You received NGN 5,000
    from John Doe". This is the simplest kind of notification (stored
    in the database, shown when the user opens the app). Sending
    actual SMS/email/push notifications would need a third-party
    provider (e.g. Termii/Africa's Talking for SMS in Nigeria) - see
    the note in NotificationService below.
    """

    class NotificationType(models.TextChoices):
        TRANSACTION = "TRANSACTION", "Transaction"
        SECURITY = "SECURITY", "Security"
        SYSTEM = "SYSTEM", "System"

    id = models.UUIDField(
        primary_key=True,
        default=uuid.uuid4,
        editable=False,
    )

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="notifications",
    )

    notification_type = models.CharField(
        max_length=20,
        choices=NotificationType.choices,
        default=NotificationType.SYSTEM,
    )

    title = models.CharField(max_length=255)

    message = models.TextField()

    is_read = models.BooleanField(default=False)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "notifications"
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["user", "is_read"]),
        ]

    def __str__(self):
        return f"{self.title} -> {self.user}"

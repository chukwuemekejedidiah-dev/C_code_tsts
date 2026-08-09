import uuid

from django.conf import settings
from django.db import models


class Customer(models.Model):

    class VerificationStatus(models.TextChoices):
        PENDING = "PENDING", "Pending"
        VERIFIED = "VERIFIED", "Verified"
        REJECTED = "REJECTED", "Rejected"

    class Gender(models.TextChoices):
        MALE = "MALE", "Male"
        FEMALE = "FEMALE", "Female"
        OTHER = "OTHER", "Prefer not to say"

    class Tier(models.TextChoices):
        TIER_1 = "TIER_1", "Tier 1"
        TIER_2 = "TIER_2", "Tier 2"
        TIER_3 = "TIER_3", "Tier 3"

    id = models.UUIDField(
        primary_key=True,
        default=uuid.uuid4,
        editable=False,
    )

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="customer_profile",
    )

    first_name = models.CharField(
        max_length=100,
    )

    middle_name = models.CharField(
        max_length=100,
        blank=True,
    )

    last_name = models.CharField(
        max_length=100,
    )

    date_of_birth = models.DateField()

    bvn = models.CharField(
        max_length=11,
        unique=True,
        db_index=True,
    )

    nin = models.CharField(
        max_length=11,
        unique=True,
        blank=True,
        null=True,
        db_index=True,
    )

    phone_number = models.CharField(
        max_length=15,
        db_index=True,
    )

    address = models.TextField()

    gender = models.CharField(
        max_length=10,
        choices=Gender.choices,
        blank=True,
    )

    occupation = models.CharField(
        max_length=100,
        blank=True,
    )

    profile_picture_url = models.URLField(
        blank=True,
    )

    next_of_kin_name = models.CharField(
        max_length=150,
        blank=True,
    )

    next_of_kin_phone = models.CharField(
        max_length=15,
        blank=True,
    )

    next_of_kin_relationship = models.CharField(
        max_length=50,
        blank=True,
    )

    tier = models.CharField(
        max_length=10,
        choices=Tier.choices,
        default=Tier.TIER_1,
        db_index=True,
    )

    # Argon2 hash of the customer's 4-6 digit transaction PIN, used to
    # authorize money-movement actions (transfers, loan repayments)
    # separately from their login password. Never store or compare
    # the raw PIN.
    transaction_pin_hash = models.CharField(
        max_length=255,
        blank=True,
    )

    verification_status = models.CharField(
        max_length=20,
        choices=VerificationStatus.choices,
        default=VerificationStatus.PENDING,
        db_index=True,
    )

    is_bvn_verified = models.BooleanField(
        default=False,
    )

    is_nin_verified = models.BooleanField(
        default=False,
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    updated_at = models.DateTimeField(
        auto_now=True,
    )

    class Meta:
        db_table = "customers"

        ordering = [
            "-created_at",
        ]

        indexes = [
            models.Index(fields=["verification_status"]),
            models.Index(fields=["phone_number"]),
            models.Index(fields=["created_at"]),
        ]

    @property
    def full_name(self) -> str:
        return " ".join(
            filter(
                None,
                [
                    self.first_name,
                    self.middle_name,
                    self.last_name,
                ],
            )
        )

    @property
    def has_transaction_pin(self) -> bool:
        return bool(self.transaction_pin_hash)

    def set_transaction_pin(self, raw_pin: str) -> None:
        from django.contrib.auth.hashers import make_password
        self.transaction_pin_hash = make_password(raw_pin)

    def check_transaction_pin(self, raw_pin: str) -> bool:
        from django.contrib.auth.hashers import check_password
        if not self.transaction_pin_hash:
            return False
        return check_password(raw_pin, self.transaction_pin_hash)

    def __str__(self):
        return f"{self.full_name} ({self.user.email})"    
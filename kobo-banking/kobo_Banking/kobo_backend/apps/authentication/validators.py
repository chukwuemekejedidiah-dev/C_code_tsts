import re

from django.contrib.auth import get_user_model
from rest_framework.exceptions import ValidationError

from apps.customers.models import Customer

User = get_user_model()


def validate_username(username: str) -> str:
    """
    Validate username uniqueness and format.
    """
    username = username.strip()

    if len(username) < 3:
        raise ValidationError(
            {"username": "Username must be at least 3 characters long."}
        )

    if len(username) > 150:
        raise ValidationError(
            {"username": "Username cannot exceed 150 characters."}
        )

    if not re.fullmatch(r"^[A-Za-z0-9_.]+$", username):
        raise ValidationError(
            {
                "username": (
                    "Username may only contain letters, numbers, "
                    "underscores, and periods."
                )
            }
        )

    if User.objects.filter(username__iexact=username).exists():
        raise ValidationError(
            {"username": "Username already exists."}
        )

    return username


def validate_email(email: str) -> str:
    """
    Validate email uniqueness.
    """
    email = email.strip().lower()

    if User.objects.filter(email__iexact=email).exists():
        raise ValidationError(
            {"email": "Email already exists."}
        )

    return email


def validate_phone_number(phone_number: str) -> str:
    """
    Validate Nigerian phone number.

    Accepts:
        08012345678
        +2348012345678
        2348012345678

    Stores:
        +2348012345678
    """
    phone_number = phone_number.strip()

    pattern = r"^(?:\+234|234|0)[789][01]\d{8}$"

    if not re.fullmatch(pattern, phone_number):
        raise ValidationError(
            {
                "phone_number": (
                    "Enter a valid Nigerian phone number."
                )
            }
        )

    # Normalize phone number to +234 format
    if phone_number.startswith("0"):
        phone_number = "+234" + phone_number[1:]
    elif phone_number.startswith("234"):
        phone_number = "+" + phone_number

    if User.objects.filter(phone_number=phone_number).exists():
        raise ValidationError(
            {"phone_number": "Phone number already exists."}
        )

    return phone_number


def validate_bvn(bvn: str) -> str:
    """
    Validate BVN.
    """
    bvn = str(bvn).strip()

    if not bvn.isdigit():
        raise ValidationError(
            {"bvn": "BVN must contain only digits."}
        )

    if len(bvn) != 11:
        raise ValidationError(
            {"bvn": "BVN must be exactly 11 digits."}
        )

    if Customer.objects.filter(bvn=bvn).exists():
        raise ValidationError(
            {"bvn": "BVN already exists."}
        )

    return bvn


def validate_nin(nin: str) -> str:
    """
    Validate NIN.
    """
    nin = str(nin).strip()

    if not nin.isdigit():
        raise ValidationError(
            {"nin": "NIN must contain only digits."}
        )

    if len(nin) != 11:
        raise ValidationError(
            {"nin": "NIN must be exactly 11 digits."}
        )

    if Customer.objects.filter(nin=nin).exists():
        raise ValidationError(
            {"nin": "NIN already exists."}
        )

    return nin
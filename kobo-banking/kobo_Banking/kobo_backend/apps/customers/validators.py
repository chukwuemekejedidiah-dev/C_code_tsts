import re

from rest_framework.exceptions import ValidationError


def validate_phone_number(phone_number):

    pattern = r"^(?:\+234|234|0)[789][01]\d{8}$"

    if not re.fullmatch(pattern, phone_number):

        raise ValidationError(
            {
                "phone_number":
                "Enter a valid Nigerian phone number."
            }
        )

    return phone_number
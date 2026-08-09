from rest_framework.exceptions import ValidationError

from .models import Beneficiary


def validate_duplicate_beneficiary(
    customer,
    account_number,
    bank_code,
):
    """
    Prevent a customer from saving the same beneficiary twice.
    """

    if Beneficiary.objects.filter(
        customer=customer,
        account_number=account_number,
        bank_code=bank_code,
    ).exists():

        raise ValidationError(
            "Beneficiary already exists."
        )
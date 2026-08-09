import random

from .models import BusinessAccount


def generate_business_account_number():
    """
    Generate a unique 10-digit business account number, using the
    same scheme as apps.accounts.utils.generate_account_number.
    """

    while True:
        account_number = "".join(random.choices("0123456789", k=10))

        if not BusinessAccount.objects.filter(account_number=account_number).exists():
            return account_number


def generate_business_account_name(business):
    """
    Business accounts are named after the business itself.
    """
    return business.name.upper()

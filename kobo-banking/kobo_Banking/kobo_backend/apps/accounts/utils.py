import random

from .models import Account


def generate_account_number():
    """
    Generate a unique 10-digit account number.
    """

    while True:

        account_number = "".join(
            random.choices("0123456789", k=10)
        )

        if not Account.objects.filter(
            account_number=account_number
        ).exists():

            return account_number


def generate_account_name(customer):
    """
    Generate the account name from the customer's name.
    """

    names = [
        customer.first_name,
    ]

    if customer.middle_name:
        names.append(customer.middle_name)

    names.append(customer.last_name)

    return " ".join(names).upper()
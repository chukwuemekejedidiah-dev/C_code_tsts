from django.db import transaction

from apps.audit.models import AuditLog
from apps.audit.services import AuditService
from apps.customers.models import Customer

from .exceptions import AccountNotFoundException, DuplicatePrimaryAccountException, AccountException
from .models import Account
from .utils import (
    generate_account_name,
    generate_account_number,
)
from .validators import validate_account_status


class AccountService:

    @staticmethod
    @transaction.atomic
    def create_default_account(customer: Customer) -> Account:
        """
        Create the default savings account for a newly
        registered customer.
        """

        # Prevent multiple primary accounts
        if Account.objects.filter(
            customer=customer,
            is_primary=True,
        ).exists():
            raise DuplicatePrimaryAccountException()

        account = Account.objects.create(
            customer=customer,
            account_number=generate_account_number(),
            account_name=generate_account_name(customer),
            account_type=Account.AccountType.SAVINGS,
            currency=Account.Currency.NGN,
            is_primary=True,
        )

        return account

    @staticmethod
    @transaction.atomic
    def get_account(account_number: str) -> Account:
        """
        Retrieve an account using its account number.
        Locks the row to prevent concurrent updates.
        """

        try:
            account = (
                Account.objects
                .select_for_update()
                .select_related(
                    "customer",
                    "customer__user",
                )
                .get(
                    account_number=account_number,
                )
            )

        except Account.DoesNotExist:
            raise AccountNotFoundException()

        validate_account_status(account)

        return account

    @staticmethod
    def get_customer_accounts(customer: Customer):
        """
        Return all accounts belonging to a customer.
        """

        return (
            Account.objects
            .select_related(
                "customer",
                "customer__user",
            )
            .filter(
                customer=customer,
            )
            .order_by(
                "-is_primary",
                "account_number",
            )
        )

    @staticmethod
    @transaction.atomic
    def get_primary_account(customer: Customer) -> Account:
        """
        Return the customer's primary account.
        """

        account = (
            Account.objects
            .select_for_update()
            .filter(
                customer=customer,
                is_primary=True,
            )
            .first()
        )

        if account is None:
            raise AccountNotFoundException()

        validate_account_status(account)

        return account

    @staticmethod
    @transaction.atomic
    def freeze_account(account: Account, request=None) -> Account:
        """
        Freeze an account.
        """

        if account.status == Account.AccountStatus.FROZEN:
            return account

        account.status = Account.AccountStatus.FROZEN

        account.save(
            update_fields=[
                "status",
                "updated_at",
            ]
        )

        AuditService.log(
            action=AuditLog.Action.ACCOUNT_FROZEN,
            user=account.customer.user,
            description=f"Account {account.account_number} frozen.",
            request=request,
        )

        return account

    @staticmethod
    @transaction.atomic
    def activate_account(account: Account, request=None) -> Account:
        """
        Activate a frozen or dormant account.
        """

        if account.status == Account.AccountStatus.ACTIVE:
            return account

        account.status = Account.AccountStatus.ACTIVE

        account.save(
            update_fields=[
                "status",
                "updated_at",
            ]
        )

        AuditService.log(
            action=AuditLog.Action.ACCOUNT_ACTIVATED,
            user=account.customer.user,
            description=f"Account {account.account_number} activated.",
            request=request,
        )

        return account

    @staticmethod
    @transaction.atomic
    def close_account(account: Account, request=None) -> Account:
        """
        Permanently close an account.
        """

        if account.status == Account.AccountStatus.CLOSED:
            return account

        if account.available_balance > 0:
            raise AccountException(
                "Account must have a zero balance before it can be closed."
            )

        account.status = Account.AccountStatus.CLOSED

        account.save(
            update_fields=[
                "status",
                "updated_at",
            ]
        )

        AuditService.log(
            action=AuditLog.Action.ACCOUNT_CLOSED,
            user=account.customer.user,
            description=f"Account {account.account_number} closed.",
            request=request,
        )

        return account
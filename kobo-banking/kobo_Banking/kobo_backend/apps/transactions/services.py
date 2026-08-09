from decimal import Decimal

from django.db import transaction
from django.utils import timezone

from apps.accounts.models import Account
from apps.accounts.validators import validate_account_status
from apps.audit.models import AuditLog
from apps.audit.services import AuditService
from apps.notifications.models import Notification
from apps.notifications.services import NotificationService

from .models import Transaction
from .utils import generate_transaction_reference
from .exceptions import (
    InvalidAmountException,
    InsufficientBalanceException,
    DebitsBlockedException,
    CreditsBlockedException,
    SameAccountTransferException,
)


class LedgerService:

    @staticmethod
    def _validate_amount(amount: Decimal):
        if amount <= Decimal("0.00"):
            raise InvalidAmountException()

    @staticmethod
    @transaction.atomic
    def deposit(
        account: Account,
        amount: Decimal,
        description="Cash Deposit",
        request=None,
    ) -> Transaction:

        LedgerService._validate_amount(amount)

        account = (
            Account.objects
            .select_for_update()
            .get(pk=account.pk)
        )

        validate_account_status(account)

        if account.is_credit_blocked:
            raise CreditsBlockedException()

        balance_before = account.available_balance

        account.available_balance += amount
        account.ledger_balance += amount
        account.last_transaction_at = timezone.now()

        account.save(
            update_fields=[
                "available_balance",
                "ledger_balance",
                "last_transaction_at",
                "updated_at",
            ]
        )

        transaction_record = Transaction.objects.create(
            reference=generate_transaction_reference(),
            destination_account=account,
            transaction_type=Transaction.TransactionType.DEPOSIT,
            amount=amount,
            description=description,
            narration=description,
            balance_before=balance_before,
            balance_after=account.available_balance,
            status=Transaction.Status.SUCCESS,
        )

        AuditService.log(
            action=AuditLog.Action.DEPOSIT,
            user=account.customer.user,
            description=f"Deposit of {amount} to {account.account_number}",
            metadata={
                "reference": transaction_record.reference,
                "amount": str(amount),
            },
            request=request,
        )

        NotificationService.send(
            user=account.customer.user,
            title="Deposit Received",
            message=f"NGN {amount} was credited to account {account.account_number}.",
            notification_type=Notification.NotificationType.TRANSACTION,
        )

        return transaction_record

    @staticmethod
    @transaction.atomic
    def withdraw(
        account: Account,
        amount: Decimal,
        description="Cash Withdrawal",
        request=None,
    ) -> Transaction:

        LedgerService._validate_amount(amount)

        account = (
            Account.objects
            .select_for_update()
            .get(pk=account.pk)
        )

        validate_account_status(account)

        if account.is_debit_blocked:
            raise DebitsBlockedException()

        if account.available_balance < amount:
            raise InsufficientBalanceException()

        balance_before = account.available_balance

        account.available_balance -= amount
        account.ledger_balance -= amount
        account.last_transaction_at = timezone.now()

        account.save(
            update_fields=[
                "available_balance",
                "ledger_balance",
                "last_transaction_at",
                "updated_at",
            ]
        )

        transaction_record = Transaction.objects.create(
            reference=generate_transaction_reference(),
            source_account=account,
            transaction_type=Transaction.TransactionType.WITHDRAWAL,
            amount=amount,
            description=description,
            narration=description,
            balance_before=balance_before,
            balance_after=account.available_balance,
            status=Transaction.Status.SUCCESS,
        )

        AuditService.log(
            action=AuditLog.Action.WITHDRAWAL,
            user=account.customer.user,
            description=f"Withdrawal of {amount} from {account.account_number}",
            metadata={
                "reference": transaction_record.reference,
                "amount": str(amount),
            },
            request=request,
        )

        NotificationService.send(
            user=account.customer.user,
            title="Withdrawal Successful",
            message=f"NGN {amount} was debited from account {account.account_number}.",
            notification_type=Notification.NotificationType.TRANSACTION,
        )

        return transaction_record

    @staticmethod
    @transaction.atomic
    def transfer(
        source_account: Account,
        destination_account: Account,
        amount: Decimal,
        description="Bank Transfer",
        request=None,
    ) -> Transaction:

        LedgerService._validate_amount(amount)

        if source_account.pk == destination_account.pk:
            raise SameAccountTransferException()

        pks = sorted([source_account.pk, destination_account.pk])

        locked_accounts = (
            Account.objects
            .select_for_update()
            .filter(pk__in=pks)
        )

        account_map = {account.pk: account for account in locked_accounts}

        source = account_map[source_account.pk]
        destination = account_map[destination_account.pk]

        validate_account_status(source)
        validate_account_status(destination)

        if source.is_debit_blocked:
            raise DebitsBlockedException("Debits are blocked on the source account.")

        if destination.is_credit_blocked:
            raise CreditsBlockedException("Credits are blocked on the destination account.")

        if source.available_balance < amount:
            raise InsufficientBalanceException()

        balance_before = source.available_balance

        source.available_balance -= amount
        source.ledger_balance -= amount
        source.last_transaction_at = timezone.now()

        destination.available_balance += amount
        destination.ledger_balance += amount
        destination.last_transaction_at = timezone.now()

        source.save(
            update_fields=[
                "available_balance",
                "ledger_balance",
                "last_transaction_at",
                "updated_at",
            ]
        )

        destination.save(
            update_fields=[
                "available_balance",
                "ledger_balance",
                "last_transaction_at",
                "updated_at",
            ]
        )

        transaction_record = Transaction.objects.create(
            reference=generate_transaction_reference(),
            source_account=source,
            destination_account=destination,
            transaction_type=Transaction.TransactionType.TRANSFER,
            amount=amount,
            description=description,
            narration=description,
            balance_before=balance_before,
            balance_after=source.available_balance,
            status=Transaction.Status.SUCCESS,
        )

        AuditService.log(
            action=AuditLog.Action.TRANSFER,
            user=source.customer.user,
            description=f"Transfer of {amount} from {source.account_number} to {destination.account_number}",
            metadata={
                "reference": transaction_record.reference,
                "amount": str(amount),
            },
            request=request,
        )

        NotificationService.send(
            user=source.customer.user,
            title="Transfer Sent",
            message=f"NGN {amount} was sent to account {destination.account_number}.",
            notification_type=Notification.NotificationType.TRANSACTION,
        )

        NotificationService.send(
            user=destination.customer.user,
            title="Money Received",
            message=f"NGN {amount} was received from account {source.account_number}.",
            notification_type=Notification.NotificationType.TRANSACTION,
        )

        return transaction_record
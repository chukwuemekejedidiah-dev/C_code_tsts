from .exceptions import (
    AccountClosedException,
    AccountFrozenException,
    DormantAccountException,
)


def validate_account_status(account):

    if account.status == account.AccountStatus.FROZEN:
        raise AccountFrozenException()

    if account.status == account.AccountStatus.DORMANT:
        raise DormantAccountException()

    if account.status == account.AccountStatus.CLOSED:
        raise AccountClosedException()

    return True
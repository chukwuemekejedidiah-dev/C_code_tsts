from rest_framework import status
from rest_framework.exceptions import APIException


class TransactionException(APIException):

    status_code = status.HTTP_400_BAD_REQUEST

    default_detail = "Transaction could not be completed."

    default_code = "transaction_error"


class InvalidAmountException(APIException):

    status_code = status.HTTP_400_BAD_REQUEST

    default_detail = "Amount must be greater than zero."

    default_code = "invalid_amount"


class InsufficientBalanceException(APIException):

    status_code = status.HTTP_400_BAD_REQUEST

    default_detail = "Insufficient balance."

    default_code = "insufficient_balance"


class DebitsBlockedException(APIException):

    status_code = status.HTTP_403_FORBIDDEN

    default_detail = "Debits are blocked on this account."

    default_code = "debits_blocked"


class CreditsBlockedException(APIException):

    status_code = status.HTTP_403_FORBIDDEN

    default_detail = "Credits are blocked on this account."

    default_code = "credits_blocked"


class SameAccountTransferException(APIException):

    status_code = status.HTTP_400_BAD_REQUEST

    default_detail = "Cannot transfer to the same account."

    default_code = "same_account_transfer"

from rest_framework import status
from rest_framework.exceptions import APIException


class AccountException(APIException):

    status_code = status.HTTP_400_BAD_REQUEST

    default_detail = "Account error."

    default_code = "account_error"


class AccountNotFoundException(APIException):

    status_code = status.HTTP_404_NOT_FOUND

    default_detail = "Account not found."

    default_code = "account_not_found"


class AccountFrozenException(APIException):

    status_code = status.HTTP_403_FORBIDDEN

    default_detail = "Account is frozen."

    default_code = "account_frozen"


class AccountClosedException(APIException):

    status_code = status.HTTP_403_FORBIDDEN

    default_detail = "Account has been closed."

    default_code = "account_closed"


class DormantAccountException(APIException):

    status_code = status.HTTP_403_FORBIDDEN

    default_detail = "Account is dormant."

    default_code = "account_dormant"


class DuplicatePrimaryAccountException(APIException):

    status_code = status.HTTP_409_CONFLICT

    default_detail = "This customer already has a primary account."

    default_code = "duplicate_primary_account"
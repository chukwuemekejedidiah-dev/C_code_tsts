from rest_framework.exceptions import APIException
from rest_framework import status


class AuthenticationException(APIException):
    status_code = status.HTTP_401_UNAUTHORIZED
    default_detail = "Authentication failed."
    default_code = "authentication_failed"


class InvalidCredentialsException(APIException):
    status_code = status.HTTP_401_UNAUTHORIZED
    default_detail = "Invalid username or password."
    default_code = "invalid_credentials"


class InactiveAccountException(APIException):
    status_code = status.HTTP_403_FORBIDDEN
    default_detail = "Your account has been deactivated."
    default_code = "inactive_account"


class InvalidResetTokenException(APIException):
    status_code = status.HTTP_400_BAD_REQUEST
    default_detail = "This password reset link is invalid or has expired."
    default_code = "invalid_reset_token"


class TransactionPINException(APIException):
    status_code = status.HTTP_400_BAD_REQUEST
    default_detail = "There was a problem with your transaction PIN."
    default_code = "transaction_pin_error"
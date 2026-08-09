from rest_framework import status
from rest_framework.exceptions import APIException


class ConsentNotFoundException(APIException):
    status_code = status.HTTP_404_NOT_FOUND
    default_detail = "Consent not found."
    default_code = "consent_not_found"


class ConsentExpiredException(APIException):
    status_code = status.HTTP_403_FORBIDDEN
    default_detail = "This consent has expired."
    default_code = "consent_expired"


class InvalidScopeException(APIException):
    status_code = status.HTTP_400_BAD_REQUEST
    default_detail = "Invalid consent scope requested."
    default_code = "invalid_scope"


class DuplicateActiveConsentException(APIException):
    status_code = status.HTTP_409_CONFLICT
    default_detail = "An active consent already exists for this fintech. Revoke it before granting a new one."
    default_code = "duplicate_active_consent"

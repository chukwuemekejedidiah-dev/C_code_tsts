from rest_framework import status
from rest_framework.exceptions import APIException


class BeneficiaryNotFoundException(APIException):
    status_code = status.HTTP_404_NOT_FOUND
    default_detail = "Beneficiary not found."
    default_code = "beneficiary_not_found"


class DuplicateBeneficiaryException(APIException):
    status_code = status.HTTP_400_BAD_REQUEST
    default_detail = "Beneficiary already exists."
    default_code = "duplicate_beneficiary"


class UnauthorizedBeneficiaryAccessException(APIException):
    status_code = status.HTTP_403_FORBIDDEN
    default_detail = "You do not have permission to access this beneficiary."
    default_code = "unauthorized_beneficiary"
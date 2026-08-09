from rest_framework import status
from rest_framework.exceptions import APIException


class BusinessNotFoundException(APIException):
    status_code = status.HTTP_404_NOT_FOUND
    default_detail = "Business not found."
    default_code = "business_not_found"


class DuplicateBusinessRegistrationException(APIException):
    status_code = status.HTTP_409_CONFLICT
    default_detail = "A business with this CAC registration number already exists."
    default_code = "duplicate_business"


class EmployeeNotFoundException(APIException):
    status_code = status.HTTP_404_NOT_FOUND
    default_detail = "Employee not found."
    default_code = "employee_not_found"


class InvalidPayrollStateException(APIException):
    status_code = status.HTTP_400_BAD_REQUEST
    default_detail = "This payroll run cannot be processed in its current state."
    default_code = "invalid_payroll_state"


class EmptyPayrollRunException(APIException):
    status_code = status.HTTP_400_BAD_REQUEST
    default_detail = "This business has no active employees to run payroll for."
    default_code = "empty_payroll_run"

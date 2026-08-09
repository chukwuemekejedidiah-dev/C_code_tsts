from rest_framework import status
from rest_framework.exceptions import APIException


class LoanNotFoundException(APIException):
    status_code = status.HTTP_404_NOT_FOUND
    default_detail = "Loan not found."
    default_code = "loan_not_found"


class LoanProductNotFoundException(APIException):
    status_code = status.HTTP_404_NOT_FOUND
    default_detail = "Loan product not found or currently unavailable."
    default_code = "loan_product_not_found"


class ActiveLoanExistsException(APIException):
    status_code = status.HTTP_400_BAD_REQUEST
    default_detail = "You already have a loan in progress. Complete or cancel it before applying again."
    default_code = "active_loan_exists"


class LoanNotEligibleException(APIException):
    status_code = status.HTTP_400_BAD_REQUEST
    default_detail = "You do not currently meet the eligibility requirements for this loan."
    default_code = "loan_not_eligible"


class InvalidLoanAmountException(APIException):
    status_code = status.HTTP_400_BAD_REQUEST
    default_detail = "The requested amount is outside the allowed range for this loan product."
    default_code = "invalid_loan_amount"


class InvalidLoanTenorException(APIException):
    status_code = status.HTTP_400_BAD_REQUEST
    default_detail = "The requested tenor is outside the allowed range for this loan product."
    default_code = "invalid_loan_tenor"


class InvalidLoanStatusTransitionException(APIException):
    status_code = status.HTTP_400_BAD_REQUEST
    default_detail = "This action cannot be performed on a loan in its current status."
    default_code = "invalid_loan_status_transition"


class LoanAlreadyReviewedException(APIException):
    status_code = status.HTTP_400_BAD_REQUEST
    default_detail = "This loan application has already been reviewed."
    default_code = "loan_already_reviewed"


class LoanRepaymentExceedsBalanceException(APIException):
    status_code = status.HTTP_400_BAD_REQUEST
    default_detail = "The repayment amount exceeds the outstanding loan balance."
    default_code = "loan_repayment_exceeds_balance"


class UnauthorizedLoanAccessException(APIException):
    status_code = status.HTTP_403_FORBIDDEN
    default_detail = "You do not have permission to access this loan."
    default_code = "unauthorized_loan_access"

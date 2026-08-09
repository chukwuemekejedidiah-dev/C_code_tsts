from rest_framework.exceptions import APIException
from rest_framework import status


class CustomerNotFoundException(APIException):

    status_code = status.HTTP_404_NOT_FOUND

    default_detail = "Customer not found."

    default_code = "customer_not_found"
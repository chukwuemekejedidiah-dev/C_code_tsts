from rest_framework.permissions import BasePermission

from apps.authentication.permissions import IsAdmin, IsCustomer  # noqa: F401


class IsLoanOwner(BasePermission):

    message = "You do not have permission to access this loan."

    def has_object_permission(self, request, view, obj):
        return obj.customer.user == request.user

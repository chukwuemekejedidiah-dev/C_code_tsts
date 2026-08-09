from rest_framework.permissions import BasePermission


class IsCustomer(BasePermission):

    message = "Only customers can access this resource."

    def has_permission(self, request, view):

        return (
            request.user.is_authenticated
            and request.user.role == request.user.Role.CUSTOMER
        )


class IsFintech(BasePermission):

    message = "Only fintech users can access this resource."

    def has_permission(self, request, view):

        return (
            request.user.is_authenticated
            and request.user.role == request.user.Role.FINTECH
        )


class IsAdmin(BasePermission):

    message = "Only administrators can access this resource."

    def has_permission(self, request, view):

        return (
            request.user.is_authenticated
            and request.user.role == request.user.Role.ADMIN
        )
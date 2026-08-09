from rest_framework.permissions import BasePermission


class IsAccountOwner(BasePermission):

    message = "You do not have permission to access this account."

    def has_object_permission(
        self,
        request,
        view,
        obj,
    ):

        return (
            obj.customer.user == request.user
        )
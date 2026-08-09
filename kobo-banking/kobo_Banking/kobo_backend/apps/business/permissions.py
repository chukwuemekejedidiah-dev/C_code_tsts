from rest_framework.permissions import BasePermission


class IsBusinessOwner(BasePermission):
    """
    Object-level check: the business (or an object belonging to a
    business) must be owned by the requesting customer.
    Mirrors apps.accounts.permissions.IsAccountOwner.
    """

    message = "You do not have permission to access this business."

    def has_object_permission(self, request, view, obj):
        business = obj if hasattr(obj, "owner") else getattr(obj, "business", None)

        if business is None:
            return False

        customer_profile = getattr(request.user, "customer_profile", None)
        return customer_profile is not None and business.owner_id == customer_profile.id

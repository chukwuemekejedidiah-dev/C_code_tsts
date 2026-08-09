from rest_framework import generics
from rest_framework.permissions import IsAuthenticated

from .permissions import IsAccountOwner
from .serializers import AccountSerializer
from .services import AccountService

class AccountListView(
    generics.ListAPIView
):

    serializer_class = AccountSerializer

    permission_classes = (
        IsAuthenticated,
    )

    def get_queryset(self):

        return AccountService.get_customer_accounts(
            self.request.user.customer_profile
        )


class AccountDetailView(
    generics.RetrieveAPIView
):

    serializer_class = AccountSerializer

    permission_classes = (
        IsAuthenticated,
        IsAccountOwner,
    )

    lookup_field = "account_number"

    def get_object(self):

        account = AccountService.get_account(
            self.kwargs["account_number"]
        )

        self.check_object_permissions(
            self.request,
            account,
        )

        return account
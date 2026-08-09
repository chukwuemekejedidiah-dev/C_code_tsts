from django.shortcuts import get_object_or_404
from django.db import models

from rest_framework import status, filters
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.generics import ListAPIView

from apps.accounts.models import Account
from apps.transactions.models import Transaction  # assuming Transaction model is here

from .serializers import (
    DepositSerializer,
    WithdrawalSerializer,
    TransferSerializer,
    TransactionSerializer,
)
from .services import LedgerService


def _get_own_account(request, account_number):
    """
    Looks up an account by number and enforces that it belongs to
    the requesting customer. Raises 404 for unknown accounts (so we
    don't leak which account numbers exist) and 403 if the account
    exists but belongs to someone else.
    """
    account = get_object_or_404(Account, account_number=account_number)

    customer_profile = getattr(request.user, "customer_profile", None)

    if customer_profile is None or account.customer_id != customer_profile.id:
        raise PermissionDenied("You do not have permission to access this account.")

    return account


class DepositView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = DepositSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        account = _get_own_account(
            request,
            serializer.validated_data["account_number"],
        )

        transaction = LedgerService.deposit(
            account=account,
            amount=serializer.validated_data["amount"],
            description=serializer.validated_data["description"],
            request=request,
        )

        return Response(
            {
                "reference": transaction.reference,
                "status": transaction.status,
            },
            status=status.HTTP_201_CREATED,
        )


class WithdrawalView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = WithdrawalSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        account = _get_own_account(
            request,
            serializer.validated_data["account_number"],
        )

        transaction = LedgerService.withdraw(
            account=account,
            amount=serializer.validated_data["amount"],
            description=serializer.validated_data["description"],
            request=request,
        )

        return Response(
            {
                "reference": transaction.reference,
                "status": transaction.status,
            },
            status=status.HTTP_201_CREATED,
        )


class TransferView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = TransferSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)

        # Only the source account (the one being debited) must belong
        # to the requesting customer — the destination can be any
        # valid account, since that's the point of a transfer.
        source_account = _get_own_account(
            request,
            serializer.validated_data["source_account"],
        )

        destination_account = get_object_or_404(
            Account,
            account_number=serializer.validated_data["destination_account"],
        )

        transaction = LedgerService.transfer(
            source_account=source_account,
            destination_account=destination_account,
            amount=serializer.validated_data["amount"],
            description=serializer.validated_data["description"],
            request=request,
        )

        return Response(
            {
                "reference": transaction.reference,
                "status": transaction.status,
            },
            status=status.HTTP_201_CREATED,
        )


class TransactionHistoryView(ListAPIView):
    """
    GET /api/v1/transactions/history/<account_number>/

    Supports:
      ?type=DEPOSIT|WITHDRAWAL|TRANSFER
      ?status=SUCCESS|FAILED|PENDING
      ?start_date=YYYY-MM-DD&end_date=YYYY-MM-DD
      ?ordering=created_at|-created_at|amount|-amount  (default -created_at)
    """

    serializer_class = TransactionSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [filters.OrderingFilter]
    ordering_fields = ["created_at", "amount"]
    ordering = ["-created_at"]

    def get_queryset(self):
        account = get_object_or_404(
            Account,
            account_number=self.kwargs["account_number"],
            customer=self.request.user.customer_profile,
        )

        queryset = Transaction.objects.filter(
            models.Q(source_account=account)
            | models.Q(destination_account=account)
        )

        params = self.request.query_params

        transaction_type = params.get("type")
        if transaction_type:
            queryset = queryset.filter(transaction_type=transaction_type.upper())

        txn_status = params.get("status")
        if txn_status:
            queryset = queryset.filter(status=txn_status.upper())

        start_date = params.get("start_date")
        if start_date:
            queryset = queryset.filter(created_at__date__gte=start_date)

        end_date = params.get("end_date")
        if end_date:
            queryset = queryset.filter(created_at__date__lte=end_date)

        return queryset

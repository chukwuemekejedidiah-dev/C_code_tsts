from django.urls import path

from .views import (
    DepositView,
    WithdrawalView,
    TransferView,
    TransactionHistoryView,
)

urlpatterns = [

    path(
        "deposit/",
        DepositView.as_view(),
        name="deposit",
    ),

    path(
        "withdraw/",
        WithdrawalView.as_view(),
        name="withdraw",
    ),

    path(
        "transfer/",
        TransferView.as_view(),
        name="transfer",
    ),

    path(
        "history/<str:account_number>/",
        TransactionHistoryView.as_view(),
        name="transaction-history",
    ),

]
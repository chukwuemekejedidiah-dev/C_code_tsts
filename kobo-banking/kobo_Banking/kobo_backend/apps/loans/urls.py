from django.urls import path

from .views import (
    AdminLoanApproveView,
    AdminLoanDetailView,
    AdminLoanDisburseView,
    AdminLoanListView,
    AdminLoanRejectView,
    CurrentLoanView,
    LoanApplicationView,
    LoanCalculatorView,
    LoanCancelView,
    LoanDetailView,
    LoanEligibilityView,
    LoanProductListView,
    LoanRepayView,
    LoanRepaymentHistoryView,
    LoanScheduleView,
)

urlpatterns = [
    path("products/", LoanProductListView.as_view(), name="loan-product-list"),
    path("calculate/", LoanCalculatorView.as_view(), name="loan-calculate"),
    path("eligibility/", LoanEligibilityView.as_view(), name="loan-eligibility"),

    path("", LoanApplicationView.as_view(), name="loan-list-apply"),
    path("current/", CurrentLoanView.as_view(), name="loan-current"),

    path("<uuid:loan_id>/", LoanDetailView.as_view(), name="loan-detail"),
    path("<uuid:loan_id>/cancel/", LoanCancelView.as_view(), name="loan-cancel"),
    path("<uuid:loan_id>/schedule/", LoanScheduleView.as_view(), name="loan-schedule"),
    path("<uuid:loan_id>/repayments/", LoanRepaymentHistoryView.as_view(), name="loan-repayments"),
    path("<uuid:loan_id>/repay/", LoanRepayView.as_view(), name="loan-repay"),

    # Admin / back office
    path("admin/", AdminLoanListView.as_view(), name="admin-loan-list"),
    path("admin/<uuid:loan_id>/", AdminLoanDetailView.as_view(), name="admin-loan-detail"),
    path("admin/<uuid:loan_id>/approve/", AdminLoanApproveView.as_view(), name="admin-loan-approve"),
    path("admin/<uuid:loan_id>/reject/", AdminLoanRejectView.as_view(), name="admin-loan-reject"),
    path("admin/<uuid:loan_id>/disburse/", AdminLoanDisburseView.as_view(), name="admin-loan-disburse"),
]

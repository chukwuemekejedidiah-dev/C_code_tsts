from django.urls import path

from .views import (
    BusinessListCreateView,
    BusinessDetailView,
    BusinessDashboardView,
    BusinessAccountListView,
    BusinessAccountDetailView,
    BusinessDepositView,
    BusinessWithdrawalView,
    BusinessTransferView,
    BusinessTransactionHistoryView,
    EmployeeListCreateView,
    EmployeeDetailView,
    PayrollRunListCreateView,
    PayrollRunDetailView,
    PayrollRunProcessView,
    TaxPensionRecordListCreateView,
    TaxPensionRecordRemitView,
    ContractListCreateView,
    ContractDetailView,
    BusinessBeneficiaryListCreateView,
    BusinessBeneficiaryDetailView,
)

app_name = "business"

urlpatterns = [
    path("", BusinessListCreateView.as_view(), name="business-list-create"),
    path("<uuid:business_id>/", BusinessDetailView.as_view(), name="business-detail"),
    path("<uuid:business_id>/dashboard/", BusinessDashboardView.as_view(), name="business-dashboard"),

    path("<uuid:business_id>/accounts/", BusinessAccountListView.as_view(), name="business-account-list"),
    path("<uuid:business_id>/accounts/<str:account_number>/", BusinessAccountDetailView.as_view(), name="business-account-detail"),
    path("<uuid:business_id>/accounts/<str:account_number>/history/", BusinessTransactionHistoryView.as_view(), name="business-transaction-history"),

    path("<uuid:business_id>/deposit/", BusinessDepositView.as_view(), name="business-deposit"),
    path("<uuid:business_id>/withdraw/", BusinessWithdrawalView.as_view(), name="business-withdraw"),
    path("<uuid:business_id>/transfer/", BusinessTransferView.as_view(), name="business-transfer"),

    path("<uuid:business_id>/employees/", EmployeeListCreateView.as_view(), name="employee-list-create"),
    path("<uuid:business_id>/employees/<uuid:employee_id>/", EmployeeDetailView.as_view(), name="employee-detail"),

    path("<uuid:business_id>/payroll/", PayrollRunListCreateView.as_view(), name="payroll-run-list-create"),
    path("<uuid:business_id>/payroll/<uuid:run_id>/", PayrollRunDetailView.as_view(), name="payroll-run-detail"),
    path("<uuid:business_id>/payroll/<uuid:run_id>/process/", PayrollRunProcessView.as_view(), name="payroll-run-process"),

    path("<uuid:business_id>/tax-pension/", TaxPensionRecordListCreateView.as_view(), name="tax-pension-list-create"),
    path("<uuid:business_id>/tax-pension/<uuid:record_id>/remit/", TaxPensionRecordRemitView.as_view(), name="tax-pension-remit"),

    path("<uuid:business_id>/contracts/", ContractListCreateView.as_view(), name="contract-list-create"),
    path("<uuid:business_id>/contracts/<uuid:contract_id>/", ContractDetailView.as_view(), name="contract-detail"),

    path("<uuid:business_id>/beneficiaries/", BusinessBeneficiaryListCreateView.as_view(), name="business-beneficiary-list-create"),
    path("<uuid:business_id>/beneficiaries/<uuid:beneficiary_id>/", BusinessBeneficiaryDetailView.as_view(), name="business-beneficiary-detail"),
]

from decimal import Decimal

from django.db import models as dj_models
from django.shortcuts import get_object_or_404

from rest_framework import generics, status, filters
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import (
    Business,
    BusinessAccount,
    BusinessTransaction,
    Employee,
    TaxPensionRecord,
    Contract,
    BusinessBeneficiary,
)
from .permissions import IsBusinessOwner
from .serializers import (
    BusinessSerializer,
    BusinessCreateSerializer,
    BusinessAccountSerializer,
    BusinessDepositSerializer,
    BusinessWithdrawalSerializer,
    BusinessTransferSerializer,
    BusinessTransactionSerializer,
    EmployeeSerializer,
    PayrollRunSerializer,
    TaxPensionRecordSerializer,
    ContractSerializer,
    BusinessBeneficiarySerializer,
    BusinessBeneficiaryCreateSerializer,
    BusinessBeneficiaryUpdateSerializer,
)
from .services import (
    BusinessService,
    BusinessAccountService,
    BusinessLedgerService,
    EmployeeService,
    PayrollService,
    TaxPensionService,
    ContractService,
    BusinessBeneficiaryService,
)


def _get_owned_business(request, business_id):
    """
    Looks up a business and enforces that it belongs to the
    requesting customer. Mirrors apps.transactions.views._get_own_account.
    """
    business = get_object_or_404(Business, id=business_id)

    customer_profile = getattr(request.user, "customer_profile", None)
    if customer_profile is None or business.owner_id != customer_profile.id:
        raise PermissionDenied("You do not have permission to access this business.")

    return business


# --------------------------------------------------
# Business registration & profile
# --------------------------------------------------

class BusinessListCreateView(generics.ListCreateAPIView):
    """
    GET  /api/v1/business/           -> list businesses I own
    POST /api/v1/business/           -> register a new business
    """

    permission_classes = (IsAuthenticated,)

    def get_serializer_class(self):
        return BusinessCreateSerializer if self.request.method == "POST" else BusinessSerializer

    def get_queryset(self):
        return BusinessService.get_businesses(self.request.user.customer_profile)

    def perform_create(self, serializer):
        business = BusinessService.register_business(
            customer=self.request.user.customer_profile,
            validated_data=serializer.validated_data,
        )
        serializer.instance = business


class BusinessDetailView(generics.RetrieveAPIView):
    """
    GET /api/v1/business/<business_id>/
    """

    serializer_class = BusinessSerializer
    permission_classes = (IsAuthenticated, IsBusinessOwner)
    lookup_url_kwarg = "business_id"

    def get_object(self):
        business = get_object_or_404(Business, id=self.kwargs["business_id"])
        self.check_object_permissions(self.request, business)
        return business


# --------------------------------------------------
# Business Accounts
# --------------------------------------------------

class BusinessAccountListView(generics.ListAPIView):
    """
    GET /api/v1/business/<business_id>/accounts/
    """

    serializer_class = BusinessAccountSerializer
    permission_classes = (IsAuthenticated,)

    def get_queryset(self):
        business = _get_owned_business(self.request, self.kwargs["business_id"])
        return BusinessAccountService.get_accounts(business)


class BusinessAccountDetailView(generics.RetrieveAPIView):
    """
    GET /api/v1/business/<business_id>/accounts/<account_number>/
    """

    serializer_class = BusinessAccountSerializer
    permission_classes = (IsAuthenticated,)

    def get_object(self):
        business = _get_owned_business(self.request, self.kwargs["business_id"])
        return get_object_or_404(BusinessAccount, business=business, account_number=self.kwargs["account_number"])


# --------------------------------------------------
# Business Transactions
# --------------------------------------------------

def _get_own_business_account(request, business, account_number):
    return get_object_or_404(BusinessAccount, business=business, account_number=account_number)


class BusinessDepositView(APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request, business_id):
        business = _get_owned_business(request, business_id)
        serializer = BusinessDepositSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        account = _get_own_business_account(request, business, serializer.validated_data["account_number"])

        txn = BusinessLedgerService.deposit(
            account=account,
            amount=serializer.validated_data["amount"],
            description=serializer.validated_data["description"],
            request=request,
        )
        return Response({"reference": txn.reference, "status": txn.status}, status=status.HTTP_201_CREATED)


class BusinessWithdrawalView(APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request, business_id):
        business = _get_owned_business(request, business_id)
        serializer = BusinessWithdrawalSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        account = _get_own_business_account(request, business, serializer.validated_data["account_number"])

        txn = BusinessLedgerService.withdraw(
            account=account,
            amount=serializer.validated_data["amount"],
            description=serializer.validated_data["description"],
            request=request,
        )
        return Response({"reference": txn.reference, "status": txn.status}, status=status.HTTP_201_CREATED)


class BusinessTransferView(APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request, business_id):
        business = _get_owned_business(request, business_id)
        serializer = BusinessTransferSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        source_account = _get_own_business_account(request, business, serializer.validated_data["source_account"])
        destination_account = get_object_or_404(
            BusinessAccount, account_number=serializer.validated_data["destination_account"]
        )

        txn = BusinessLedgerService.transfer(
            source_account=source_account,
            destination_account=destination_account,
            amount=serializer.validated_data["amount"],
            description=serializer.validated_data["description"],
            request=request,
        )
        return Response({"reference": txn.reference, "status": txn.status}, status=status.HTTP_201_CREATED)


class BusinessTransactionHistoryView(generics.ListAPIView):
    """
    GET /api/v1/business/<business_id>/accounts/<account_number>/history/
    Supports the same ?type=, ?status=, ?start_date=, ?end_date=,
    ?ordering= filters as the personal transaction history endpoint.
    """

    serializer_class = BusinessTransactionSerializer
    permission_classes = (IsAuthenticated,)
    filter_backends = [filters.OrderingFilter]
    ordering_fields = ["created_at", "amount"]
    ordering = ["-created_at"]

    def get_queryset(self):
        business = _get_owned_business(self.request, self.kwargs["business_id"])
        account = get_object_or_404(BusinessAccount, business=business, account_number=self.kwargs["account_number"])

        queryset = BusinessTransaction.objects.filter(
            dj_models.Q(source_account=account) | dj_models.Q(destination_account=account)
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


# --------------------------------------------------
# Employees
# --------------------------------------------------

class EmployeeListCreateView(generics.ListCreateAPIView):
    serializer_class = EmployeeSerializer
    permission_classes = (IsAuthenticated,)
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["first_name", "last_name", "email", "job_title"]
    ordering_fields = ["first_name", "date_joined", "monthly_salary"]

    def get_queryset(self):
        business = _get_owned_business(self.request, self.kwargs["business_id"])
        return EmployeeService.get_employees(business)

    def perform_create(self, serializer):
        business = _get_owned_business(self.request, self.kwargs["business_id"])
        employee = EmployeeService.create_employee(business, serializer.validated_data)
        serializer.instance = employee


class EmployeeDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = EmployeeSerializer
    permission_classes = (IsAuthenticated,)

    def get_object(self):
        business = _get_owned_business(self.request, self.kwargs["business_id"])
        return EmployeeService.get_employee(business, self.kwargs["employee_id"])

    def perform_update(self, serializer):
        business = _get_owned_business(self.request, self.kwargs["business_id"])
        employee = EmployeeService.update_employee(business, self.kwargs["employee_id"], serializer.validated_data)
        serializer.instance = employee

    def perform_destroy(self, instance):
        business = _get_owned_business(self.request, self.kwargs["business_id"])
        EmployeeService.delete_employee(business, instance.id)


# --------------------------------------------------
# Payroll
# --------------------------------------------------

class PayrollRunListCreateView(generics.ListCreateAPIView):
    serializer_class = PayrollRunSerializer
    permission_classes = (IsAuthenticated,)

    def get_queryset(self):
        business = _get_owned_business(self.request, self.kwargs["business_id"])
        return PayrollService.get_payroll_runs(business)

    def perform_create(self, serializer):
        business = _get_owned_business(self.request, self.kwargs["business_id"])
        run = PayrollService.create_payroll_run(business, serializer.validated_data)
        serializer.instance = run


class PayrollRunDetailView(generics.RetrieveAPIView):
    serializer_class = PayrollRunSerializer
    permission_classes = (IsAuthenticated,)

    def get_object(self):
        business = _get_owned_business(self.request, self.kwargs["business_id"])
        return PayrollService.get_payroll_run(business, self.kwargs["run_id"])


class PayrollRunProcessView(APIView):
    """
    POST /api/v1/business/<business_id>/payroll/<run_id>/process/
    """

    permission_classes = (IsAuthenticated,)

    def post(self, request, business_id, run_id):
        business = _get_owned_business(request, business_id)
        run = PayrollService.process_payroll_run(business, run_id, request=request)
        return Response(PayrollRunSerializer(run).data, status=status.HTTP_200_OK)


# --------------------------------------------------
# Tax & Pension
# --------------------------------------------------

class TaxPensionRecordListCreateView(generics.ListCreateAPIView):
    serializer_class = TaxPensionRecordSerializer
    permission_classes = (IsAuthenticated,)
    filter_backends = [filters.OrderingFilter]
    ordering_fields = ["period", "created_at"]

    def get_queryset(self):
        business = _get_owned_business(self.request, self.kwargs["business_id"])
        return TaxPensionService.get_records(business)

    def perform_create(self, serializer):
        business = _get_owned_business(self.request, self.kwargs["business_id"])
        record = TaxPensionService.create_record(business, serializer.validated_data)
        serializer.instance = record


class TaxPensionRecordRemitView(APIView):
    """
    POST /api/v1/business/<business_id>/tax-pension/<record_id>/remit/
    """

    permission_classes = (IsAuthenticated,)

    def post(self, request, business_id, record_id):
        business = _get_owned_business(request, business_id)
        record = TaxPensionService.mark_remitted(business, record_id)
        return Response(TaxPensionRecordSerializer(record).data, status=status.HTTP_200_OK)


# --------------------------------------------------
# Contracts
# --------------------------------------------------

class ContractListCreateView(generics.ListCreateAPIView):
    serializer_class = ContractSerializer
    permission_classes = (IsAuthenticated,)
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["title", "counterparty_name"]
    ordering_fields = ["start_date", "created_at", "value"]

    def get_queryset(self):
        business = _get_owned_business(self.request, self.kwargs["business_id"])
        return ContractService.get_contracts(business)

    def perform_create(self, serializer):
        business = _get_owned_business(self.request, self.kwargs["business_id"])
        contract = ContractService.create_contract(business, serializer.validated_data)
        serializer.instance = contract


class ContractDetailView(generics.RetrieveUpdateAPIView):
    serializer_class = ContractSerializer
    permission_classes = (IsAuthenticated,)

    def get_object(self):
        business = _get_owned_business(self.request, self.kwargs["business_id"])
        return ContractService.get_contract(business, self.kwargs["contract_id"])

    def perform_update(self, serializer):
        business = _get_owned_business(self.request, self.kwargs["business_id"])
        contract = ContractService.update_contract(business, self.kwargs["contract_id"], serializer.validated_data)
        serializer.instance = contract


# --------------------------------------------------
# Business Beneficiaries
# --------------------------------------------------

class BusinessBeneficiaryListCreateView(generics.ListCreateAPIView):
    permission_classes = (IsAuthenticated,)
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["nickname", "account_name", "bank_name"]
    ordering_fields = ["nickname", "created_at"]
    ordering = ["-created_at"]

    def get_serializer_class(self):
        return BusinessBeneficiaryCreateSerializer if self.request.method == "POST" else BusinessBeneficiarySerializer

    def get_queryset(self):
        business = _get_owned_business(self.request, self.kwargs["business_id"])
        return BusinessBeneficiaryService.get_beneficiaries(business)

    def perform_create(self, serializer):
        business = _get_owned_business(self.request, self.kwargs["business_id"])
        beneficiary = BusinessBeneficiaryService.create_beneficiary(
            business, serializer.validated_data, request=self.request
        )
        serializer.instance = beneficiary


class BusinessBeneficiaryDetailView(generics.RetrieveUpdateDestroyAPIView):
    permission_classes = (IsAuthenticated,)

    def get_serializer_class(self):
        return BusinessBeneficiaryUpdateSerializer if self.request.method in ("PUT", "PATCH") else BusinessBeneficiarySerializer

    def get_object(self):
        business = _get_owned_business(self.request, self.kwargs["business_id"])
        return get_object_or_404(BusinessBeneficiary, business=business, id=self.kwargs["beneficiary_id"])

    def perform_update(self, serializer):
        business = _get_owned_business(self.request, self.kwargs["business_id"])
        beneficiary = BusinessBeneficiaryService.update_beneficiary(
            business, self.kwargs["beneficiary_id"], serializer.validated_data, request=self.request
        )
        serializer.instance = beneficiary

    def perform_destroy(self, instance):
        business = _get_owned_business(self.request, self.kwargs["business_id"])
        BusinessBeneficiaryService.delete_beneficiary(business, instance, request=self.request)


# --------------------------------------------------
# Business Dashboard
# --------------------------------------------------

class BusinessDashboardView(APIView):
    """
    GET /api/v1/business/<business_id>/dashboard/
    Aggregate summary used by the frontend's business overview page.
    """

    permission_classes = (IsAuthenticated,)

    def get(self, request, business_id):
        business = _get_owned_business(request, business_id)

        accounts = BusinessAccountService.get_accounts(business)
        total_balance = sum((a.available_balance for a in accounts), Decimal("0.00"))

        employees = EmployeeService.get_employees(business)
        active_employees = employees.filter(employment_status=Employee.EmploymentStatus.ACTIVE)

        latest_payroll = PayrollService.get_payroll_runs(business).first()
        pending_tax_records = TaxPensionService.get_records(business).filter(status=TaxPensionRecord.Status.PENDING)
        active_contracts = ContractService.get_contracts(business).filter(status=Contract.Status.ACTIVE)

        return Response({
            "business": BusinessSerializer(business).data,
            "total_balance": str(total_balance),
            "account_count": accounts.count(),
            "employee_count": employees.count(),
            "active_employee_count": active_employees.count(),
            "latest_payroll": PayrollRunSerializer(latest_payroll).data if latest_payroll else None,
            "pending_tax_records_count": pending_tax_records.count(),
            "active_contracts_count": active_contracts.count(),
        }, status=status.HTTP_200_OK)

from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.pagination import StandardResultsPagination
from apps.common.throttles import TransactionPINRateThrottle

from .exceptions import LoanNotFoundException
from .models import Loan, LoanProduct
from .permissions import IsAdmin, IsCustomer, IsLoanOwner
from .serializers import (
    LoanApplicationCreateSerializer,
    LoanApprovalSerializer,
    LoanCalculatorRequestSerializer,
    LoanDetailSerializer,
    LoanEligibilitySerializer,
    LoanListSerializer,
    LoanProductSerializer,
    LoanQuoteSerializer,
    LoanRejectionSerializer,
    LoanRepaymentCreateSerializer,
    LoanRepaymentScheduleSerializer,
    LoanRepaymentSerializer,
)
from .services import LoanApprovalService, LoanService


class LoanProductListView(generics.ListAPIView):
    """Public-to-authenticated-users list of the loan products Kobo currently offers."""

    permission_classes = (IsAuthenticated,)
    serializer_class = LoanProductSerializer

    def get_queryset(self):
        return LoanService.get_active_products()


class LoanCalculatorView(APIView):
    """
    POST { loan_type, amount, tenor_months } -> a repayment quote.
    Does not require an application to exist and has no side effects.
    """

    permission_classes = (IsAuthenticated, IsCustomer)

    def post(self, request):
        request_serializer = LoanCalculatorRequestSerializer(data=request.data)
        request_serializer.is_valid(raise_exception=True)

        quote = LoanService.calculate(**request_serializer.validated_data)

        response_serializer = LoanQuoteSerializer(quote)
        return Response(response_serializer.data, status=status.HTTP_200_OK)


class LoanEligibilityView(APIView):
    """POST { loan_type, amount, tenor_months } -> whether the customer qualifies, and why/why not."""

    permission_classes = (IsAuthenticated, IsCustomer)

    def post(self, request):
        request_serializer = LoanCalculatorRequestSerializer(data=request.data)
        request_serializer.is_valid(raise_exception=True)

        customer = request.user.customer_profile
        result = LoanService.check_eligibility(customer, **request_serializer.validated_data)

        response_serializer = LoanEligibilitySerializer(result)
        return Response(response_serializer.data, status=status.HTTP_200_OK)


class LoanApplicationView(generics.ListCreateAPIView):
    """
    GET  -> paginated history of the customer's loans.
    POST -> submit a new loan application.
    """

    permission_classes = (IsAuthenticated, IsCustomer)
    pagination_class = StandardResultsPagination

    def get_queryset(self):
        return LoanService.get_loans(self.request.user.customer_profile)

    def get_serializer_class(self):
        if self.request.method == "POST":
            return LoanApplicationCreateSerializer
        return LoanListSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        customer = request.user.customer_profile
        account = customer.accounts.get(id=data["account_id"])

        loan = LoanService.apply(
            customer=customer,
            disbursement_account=account,
            loan_type=data["loan_type"],
            amount=data["amount"],
            tenor_months=data["tenor_months"],
            purpose=data["purpose"],
            request=request,
        )

        return Response(LoanDetailSerializer(loan).data, status=status.HTTP_201_CREATED)


class CurrentLoanView(APIView):
    """GET -> the customer's single in-progress loan, if any."""

    permission_classes = (IsAuthenticated, IsCustomer)

    def get(self, request):
        loan = LoanService.get_current_loan(request.user.customer_profile)

        if loan is None:
            return Response(None, status=status.HTTP_200_OK)

        return Response(LoanDetailSerializer(loan).data, status=status.HTTP_200_OK)


class LoanDetailView(APIView):
    """GET -> full detail of a single loan belonging to the customer."""

    permission_classes = (IsAuthenticated, IsCustomer)

    def get(self, request, loan_id):
        loan = LoanService.get_loan(request.user.customer_profile, loan_id)
        return Response(LoanDetailSerializer(loan).data, status=status.HTTP_200_OK)


class LoanCancelView(APIView):
    """POST -> cancel a loan application that hasn't been reviewed yet."""

    permission_classes = (IsAuthenticated, IsCustomer)

    def post(self, request, loan_id):
        loan = LoanService.cancel(request.user.customer_profile, loan_id, request=request)
        return Response(LoanDetailSerializer(loan).data, status=status.HTTP_200_OK)


class LoanScheduleView(generics.ListAPIView):
    """GET -> the full repayment schedule (all installments) for a loan."""

    permission_classes = (IsAuthenticated, IsCustomer)
    serializer_class = LoanRepaymentScheduleSerializer

    def get_queryset(self):
        return LoanService.get_schedule(self.request.user.customer_profile, self.kwargs["loan_id"])


class LoanRepaymentHistoryView(generics.ListAPIView):
    """GET -> every repayment transaction made against a loan."""

    permission_classes = (IsAuthenticated, IsCustomer)
    serializer_class = LoanRepaymentSerializer
    pagination_class = StandardResultsPagination

    def get_queryset(self):
        return LoanService.get_repayments(self.request.user.customer_profile, self.kwargs["loan_id"])


class LoanRepayView(APIView):
    """POST { account_id, amount } -> make a repayment against an active loan."""

    permission_classes = (IsAuthenticated, IsCustomer)
    throttle_classes = (TransactionPINRateThrottle,)

    def post(self, request, loan_id):
        serializer = LoanRepaymentCreateSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        customer = request.user.customer_profile
        account = customer.accounts.get(id=data["account_id"])

        repayment = LoanService.repay(
            customer=customer,
            loan_id=loan_id,
            source_account=account,
            amount=data["amount"],
            request=request,
        )

        return Response(LoanRepaymentSerializer(repayment).data, status=status.HTTP_200_OK)


# --------------------------------------------------------------------------
# Admin / back-office endpoints
# --------------------------------------------------------------------------


class AdminLoanListView(generics.ListAPIView):
    """
    GET -> every loan in the system, for back-office review.
    Supports ?status=SUBMITTED etc.
    """

    permission_classes = (IsAuthenticated, IsAdmin)
    serializer_class = LoanListSerializer
    pagination_class = StandardResultsPagination

    def get_queryset(self):
        queryset = Loan.objects.select_related("product", "customer").all()

        status_filter = self.request.query_params.get("status")
        if status_filter:
            queryset = queryset.filter(status=status_filter)

        loan_type_filter = self.request.query_params.get("loan_type")
        if loan_type_filter:
            queryset = queryset.filter(loan_type=loan_type_filter)

        return queryset


class AdminLoanDetailView(APIView):
    permission_classes = (IsAuthenticated, IsAdmin)

    def get(self, request, loan_id):
        try:
            loan = Loan.objects.select_related("product", "disbursement_account", "customer").get(id=loan_id)
        except Loan.DoesNotExist:
            raise LoanNotFoundException()

        return Response(LoanDetailSerializer(loan).data, status=status.HTTP_200_OK)


class AdminLoanApproveView(APIView):
    permission_classes = (IsAuthenticated, IsAdmin)

    def post(self, request, loan_id):
        try:
            loan = Loan.objects.select_related("product", "customer").get(id=loan_id)
        except Loan.DoesNotExist:
            raise LoanNotFoundException()

        serializer = LoanApprovalSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        loan = LoanApprovalService.approve(
            loan=loan,
            approved_amount=serializer.validated_data["approved_amount"],
            admin_user=request.user,
            note=serializer.validated_data.get("note", ""),
            request=request,
        )

        return Response(LoanDetailSerializer(loan).data, status=status.HTTP_200_OK)


class AdminLoanRejectView(APIView):
    permission_classes = (IsAuthenticated, IsAdmin)

    def post(self, request, loan_id):
        try:
            loan = Loan.objects.select_related("product", "customer").get(id=loan_id)
        except Loan.DoesNotExist:
            raise LoanNotFoundException()

        serializer = LoanRejectionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        loan = LoanApprovalService.reject(
            loan=loan,
            reason=serializer.validated_data["reason"],
            admin_user=request.user,
            request=request,
        )

        return Response(LoanDetailSerializer(loan).data, status=status.HTTP_200_OK)


class AdminLoanDisburseView(APIView):
    permission_classes = (IsAuthenticated, IsAdmin)

    def post(self, request, loan_id):
        try:
            loan = Loan.objects.select_related("product", "disbursement_account", "customer").get(id=loan_id)
        except Loan.DoesNotExist:
            raise LoanNotFoundException()

        loan = LoanApprovalService.disburse(loan=loan, admin_user=request.user, request=request)

        return Response(LoanDetailSerializer(loan).data, status=status.HTTP_200_OK)

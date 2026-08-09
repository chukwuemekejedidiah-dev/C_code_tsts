from decimal import Decimal

from rest_framework import serializers

from apps.accounts.models import Account

from .models import Loan, LoanProduct, LoanRepayment, LoanRepaymentSchedule


class LoanProductSerializer(serializers.ModelSerializer):

    class Meta:
        model = LoanProduct
        fields = (
            "id",
            "loan_type",
            "name",
            "description",
            "interest_type",
            "interest_rate",
            "default_repayment_frequency",
            "min_amount",
            "max_amount",
            "min_tenor_months",
            "max_tenor_months",
            "penalty_rate",
            "grace_period_days",
            "processing_fee_rate",
        )
        read_only_fields = fields


class LoanCalculatorRequestSerializer(serializers.Serializer):
    loan_type = serializers.ChoiceField(choices=LoanProduct.LoanType.choices)
    amount = serializers.DecimalField(max_digits=18, decimal_places=2)
    tenor_months = serializers.IntegerField(min_value=1, max_value=60)

    def validate_amount(self, value):
        if value <= Decimal("0.00"):
            raise serializers.ValidationError("Amount must be greater than zero.")
        return value


class ScheduleItemSerializer(serializers.Serializer):
    installment_number = serializers.IntegerField()
    due_date = serializers.DateField()
    principal_amount = serializers.DecimalField(max_digits=18, decimal_places=2)
    interest_amount = serializers.DecimalField(max_digits=18, decimal_places=2)
    total_due = serializers.DecimalField(max_digits=18, decimal_places=2)


class LoanQuoteSerializer(serializers.Serializer):
    """Read-only representation of a LoanCalculatorService result."""

    total_principal = serializers.DecimalField(max_digits=18, decimal_places=2)
    total_interest = serializers.DecimalField(max_digits=18, decimal_places=2)
    total_repayable = serializers.DecimalField(max_digits=18, decimal_places=2)
    processing_fee = serializers.DecimalField(max_digits=18, decimal_places=2)
    installment_count = serializers.IntegerField()
    installment_amount = serializers.DecimalField(max_digits=18, decimal_places=2)
    installments = ScheduleItemSerializer(many=True)


class LoanEligibilitySerializer(serializers.Serializer):
    is_eligible = serializers.BooleanField()
    reasons = serializers.ListField(child=serializers.CharField())
    credit_score = serializers.IntegerField()
    risk_level = serializers.CharField()
    monthly_income = serializers.DecimalField(max_digits=18, decimal_places=2)
    debt_to_income_ratio = serializers.DecimalField(max_digits=5, decimal_places=2, allow_null=True)


class LoanApplicationCreateSerializer(serializers.Serializer):
    loan_type = serializers.ChoiceField(choices=LoanProduct.LoanType.choices)
    account_id = serializers.UUIDField()
    amount = serializers.DecimalField(max_digits=18, decimal_places=2)
    tenor_months = serializers.IntegerField(min_value=1, max_value=60)
    purpose = serializers.CharField(max_length=255)

    def validate_amount(self, value):
        if value <= Decimal("0.00"):
            raise serializers.ValidationError("Amount must be greater than zero.")
        return value

    def validate_account_id(self, value):
        customer = self.context["request"].user.customer_profile
        if not Account.objects.filter(id=value, customer=customer, status=Account.AccountStatus.ACTIVE).exists():
            raise serializers.ValidationError("Account not found or not active.")
        return value


class LoanRepaymentScheduleSerializer(serializers.ModelSerializer):
    balance_due = serializers.DecimalField(max_digits=18, decimal_places=2, read_only=True)

    class Meta:
        model = LoanRepaymentSchedule
        fields = (
            "id",
            "installment_number",
            "due_date",
            "principal_amount",
            "interest_amount",
            "penalty_amount",
            "total_due",
            "amount_paid",
            "balance_due",
            "status",
            "paid_at",
        )
        read_only_fields = fields


class LoanRepaymentSerializer(serializers.ModelSerializer):

    class Meta:
        model = LoanRepayment
        fields = (
            "id",
            "reference",
            "loan",
            "source_account",
            "amount",
            "method",
            "status",
            "created_at",
        )
        read_only_fields = fields


class LoanRepaymentCreateSerializer(serializers.Serializer):
    account_id = serializers.UUIDField()
    amount = serializers.DecimalField(max_digits=18, decimal_places=2)
    pin = serializers.CharField(required=False, allow_blank=True, write_only=True)

    def validate_amount(self, value):
        if value <= Decimal("0.00"):
            raise serializers.ValidationError("Amount must be greater than zero.")
        return value

    def validate_account_id(self, value):
        customer = self.context["request"].user.customer_profile
        if not Account.objects.filter(id=value, customer=customer, status=Account.AccountStatus.ACTIVE).exists():
            raise serializers.ValidationError("Account not found or not active.")
        return value

    def validate(self, attrs):
        customer = self.context["request"].user.customer_profile
        if customer.has_transaction_pin:
            if not attrs.get("pin") or not customer.check_transaction_pin(attrs["pin"]):
                raise serializers.ValidationError({"pin": "Incorrect transaction PIN."})
        return attrs


class LoanListSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source="product.name", read_only=True)

    class Meta:
        model = Loan
        fields = (
            "id",
            "reference",
            "loan_type",
            "product_name",
            "amount_requested",
            "amount_approved",
            "tenor_months",
            "status",
            "outstanding_balance",
            "total_repayable",
            "created_at",
        )
        read_only_fields = fields


class LoanDetailSerializer(serializers.ModelSerializer):
    product = LoanProductSerializer(read_only=True)
    account_number = serializers.CharField(source="disbursement_account.account_number", read_only=True)

    class Meta:
        model = Loan
        fields = (
            "id",
            "reference",
            "loan_type",
            "product",
            "purpose",
            "account_number",
            "amount_requested",
            "amount_approved",
            "tenor_months",
            "interest_type",
            "interest_rate",
            "repayment_frequency",
            "processing_fee",
            "total_interest",
            "total_repayable",
            "total_repaid",
            "outstanding_balance",
            "status",
            "risk_level",
            "credit_score",
            "debt_to_income_ratio",
            "rejection_reason",
            "submitted_at",
            "reviewed_at",
            "approved_at",
            "disbursed_at",
            "due_at",
            "completed_at",
            "cancelled_at",
            "created_at",
        )
        read_only_fields = fields


class LoanApprovalSerializer(serializers.Serializer):
    approved_amount = serializers.DecimalField(max_digits=18, decimal_places=2)
    note = serializers.CharField(max_length=255, required=False, allow_blank=True, default="")

    def validate_approved_amount(self, value):
        if value <= Decimal("0.00"):
            raise serializers.ValidationError("Approved amount must be greater than zero.")
        return value


class LoanRejectionSerializer(serializers.Serializer):
    reason = serializers.CharField(max_length=255)

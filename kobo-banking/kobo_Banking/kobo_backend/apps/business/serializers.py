from decimal import Decimal

from rest_framework import serializers

from .models import (
    Business,
    BusinessAccount,
    BusinessTransaction,
    Employee,
    PayrollRun,
    Payslip,
    TaxPensionRecord,
    Contract,
    BusinessBeneficiary,
)


# --------------------------------------------------
# Business
# --------------------------------------------------

class BusinessSerializer(serializers.ModelSerializer):

    class Meta:
        model = Business
        fields = (
            "id",
            "name",
            "registered_name",
            "business_type",
            "industry",
            "cac_registration_number",
            "tax_identification_number",
            "contact_email",
            "contact_phone",
            "address",
            "verification_status",
            "status",
            "created_at",
        )
        read_only_fields = ("id", "verification_status", "status", "created_at")


class BusinessCreateSerializer(serializers.ModelSerializer):
    """
    Used to register a new business under the logged-in customer.
    """

    class Meta:
        model = Business
        fields = (
            "id",
            "name",
            "registered_name",
            "business_type",
            "industry",
            "cac_registration_number",
            "tax_identification_number",
            "contact_email",
            "contact_phone",
            "address",
            "verification_status",
            "status",
            "created_at",
        )
        read_only_fields = ("id", "verification_status", "status", "created_at")

    def validate_cac_registration_number(self, value):
        if Business.objects.filter(cac_registration_number=value).exists():
            raise serializers.ValidationError(
                "A business with this CAC registration number already exists."
            )
        return value


# --------------------------------------------------
# Business Accounts
# --------------------------------------------------

class BusinessAccountSerializer(serializers.ModelSerializer):

    business_name = serializers.CharField(source="business.name", read_only=True)

    class Meta:
        model = BusinessAccount
        fields = (
            "id",
            "account_number",
            "account_name",
            "business_name",
            "account_type",
            "currency",
            "available_balance",
            "ledger_balance",
            "status",
            "is_primary",
            "created_at",
        )
        read_only_fields = fields


# --------------------------------------------------
# Business Transactions (deposit / withdraw / transfer / history)
# --------------------------------------------------

class BusinessDepositSerializer(serializers.Serializer):
    account_number = serializers.CharField(max_length=10)
    amount = serializers.DecimalField(max_digits=18, decimal_places=2)
    description = serializers.CharField(required=False, default="Cash Deposit")

    def validate_amount(self, value):
        if value <= Decimal("0.00"):
            raise serializers.ValidationError("Amount must be greater than zero.")
        return value


class BusinessWithdrawalSerializer(serializers.Serializer):
    account_number = serializers.CharField(max_length=10)
    amount = serializers.DecimalField(max_digits=18, decimal_places=2)
    description = serializers.CharField(required=False, default="Cash Withdrawal")

    def validate_amount(self, value):
        if value <= Decimal("0.00"):
            raise serializers.ValidationError("Amount must be greater than zero.")
        return value


class BusinessTransferSerializer(serializers.Serializer):
    source_account = serializers.CharField(max_length=10)
    destination_account = serializers.CharField(max_length=10)
    amount = serializers.DecimalField(max_digits=18, decimal_places=2)
    description = serializers.CharField(required=False, default="Business Transfer")

    def validate_amount(self, value):
        if value <= Decimal("0.00"):
            raise serializers.ValidationError("Amount must be greater than zero.")
        return value

    def validate(self, attrs):
        if attrs["source_account"] == attrs["destination_account"]:
            raise serializers.ValidationError("Source and destination cannot be the same.")
        return attrs


class BusinessTransactionSerializer(serializers.ModelSerializer):
    """
    Read-only. Used exclusively by BusinessTransactionHistoryView
    (a ListAPIView) - explicitly `fields = "__all__"` with every
    field locked read-only, so this stays safe even if it's ever
    reused on a writable view by mistake.
    """
    class Meta:
        model = BusinessTransaction
        fields = "__all__"
        read_only_fields = [f.name for f in BusinessTransaction._meta.get_fields() if hasattr(f, "attname")]


# --------------------------------------------------
# Employees
# --------------------------------------------------

class EmployeeSerializer(serializers.ModelSerializer):

    full_name = serializers.CharField(read_only=True)

    class Meta:
        model = Employee
        fields = (
            "id",
            "full_name",
            "first_name",
            "last_name",
            "email",
            "phone_number",
            "job_title",
            "department",
            "monthly_salary",
            "bank_name",
            "bank_account_number",
            "employment_status",
            "date_joined",
            "created_at",
        )
        read_only_fields = ("id", "created_at")


# --------------------------------------------------
# Payroll
# --------------------------------------------------

class PayslipSerializer(serializers.ModelSerializer):

    employee_name = serializers.CharField(source="employee.full_name", read_only=True)

    class Meta:
        model = Payslip
        fields = (
            "id",
            "employee",
            "employee_name",
            "gross_amount",
            "deductions",
            "net_amount",
            "status",
            "paid_at",
        )
        read_only_fields = fields


class PayrollRunSerializer(serializers.ModelSerializer):

    payslips = PayslipSerializer(many=True, read_only=True)

    class Meta:
        model = PayrollRun
        fields = (
            "id",
            "period_start",
            "period_end",
            "status",
            "total_gross",
            "total_deductions",
            "total_net",
            "processed_at",
            "created_at",
            "payslips",
        )
        read_only_fields = (
            "id", "status", "total_gross", "total_deductions",
            "total_net", "processed_at", "created_at", "payslips",
        )

    def validate(self, attrs):
        if attrs["period_end"] < attrs["period_start"]:
            raise serializers.ValidationError("period_end cannot be before period_start.")
        return attrs


# --------------------------------------------------
# Tax & Pension
# --------------------------------------------------

class TaxPensionRecordSerializer(serializers.ModelSerializer):

    class Meta:
        model = TaxPensionRecord
        fields = (
            "id",
            "employee",
            "record_type",
            "period",
            "amount",
            "status",
            "reference",
            "remitted_at",
            "created_at",
        )
        read_only_fields = ("id", "status", "remitted_at", "created_at")


# --------------------------------------------------
# Contracts
# --------------------------------------------------

class ContractSerializer(serializers.ModelSerializer):

    class Meta:
        model = Contract
        fields = (
            "id",
            "title",
            "counterparty_name",
            "contract_type",
            "description",
            "value",
            "start_date",
            "end_date",
            "status",
            "created_at",
        )
        read_only_fields = ("id", "created_at")

    def validate(self, attrs):
        end_date = attrs.get("end_date")
        start_date = attrs.get("start_date")
        if end_date and start_date and end_date < start_date:
            raise serializers.ValidationError("end_date cannot be before start_date.")
        return attrs


# --------------------------------------------------
# Business Beneficiaries (mirrors apps.beneficiaries)
# --------------------------------------------------

class BusinessBeneficiarySerializer(serializers.ModelSerializer):

    class Meta:
        model = BusinessBeneficiary
        fields = (
            "id",
            "nickname",
            "account_number",
            "bank_code",
            "bank_name",
            "account_name",
            "is_favorite",
            "is_verified",
            "created_at",
            "updated_at",
        )
        read_only_fields = fields


class BusinessBeneficiaryCreateSerializer(serializers.ModelSerializer):

    class Meta:
        model = BusinessBeneficiary
        fields = (
            "id",
            "nickname",
            "account_number",
            "bank_code",
            "bank_name",
            "account_name",
            "is_favorite",
            "is_verified",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "account_name", "is_favorite", "is_verified", "created_at", "updated_at")


class BusinessBeneficiaryUpdateSerializer(serializers.ModelSerializer):

    class Meta:
        model = BusinessBeneficiary
        fields = ("nickname", "is_favorite")

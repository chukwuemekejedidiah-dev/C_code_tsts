import uuid

from decimal import Decimal

from django.db import models

from apps.customers.models import Customer


class Business(models.Model):

    class BusinessType(models.TextChoices):
        SOLE_PROPRIETORSHIP = "SOLE_PROPRIETORSHIP", "Sole Proprietorship"
        PARTNERSHIP = "PARTNERSHIP", "Partnership"
        LIMITED_LIABILITY = "LIMITED_LIABILITY", "Limited Liability Company"
        NGO = "NGO", "NGO / Non-Profit"
        OTHER = "OTHER", "Other"

    class VerificationStatus(models.TextChoices):
        PENDING = "PENDING", "Pending"
        VERIFIED = "VERIFIED", "Verified"
        REJECTED = "REJECTED", "Rejected"

    class Status(models.TextChoices):
        ACTIVE = "ACTIVE", "Active"
        SUSPENDED = "SUSPENDED", "Suspended"
        CLOSED = "CLOSED", "Closed"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    # A customer can own more than one business.
    owner = models.ForeignKey(Customer, on_delete=models.CASCADE, related_name="businesses")

    name = models.CharField(max_length=255)

    registered_name = models.CharField(
        max_length=255, blank=True,
        help_text="Official name on the CAC certificate, if different from the trading name.",
    )

    business_type = models.CharField(max_length=30, choices=BusinessType.choices, default=BusinessType.SOLE_PROPRIETORSHIP)
    industry = models.CharField(max_length=100, blank=True)
    cac_registration_number = models.CharField(max_length=20, unique=True)
    tax_identification_number = models.CharField(max_length=20, blank=True)
    contact_email = models.EmailField()
    contact_phone = models.CharField(max_length=15)
    address = models.CharField(max_length=255)

    verification_status = models.CharField(max_length=10, choices=VerificationStatus.choices, default=VerificationStatus.PENDING)
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.ACTIVE)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "businesses"
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["owner"]),
            models.Index(fields=["status"]),
            models.Index(fields=["cac_registration_number"]),
        ]
        verbose_name_plural = "businesses"

    def __str__(self):
        return self.name


class BusinessAccount(models.Model):
    """
    Mirrors apps.accounts.Account field-for-field so business banking
    behaves identically to personal banking, but is kept as a distinct
    model since a business account is a legally different product.
    Ledger operations reuse validation/exceptions/reference-generation
    from apps.transactions - see apps/business/services.py.
    """

    class AccountType(models.TextChoices):
        CURRENT = "CURRENT", "Current"
        SAVINGS = "SAVINGS", "Savings"

    class AccountStatus(models.TextChoices):
        ACTIVE = "ACTIVE", "Active"
        DORMANT = "DORMANT", "Dormant"
        FROZEN = "FROZEN", "Frozen"
        CLOSED = "CLOSED", "Closed"

    class Currency(models.TextChoices):
        NGN = "NGN", "Nigerian Naira"
        USD = "USD", "US Dollar"
        GBP = "GBP", "British Pound"
        EUR = "EUR", "Euro"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    business = models.ForeignKey(Business, on_delete=models.CASCADE, related_name="accounts")
    account_number = models.CharField(max_length=10, unique=True)
    account_name = models.CharField(max_length=255, editable=False)
    account_type = models.CharField(max_length=20, choices=AccountType.choices, default=AccountType.CURRENT)
    currency = models.CharField(max_length=3, choices=Currency.choices, default=Currency.NGN)
    available_balance = models.DecimalField(max_digits=18, decimal_places=2, default=Decimal("0.00"))
    ledger_balance = models.DecimalField(max_digits=18, decimal_places=2, default=Decimal("0.00"))
    status = models.CharField(max_length=20, choices=AccountStatus.choices, default=AccountStatus.ACTIVE)
    is_primary = models.BooleanField(default=False)
    is_debit_blocked = models.BooleanField(default=False)
    is_credit_blocked = models.BooleanField(default=False)
    daily_transfer_limit = models.DecimalField(max_digits=18, decimal_places=2, default=Decimal("5000000.00"))
    daily_withdrawal_limit = models.DecimalField(max_digits=18, decimal_places=2, default=Decimal("2000000.00"))
    last_transaction_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "business_accounts"
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["account_number"]),
            models.Index(fields=["business"]),
            models.Index(fields=["status"]),
        ]
        constraints = [
            models.UniqueConstraint(
                fields=["business"],
                condition=models.Q(is_primary=True),
                name="unique_primary_account_per_business",
            )
        ]

    def __str__(self):
        return f"{self.account_number} - {self.account_name}"


class PayrollRun(models.Model):

    class Status(models.TextChoices):
        DRAFT = "DRAFT", "Draft"
        PROCESSING = "PROCESSING", "Processing"
        COMPLETED = "COMPLETED", "Completed"
        FAILED = "FAILED", "Failed"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    business = models.ForeignKey(Business, on_delete=models.CASCADE, related_name="payroll_runs")
    period_start = models.DateField()
    period_end = models.DateField()
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.DRAFT)
    total_gross = models.DecimalField(max_digits=18, decimal_places=2, default=Decimal("0.00"))
    total_deductions = models.DecimalField(max_digits=18, decimal_places=2, default=Decimal("0.00"))
    total_net = models.DecimalField(max_digits=18, decimal_places=2, default=Decimal("0.00"))
    processed_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "business_payroll_runs"
        ordering = ["-period_start"]
        indexes = [
            models.Index(fields=["business"]),
            models.Index(fields=["status"]),
        ]

    def __str__(self):
        return f"Payroll {self.period_start} - {self.period_end} ({self.business.name})"


class BusinessTransaction(models.Model):
    """
    Mirrors apps.transactions.Transaction. Kept as a distinct ledger
    table so a business's financial trail never mixes with personal
    transaction history - but validation rules, exceptions, and the
    reference-generation helper are imported and reused from
    apps.transactions, not reimplemented.
    """

    class TransactionType(models.TextChoices):
        DEPOSIT = "DEPOSIT", "Deposit"
        WITHDRAWAL = "WITHDRAWAL", "Withdrawal"
        TRANSFER = "TRANSFER", "Transfer"
        PAYROLL = "PAYROLL", "Payroll"

    class Status(models.TextChoices):
        PENDING = "PENDING", "Pending"
        SUCCESS = "SUCCESS", "Success"
        FAILED = "FAILED", "Failed"
        REVERSED = "REVERSED", "Reversed"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    reference = models.CharField(max_length=32, unique=True)
    transaction_type = models.CharField(max_length=20, choices=TransactionType.choices)

    source_account = models.ForeignKey(
        BusinessAccount, on_delete=models.PROTECT, related_name="outgoing_transactions",
        null=True, blank=True,
    )
    destination_account = models.ForeignKey(
        BusinessAccount, on_delete=models.PROTECT, related_name="incoming_transactions",
        null=True, blank=True,
    )

    amount = models.DecimalField(max_digits=18, decimal_places=2)
    fee = models.DecimalField(max_digits=18, decimal_places=2, default=Decimal("0.00"))
    balance_before = models.DecimalField(max_digits=18, decimal_places=2)
    balance_after = models.DecimalField(max_digits=18, decimal_places=2)
    description = models.CharField(max_length=255, blank=True)
    narration = models.CharField(max_length=255, blank=True)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING)

    # Set when this transaction was generated by processing a
    # PayrollRun, so payslip payouts are traceable to their ledger
    # entries without a separate join table.
    payroll_run = models.ForeignKey(
        PayrollRun, on_delete=models.SET_NULL, related_name="transactions",
        null=True, blank=True,
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "business_transactions"
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["reference"]),
            models.Index(fields=["source_account"]),
            models.Index(fields=["destination_account"]),
            models.Index(fields=["status"]),
            models.Index(fields=["transaction_type"]),
        ]

    def __str__(self):
        return f"{self.reference} ({self.transaction_type})"


class Employee(models.Model):

    class EmploymentStatus(models.TextChoices):
        ACTIVE = "ACTIVE", "Active"
        INACTIVE = "INACTIVE", "Inactive"
        TERMINATED = "TERMINATED", "Terminated"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    business = models.ForeignKey(Business, on_delete=models.CASCADE, related_name="employees")
    first_name = models.CharField(max_length=100)
    last_name = models.CharField(max_length=100)
    email = models.EmailField()
    phone_number = models.CharField(max_length=15, blank=True)
    job_title = models.CharField(max_length=100, blank=True)
    department = models.CharField(max_length=100, blank=True)
    monthly_salary = models.DecimalField(max_digits=18, decimal_places=2)
    bank_name = models.CharField(max_length=100)
    bank_account_number = models.CharField(max_length=10)
    employment_status = models.CharField(max_length=20, choices=EmploymentStatus.choices, default=EmploymentStatus.ACTIVE)
    date_joined = models.DateField()
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "business_employees"
        ordering = ["first_name", "last_name"]
        indexes = [
            models.Index(fields=["business"]),
            models.Index(fields=["employment_status"]),
        ]
        constraints = [
            models.UniqueConstraint(fields=["business", "email"], name="unique_employee_email_per_business")
        ]

    def __str__(self):
        return f"{self.first_name} {self.last_name} ({self.business.name})"

    @property
    def full_name(self):
        return f"{self.first_name} {self.last_name}"


class Payslip(models.Model):

    class Status(models.TextChoices):
        PENDING = "PENDING", "Pending"
        PAID = "PAID", "Paid"
        FAILED = "FAILED", "Failed"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    payroll_run = models.ForeignKey(PayrollRun, on_delete=models.CASCADE, related_name="payslips")
    employee = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name="payslips")
    gross_amount = models.DecimalField(max_digits=18, decimal_places=2)
    deductions = models.DecimalField(max_digits=18, decimal_places=2, default=Decimal("0.00"))
    net_amount = models.DecimalField(max_digits=18, decimal_places=2)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING)
    paid_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "business_payslips"
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["payroll_run"]),
            models.Index(fields=["employee"]),
        ]
        constraints = [
            models.UniqueConstraint(fields=["payroll_run", "employee"], name="unique_payslip_per_employee_per_run")
        ]

    def __str__(self):
        return f"Payslip: {self.employee.full_name} - {self.payroll_run}"


class TaxPensionRecord(models.Model):

    class RecordType(models.TextChoices):
        PAYE = "PAYE", "PAYE Tax"
        PENSION = "PENSION", "Pension Contribution"
        VAT = "VAT", "VAT"
        NHF = "NHF", "National Housing Fund"
        WHT = "WHT", "Withholding Tax"

    class Status(models.TextChoices):
        PENDING = "PENDING", "Pending"
        REMITTED = "REMITTED", "Remitted"
        OVERDUE = "OVERDUE", "Overdue"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    business = models.ForeignKey(Business, on_delete=models.CASCADE, related_name="tax_pension_records")
    # Left blank for business-level remittances (e.g. VAT) not tied to one employee.
    employee = models.ForeignKey(Employee, on_delete=models.SET_NULL, related_name="tax_pension_records", null=True, blank=True)
    record_type = models.CharField(max_length=10, choices=RecordType.choices)
    period = models.CharField(max_length=7, help_text="Period this record covers, formatted YYYY-MM.")
    amount = models.DecimalField(max_digits=18, decimal_places=2)
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.PENDING)
    reference = models.CharField(max_length=64, blank=True)
    remitted_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "business_tax_pension_records"
        ordering = ["-period"]
        indexes = [
            models.Index(fields=["business"]),
            models.Index(fields=["record_type"]),
            models.Index(fields=["status"]),
        ]

    def __str__(self):
        return f"{self.record_type} {self.period} ({self.business.name})"


class Contract(models.Model):

    class ContractType(models.TextChoices):
        EMPLOYMENT = "EMPLOYMENT", "Employment"
        SERVICE = "SERVICE", "Service"
        VENDOR = "VENDOR", "Vendor"
        PARTNERSHIP = "PARTNERSHIP", "Partnership"
        OTHER = "OTHER", "Other"

    class Status(models.TextChoices):
        DRAFT = "DRAFT", "Draft"
        ACTIVE = "ACTIVE", "Active"
        EXPIRED = "EXPIRED", "Expired"
        TERMINATED = "TERMINATED", "Terminated"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    business = models.ForeignKey(Business, on_delete=models.CASCADE, related_name="contracts")
    title = models.CharField(max_length=255)
    counterparty_name = models.CharField(max_length=255)
    contract_type = models.CharField(max_length=20, choices=ContractType.choices, default=ContractType.SERVICE)
    description = models.TextField(blank=True)
    value = models.DecimalField(max_digits=18, decimal_places=2, null=True, blank=True)
    start_date = models.DateField()
    end_date = models.DateField(null=True, blank=True)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.DRAFT)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "business_contracts"
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["business"]),
            models.Index(fields=["status"]),
        ]

    def __str__(self):
        return f"{self.title} ({self.business.name})"


class BusinessBeneficiary(models.Model):

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    business = models.ForeignKey(Business, on_delete=models.CASCADE, related_name="beneficiaries")
    nickname = models.CharField(max_length=100, blank=True)
    account_name = models.CharField(max_length=255, blank=True)
    account_number = models.CharField(max_length=10)
    bank_name = models.CharField(max_length=100)
    bank_code = models.CharField(max_length=10)
    is_favorite = models.BooleanField(default=False)
    is_verified = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "business_beneficiaries"
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["business"])]
        constraints = [
            models.UniqueConstraint(
                fields=["business", "account_number", "bank_code"],
                name="unique_business_beneficiary_per_bank_account",
            )
        ]
        verbose_name_plural = "business beneficiaries"

    def __str__(self):
        return f"{self.nickname or self.account_name} - {self.bank_name}"

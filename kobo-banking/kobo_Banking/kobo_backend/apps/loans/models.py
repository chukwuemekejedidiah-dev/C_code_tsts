import uuid
from decimal import Decimal

from django.conf import settings
from django.db import models

from apps.accounts.models import Account
from apps.customers.models import Customer


class LoanProduct(models.Model):
    """
    Defines the commercial terms for a category of loan (interest
    rate, tenor limits, penalty rules). A Loan is always created
    against exactly one LoanProduct, and locks in a copy of the
    relevant terms at application time so that later changes to the
    product don't retroactively alter loans already in progress.
    """

    class LoanType(models.TextChoices):
        PERSONAL = "PERSONAL", "Personal Loan"
        SALARY_ADVANCE = "SALARY_ADVANCE", "Salary Advance"
        BUSINESS = "BUSINESS", "Business Loan"
        EDUCATION = "EDUCATION", "Education Loan"
        EMERGENCY = "EMERGENCY", "Emergency Loan"
        VEHICLE = "VEHICLE", "Vehicle Loan"

    class InterestType(models.TextChoices):
        FLAT = "FLAT", "Flat Rate"
        REDUCING_BALANCE = "REDUCING_BALANCE", "Reducing Balance"

    class RepaymentFrequency(models.TextChoices):
        DAILY = "DAILY", "Daily"
        WEEKLY = "WEEKLY", "Weekly"
        BIWEEKLY = "BIWEEKLY", "Biweekly"
        MONTHLY = "MONTHLY", "Monthly"
        ONE_TIME = "ONE_TIME", "One-time"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    loan_type = models.CharField(
        max_length=20,
        choices=LoanType.choices,
        unique=True,
        db_index=True,
    )

    name = models.CharField(max_length=100)
    description = models.TextField(blank=True)

    interest_type = models.CharField(
        max_length=20,
        choices=InterestType.choices,
        default=InterestType.REDUCING_BALANCE,
    )

    # Annual interest rate as a percentage, e.g. 24.00 = 24% p.a.
    interest_rate = models.DecimalField(max_digits=6, decimal_places=2)

    default_repayment_frequency = models.CharField(
        max_length=20,
        choices=RepaymentFrequency.choices,
        default=RepaymentFrequency.MONTHLY,
    )

    min_amount = models.DecimalField(max_digits=18, decimal_places=2)
    max_amount = models.DecimalField(max_digits=18, decimal_places=2)

    min_tenor_months = models.PositiveSmallIntegerField(default=1)
    max_tenor_months = models.PositiveSmallIntegerField(default=12)

    # Percentage charged per day on any amount that is overdue.
    penalty_rate = models.DecimalField(max_digits=5, decimal_places=2, default=Decimal("1.00"))
    grace_period_days = models.PositiveSmallIntegerField(default=3)

    # Flat percentage fee deducted from disbursement (origination fee).
    processing_fee_rate = models.DecimalField(max_digits=5, decimal_places=2, default=Decimal("1.00"))

    is_active = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "loan_products"
        ordering = ["loan_type"]

    def __str__(self):
        return f"{self.name} ({self.loan_type})"


class Loan(models.Model):
    """
    The single source of truth for a loan, from the moment a customer
    starts an application through to full repayment. Rather than
    splitting "application" and "loan" into two objects that must be
    kept in sync, this model represents both states via `status` -
    the same real-world entity, at different points in its lifecycle.
    """

    class LoanType(models.TextChoices):
        PERSONAL = "PERSONAL", "Personal Loan"
        SALARY_ADVANCE = "SALARY_ADVANCE", "Salary Advance"
        BUSINESS = "BUSINESS", "Business Loan"
        EDUCATION = "EDUCATION", "Education Loan"
        EMERGENCY = "EMERGENCY", "Emergency Loan"
        VEHICLE = "VEHICLE", "Vehicle Loan"

    class InterestType(models.TextChoices):
        FLAT = "FLAT", "Flat Rate"
        REDUCING_BALANCE = "REDUCING_BALANCE", "Reducing Balance"

    class RepaymentFrequency(models.TextChoices):
        DAILY = "DAILY", "Daily"
        WEEKLY = "WEEKLY", "Weekly"
        BIWEEKLY = "BIWEEKLY", "Biweekly"
        MONTHLY = "MONTHLY", "Monthly"
        ONE_TIME = "ONE_TIME", "One-time"

    class Status(models.TextChoices):
        DRAFT = "DRAFT", "Draft"
        SUBMITTED = "SUBMITTED", "Submitted"
        PENDING_REVIEW = "PENDING_REVIEW", "Pending Review"
        ELIGIBLE = "ELIGIBLE", "Eligible"
        REJECTED = "REJECTED", "Rejected"
        APPROVED = "APPROVED", "Approved"
        DISBURSED = "DISBURSED", "Disbursed"
        ACTIVE = "ACTIVE", "Active"
        OVERDUE = "OVERDUE", "Overdue"
        COMPLETED = "COMPLETED", "Completed"
        CANCELLED = "CANCELLED", "Cancelled"

    class RiskLevel(models.TextChoices):
        LOW = "LOW", "Low"
        MEDIUM = "MEDIUM", "Medium"
        HIGH = "HIGH", "High"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    reference = models.CharField(max_length=30, unique=True, db_index=True)

    customer = models.ForeignKey(
        Customer,
        on_delete=models.CASCADE,
        related_name="loans",
    )

    product = models.ForeignKey(
        LoanProduct,
        on_delete=models.PROTECT,
        related_name="loans",
    )

    # The account a loan is disbursed into and repaid from.
    disbursement_account = models.ForeignKey(
        Account,
        on_delete=models.PROTECT,
        related_name="loans",
    )

    loan_type = models.CharField(max_length=20, choices=LoanType.choices, db_index=True)
    purpose = models.CharField(max_length=255)

    amount_requested = models.DecimalField(max_digits=18, decimal_places=2)
    amount_approved = models.DecimalField(max_digits=18, decimal_places=2, null=True, blank=True)

    tenor_months = models.PositiveSmallIntegerField()

    # Terms are copied from the LoanProduct at application time so
    # that later product changes never affect a loan in progress.
    interest_type = models.CharField(max_length=20, choices=InterestType.choices)
    interest_rate = models.DecimalField(max_digits=6, decimal_places=2)
    repayment_frequency = models.CharField(max_length=20, choices=RepaymentFrequency.choices)
    penalty_rate = models.DecimalField(max_digits=5, decimal_places=2)
    processing_fee_rate = models.DecimalField(max_digits=5, decimal_places=2)

    processing_fee = models.DecimalField(max_digits=18, decimal_places=2, default=Decimal("0.00"))
    total_interest = models.DecimalField(max_digits=18, decimal_places=2, default=Decimal("0.00"))
    total_repayable = models.DecimalField(max_digits=18, decimal_places=2, default=Decimal("0.00"))
    total_repaid = models.DecimalField(max_digits=18, decimal_places=2, default=Decimal("0.00"))
    outstanding_balance = models.DecimalField(max_digits=18, decimal_places=2, default=Decimal("0.00"))

    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.DRAFT,
        db_index=True,
    )

    # Snapshot of the eligibility inputs at the time of application,
    # kept for audit/regulatory purposes even if the customer's live
    # data changes afterwards.
    monthly_income_snapshot = models.DecimalField(max_digits=18, decimal_places=2, null=True, blank=True)
    debt_to_income_ratio = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
    credit_score = models.PositiveSmallIntegerField(null=True, blank=True)
    risk_level = models.CharField(max_length=10, choices=RiskLevel.choices, null=True, blank=True)
    eligibility_notes = models.TextField(blank=True)

    rejection_reason = models.CharField(max_length=255, blank=True)

    reviewed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="loans_reviewed",
    )

    submitted_at = models.DateTimeField(null=True, blank=True)
    reviewed_at = models.DateTimeField(null=True, blank=True)
    approved_at = models.DateTimeField(null=True, blank=True)
    disbursed_at = models.DateTimeField(null=True, blank=True)
    due_at = models.DateTimeField(null=True, blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    cancelled_at = models.DateTimeField(null=True, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "loans"
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["customer"]),
            models.Index(fields=["status"]),
            models.Index(fields=["loan_type"]),
            models.Index(fields=["reference"]),
            models.Index(fields=["created_at"]),
        ]
        constraints = [
            # A customer may only have one loan in progress at a time
            # (from submission through to being fully repaid).
            models.UniqueConstraint(
                fields=["customer"],
                condition=models.Q(
                    status__in=[
                        "SUBMITTED",
                        "PENDING_REVIEW",
                        "ELIGIBLE",
                        "APPROVED",
                        "DISBURSED",
                        "ACTIVE",
                        "OVERDUE",
                    ]
                ),
                name="unique_active_loan_per_customer",
            )
        ]

    def __str__(self):
        return f"{self.reference} - {self.customer} - {self.status}"

    @property
    def is_in_progress(self) -> bool:
        return self.status in {
            self.Status.SUBMITTED,
            self.Status.PENDING_REVIEW,
            self.Status.ELIGIBLE,
            self.Status.APPROVED,
            self.Status.DISBURSED,
            self.Status.ACTIVE,
            self.Status.OVERDUE,
        }


class LoanRepaymentSchedule(models.Model):
    """
    A single installment in a loan's repayment plan. Generated once,
    at disbursement time, from the loan's amortization terms.
    """

    class Status(models.TextChoices):
        PENDING = "PENDING", "Pending"
        PARTIALLY_PAID = "PARTIALLY_PAID", "Partially Paid"
        PAID = "PAID", "Paid"
        OVERDUE = "OVERDUE", "Overdue"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    loan = models.ForeignKey(
        Loan,
        on_delete=models.CASCADE,
        related_name="schedules",
    )

    installment_number = models.PositiveSmallIntegerField()
    due_date = models.DateField()

    principal_amount = models.DecimalField(max_digits=18, decimal_places=2)
    interest_amount = models.DecimalField(max_digits=18, decimal_places=2)
    penalty_amount = models.DecimalField(max_digits=18, decimal_places=2, default=Decimal("0.00"))
    total_due = models.DecimalField(max_digits=18, decimal_places=2)
    amount_paid = models.DecimalField(max_digits=18, decimal_places=2, default=Decimal("0.00"))

    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING, db_index=True)
    paid_at = models.DateTimeField(null=True, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "loan_repayment_schedules"
        ordering = ["loan", "installment_number"]
        indexes = [
            models.Index(fields=["loan"]),
            models.Index(fields=["status"]),
            models.Index(fields=["due_date"]),
        ]
        constraints = [
            models.UniqueConstraint(
                fields=["loan", "installment_number"],
                name="unique_installment_per_loan",
            )
        ]

    @property
    def balance_due(self) -> Decimal:
        return self.total_due - self.amount_paid

    def __str__(self):
        return f"{self.loan.reference} - installment {self.installment_number}"


class LoanRepayment(models.Model):
    """
    A single repayment transaction made by a customer against a loan.
    Linked to the ledger `Transaction` that actually moved the money
    out of the customer's account.
    """

    class Status(models.TextChoices):
        PENDING = "PENDING", "Pending"
        SUCCESS = "SUCCESS", "Success"
        FAILED = "FAILED", "Failed"

    class Method(models.TextChoices):
        WALLET = "WALLET", "Wallet Debit"
        AUTO_DEBIT = "AUTO_DEBIT", "Scheduled Auto-debit"
        MANUAL = "MANUAL", "Manual Repayment"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    reference = models.CharField(max_length=30, unique=True, db_index=True)

    loan = models.ForeignKey(
        Loan,
        on_delete=models.CASCADE,
        related_name="repayments",
    )

    source_account = models.ForeignKey(
        Account,
        on_delete=models.PROTECT,
        related_name="loan_repayments",
    )

    ledger_transaction = models.ForeignKey(
        "transactions.Transaction",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="loan_repayment",
    )

    amount = models.DecimalField(max_digits=18, decimal_places=2)
    method = models.CharField(max_length=20, choices=Method.choices, default=Method.WALLET)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING, db_index=True)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "loan_repayments"
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["loan"]),
            models.Index(fields=["status"]),
            models.Index(fields=["created_at"]),
        ]

    def __str__(self):
        return f"{self.reference} - {self.amount} on {self.loan.reference}"


class LoanStatusHistory(models.Model):
    """
    Immutable audit trail of every status transition a loan goes
    through. Complements the global AuditLog with loan-specific
    detail (e.g. which installment triggered an OVERDUE transition).
    """

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    loan = models.ForeignKey(
        Loan,
        on_delete=models.CASCADE,
        related_name="status_history",
    )

    from_status = models.CharField(max_length=20, blank=True)
    to_status = models.CharField(max_length=20)
    note = models.CharField(max_length=255, blank=True)

    changed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="loan_status_changes",
    )

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "loan_status_history"
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["loan"]),
            models.Index(fields=["created_at"]),
        ]

    def __str__(self):
        return f"{self.loan.reference}: {self.from_status} -> {self.to_status}"

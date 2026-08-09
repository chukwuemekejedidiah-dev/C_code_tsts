from datetime import timedelta
from decimal import ROUND_HALF_UP, Decimal

from django.db import transaction
from django.db.models import Sum
from django.utils import timezone

from apps.accounts.models import Account
from apps.audit.models import AuditLog
from apps.audit.services import AuditService
from apps.notifications.models import Notification
from apps.notifications.services import NotificationService
from apps.transactions.models import Transaction
from apps.transactions.services import LedgerService

from .exceptions import (
    ActiveLoanExistsException,
    InvalidLoanAmountException,
    InvalidLoanStatusTransitionException,
    InvalidLoanTenorException,
    LoanAlreadyReviewedException,
    LoanNotEligibleException,
    LoanNotFoundException,
    LoanProductNotFoundException,
    LoanRepaymentExceedsBalanceException,
)
from .models import Loan, LoanProduct, LoanRepayment, LoanRepaymentSchedule, LoanStatusHistory
from .utils import generate_loan_reference, generate_repayment_reference

TWO_PLACES = Decimal("0.01")

PERIODS_PER_YEAR = {
    LoanProduct.RepaymentFrequency.DAILY: Decimal("365"),
    LoanProduct.RepaymentFrequency.WEEKLY: Decimal("52"),
    LoanProduct.RepaymentFrequency.BIWEEKLY: Decimal("26"),
    LoanProduct.RepaymentFrequency.MONTHLY: Decimal("12"),
}

PERIOD_INTERVAL_DAYS = {
    LoanProduct.RepaymentFrequency.DAILY: 1,
    LoanProduct.RepaymentFrequency.WEEKLY: 7,
    LoanProduct.RepaymentFrequency.BIWEEKLY: 14,
    LoanProduct.RepaymentFrequency.MONTHLY: 30,
}


def _money(value) -> Decimal:
    return Decimal(value).quantize(TWO_PLACES, rounding=ROUND_HALF_UP)


class LoanCalculatorService:
    """
    Pure amortization math - no database access, no side effects.
    Powers both the public "loan calculator" endpoint (a quote, before
    any application exists) and the real schedule generated when a
    loan is disbursed.
    """

    @staticmethod
    def _installment_count(tenor_months: int, frequency: str) -> int:
        if frequency == LoanProduct.RepaymentFrequency.ONE_TIME:
            return 1
        if frequency == LoanProduct.RepaymentFrequency.MONTHLY:
            return tenor_months
        if frequency == LoanProduct.RepaymentFrequency.WEEKLY:
            return max(1, round(tenor_months * Decimal("4.345")))
        if frequency == LoanProduct.RepaymentFrequency.BIWEEKLY:
            return max(1, round(tenor_months * Decimal("2.17")))
        if frequency == LoanProduct.RepaymentFrequency.DAILY:
            return max(1, tenor_months * 30)
        raise InvalidLoanTenorException("Unsupported repayment frequency.")

    @staticmethod
    def build_schedule(
        principal: Decimal,
        annual_rate: Decimal,
        tenor_months: int,
        interest_type: str,
        frequency: str,
        start_date=None,
    ) -> dict:
        """
        Returns {"installments": [...], "total_principal", "total_interest",
        "total_repayable", "monthly_installment"} for the given terms.
        Each installment dict has: installment_number, due_date,
        principal_amount, interest_amount, total_due.
        """

        principal = Decimal(principal)
        annual_rate = Decimal(annual_rate)
        start_date = start_date or timezone.now().date()

        if frequency == LoanProduct.RepaymentFrequency.ONE_TIME:
            n = 1
        else:
            n = LoanCalculatorService._installment_count(tenor_months, frequency)

        interval_days = PERIOD_INTERVAL_DAYS.get(frequency)
        installments = []

        if interest_type == LoanProduct.InterestType.FLAT:
            total_interest = _money(principal * (annual_rate / Decimal("100")) * (Decimal(tenor_months) / Decimal("12")))
            principal_per_period = _money(principal / n)
            interest_per_period = _money(total_interest / n)

            running_principal = Decimal("0.00")
            running_interest = Decimal("0.00")

            for i in range(1, n + 1):
                is_last = i == n
                p_amount = principal - running_principal if is_last else principal_per_period
                i_amount = total_interest - running_interest if is_last else interest_per_period

                running_principal += p_amount
                running_interest += i_amount

                due_date = (
                    start_date + timedelta(days=tenor_months * 30)
                    if frequency == LoanProduct.RepaymentFrequency.ONE_TIME
                    else start_date + timedelta(days=interval_days * i)
                )

                installments.append({
                    "installment_number": i,
                    "due_date": due_date,
                    "principal_amount": _money(p_amount),
                    "interest_amount": _money(i_amount),
                    "total_due": _money(p_amount + i_amount),
                })

            total_repayable = principal + total_interest

        else:  # REDUCING_BALANCE
            periods_per_year = PERIODS_PER_YEAR.get(frequency, Decimal("12"))
            period_rate = (annual_rate / Decimal("100")) / periods_per_year

            if period_rate == 0:
                installment_amount = _money(principal / n)
            else:
                factor = (1 + period_rate) ** n
                installment_amount = _money(principal * period_rate * factor / (factor - 1))

            balance = principal
            running_principal = Decimal("0.00")
            running_interest = Decimal("0.00")

            for i in range(1, n + 1):
                is_last = i == n
                interest_amount = _money(balance * period_rate)
                principal_amount = installment_amount - interest_amount

                if is_last:
                    principal_amount = principal - running_principal
                    total_due = principal_amount + interest_amount
                else:
                    total_due = installment_amount

                running_principal += principal_amount
                running_interest += interest_amount
                balance -= principal_amount

                due_date = (
                    start_date + timedelta(days=tenor_months * 30)
                    if frequency == LoanProduct.RepaymentFrequency.ONE_TIME
                    else start_date + timedelta(days=interval_days * i)
                )

                installments.append({
                    "installment_number": i,
                    "due_date": due_date,
                    "principal_amount": _money(principal_amount),
                    "interest_amount": _money(interest_amount),
                    "total_due": _money(total_due),
                })

            total_interest = running_interest
            total_repayable = principal + total_interest

        return {
            "installments": installments,
            "total_principal": _money(principal),
            "total_interest": _money(total_interest),
            "total_repayable": _money(total_repayable),
            "installment_count": n,
            "installment_amount": installments[0]["total_due"] if installments else Decimal("0.00"),
        }


class LoanRiskService:
    """
    Produces a deterministic, explainable "placeholder" credit score
    and risk band from the data Kobo actually has (verification
    status, account tenure, transaction history). This is designed
    to be swapped out for a real bureau/scoring integration later
    without changing any calling code - see LoanEligibilityService.
    """

    BASE_SCORE = 300
    MAX_SCORE = 850

    @staticmethod
    def _average_monthly_income(customer) -> Decimal:
        six_months_ago = timezone.now() - timedelta(days=180)

        credited = Transaction.objects.filter(
            destination_account__customer=customer,
            transaction_type__in=[Transaction.TransactionType.DEPOSIT, Transaction.TransactionType.TRANSFER],
            status=Transaction.Status.SUCCESS,
            created_at__gte=six_months_ago,
        ).aggregate(total=Sum("amount"))["total"] or Decimal("0.00")

        return _money(credited / Decimal("6"))

    @staticmethod
    def _account_age_months(customer) -> int:
        oldest_account = customer.accounts.order_by("created_at").first()
        if not oldest_account:
            return 0
        delta = timezone.now() - oldest_account.created_at
        return max(0, delta.days // 30)

    @staticmethod
    def _existing_loan_history(customer):
        completed = customer.loans.filter(status=Loan.Status.COMPLETED).count()
        overdue = customer.loans.filter(status=Loan.Status.OVERDUE).count()
        return completed, overdue

    @staticmethod
    def score(customer) -> dict:
        score = LoanRiskService.BASE_SCORE

        if customer.is_bvn_verified:
            score += 120
        if customer.is_nin_verified:
            score += 60

        account_age_months = LoanRiskService._account_age_months(customer)
        score += min(account_age_months * 5, 100)

        monthly_income = LoanRiskService._average_monthly_income(customer)
        if monthly_income > 0:
            score += min(int(monthly_income / Decimal("10000")), 150)

        completed_loans, overdue_loans = LoanRiskService._existing_loan_history(customer)
        score += min(completed_loans * 20, 80)
        score -= min(overdue_loans * 100, 300)

        score = max(LoanRiskService.BASE_SCORE, min(score, LoanRiskService.MAX_SCORE))

        if score >= 700:
            risk_level = Loan.RiskLevel.LOW
        elif score >= 500:
            risk_level = Loan.RiskLevel.MEDIUM
        else:
            risk_level = Loan.RiskLevel.HIGH

        return {
            "credit_score": score,
            "risk_level": risk_level,
            "monthly_income": monthly_income,
            "account_age_months": account_age_months,
            "completed_loans": completed_loans,
            "overdue_loans": overdue_loans,
        }


class LoanEligibilityService:
    """
    Decides whether a customer can take out a given loan product/amount,
    combining static KYC/account checks with LoanRiskService's score.
    """

    MIN_AGE_YEARS = 18
    MAX_DEBT_TO_INCOME = Decimal("0.50")

    @staticmethod
    def _age_years(customer) -> float:
        today = timezone.now().date()
        dob = customer.date_of_birth
        years = today.year - dob.year - ((today.month, today.day) < (dob.month, dob.day))
        return years

    @staticmethod
    def check_eligibility(customer, product: LoanProduct, amount: Decimal, tenor_months: int) -> dict:
        reasons = []
        risk = LoanRiskService.score(customer)

        if not (customer.is_bvn_verified and customer.is_nin_verified):
            reasons.append("Identity verification (BVN and NIN) must be completed first.")

        if LoanEligibilityService._age_years(customer) < LoanEligibilityService.MIN_AGE_YEARS:
            reasons.append("You must be at least 18 years old to apply for a loan.")

        if not customer.accounts.filter(status=Account.AccountStatus.ACTIVE).exists():
            reasons.append("You need at least one active account to apply for a loan.")

        if any(loan.is_in_progress for loan in customer.loans.all()):
            reasons.append("You already have a loan in progress.")

        if amount < product.min_amount or amount > product.max_amount:
            reasons.append(
                f"Amount must be between {product.min_amount} and {product.max_amount} for {product.name}."
            )

        if tenor_months < product.min_tenor_months or tenor_months > product.max_tenor_months:
            reasons.append(
                f"Tenor must be between {product.min_tenor_months} and {product.max_tenor_months} months."
            )

        monthly_income = risk["monthly_income"]

        if monthly_income <= 0:
            reasons.append("We couldn't establish a reliable income history from your account activity yet.")
            debt_to_income = None
        else:
            quote = LoanCalculatorService.build_schedule(
                principal=amount,
                annual_rate=product.interest_rate,
                tenor_months=tenor_months,
                interest_type=product.interest_type,
                frequency=LoanProduct.RepaymentFrequency.MONTHLY,
            )
            estimated_installment = quote["total_repayable"] / Decimal(tenor_months)
            debt_to_income = _money(estimated_installment / monthly_income) if monthly_income else None

            if debt_to_income is not None and debt_to_income > LoanEligibilityService.MAX_DEBT_TO_INCOME:
                reasons.append("The requested amount would exceed a healthy portion of your monthly income.")

            income_cap = monthly_income * Decimal("5")
            if amount > income_cap:
                reasons.append("The requested amount is high relative to your recent income history.")

        if risk["risk_level"] == Loan.RiskLevel.HIGH and risk["credit_score"] < 400:
            reasons.append("Your current risk profile does not meet our minimum lending threshold.")

        return {
            "is_eligible": len(reasons) == 0,
            "reasons": reasons,
            "credit_score": risk["credit_score"],
            "risk_level": risk["risk_level"],
            "monthly_income": monthly_income,
            "debt_to_income_ratio": debt_to_income,
        }


class LoanApprovalService:
    """
    Everything that happens on the "back office" side of a loan's
    life: review, approval/rejection, disbursement, and marking loans
    overdue/completed as repayments come in.
    """

    @staticmethod
    def _record_transition(loan: Loan, from_status, to_status, note="", changed_by=None):
        LoanStatusHistory.objects.create(
            loan=loan,
            from_status=from_status,
            to_status=to_status,
            note=note,
            changed_by=changed_by,
        )

    @staticmethod
    @transaction.atomic
    def approve(loan: Loan, approved_amount: Decimal, admin_user, note="", request=None) -> Loan:
        if loan.status not in (Loan.Status.SUBMITTED, Loan.Status.PENDING_REVIEW, Loan.Status.ELIGIBLE):
            raise LoanAlreadyReviewedException()

        if approved_amount <= 0 or approved_amount > loan.amount_requested:
            raise InvalidLoanAmountException("Approved amount must be greater than zero and not exceed the requested amount.")

        previous_status = loan.status
        loan.amount_approved = approved_amount
        loan.status = Loan.Status.APPROVED
        loan.reviewed_by = admin_user
        loan.reviewed_at = timezone.now()
        loan.approved_at = timezone.now()
        loan.save(update_fields=["amount_approved", "status", "reviewed_by", "reviewed_at", "approved_at", "updated_at"])

        LoanApprovalService._record_transition(loan, previous_status, loan.status, note, admin_user)

        AuditService.log(
            action=AuditLog.Action.LOAN_APPROVED,
            user=admin_user,
            description=f"Loan {loan.reference} approved for {approved_amount}.",
            metadata={"loan_id": str(loan.id), "amount_approved": str(approved_amount)},
            request=request,
        )

        NotificationService.send(
            user=loan.customer.user,
            title="Loan Approved",
            message=f"Your {loan.get_loan_type_display()} application for NGN {approved_amount} has been approved.",
            notification_type=Notification.NotificationType.SYSTEM,
        )

        return loan

    @staticmethod
    @transaction.atomic
    def reject(loan: Loan, reason: str, admin_user, request=None) -> Loan:
        if loan.status not in (Loan.Status.SUBMITTED, Loan.Status.PENDING_REVIEW, Loan.Status.ELIGIBLE):
            raise LoanAlreadyReviewedException()

        previous_status = loan.status
        loan.status = Loan.Status.REJECTED
        loan.rejection_reason = reason
        loan.reviewed_by = admin_user
        loan.reviewed_at = timezone.now()
        loan.save(update_fields=["status", "rejection_reason", "reviewed_by", "reviewed_at", "updated_at"])

        LoanApprovalService._record_transition(loan, previous_status, loan.status, reason, admin_user)

        AuditService.log(
            action=AuditLog.Action.LOAN_REJECTED,
            user=admin_user,
            description=f"Loan {loan.reference} rejected: {reason}",
            metadata={"loan_id": str(loan.id)},
            request=request,
        )

        NotificationService.send(
            user=loan.customer.user,
            title="Loan Application Declined",
            message=f"Your {loan.get_loan_type_display()} application was not approved: {reason}",
            notification_type=Notification.NotificationType.SYSTEM,
        )

        return loan

    @staticmethod
    @transaction.atomic
    def disburse(loan: Loan, admin_user, request=None) -> Loan:
        if loan.status != Loan.Status.APPROVED:
            raise InvalidLoanStatusTransitionException("Only approved loans can be disbursed.")

        amount = loan.amount_approved
        processing_fee = _money(amount * (loan.processing_fee_rate / Decimal("100")))
        disbursed_amount = amount - processing_fee

        quote = LoanCalculatorService.build_schedule(
            principal=amount,
            annual_rate=loan.interest_rate,
            tenor_months=loan.tenor_months,
            interest_type=loan.interest_type,
            frequency=loan.repayment_frequency,
        )

        LedgerService.deposit(
            account=loan.disbursement_account,
            amount=disbursed_amount,
            description=f"Loan disbursement - {loan.reference}",
            request=request,
        )

        schedules = [
            LoanRepaymentSchedule(
                loan=loan,
                installment_number=item["installment_number"],
                due_date=item["due_date"],
                principal_amount=item["principal_amount"],
                interest_amount=item["interest_amount"],
                total_due=item["total_due"],
            )
            for item in quote["installments"]
        ]
        LoanRepaymentSchedule.objects.bulk_create(schedules)

        previous_status = loan.status
        loan.status = Loan.Status.ACTIVE
        loan.processing_fee = processing_fee
        loan.total_interest = quote["total_interest"]
        loan.total_repayable = quote["total_repayable"]
        loan.outstanding_balance = quote["total_repayable"]
        loan.disbursed_at = timezone.now()
        loan.due_at = timezone.now() + timedelta(days=(quote["installments"][-1]["due_date"] - timezone.now().date()).days)
        loan.save(update_fields=[
            "status", "processing_fee", "total_interest", "total_repayable",
            "outstanding_balance", "disbursed_at", "due_at", "updated_at",
        ])

        LoanApprovalService._record_transition(loan, previous_status, loan.status, "Loan disbursed.", admin_user)

        AuditService.log(
            action=AuditLog.Action.LOAN_DISBURSED,
            user=admin_user,
            description=f"Loan {loan.reference} disbursed: NGN {disbursed_amount} to {loan.disbursement_account.account_number}.",
            metadata={"loan_id": str(loan.id), "disbursed_amount": str(disbursed_amount), "processing_fee": str(processing_fee)},
            request=request,
        )

        NotificationService.send(
            user=loan.customer.user,
            title="Loan Disbursed",
            message=f"NGN {disbursed_amount} has been credited to your account {loan.disbursement_account.account_number}.",
            notification_type=Notification.NotificationType.TRANSACTION,
        )

        return loan

    @staticmethod
    @transaction.atomic
    def apply_repayment(loan: Loan, repayment: LoanRepayment):
        """
        Applies a successful repayment against the loan's outstanding
        schedule, oldest installment first, and updates loan-level
        totals/status accordingly.
        """
        remaining = repayment.amount

        schedules = loan.schedules.filter(
            status__in=[LoanRepaymentSchedule.Status.PENDING, LoanRepaymentSchedule.Status.PARTIALLY_PAID, LoanRepaymentSchedule.Status.OVERDUE]
        ).order_by("installment_number")

        for schedule in schedules:
            if remaining <= 0:
                break

            balance_due = schedule.balance_due
            applied = min(balance_due, remaining)

            schedule.amount_paid += applied
            remaining -= applied

            if schedule.amount_paid >= schedule.total_due:
                schedule.status = LoanRepaymentSchedule.Status.PAID
                schedule.paid_at = timezone.now()
            else:
                schedule.status = LoanRepaymentSchedule.Status.PARTIALLY_PAID

            schedule.save(update_fields=["amount_paid", "status", "paid_at", "updated_at"])

        loan.total_repaid += repayment.amount
        loan.outstanding_balance = max(Decimal("0.00"), loan.outstanding_balance - repayment.amount)

        previous_status = loan.status
        if loan.outstanding_balance <= 0:
            loan.status = Loan.Status.COMPLETED
            loan.completed_at = timezone.now()
        elif loan.status == Loan.Status.OVERDUE:
            loan.status = Loan.Status.ACTIVE

        loan.save(update_fields=["total_repaid", "outstanding_balance", "status", "completed_at", "updated_at"])

        if previous_status != loan.status:
            LoanApprovalService._record_transition(loan, previous_status, loan.status, "Updated by repayment.")

        return loan

    @staticmethod
    def mark_overdue_loans():
        """
        Intended to run on a schedule (e.g. daily via a management
        command / celery beat). Flags active loans with a past-due
        installment as OVERDUE and applies penalty interest.
        """
        today = timezone.now().date()
        overdue_schedules = LoanRepaymentSchedule.objects.filter(
            due_date__lt=today,
            status__in=[LoanRepaymentSchedule.Status.PENDING, LoanRepaymentSchedule.Status.PARTIALLY_PAID],
        ).select_related("loan")

        touched_loans = set()

        for schedule in overdue_schedules:
            loan = schedule.loan
            grace_cutoff = schedule.due_date + timedelta(days=loan.product.grace_period_days)

            if today <= grace_cutoff:
                continue

            days_overdue = (today - grace_cutoff).days
            penalty = _money(schedule.balance_due * (loan.penalty_rate / Decimal("100")) * days_overdue)

            if penalty != schedule.penalty_amount:
                schedule.penalty_amount = penalty
                schedule.total_due = schedule.principal_amount + schedule.interest_amount + penalty
                schedule.status = LoanRepaymentSchedule.Status.OVERDUE
                schedule.save(update_fields=["penalty_amount", "total_due", "status", "updated_at"])

            if loan.status == Loan.Status.ACTIVE:
                loan.status = Loan.Status.OVERDUE
                loan.save(update_fields=["status", "updated_at"])
                LoanApprovalService._record_transition(loan, Loan.Status.ACTIVE, Loan.Status.OVERDUE, "Installment past grace period.")
                touched_loans.add(loan.id)

        return len(touched_loans)


class LoanService:
    """
    Customer-facing orchestration: applying for a loan, viewing
    history, cancelling a pending application, and repaying.
    """

    @staticmethod
    def get_active_products():
        return LoanProduct.objects.filter(is_active=True).order_by("loan_type")

    @staticmethod
    def get_product(loan_type: str) -> LoanProduct:
        try:
            return LoanProduct.objects.get(loan_type=loan_type, is_active=True)
        except LoanProduct.DoesNotExist:
            raise LoanProductNotFoundException()

    @staticmethod
    def calculate(loan_type: str, amount: Decimal, tenor_months: int) -> dict:
        product = LoanService.get_product(loan_type)

        if amount < product.min_amount or amount > product.max_amount:
            raise InvalidLoanAmountException()

        if tenor_months < product.min_tenor_months or tenor_months > product.max_tenor_months:
            raise InvalidLoanTenorException()

        quote = LoanCalculatorService.build_schedule(
            principal=amount,
            annual_rate=product.interest_rate,
            tenor_months=tenor_months,
            interest_type=product.interest_type,
            frequency=product.default_repayment_frequency,
        )
        quote["processing_fee"] = _money(amount * (product.processing_fee_rate / Decimal("100")))
        quote["product"] = product
        return quote

    @staticmethod
    def check_eligibility(customer, loan_type: str, amount: Decimal, tenor_months: int) -> dict:
        product = LoanService.get_product(loan_type)
        return LoanEligibilityService.check_eligibility(customer, product, amount, tenor_months)

    @staticmethod
    @transaction.atomic
    def apply(customer, disbursement_account: Account, loan_type: str, amount: Decimal, tenor_months: int, purpose: str, request=None) -> Loan:
        if any(loan.is_in_progress for loan in customer.loans.select_for_update()):
            raise ActiveLoanExistsException()

        product = LoanService.get_product(loan_type)
        eligibility = LoanEligibilityService.check_eligibility(customer, product, amount, tenor_months)

        if not eligibility["is_eligible"]:
            raise LoanNotEligibleException("; ".join(eligibility["reasons"]) or None)

        loan = Loan.objects.create(
            reference=generate_loan_reference(),
            customer=customer,
            product=product,
            disbursement_account=disbursement_account,
            loan_type=loan_type,
            purpose=purpose,
            amount_requested=amount,
            tenor_months=tenor_months,
            interest_type=product.interest_type,
            interest_rate=product.interest_rate,
            repayment_frequency=product.default_repayment_frequency,
            penalty_rate=product.penalty_rate,
            processing_fee_rate=product.processing_fee_rate,
            status=Loan.Status.ELIGIBLE,
            monthly_income_snapshot=eligibility["monthly_income"],
            debt_to_income_ratio=eligibility["debt_to_income_ratio"],
            credit_score=eligibility["credit_score"],
            risk_level=eligibility["risk_level"],
            submitted_at=timezone.now(),
        )

        LoanApprovalService._record_transition(loan, "", loan.status, "Application submitted and auto-screened as eligible.")

        AuditService.log(
            action=AuditLog.Action.LOAN_APPLIED,
            user=customer.user,
            description=f"Loan application {loan.reference} submitted for {amount}.",
            metadata={"loan_id": str(loan.id), "loan_type": loan_type, "amount": str(amount)},
            request=request,
        )

        NotificationService.send(
            user=customer.user,
            title="Loan Application Received",
            message=f"Your {product.name} application for NGN {amount} is being reviewed.",
            notification_type=Notification.NotificationType.SYSTEM,
        )

        return loan

    @staticmethod
    def get_loans(customer):
        return (
            Loan.objects
            .select_related("product", "disbursement_account")
            .filter(customer=customer)
        )

    @staticmethod
    def get_loan(customer, loan_id) -> Loan:
        try:
            return (
                Loan.objects
                .select_related("product", "disbursement_account", "customer")
                .get(id=loan_id, customer=customer)
            )
        except Loan.DoesNotExist:
            raise LoanNotFoundException()

    @staticmethod
    def get_current_loan(customer):
        return (
            Loan.objects
            .select_related("product", "disbursement_account")
            .filter(customer=customer)
            .exclude(status__in=[Loan.Status.COMPLETED, Loan.Status.REJECTED, Loan.Status.CANCELLED])
            .order_by("-created_at")
            .first()
        )

    @staticmethod
    @transaction.atomic
    def cancel(customer, loan_id, request=None) -> Loan:
        loan = LoanService.get_loan(customer, loan_id)

        if loan.status not in (Loan.Status.SUBMITTED, Loan.Status.PENDING_REVIEW, Loan.Status.ELIGIBLE):
            raise InvalidLoanStatusTransitionException("Only loans awaiting review can be cancelled.")

        previous_status = loan.status
        loan.status = Loan.Status.CANCELLED
        loan.cancelled_at = timezone.now()
        loan.save(update_fields=["status", "cancelled_at", "updated_at"])

        LoanApprovalService._record_transition(loan, previous_status, loan.status, "Cancelled by customer.")

        AuditService.log(
            action=AuditLog.Action.LOAN_CANCELLED,
            user=customer.user,
            description=f"Loan application {loan.reference} cancelled by customer.",
            metadata={"loan_id": str(loan.id)},
            request=request,
        )

        return loan

    @staticmethod
    @transaction.atomic
    def repay(customer, loan_id, source_account: Account, amount: Decimal, request=None) -> LoanRepayment:
        loan = LoanService.get_loan(customer, loan_id)

        if loan.status not in (Loan.Status.ACTIVE, Loan.Status.OVERDUE):
            raise InvalidLoanStatusTransitionException("This loan is not currently active for repayment.")

        if amount <= 0:
            raise InvalidLoanAmountException("Repayment amount must be greater than zero.")

        if amount > loan.outstanding_balance:
            raise LoanRepaymentExceedsBalanceException()

        ledger_transaction = LedgerService.withdraw(
            account=source_account,
            amount=amount,
            description=f"Loan repayment - {loan.reference}",
            request=request,
        )

        repayment = LoanRepayment.objects.create(
            reference=generate_repayment_reference(),
            loan=loan,
            source_account=source_account,
            ledger_transaction=ledger_transaction,
            amount=amount,
            method=LoanRepayment.Method.WALLET,
            status=LoanRepayment.Status.SUCCESS,
        )

        LoanApprovalService.apply_repayment(loan, repayment)

        AuditService.log(
            action=AuditLog.Action.LOAN_REPAID,
            user=customer.user,
            description=f"Repayment of {amount} applied to loan {loan.reference}.",
            metadata={"loan_id": str(loan.id), "repayment_id": str(repayment.id), "amount": str(amount)},
            request=request,
        )

        NotificationService.send(
            user=customer.user,
            title="Loan Repayment Successful",
            message=f"NGN {amount} was applied to your loan {loan.reference}. Outstanding balance: NGN {loan.outstanding_balance}.",
            notification_type=Notification.NotificationType.TRANSACTION,
        )

        return repayment

    @staticmethod
    def get_schedule(customer, loan_id):
        loan = LoanService.get_loan(customer, loan_id)
        return loan.schedules.all().order_by("installment_number")

    @staticmethod
    def get_repayments(customer, loan_id):
        loan = LoanService.get_loan(customer, loan_id)
        return loan.repayments.all().order_by("-created_at")

from decimal import Decimal

from django.test import TestCase
from django.utils import timezone

from apps.accounts.models import Account
from apps.accounts.utils import generate_account_name, generate_account_number
from apps.customers.models import Customer
from apps.transactions.services import LedgerService
from apps.users.models import User

from .exceptions import ActiveLoanExistsException, LoanNotEligibleException
from .models import Loan
from .services import LoanApprovalService, LoanCalculatorService, LoanService


class LoanCalculatorServiceTests(TestCase):

    def test_flat_rate_schedule_totals_match_principal_plus_interest(self):
        quote = LoanCalculatorService.build_schedule(
            principal=Decimal("120000.00"),
            annual_rate=Decimal("12.00"),
            tenor_months=6,
            interest_type="FLAT",
            frequency="MONTHLY",
        )
        total_paid = sum(item["total_due"] for item in quote["installments"])
        self.assertEqual(quote["installment_count"], 6)
        self.assertEqual(total_paid, quote["total_repayable"])
        self.assertEqual(quote["total_principal"], Decimal("120000.00"))

    def test_reducing_balance_schedule_pays_down_principal_exactly(self):
        quote = LoanCalculatorService.build_schedule(
            principal=Decimal("100000.00"),
            annual_rate=Decimal("24.00"),
            tenor_months=12,
            interest_type="REDUCING_BALANCE",
            frequency="MONTHLY",
        )
        total_principal_paid = sum(item["principal_amount"] for item in quote["installments"])
        self.assertEqual(total_principal_paid, Decimal("100000.00"))
        self.assertEqual(len(quote["installments"]), 12)


class LoanLifecycleTests(TestCase):
    """
    End-to-end coverage of apply -> approve -> disburse -> repay,
    exercising the real services (no mocking) against sqlite.
    """

    def setUp(self):
        self.user = User.objects.create(
            email="loan.customer@kobo.dev",
            username="loan_customer",
            role=User.Role.CUSTOMER,
            is_email_verified=True,
        )
        self.admin = User.objects.create(
            email="loan.admin@kobo.dev",
            username="loan_admin",
            role=User.Role.ADMIN,
        )
        self.customer = Customer.objects.create(
            user=self.user,
            first_name="Ada",
            last_name="Lovelace",
            date_of_birth=timezone.datetime(1995, 5, 4).date(),
            bvn="12345678901",
            nin="10987654321",
            phone_number="08012345678",
            address="Lagos, Nigeria",
            verification_status=Customer.VerificationStatus.VERIFIED,
            is_bvn_verified=True,
            is_nin_verified=True,
        )
        self.account = Account.objects.create(
            customer=self.customer,
            account_number=generate_account_number(),
            account_name=generate_account_name(self.customer),
            account_type=Account.AccountType.SAVINGS,
            is_primary=True,
        )
        for _ in range(6):
            LedgerService.deposit(self.account, Decimal("150000.00"), description="Salary")
        self.account.refresh_from_db()

    def _apply(self, amount=Decimal("100000.00"), tenor=6):
        return LoanService.apply(
            customer=self.customer,
            disbursement_account=self.account,
            loan_type="PERSONAL",
            amount=amount,
            tenor_months=tenor,
            purpose="Home renovation",
        )

    def test_customer_with_income_history_is_eligible(self):
        result = LoanService.check_eligibility(self.customer, "PERSONAL", Decimal("100000.00"), 6)
        self.assertTrue(result["is_eligible"])
        self.assertEqual(result["monthly_income"], Decimal("150000.00"))

    def test_unverified_customer_is_not_eligible(self):
        self.customer.is_bvn_verified = False
        self.customer.save()
        result = LoanService.check_eligibility(self.customer, "PERSONAL", Decimal("50000.00"), 6)
        self.assertFalse(result["is_eligible"])

    def test_apply_rejects_amount_outside_product_range(self):
        with self.assertRaises(LoanNotEligibleException):
            self._apply(amount=Decimal("10000000.00"))

    def test_cannot_have_two_loans_in_progress(self):
        self._apply()
        with self.assertRaises(ActiveLoanExistsException):
            self._apply()

    def test_full_lifecycle_apply_approve_disburse_repay(self):
        loan = self._apply()
        self.assertEqual(loan.status, Loan.Status.ELIGIBLE)

        loan = LoanApprovalService.approve(loan, Decimal("100000.00"), self.admin)
        self.assertEqual(loan.status, Loan.Status.APPROVED)

        balance_before = self.account.available_balance
        loan = LoanApprovalService.disburse(loan, self.admin)
        self.account.refresh_from_db()

        self.assertEqual(loan.status, Loan.Status.ACTIVE)
        self.assertEqual(loan.schedules.count(), 6)
        expected_credit = loan.amount_approved - loan.processing_fee
        self.assertEqual(self.account.available_balance, balance_before + expected_credit)

        # Pay every installment in full.
        for schedule in loan.schedules.order_by("installment_number"):
            LoanService.repay(self.customer, loan.id, self.account, schedule.balance_due)

        loan.refresh_from_db()
        self.assertEqual(loan.status, Loan.Status.COMPLETED)
        self.assertEqual(loan.outstanding_balance, Decimal("0.00"))
        self.assertEqual(loan.total_repaid, loan.total_repayable)

    def test_cancel_only_allowed_before_review(self):
        loan = self._apply()
        loan = LoanService.cancel(self.customer, loan.id)
        self.assertEqual(loan.status, Loan.Status.CANCELLED)

    def test_repayment_requires_correct_pin_once_customer_has_set_one(self):
        loan = self._apply()
        loan = LoanApprovalService.approve(loan, Decimal("100000.00"), self.admin)
        loan = LoanApprovalService.disburse(loan, self.admin)

        self.customer.set_transaction_pin("1234")
        self.customer.save(update_fields=["transaction_pin_hash"])

        from rest_framework.test import APIClient
        client = APIClient()
        client.force_authenticate(user=self.user)

        first_due = loan.schedules.order_by("installment_number").first().total_due

        # No PIN supplied -> rejected.
        response = client.post(f"/api/v1/loans/{loan.id}/repay/", {
            "account_id": str(self.account.id), "amount": str(first_due),
        }, format="json")
        self.assertEqual(response.status_code, 400)

        # Wrong PIN -> rejected.
        response = client.post(f"/api/v1/loans/{loan.id}/repay/", {
            "account_id": str(self.account.id), "amount": str(first_due), "pin": "0000",
        }, format="json")
        self.assertEqual(response.status_code, 400)

        # Correct PIN -> succeeds.
        response = client.post(f"/api/v1/loans/{loan.id}/repay/", {
            "account_id": str(self.account.id), "amount": str(first_due), "pin": "1234",
        }, format="json")
        self.assertEqual(response.status_code, 200)

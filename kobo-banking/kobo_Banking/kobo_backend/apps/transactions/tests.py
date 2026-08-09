from decimal import Decimal

from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient

from apps.accounts.models import Account
from apps.accounts.utils import generate_account_name, generate_account_number
from apps.customers.models import Customer
from apps.transactions.services import LedgerService
from apps.users.models import User


class TransferTests(TestCase):

    def setUp(self):
        self.client = APIClient()

        self.sender_user = User.objects.create(
            email="sender@kobo.dev", username="sender", role=User.Role.CUSTOMER, is_email_verified=True,
        )
        self.sender_customer = Customer.objects.create(
            user=self.sender_user, first_name="Sender", last_name="One",
            date_of_birth=timezone.datetime(1994, 1, 1).date(),
            bvn="10000000001", nin="20000000001", phone_number="08010000001", address="Lagos",
            verification_status=Customer.VerificationStatus.VERIFIED,
            is_bvn_verified=True, is_nin_verified=True,
        )
        self.sender_account = Account.objects.create(
            customer=self.sender_customer, account_number=generate_account_number(),
            account_name=generate_account_name(self.sender_customer),
            account_type=Account.AccountType.SAVINGS, is_primary=True,
        )
        LedgerService.deposit(self.sender_account, Decimal("100000.00"), description="Funding")

        self.receiver_user = User.objects.create(
            email="receiver@kobo.dev", username="receiver", role=User.Role.CUSTOMER, is_email_verified=True,
        )
        self.receiver_customer = Customer.objects.create(
            user=self.receiver_user, first_name="Receiver", last_name="Two",
            date_of_birth=timezone.datetime(1994, 1, 1).date(),
            bvn="10000000002", nin="20000000002", phone_number="08010000002", address="Lagos",
            verification_status=Customer.VerificationStatus.VERIFIED,
            is_bvn_verified=True, is_nin_verified=True,
        )
        self.receiver_account = Account.objects.create(
            customer=self.receiver_customer, account_number=generate_account_number(),
            account_name=generate_account_name(self.receiver_customer),
            account_type=Account.AccountType.SAVINGS, is_primary=True,
        )

        self.client.force_authenticate(user=self.sender_user)

    def test_transfer_moves_money_between_accounts(self):
        response = self.client.post("/api/v1/transactions/transfer/", {
            "source_account": self.sender_account.account_number,
            "destination_account": self.receiver_account.account_number,
            "amount": "5000.00",
        }, format="json")
        self.assertEqual(response.status_code, 201)

        self.sender_account.refresh_from_db()
        self.receiver_account.refresh_from_db()
        self.assertEqual(self.sender_account.available_balance, Decimal("95000.00"))
        self.assertEqual(self.receiver_account.available_balance, Decimal("5000.00"))

    def test_cannot_transfer_from_an_account_you_do_not_own(self):
        response = self.client.post("/api/v1/transactions/transfer/", {
            "source_account": self.receiver_account.account_number,
            "destination_account": self.sender_account.account_number,
            "amount": "1000.00",
        }, format="json")
        self.assertEqual(response.status_code, 403)

    def test_transfer_requires_correct_pin_once_set(self):
        self.sender_customer.set_transaction_pin("4321")
        self.sender_customer.save(update_fields=["transaction_pin_hash"])

        # No PIN -> rejected, and no money should move.
        response = self.client.post("/api/v1/transactions/transfer/", {
            "source_account": self.sender_account.account_number,
            "destination_account": self.receiver_account.account_number,
            "amount": "1000.00",
        }, format="json")
        self.assertEqual(response.status_code, 400)

        # Wrong PIN -> rejected.
        response = self.client.post("/api/v1/transactions/transfer/", {
            "source_account": self.sender_account.account_number,
            "destination_account": self.receiver_account.account_number,
            "amount": "1000.00", "pin": "0000",
        }, format="json")
        self.assertEqual(response.status_code, 400)

        self.sender_account.refresh_from_db()
        self.assertEqual(self.sender_account.available_balance, Decimal("100000.00"))

        # Correct PIN -> succeeds.
        response = self.client.post("/api/v1/transactions/transfer/", {
            "source_account": self.sender_account.account_number,
            "destination_account": self.receiver_account.account_number,
            "amount": "1000.00", "pin": "4321",
        }, format="json")
        self.assertEqual(response.status_code, 201)

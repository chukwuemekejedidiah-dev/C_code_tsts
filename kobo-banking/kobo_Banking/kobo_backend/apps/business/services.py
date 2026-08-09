from decimal import Decimal

from django.db import transaction
from django.utils import timezone

from apps.accounts.validators import validate_account_status
from apps.audit.models import AuditLog
from apps.audit.services import AuditService
from apps.customers.models import Customer
from apps.notifications.models import Notification
from apps.notifications.services import NotificationService
from apps.transactions.exceptions import (
    InsufficientBalanceException,
    DebitsBlockedException,
    CreditsBlockedException,
    SameAccountTransferException,
)
from apps.transactions.services import LedgerService
from apps.transactions.utils import generate_transaction_reference

from .exceptions import (
    BusinessNotFoundException,
    DuplicateBusinessRegistrationException,
    EmployeeNotFoundException,
    InvalidPayrollStateException,
    EmptyPayrollRunException,
)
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
from .utils import generate_business_account_number, generate_business_account_name


# --------------------------------------------------
# Business registration & profile
# --------------------------------------------------

class BusinessService:

    @staticmethod
    @transaction.atomic
    def register_business(customer: Customer, validated_data: dict) -> Business:
        """
        Registers a new business under a customer and opens its
        default current account, in one atomic step - mirroring how
        AuthService.register_customer opens a default personal
        account on signup.
        """

        if Business.objects.filter(
            cac_registration_number=validated_data["cac_registration_number"]
        ).exists():
            raise DuplicateBusinessRegistrationException()

        business = Business.objects.create(owner=customer, **validated_data)

        BusinessAccountService.create_default_account(business)

        AuditService.log(
            action=AuditLog.Action.BUSINESS_REGISTERED,
            user=customer.user,
            description=f"Business '{business.name}' registered.",
            metadata={"business_id": str(business.id)},
        )

        return business

    @staticmethod
    def get_businesses(customer: Customer):
        return Business.objects.filter(owner=customer)

    @staticmethod
    def get_business(customer: Customer, business_id) -> Business:
        try:
            return Business.objects.get(id=business_id, owner=customer)
        except Business.DoesNotExist:
            raise BusinessNotFoundException()


# --------------------------------------------------
# Business Accounts
# --------------------------------------------------

class BusinessAccountService:

    @staticmethod
    def create_default_account(business: Business) -> BusinessAccount:
        return BusinessAccount.objects.create(
            business=business,
            account_number=generate_business_account_number(),
            account_name=generate_business_account_name(business),
            account_type=BusinessAccount.AccountType.CURRENT,
            currency=BusinessAccount.Currency.NGN,
            is_primary=True,
        )

    @staticmethod
    def get_accounts(business: Business):
        return BusinessAccount.objects.filter(business=business)

    @staticmethod
    def get_account(business: Business, account_number: str) -> BusinessAccount:
        try:
            return BusinessAccount.objects.get(business=business, account_number=account_number)
        except BusinessAccount.DoesNotExist:
            raise BusinessNotFoundException("Business account not found.")


# --------------------------------------------------
# Business Ledger
#
# Reuses (does not reimplement) amount validation, account-status
# validation, exception types, and reference generation from
# apps.transactions and apps.accounts - only the account/transaction
# model classes differ, since BusinessAccount/BusinessTransaction are
# kept as distinct tables from the personal ledger.
# --------------------------------------------------

class BusinessLedgerService:

    @staticmethod
    @transaction.atomic
    def deposit(account: BusinessAccount, amount: Decimal, description="Cash Deposit", request=None) -> BusinessTransaction:

        LedgerService._validate_amount(amount)

        account = BusinessAccount.objects.select_for_update().get(pk=account.pk)

        validate_account_status(account)

        if account.is_credit_blocked:
            raise CreditsBlockedException()

        balance_before = account.available_balance

        account.available_balance += amount
        account.ledger_balance += amount
        account.last_transaction_at = timezone.now()
        account.save(update_fields=["available_balance", "ledger_balance", "last_transaction_at", "updated_at"])

        txn = BusinessTransaction.objects.create(
            reference=generate_transaction_reference(),
            destination_account=account,
            transaction_type=BusinessTransaction.TransactionType.DEPOSIT,
            amount=amount,
            description=description,
            narration=description,
            balance_before=balance_before,
            balance_after=account.available_balance,
            status=BusinessTransaction.Status.SUCCESS,
        )

        AuditService.log(
            action=AuditLog.Action.DEPOSIT,
            user=account.business.owner.user,
            description=f"Business deposit of {amount} to {account.account_number}",
            metadata={"reference": txn.reference, "amount": str(amount), "business_id": str(account.business_id)},
            request=request,
        )

        NotificationService.send(
            user=account.business.owner.user,
            title="Deposit Received",
            message=f"NGN {amount} was credited to business account {account.account_number}.",
            notification_type=Notification.NotificationType.TRANSACTION,
        )

        return txn

    @staticmethod
    @transaction.atomic
    def withdraw(account: BusinessAccount, amount: Decimal, description="Cash Withdrawal", request=None) -> BusinessTransaction:

        LedgerService._validate_amount(amount)

        account = BusinessAccount.objects.select_for_update().get(pk=account.pk)

        validate_account_status(account)

        if account.is_debit_blocked:
            raise DebitsBlockedException()

        if account.available_balance < amount:
            raise InsufficientBalanceException()

        balance_before = account.available_balance

        account.available_balance -= amount
        account.ledger_balance -= amount
        account.last_transaction_at = timezone.now()
        account.save(update_fields=["available_balance", "ledger_balance", "last_transaction_at", "updated_at"])

        txn = BusinessTransaction.objects.create(
            reference=generate_transaction_reference(),
            source_account=account,
            transaction_type=BusinessTransaction.TransactionType.WITHDRAWAL,
            amount=amount,
            description=description,
            narration=description,
            balance_before=balance_before,
            balance_after=account.available_balance,
            status=BusinessTransaction.Status.SUCCESS,
        )

        AuditService.log(
            action=AuditLog.Action.WITHDRAWAL,
            user=account.business.owner.user,
            description=f"Business withdrawal of {amount} from {account.account_number}",
            metadata={"reference": txn.reference, "amount": str(amount), "business_id": str(account.business_id)},
            request=request,
        )

        NotificationService.send(
            user=account.business.owner.user,
            title="Withdrawal Successful",
            message=f"NGN {amount} was debited from business account {account.account_number}.",
            notification_type=Notification.NotificationType.TRANSACTION,
        )

        return txn

    @staticmethod
    @transaction.atomic
    def transfer(source_account: BusinessAccount, destination_account: BusinessAccount, amount: Decimal,
                 description="Business Transfer", request=None) -> BusinessTransaction:

        LedgerService._validate_amount(amount)

        if source_account.pk == destination_account.pk:
            raise SameAccountTransferException()

        pks = sorted([source_account.pk, destination_account.pk])
        locked = BusinessAccount.objects.select_for_update().filter(pk__in=pks)
        account_map = {a.pk: a for a in locked}

        source = account_map[source_account.pk]
        destination = account_map[destination_account.pk]

        validate_account_status(source)
        validate_account_status(destination)

        if source.is_debit_blocked:
            raise DebitsBlockedException("Debits are blocked on the source account.")

        if destination.is_credit_blocked:
            raise CreditsBlockedException("Credits are blocked on the destination account.")

        if source.available_balance < amount:
            raise InsufficientBalanceException()

        balance_before = source.available_balance

        source.available_balance -= amount
        source.ledger_balance -= amount
        source.last_transaction_at = timezone.now()

        destination.available_balance += amount
        destination.ledger_balance += amount
        destination.last_transaction_at = timezone.now()

        source.save(update_fields=["available_balance", "ledger_balance", "last_transaction_at", "updated_at"])
        destination.save(update_fields=["available_balance", "ledger_balance", "last_transaction_at", "updated_at"])

        txn = BusinessTransaction.objects.create(
            reference=generate_transaction_reference(),
            source_account=source,
            destination_account=destination,
            transaction_type=BusinessTransaction.TransactionType.TRANSFER,
            amount=amount,
            description=description,
            narration=description,
            balance_before=balance_before,
            balance_after=source.available_balance,
            status=BusinessTransaction.Status.SUCCESS,
        )

        AuditService.log(
            action=AuditLog.Action.TRANSFER,
            user=source.business.owner.user,
            description=f"Business transfer of {amount} from {source.account_number} to {destination.account_number}",
            metadata={"reference": txn.reference, "amount": str(amount)},
            request=request,
        )

        NotificationService.send(
            user=source.business.owner.user,
            title="Transfer Sent",
            message=f"NGN {amount} was sent to account {destination.account_number}.",
            notification_type=Notification.NotificationType.TRANSACTION,
        )

        return txn


# --------------------------------------------------
# Employees
# --------------------------------------------------

class EmployeeService:

    @staticmethod
    def create_employee(business: Business, validated_data: dict) -> Employee:
        return Employee.objects.create(business=business, **validated_data)

    @staticmethod
    def get_employees(business: Business):
        return Employee.objects.filter(business=business)

    @staticmethod
    def get_employee(business: Business, employee_id) -> Employee:
        try:
            return Employee.objects.get(business=business, id=employee_id)
        except Employee.DoesNotExist:
            raise EmployeeNotFoundException()

    @staticmethod
    def update_employee(business: Business, employee_id, validated_data: dict) -> Employee:
        employee = EmployeeService.get_employee(business, employee_id)
        for field, value in validated_data.items():
            setattr(employee, field, value)
        employee.save()
        return employee

    @staticmethod
    def delete_employee(business: Business, employee_id):
        employee = EmployeeService.get_employee(business, employee_id)
        employee.delete()


# --------------------------------------------------
# Payroll
# --------------------------------------------------

class PayrollService:

    @staticmethod
    def create_payroll_run(business: Business, validated_data: dict) -> PayrollRun:
        return PayrollRun.objects.create(business=business, **validated_data)

    @staticmethod
    def get_payroll_runs(business: Business):
        return PayrollRun.objects.filter(business=business)

    @staticmethod
    def get_payroll_run(business: Business, run_id) -> PayrollRun:
        try:
            return PayrollRun.objects.get(business=business, id=run_id)
        except PayrollRun.DoesNotExist:
            raise InvalidPayrollStateException("Payroll run not found.")

    @staticmethod
    @transaction.atomic
    def process_payroll_run(business: Business, run_id, request=None) -> PayrollRun:
        """
        Processes a DRAFT payroll run: debits the business's primary
        account for the total net pay, creates one PAYROLL-type
        BusinessTransaction + Payslip per active employee, and marks
        the run COMPLETED. Reuses BusinessLedgerService's withdrawal
        path for the funding debit rather than writing new balance
        logic.
        """

        run = PayrollService.get_payroll_run(business, run_id)

        if run.status != PayrollRun.Status.DRAFT:
            raise InvalidPayrollStateException()

        employees = Employee.objects.filter(business=business, employment_status=Employee.EmploymentStatus.ACTIVE)

        if not employees.exists():
            raise EmptyPayrollRunException()

        run.status = PayrollRun.Status.PROCESSING
        run.save(update_fields=["status", "updated_at"])

        account = BusinessAccount.objects.select_for_update().get(business=business, is_primary=True)

        total_gross = sum((e.monthly_salary for e in employees), Decimal("0.00"))
        # Flat-rate placeholder deduction model: 7.5% statutory
        # deduction per employee. Swappable for a real tax engine
        # later without touching the ledger/payslip logic below.
        deduction_rate = Decimal("0.075")

        total_deductions = Decimal("0.00")
        total_net = Decimal("0.00")
        payslip_rows = []

        for employee in employees:
            deductions = (employee.monthly_salary * deduction_rate).quantize(Decimal("0.01"))
            net = employee.monthly_salary - deductions
            total_deductions += deductions
            total_net += net
            payslip_rows.append((employee, employee.monthly_salary, deductions, net))

        if account.available_balance < total_net:
            run.status = PayrollRun.Status.FAILED
            run.save(update_fields=["status", "updated_at"])
            raise InsufficientBalanceException(
                "Business account balance is insufficient to fund this payroll run."
            )

        funding_txn = BusinessLedgerService.withdraw(
            account=account,
            amount=total_net,
            description=f"Payroll {run.period_start} - {run.period_end}",
            request=request,
        )
        funding_txn.transaction_type = BusinessTransaction.TransactionType.PAYROLL
        funding_txn.payroll_run = run
        funding_txn.save(update_fields=["transaction_type", "payroll_run", "updated_at"])

        for employee, gross, deductions, net in payslip_rows:
            Payslip.objects.create(
                payroll_run=run,
                employee=employee,
                gross_amount=gross,
                deductions=deductions,
                net_amount=net,
                status=Payslip.Status.PAID,
                paid_at=timezone.now(),
            )

        run.status = PayrollRun.Status.COMPLETED
        run.total_gross = total_gross
        run.total_deductions = total_deductions
        run.total_net = total_net
        run.processed_at = timezone.now()
        run.save(update_fields=["status", "total_gross", "total_deductions", "total_net", "processed_at", "updated_at"])

        AuditService.log(
            action=AuditLog.Action.PAYROLL_PROCESSED,
            user=business.owner.user,
            description=f"Payroll run {run.id} processed for {employees.count()} employee(s).",
            metadata={"run_id": str(run.id), "total_net": str(total_net)},
            request=request,
        )

        NotificationService.send(
            user=business.owner.user,
            title="Payroll Processed",
            message=f"Payroll for {run.period_start} - {run.period_end} was processed successfully.",
            notification_type=Notification.NotificationType.TRANSACTION,
        )

        return run


# --------------------------------------------------
# Tax & Pension
# --------------------------------------------------

class TaxPensionService:

    @staticmethod
    def create_record(business: Business, validated_data: dict) -> TaxPensionRecord:
        return TaxPensionRecord.objects.create(business=business, **validated_data)

    @staticmethod
    def get_records(business: Business):
        return TaxPensionRecord.objects.filter(business=business)

    @staticmethod
    def mark_remitted(business: Business, record_id) -> TaxPensionRecord:
        try:
            record = TaxPensionRecord.objects.get(business=business, id=record_id)
        except TaxPensionRecord.DoesNotExist:
            raise BusinessNotFoundException("Tax/pension record not found.")

        record.status = TaxPensionRecord.Status.REMITTED
        record.remitted_at = timezone.now()
        record.save(update_fields=["status", "remitted_at", "updated_at"])
        return record


# --------------------------------------------------
# Contracts
# --------------------------------------------------

class ContractService:

    @staticmethod
    def create_contract(business: Business, validated_data: dict) -> Contract:
        return Contract.objects.create(business=business, **validated_data)

    @staticmethod
    def get_contracts(business: Business):
        return Contract.objects.filter(business=business)

    @staticmethod
    def get_contract(business: Business, contract_id) -> Contract:
        try:
            return Contract.objects.get(business=business, id=contract_id)
        except Contract.DoesNotExist:
            raise BusinessNotFoundException("Contract not found.")

    @staticmethod
    def update_contract(business: Business, contract_id, validated_data: dict) -> Contract:
        contract = ContractService.get_contract(business, contract_id)
        for field, value in validated_data.items():
            setattr(contract, field, value)
        contract.save()
        return contract


# --------------------------------------------------
# Business Beneficiaries (mirrors apps.beneficiaries.services)
# --------------------------------------------------

class BusinessBeneficiaryService:

    @staticmethod
    def get_beneficiaries(business: Business):
        return BusinessBeneficiary.objects.filter(business=business)

    @staticmethod
    def create_beneficiary(business: Business, validated_data: dict, request=None) -> BusinessBeneficiary:
        beneficiary = BusinessBeneficiary.objects.create(business=business, **validated_data)

        AuditService.log(
            action=AuditLog.Action.BENEFICIARY_ADDED,
            user=business.owner.user,
            description=f"Business beneficiary '{beneficiary.nickname}' added.",
            metadata={"beneficiary_id": str(beneficiary.id)},
            request=request,
        )

        return beneficiary

    @staticmethod
    def update_beneficiary(business: Business, beneficiary_id, validated_data: dict, request=None) -> BusinessBeneficiary:
        try:
            beneficiary = BusinessBeneficiary.objects.get(business=business, id=beneficiary_id)
        except BusinessBeneficiary.DoesNotExist:
            raise BusinessNotFoundException("Beneficiary not found.")

        for field, value in validated_data.items():
            setattr(beneficiary, field, value)
        beneficiary.save()

        AuditService.log(
            action=AuditLog.Action.BENEFICIARY_UPDATED,
            user=business.owner.user,
            description=f"Business beneficiary '{beneficiary.nickname}' updated.",
            metadata={"beneficiary_id": str(beneficiary.id)},
            request=request,
        )

        return beneficiary

    @staticmethod
    def delete_beneficiary(business: Business, beneficiary, request=None):
        AuditService.log(
            action=AuditLog.Action.BENEFICIARY_REMOVED,
            user=business.owner.user,
            description=f"Business beneficiary '{beneficiary.nickname}' removed.",
            metadata={"beneficiary_id": str(beneficiary.id)},
            request=request,
        )
        beneficiary.delete()

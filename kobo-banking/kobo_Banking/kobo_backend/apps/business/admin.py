from django.contrib import admin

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


@admin.register(Business)
class BusinessAdmin(admin.ModelAdmin):
    list_display = ("name", "owner", "business_type", "verification_status", "status", "created_at")
    list_filter = ("business_type", "verification_status", "status")
    search_fields = ("name", "registered_name", "cac_registration_number", "owner__first_name", "owner__last_name")
    readonly_fields = ("created_at", "updated_at")


@admin.register(BusinessAccount)
class BusinessAccountAdmin(admin.ModelAdmin):
    list_display = ("account_number", "account_name", "business", "account_type", "available_balance", "status", "is_primary")
    list_filter = ("status", "account_type", "currency", "is_primary")
    search_fields = ("account_number", "account_name", "business__name")
    readonly_fields = ("created_at", "updated_at")


@admin.register(BusinessTransaction)
class BusinessTransactionAdmin(admin.ModelAdmin):
    list_display = ("reference", "transaction_type", "amount", "status", "source_account", "destination_account", "created_at")
    list_filter = ("transaction_type", "status")
    search_fields = ("reference", "source_account__account_number", "destination_account__account_number")
    readonly_fields = ("reference", "balance_before", "balance_after", "created_at", "updated_at")

    # Ledger entries are immutable once written.
    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(Employee)
class EmployeeAdmin(admin.ModelAdmin):
    list_display = ("full_name", "business", "job_title", "employment_status", "monthly_salary", "date_joined")
    list_filter = ("employment_status", "business")
    search_fields = ("first_name", "last_name", "email", "business__name")
    readonly_fields = ("created_at", "updated_at")


class PayslipInline(admin.TabularInline):
    model = Payslip
    extra = 0
    readonly_fields = ("employee", "gross_amount", "deductions", "net_amount", "status", "paid_at")
    can_delete = False


@admin.register(PayrollRun)
class PayrollRunAdmin(admin.ModelAdmin):
    list_display = ("business", "period_start", "period_end", "status", "total_net", "processed_at")
    list_filter = ("status", "business")
    readonly_fields = ("total_gross", "total_deductions", "total_net", "processed_at", "created_at", "updated_at")
    inlines = [PayslipInline]


@admin.register(TaxPensionRecord)
class TaxPensionRecordAdmin(admin.ModelAdmin):
    list_display = ("business", "employee", "record_type", "period", "amount", "status")
    list_filter = ("record_type", "status")
    search_fields = ("business__name", "reference")
    readonly_fields = ("created_at", "updated_at")


@admin.register(Contract)
class ContractAdmin(admin.ModelAdmin):
    list_display = ("title", "business", "counterparty_name", "contract_type", "status", "start_date", "end_date")
    list_filter = ("contract_type", "status")
    search_fields = ("title", "counterparty_name", "business__name")
    readonly_fields = ("created_at", "updated_at")


@admin.register(BusinessBeneficiary)
class BusinessBeneficiaryAdmin(admin.ModelAdmin):
    list_display = ("nickname", "account_name", "account_number", "bank_name", "business")
    search_fields = ("nickname", "account_name", "account_number", "business__name")
    list_filter = ("bank_name",)

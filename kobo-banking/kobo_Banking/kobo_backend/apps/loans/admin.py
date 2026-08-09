from django.contrib import admin

from .models import Loan, LoanProduct, LoanRepayment, LoanRepaymentSchedule, LoanStatusHistory


class LoanStatusHistoryInline(admin.TabularInline):
    model = LoanStatusHistory
    extra = 0
    readonly_fields = ("from_status", "to_status", "note", "changed_by", "created_at")
    can_delete = False


class LoanRepaymentScheduleInline(admin.TabularInline):
    model = LoanRepaymentSchedule
    extra = 0
    readonly_fields = (
        "installment_number", "due_date", "principal_amount", "interest_amount",
        "penalty_amount", "total_due", "amount_paid", "status",
    )
    can_delete = False


@admin.register(LoanProduct)
class LoanProductAdmin(admin.ModelAdmin):
    list_display = ("name", "loan_type", "interest_type", "interest_rate", "min_amount", "max_amount", "is_active")
    list_filter = ("loan_type", "interest_type", "is_active")
    search_fields = ("name", "loan_type")


@admin.register(Loan)
class LoanAdmin(admin.ModelAdmin):
    list_display = (
        "reference", "customer", "loan_type", "amount_requested",
        "amount_approved", "status", "risk_level", "created_at",
    )
    list_filter = ("status", "loan_type", "risk_level")
    search_fields = ("reference", "customer__first_name", "customer__last_name", "customer__bvn")
    readonly_fields = (
        "id", "reference", "processing_fee", "total_interest", "total_repayable",
        "total_repaid", "outstanding_balance", "credit_score", "risk_level",
        "debt_to_income_ratio", "created_at", "updated_at",
    )
    inlines = (LoanRepaymentScheduleInline, LoanStatusHistoryInline)


@admin.register(LoanRepayment)
class LoanRepaymentAdmin(admin.ModelAdmin):
    list_display = ("reference", "loan", "amount", "method", "status", "created_at")
    list_filter = ("method", "status")
    search_fields = ("reference", "loan__reference")

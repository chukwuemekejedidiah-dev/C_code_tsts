from django.contrib import admin

from .models import Transaction


@admin.register(Transaction)
class TransactionAdmin(admin.ModelAdmin):

    list_display = (
        "reference",
        "transaction_type",
        "amount",
        "fee",
        "status",
        "source_account",
        "destination_account",
        "created_at",
    )

    list_filter = (
        "transaction_type",
        "status",
    )

    search_fields = (
        "reference",
        "source_account__account_number",
        "destination_account__account_number",
        "description",
    )

    readonly_fields = (
        "reference",
        "balance_before",
        "balance_after",
        "created_at",
        "updated_at",
    )

    ordering = (
        "-created_at",
    )

    # Ledger entries are immutable once written - editing or deleting
    # them here would corrupt the account balance history.
    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False

from django.contrib import admin

from .models import Account


@admin.register(Account)
class AccountAdmin(admin.ModelAdmin):

    list_display = (
        "account_number",
        "account_name",
        "customer",
        "account_type",
        "currency",
        "available_balance",
        "status",
        "is_primary",
    )

    search_fields = (
        "account_number",
        "account_name",
        "customer__first_name",
        "customer__last_name",
    )

    list_filter = (
        "status",
        "account_type",
        "currency",
        "is_primary",
    )

    readonly_fields = (
        "created_at",
        "updated_at",
    )

    ordering = (
        "-created_at",
    )
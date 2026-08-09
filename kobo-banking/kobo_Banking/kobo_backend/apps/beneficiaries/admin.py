from django.contrib import admin

from .models import Beneficiary


@admin.register(Beneficiary)
class BeneficiaryAdmin(admin.ModelAdmin):

    list_display = (
        "nickname",
        "account_name",
        "account_number",
        "bank_name",
    )

    search_fields = (
        "nickname",
        "account_name",
        "account_number",
    )

    list_filter = (
        "bank_name",
    )
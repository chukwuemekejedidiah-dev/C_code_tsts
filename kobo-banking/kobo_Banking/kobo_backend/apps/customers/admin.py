from django.contrib import admin

from .models import Customer


@admin.register(Customer)
class CustomerAdmin(admin.ModelAdmin):
    list_display = (
        "first_name",
        "last_name",
        "bvn",
        "verification_status",
    )

    search_fields = (
        "first_name",
        "last_name",
        "bvn",
        "nin",
    )

    list_filter = (
        "verification_status",
    )
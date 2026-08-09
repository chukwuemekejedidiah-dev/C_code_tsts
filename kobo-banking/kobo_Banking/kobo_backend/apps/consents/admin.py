from django.contrib import admin

from .models import Consent


@admin.register(Consent)
class ConsentAdmin(admin.ModelAdmin):

    list_display = ("customer", "fintech", "status", "expires_at", "created_at")
    list_filter = ("status",)
    search_fields = ("customer__first_name", "customer__last_name", "fintech__name")
    readonly_fields = ("created_at", "updated_at")

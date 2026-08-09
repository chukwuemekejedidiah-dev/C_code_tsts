from django.contrib import admin

from .models import Fintech


@admin.register(Fintech)
class FintechAdmin(admin.ModelAdmin):

    list_display = ("name", "status", "contact_email", "created_at")
    list_filter = ("status",)
    search_fields = ("name", "contact_email", "cac_registration_number")
    readonly_fields = ("api_key", "created_at", "updated_at")

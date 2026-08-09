from django.contrib import admin

from .models import LoginSession


@admin.register(LoginSession)
class LoginSessionAdmin(admin.ModelAdmin):
    list_display = ("user", "device_label", "ip_address", "created_at", "last_seen_at", "revoked_at")
    list_filter = ("revoked_at",)
    search_fields = ("user__email", "device_label", "ip_address")
    readonly_fields = ("id", "refresh_token_jti", "created_at")

from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as DjangoUserAdmin

from .models import User


@admin.register(User)
class UserAdmin(DjangoUserAdmin):

    list_display = (
        "email",
        "username",
        "phone_number",
        "role",
        "is_email_verified",
        "is_phone_verified",
        "is_active",
        "date_joined",
    )

    search_fields = (
        "email",
        "username",
        "phone_number",
    )

    list_filter = (
        "role",
        "is_active",
        "is_email_verified",
        "is_phone_verified",
    )

    ordering = (
        "-created_at",
    )

    readonly_fields = (
        "id",
        "date_joined",
        "last_login",
        "created_at",
        "updated_at",
    )

    fieldsets = (
        (None, {"fields": ("email", "username", "password")}),
        ("Personal info", {"fields": ("phone_number", "date_of_birth")}),
        ("Role & status", {"fields": ("role", "is_active", "is_staff", "is_superuser")}),
        ("Verification", {"fields": ("is_email_verified", "is_phone_verified")}),
        ("Permissions", {"fields": ("groups", "user_permissions")}),
        ("Important dates", {"fields": ("last_login", "date_joined", "created_at", "updated_at")}),
    )

    add_fieldsets = (
        (None, {
            "classes": ("wide",),
            "fields": ("email", "username", "password1", "password2", "role"),
        }),
    )

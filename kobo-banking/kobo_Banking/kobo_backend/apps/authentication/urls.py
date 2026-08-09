from django.urls import path

from rest_framework_simplejwt.views import TokenRefreshView

from .views import (
    ChangePasswordView,
    ChangeTransactionPINView,
    CustomerRegistrationView,
    LoginView,
    LogoutView,
    PasswordResetConfirmView,
    PasswordResetRequestView,
    SessionListView,
    SessionRevokeView,
    SetTransactionPINView,
)

app_name = "authentication"

urlpatterns = [
    # --------------------------------------------------
    # Registration
    # --------------------------------------------------
    path(
        "register/customer/",
        CustomerRegistrationView.as_view(),
        name="customer-register",
    ),

    # --------------------------------------------------
    # Authentication
    # --------------------------------------------------
    path(
        "login/",
        LoginView.as_view(),
        name="login",
    ),

    path(
        "logout/",
        LogoutView.as_view(),
        name="logout",
    ),

    path(
        "refresh/",
        TokenRefreshView.as_view(),
        name="token-refresh",
    ),

    path(
        "change-password/",
        ChangePasswordView.as_view(),
        name="change-password",
    ),

    path(
        "password-reset/",
        PasswordResetRequestView.as_view(),
        name="password-reset-request",
    ),

    path(
        "password-reset/confirm/",
        PasswordResetConfirmView.as_view(),
        name="password-reset-confirm",
    ),

    # --------------------------------------------------
    # Transaction PIN
    # --------------------------------------------------
    path(
        "pin/set/",
        SetTransactionPINView.as_view(),
        name="pin-set",
    ),

    path(
        "pin/change/",
        ChangeTransactionPINView.as_view(),
        name="pin-change",
    ),

    # --------------------------------------------------
    # Device / session management
    # --------------------------------------------------
    path(
        "sessions/",
        SessionListView.as_view(),
        name="session-list",
    ),

    path(
        "sessions/<uuid:session_id>/revoke/",
        SessionRevokeView.as_view(),
        name="session-revoke",
    ),
]
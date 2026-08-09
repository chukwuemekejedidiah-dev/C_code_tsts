from django.contrib.auth import authenticate, get_user_model
from django.contrib.auth.tokens import PasswordResetTokenGenerator
from django.db import transaction
from django.utils import timezone
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_decode, urlsafe_base64_encode
from rest_framework_simplejwt.token_blacklist.models import BlacklistedToken, OutstandingToken

from apps.accounts.services import AccountService
from apps.audit.models import AuditLog
from apps.audit.services import AuditService
from apps.customers.models import Customer
from apps.notifications.models import Notification
from apps.notifications.services import NotificationService

from .exceptions import (
    InvalidCredentialsException,
    InactiveAccountException,
    InvalidResetTokenException,
    TransactionPINException,
)
from .mock_verification import verify_bvn, verify_nin
from .models import LoginSession
from .tokens import generate_tokens_with_session
from .validators import (
    validate_email,
    validate_username,
    validate_phone_number,
    validate_bvn,
    validate_nin,
)

User = get_user_model()

password_reset_token_generator = PasswordResetTokenGenerator()


class AuthenticationService:

    @staticmethod
    @transaction.atomic
    def register_customer(validated_data: dict, request=None) -> dict:
        """
        Create a new customer account end-to-end:
          1. Validate & normalise every identity field.
          2. Run simulated BVN / NIN verification (swap the bodies of
             verify_bvn() / verify_nin() in mock_verification.py for
             real provider calls when ready — no other change needed).
          3. Create the Django User, Customer profile, and default Account.
          4. Write an audit log entry and send a welcome notification.
          5. Return the new user + a fresh JWT token pair.
        """

        # ── 1. Validate & normalise ──────────────────────────────────────
        validated_data["username"] = validate_username(validated_data["username"])
        validated_data["email"] = validate_email(validated_data["email"])
        validated_data["phone_number"] = validate_phone_number(validated_data["phone_number"])
        validated_data["bvn"] = validate_bvn(validated_data["bvn"])

        # NIN is optional — only validate/store when the caller supplies it.
        nin_raw = validated_data.get("nin", "").strip()
        if nin_raw:
            validated_data["nin"] = validate_nin(nin_raw)
        else:
            validated_data["nin"] = None

        # ── 2. Simulated identity verification ───────────────────────────
        bvn_result = verify_bvn(validated_data["bvn"])
        nin_result = verify_nin(validated_data["nin"]) if validated_data["nin"] else None

        # ── 3. Separate customer-profile fields from user fields ─────────
        customer_data = {
            "first_name": validated_data.pop("first_name"),
            "last_name": validated_data.pop("last_name"),
            "middle_name": validated_data.pop("middle_name", ""),
            "date_of_birth": validated_data.pop("date_of_birth"),
            "bvn": validated_data.pop("bvn"),
            "nin": validated_data.pop("nin") or "",
            "address": validated_data.pop("address"),
        }

        phone_number = validated_data.pop("phone_number")
        password = validated_data.pop("password")

        # ── 4. Create the Django user ────────────────────────────────────
        user = User.objects.create_user(
            role=User.Role.CUSTOMER,
            phone_number=phone_number,
            password=password,
            **validated_data,
        )

        # ── 5. Create the customer profile ───────────────────────────────
        # is_bvn_verified / is_nin_verified are driven by the mock
        # verification result. When the real provider is wired up these
        # will reflect an actual bureau response, not just format validity.
        customer = Customer.objects.create(
            user=user,
            phone_number=phone_number,
            verification_status=Customer.VerificationStatus.VERIFIED,
            is_bvn_verified=bvn_result.verified,
            is_nin_verified=nin_result.verified if nin_result else False,
            **customer_data,
        )

        # ── 6. Create the default bank account ───────────────────────────
        AccountService.create_default_account(customer)

        # ── 7. Audit + notification ───────────────────────────────────────
        AuditService.log(
            action=AuditLog.Action.USER_REGISTERED,
            user=user,
            description=f"Customer {user.email} registered successfully.",
            request=request,
        )

        NotificationService.send(
            user=user,
            title="Welcome to Kɔbo!",
            message=(
                "Your account has been created and your identity verified. "
                "You can now make transfers, apply for loans, and manage your finances."
            ),
            notification_type=Notification.NotificationType.SYSTEM,
        )

        return {
            "user": user,
            "tokens": generate_tokens_with_session(user, request=request),
        }

    @staticmethod
    def login(email: str, password: str, request=None) -> dict:
        user = authenticate(username=email, password=password)

        if user is None:
            raise InvalidCredentialsException()

        if not user.is_active:
            raise InactiveAccountException()

        AuditService.log(
            action=AuditLog.Action.USER_LOGIN,
            user=user,
            description="User logged in successfully.",
            request=request,
        )

        return {
            "user": user,
            "tokens": generate_tokens_with_session(user, request=request),
        }

    @staticmethod
    def change_password(user, old_password: str, new_password: str, request=None):
        if not user.check_password(old_password):
            raise InvalidCredentialsException()

        user.set_password(new_password)
        user.save(update_fields=["password"])

        AuditService.log(
            action=AuditLog.Action.PASSWORD_CHANGED,
            user=user,
            description="User changed their password.",
            request=request,
        )

        NotificationService.send(
            user=user,
            title="Password Changed",
            message=(
                "Your password was changed successfully. "
                "If this wasn't you, contact support immediately."
            ),
            notification_type=Notification.NotificationType.SECURITY,
        )

        return user

    @staticmethod
    def request_password_reset(email: str, request=None) -> None:
        """
        Always returns successfully regardless of whether the email
        exists — this prevents account enumeration attacks. The actual
        reset link is delivered via the notification system (in-app),
        never in the API response body.
        """
        try:
            user = User.objects.get(email__iexact=email, is_active=True)
        except User.DoesNotExist:
            return

        uid = urlsafe_base64_encode(force_bytes(user.pk))
        token = password_reset_token_generator.make_token(user)

        NotificationService.send(
            user=user,
            title="Reset Your Password",
            message=(
                "We received a request to reset your password. "
                f"Use this link within 30 minutes: /reset-password/{uid}/{token}/ "
                "If you didn't request this, you can safely ignore it."
            ),
            notification_type=Notification.NotificationType.SECURITY,
        )

        AuditService.log(
            action=AuditLog.Action.PASSWORD_RESET_REQUESTED,
            user=user,
            description="Password reset requested.",
            request=request,
        )

    @staticmethod
    @transaction.atomic
    def confirm_password_reset(uidb64: str, token: str, new_password: str, request=None) -> None:
        try:
            uid = force_str(urlsafe_base64_decode(uidb64))
            user = User.objects.get(pk=uid, is_active=True)
        except (User.DoesNotExist, ValueError, TypeError, OverflowError):
            raise InvalidResetTokenException()

        if not password_reset_token_generator.check_token(user, token):
            raise InvalidResetTokenException()

        user.set_password(new_password)
        user.save(update_fields=["password"])

        AuditService.log(
            action=AuditLog.Action.PASSWORD_RESET_COMPLETED,
            user=user,
            description="Password reset completed.",
            request=request,
        )

        NotificationService.send(
            user=user,
            title="Password Reset Successful",
            message=(
                "Your password was just reset. "
                "If this wasn't you, contact support immediately."
            ),
            notification_type=Notification.NotificationType.SECURITY,
        )

    @staticmethod
    def set_transaction_pin(customer, pin: str, request=None):
        if customer.has_transaction_pin:
            raise TransactionPINException(
                "A transaction PIN is already set. Use the change-PIN flow instead."
            )

        customer.set_transaction_pin(pin)
        customer.save(update_fields=["transaction_pin_hash"])

        AuditService.log(
            action=AuditLog.Action.TRANSACTION_PIN_SET,
            user=customer.user,
            description="Transaction PIN created.",
            request=request,
        )

        NotificationService.send(
            user=customer.user,
            title="Transaction PIN Created",
            message=(
                "Your transaction PIN has been set. "
                "Use it to authorise transfers and loan repayments."
            ),
            notification_type=Notification.NotificationType.SECURITY,
        )

        return customer

    @staticmethod
    def change_transaction_pin(customer, old_pin: str, new_pin: str, request=None):
        if not customer.has_transaction_pin or not customer.check_transaction_pin(old_pin):
            raise TransactionPINException("Current PIN is incorrect.")

        customer.set_transaction_pin(new_pin)
        customer.save(update_fields=["transaction_pin_hash"])

        AuditService.log(
            action=AuditLog.Action.TRANSACTION_PIN_CHANGED,
            user=customer.user,
            description="Transaction PIN changed.",
            request=request,
        )

        NotificationService.send(
            user=customer.user,
            title="Transaction PIN Changed",
            message=(
                "Your transaction PIN was changed. "
                "If this wasn't you, contact support immediately."
            ),
            notification_type=Notification.NotificationType.SECURITY,
        )

        return customer


class SessionService:
    """
    Device / session management: list a customer's active login
    sessions and revoke one — which blacklists that session's refresh
    token so it can no longer mint new access tokens (a real logout
    of that device, not just a cosmetic list removal).
    """

    @staticmethod
    def list_sessions(user):
        return (
            LoginSession.objects
            .filter(user=user, revoked_at__isnull=True)
            .order_by("-last_seen_at")
        )

    @staticmethod
    @transaction.atomic
    def revoke_session(user, session_id, request=None) -> LoginSession:
        try:
            session = LoginSession.objects.get(
                id=session_id, user=user, revoked_at__isnull=True
            )
        except LoginSession.DoesNotExist:
            raise InvalidResetTokenException("Session not found or already revoked.")

        try:
            outstanding = OutstandingToken.objects.get(jti=session.refresh_token_jti)
            BlacklistedToken.objects.get_or_create(token=outstanding)
        except OutstandingToken.DoesNotExist:
            pass

        session.revoked_at = timezone.now()
        session.save(update_fields=["revoked_at"])

        AuditService.log(
            action=AuditLog.Action.SESSION_REVOKED,
            user=user,
            description=f"Revoked session: {session.device_label or 'unknown device'}.",
            request=request,
        )

        return session

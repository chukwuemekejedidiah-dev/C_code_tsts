from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.throttles import (
    LoginRateThrottle,
    PasswordResetRateThrottle,
    RegistrationRateThrottle,
    TransactionPINRateThrottle,
)

from .serializers import (
    ChangePasswordSerializer,
    ChangeTransactionPINSerializer,
    CustomerRegistrationSerializer,
    LoginSerializer,
    LoginSessionSerializer,
    LogoutSerializer,
    PasswordResetConfirmSerializer,
    PasswordResetRequestSerializer,
    SetTransactionPINSerializer,
)
from .services import AuthenticationService, SessionService


class CustomerRegistrationView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [RegistrationRateThrottle]

    def post(self, request, *args, **kwargs) -> Response:
        serializer = CustomerRegistrationSerializer(
            data=request.data,
            context={"request": request},
        )

        serializer.is_valid(raise_exception=True)

        result = serializer.save()

        return Response(
            {
                "message": "Customer registered successfully.",
                "user": {
                    "id": str(result["user"].id),
                    "email": result["user"].email,
                    "role": result["user"].role,
                },
                "tokens": result["tokens"],
            },
            status=status.HTTP_201_CREATED,
        )


class LoginView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [LoginRateThrottle]

    def post(self, request, *args, **kwargs) -> Response:
        serializer = LoginSerializer(
            data=request.data,
            context={"request": request},
        )

        serializer.is_valid(raise_exception=True)

        result = serializer.validated_data

        return Response(
            {
                "message": "Login successful.",
                "user": {
                    "id": str(result["user"].id),
                    "email": result["user"].email,
                    "role": result["user"].role,
                },
                "tokens": result["tokens"],
            },
            status=status.HTTP_200_OK,
        )


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, *args, **kwargs) -> Response:
        serializer = LogoutSerializer(data=request.data)

        serializer.is_valid(raise_exception=True)

        try:
            serializer.save()
        except Exception:
            return Response(
                {
                    "message": "Invalid refresh token."
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(
            {
                "message": "Logged out successfully."
            },
            status=status.HTTP_205_RESET_CONTENT,
        )


class ChangePasswordView(APIView):
    permission_classes = [IsAuthenticated]
    throttle_classes = [TransactionPINRateThrottle]

    def post(self, request, *args, **kwargs) -> Response:
        serializer = ChangePasswordSerializer(data=request.data)

        serializer.is_valid(raise_exception=True)

        AuthenticationService.change_password(
            user=request.user,
            old_password=serializer.validated_data["old_password"],
            new_password=serializer.validated_data["new_password"],
            request=request,
        )

        return Response(
            {
                "message": "Password changed successfully."
            },
            status=status.HTTP_200_OK,
        )


class PasswordResetRequestView(APIView):
    """
    POST { email } -> always 200, regardless of whether the email is
    registered (see AuthenticationService.request_password_reset for
    why). The actual reset link is delivered via the notification
    system, never returned in the response body.
    """

    permission_classes = [AllowAny]
    throttle_classes = [PasswordResetRateThrottle]

    def post(self, request, *args, **kwargs) -> Response:
        serializer = PasswordResetRequestSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        serializer.save()

        return Response(
            {"message": "If that email is registered, a reset link has been sent."},
            status=status.HTTP_200_OK,
        )


class PasswordResetConfirmView(APIView):
    """POST { uid, token, new_password, confirm_password } -> sets the new password."""

    permission_classes = [AllowAny]
    throttle_classes = [PasswordResetRateThrottle]

    def post(self, request, *args, **kwargs) -> Response:
        serializer = PasswordResetConfirmSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        serializer.save()

        return Response(
            {"message": "Password reset successfully. You can now log in."},
            status=status.HTTP_200_OK,
        )


class SetTransactionPINView(APIView):
    """POST { pin, confirm_pin } -> creates the customer's transaction PIN (once)."""

    permission_classes = [IsAuthenticated]
    throttle_classes = [TransactionPINRateThrottle]

    def post(self, request, *args, **kwargs) -> Response:
        serializer = SetTransactionPINSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response({"message": "Transaction PIN created."}, status=status.HTTP_201_CREATED)


class ChangeTransactionPINView(APIView):
    """POST { old_pin, new_pin, confirm_pin } -> changes an existing transaction PIN."""

    permission_classes = [IsAuthenticated]
    throttle_classes = [TransactionPINRateThrottle]

    def post(self, request, *args, **kwargs) -> Response:
        serializer = ChangeTransactionPINSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response({"message": "Transaction PIN changed."}, status=status.HTTP_200_OK)


class SessionListView(APIView):
    """GET -> the customer's currently active login sessions (devices)."""

    permission_classes = [IsAuthenticated]

    def get(self, request, *args, **kwargs) -> Response:
        sessions = SessionService.list_sessions(request.user)
        return Response(LoginSessionSerializer(sessions, many=True).data, status=status.HTTP_200_OK)


class SessionRevokeView(APIView):
    """POST -> revoke a specific session, blacklisting its refresh token."""

    permission_classes = [IsAuthenticated]

    def post(self, request, session_id, *args, **kwargs) -> Response:
        SessionService.revoke_session(request.user, session_id, request=request)
        return Response({"message": "Session revoked."}, status=status.HTTP_200_OK)

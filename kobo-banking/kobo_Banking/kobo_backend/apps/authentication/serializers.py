from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers
from rest_framework_simplejwt.tokens import RefreshToken

from .services import AuthenticationService


class CustomerRegistrationSerializer(serializers.Serializer):
    username     = serializers.CharField()
    email        = serializers.EmailField()
    password     = serializers.CharField(
        write_only=True,
        min_length=8,
        style={"input_type": "password"},
    )
    phone_number = serializers.CharField(max_length=15)
    first_name   = serializers.CharField()
    last_name    = serializers.CharField()
    middle_name  = serializers.CharField(required=False, allow_blank=True, default="")
    date_of_birth = serializers.DateField()
    bvn          = serializers.CharField(max_length=11)
    nin          = serializers.CharField(max_length=11, required=False, allow_blank=True, default="")
    address      = serializers.CharField()

    def validate_password(self, value):
        validate_password(value)
        return value

    def create(self, validated_data):
        return AuthenticationService.register_customer(
            validated_data,
            request=self.context.get("request"),
        )


class LoginSerializer(serializers.Serializer):
    email    = serializers.EmailField()
    password = serializers.CharField(write_only=True, style={"input_type": "password"})

    def validate(self, attrs):
        return AuthenticationService.login(
            attrs["email"],
            attrs["password"],
            request=self.context.get("request"),
        )


class LogoutSerializer(serializers.Serializer):
    refresh = serializers.CharField()

    def save(self, **kwargs):
        token = RefreshToken(self.validated_data["refresh"])
        token.blacklist()


class ChangePasswordSerializer(serializers.Serializer):
    old_password     = serializers.CharField(write_only=True)
    new_password     = serializers.CharField(write_only=True, min_length=8)
    confirm_password = serializers.CharField(write_only=True)

    def validate_new_password(self, value):
        validate_password(value)
        return value

    def validate(self, attrs):
        if attrs["new_password"] != attrs["confirm_password"]:
            raise serializers.ValidationError(
                {"confirm_password": "Passwords do not match."}
            )
        return attrs


class PasswordResetRequestSerializer(serializers.Serializer):
    email = serializers.EmailField()

    def validate_email(self, value):
        return value.strip().lower()

    def save(self, **kwargs):
        AuthenticationService.request_password_reset(
            self.validated_data["email"],
            request=self.context.get("request"),
        )


class PasswordResetConfirmSerializer(serializers.Serializer):
    uid              = serializers.CharField()
    token            = serializers.CharField()
    new_password     = serializers.CharField(write_only=True, min_length=8)
    confirm_password = serializers.CharField(write_only=True)

    def validate_new_password(self, value):
        validate_password(value)
        return value

    def validate(self, attrs):
        if attrs["new_password"] != attrs["confirm_password"]:
            raise serializers.ValidationError(
                {"confirm_password": "Passwords do not match."}
            )
        return attrs

    def save(self, **kwargs):
        AuthenticationService.confirm_password_reset(
            uidb64=self.validated_data["uid"],
            token=self.validated_data["token"],
            new_password=self.validated_data["new_password"],
            request=self.context.get("request"),
        )


def _validate_pin_format(value):
    if not value.isdigit() or len(value) not in (4, 6):
        raise serializers.ValidationError("PIN must be 4 or 6 digits.")
    return value


class SetTransactionPINSerializer(serializers.Serializer):
    pin         = serializers.CharField(write_only=True)
    confirm_pin = serializers.CharField(write_only=True)

    def validate_pin(self, value):
        return _validate_pin_format(value)

    def validate(self, attrs):
        if attrs["pin"] != attrs["confirm_pin"]:
            raise serializers.ValidationError({"confirm_pin": "PINs do not match."})
        return attrs

    def save(self, **kwargs):
        customer = self.context["request"].user.customer_profile
        AuthenticationService.set_transaction_pin(
            customer,
            self.validated_data["pin"],
            request=self.context.get("request"),
        )


class ChangeTransactionPINSerializer(serializers.Serializer):
    old_pin     = serializers.CharField(write_only=True)
    new_pin     = serializers.CharField(write_only=True)
    confirm_pin = serializers.CharField(write_only=True)

    def validate_new_pin(self, value):
        return _validate_pin_format(value)

    def validate(self, attrs):
        if attrs["new_pin"] != attrs["confirm_pin"]:
            raise serializers.ValidationError({"confirm_pin": "PINs do not match."})
        return attrs

    def save(self, **kwargs):
        customer = self.context["request"].user.customer_profile
        AuthenticationService.change_transaction_pin(
            customer,
            self.validated_data["old_pin"],
            self.validated_data["new_pin"],
            request=self.context.get("request"),
        )


class LoginSessionSerializer(serializers.Serializer):
    id           = serializers.UUIDField()
    device_label = serializers.CharField()
    ip_address   = serializers.IPAddressField(allow_null=True)
    created_at   = serializers.DateTimeField()
    last_seen_at = serializers.DateTimeField()

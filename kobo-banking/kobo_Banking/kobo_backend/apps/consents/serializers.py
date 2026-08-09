from rest_framework import serializers

from apps.accounts.models import Account
from apps.fintechs.models import Fintech

from .models import Consent


class ConsentSerializer(serializers.ModelSerializer):
    """
    Serializer used to display an existing consent.
    """

    fintech_name = serializers.CharField(
        source="fintech.name",
        read_only=True,
    )

    scopes = serializers.SerializerMethodField()

    account_numbers = serializers.SerializerMethodField()

    class Meta:

        model = Consent

        fields = (
            "id",
            "fintech_name",
            "account_numbers",
            "purpose",
            "scopes",
            "status",
            "expires_at",
            "revoked_at",
            "created_at",
            "updated_at",
        )

        read_only_fields = fields

    def get_scopes(self, obj):
        return obj.get_scopes()

    def get_account_numbers(self, obj):
        return list(
            obj.accounts.values_list(
                "account_number",
                flat=True,
            )
        )


class GrantConsentSerializer(serializers.Serializer):
    """
    Serializer used when granting a new consent.
    """

    fintech_id = serializers.UUIDField()

    account_numbers = serializers.ListField(
        child=serializers.CharField(max_length=10),
        allow_empty=False,
    )

    scopes = serializers.ListField(
        child=serializers.ChoiceField(
            choices=Consent.Scope.choices,
        ),
        allow_empty=False,
    )

    purpose = serializers.CharField(
        max_length=255,
    )

    days = serializers.IntegerField(
        required=False,
        default=90,
        min_value=1,
        max_value=365,
    )

    def validate_fintech_id(self, value):

        try:
            fintech = Fintech.objects.get(
                id=value,
                status=Fintech.Status.ACTIVE,
            )

        except Fintech.DoesNotExist:
            raise serializers.ValidationError(
                "Fintech not found or inactive."
            )

        return fintech

    def validate_scopes(self, value):

        if len(value) != len(set(value)):
            raise serializers.ValidationError(
                "Duplicate scopes are not allowed."
            )

        return value

    def validate(self, attrs):

        customer = self.context["customer"]

        accounts = Account.objects.filter(
            customer=customer,
            account_number__in=attrs["account_numbers"],
        )

        if accounts.count() != len(
            set(attrs["account_numbers"])
        ):
            raise serializers.ValidationError(
                "One or more accounts do not belong to you."
            )

        attrs["accounts"] = accounts

        return attrs
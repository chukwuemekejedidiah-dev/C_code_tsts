from rest_framework import serializers

from .models import Beneficiary


class BeneficiarySerializer(serializers.ModelSerializer):
    """
    Serializer used for listing and retrieving beneficiaries.
    """

    class Meta:
        model = Beneficiary

        fields = [
            "id",
            "nickname",
            "account_name",
            "account_number",
            "bank_name",
            "bank_code",
            "is_favorite",
            "is_verified",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "is_verified",
            "created_at",
            "updated_at",
        ]


class BeneficiaryCreateSerializer(serializers.ModelSerializer):
    """
    Serializer used when creating a beneficiary. Accepts only the
    writable input fields, but returns the full object afterwards
    (including id) so the client doesn't need a follow-up list call.
    """

    class Meta:
        model = Beneficiary

        fields = [
            "id",
            "nickname",
            "account_number",
            "bank_code",
            "bank_name",
            "account_name",
            "is_favorite",
            "is_verified",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "account_name",
            "is_favorite",
            "is_verified",
            "created_at",
            "updated_at",
        ]


class BeneficiaryUpdateSerializer(serializers.ModelSerializer):
    """
    Serializer used when updating a beneficiary.
    """

    class Meta:
        model = Beneficiary

        fields = [
            "nickname",
            "is_favorite",
        ]
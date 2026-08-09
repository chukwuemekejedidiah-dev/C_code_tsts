from rest_framework import serializers

from .models import Customer


class CustomerSerializer(serializers.ModelSerializer):

    email = serializers.EmailField(
        source="user.email",
        read_only=True,
    )

    has_transaction_pin = serializers.BooleanField(read_only=True)

    class Meta:
        model = Customer

        fields = [
            "id",
            "email",
            "first_name",
            "middle_name",
            "last_name",
            "phone_number",
            "date_of_birth",
            "bvn",
            "nin",
            "address",
            "gender",
            "occupation",
            "profile_picture_url",
            "next_of_kin_name",
            "next_of_kin_phone",
            "next_of_kin_relationship",
            "tier",
            "has_transaction_pin",
            "verification_status",
            "is_bvn_verified",
            "is_nin_verified",
            "created_at",
        ]

        read_only_fields = [
            "id",
            "email",
            "tier",
            "has_transaction_pin",
            "verification_status",
            "is_bvn_verified",
            "is_nin_verified",
            "created_at",
        ]


class CustomerUpdateSerializer(serializers.ModelSerializer):

    class Meta:
        model = Customer

        fields = [
            "phone_number",
            "address",
            "gender",
            "occupation",
            "profile_picture_url",
            "next_of_kin_name",
            "next_of_kin_phone",
            "next_of_kin_relationship",
        ]
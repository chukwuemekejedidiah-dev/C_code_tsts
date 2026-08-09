from rest_framework import serializers
from django.contrib.auth import get_user_model

User = get_user_model()


class UserSerializer(serializers.ModelSerializer):
    """
    Lightweight representation of the logged-in user's account
    (id, email, role, verification flags) — distinct from their
    Customer profile (name, BVN, address, etc.) which lives at
    /api/v1/customers/me/.
    """

    class Meta:
        model = User
        fields = (
            "id",
            "email",
            "username",
            "phone_number",
            "role",
            "is_email_verified",
            "is_phone_verified",
            "date_joined",
        )
        read_only_fields = fields

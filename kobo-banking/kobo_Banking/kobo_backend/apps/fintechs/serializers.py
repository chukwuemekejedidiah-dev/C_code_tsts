from rest_framework import serializers

from .models import Fintech


class FintechSerializer(serializers.ModelSerializer):
    """
    Public-facing view of a fintech - deliberately excludes api_key
    and internal fields. Customers use this to pick a fintech when
    granting consent.
    """

    class Meta:
        model = Fintech
        fields = ("id", "name", "contact_email")
        read_only_fields = fields

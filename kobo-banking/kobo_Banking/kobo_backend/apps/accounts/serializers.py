from rest_framework import serializers

from .models import Account


class AccountSerializer(serializers.ModelSerializer):

    customer_name = serializers.SerializerMethodField()

    class Meta:

        model = Account

        fields = (
            "id",
            "account_number",
            "account_name",
            "customer_name",
            "account_type",
            "currency",
            "available_balance",
            "ledger_balance",
            "status",
            "is_primary",
            "created_at",
        )

        read_only_fields = fields

    def get_customer_name(self, obj):

        customer = obj.customer

        names = [
            customer.first_name,
        ]

        if customer.middle_name:
            names.append(customer.middle_name)

        names.append(customer.last_name)

        return " ".join(names)
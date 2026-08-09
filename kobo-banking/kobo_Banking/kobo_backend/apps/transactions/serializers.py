from decimal import Decimal
from rest_framework import serializers

from apps.transactions.models import Transaction


class DepositSerializer(serializers.Serializer):
    account_number = serializers.CharField(max_length=10)
    amount = serializers.DecimalField(max_digits=18, decimal_places=2)
    description = serializers.CharField(required=False, default="Cash Deposit")

    def validate_amount(self, value):
        if value <= Decimal("0.00"):
            raise serializers.ValidationError("Amount must be greater than zero.")
        return value


class WithdrawalSerializer(serializers.Serializer):
    account_number = serializers.CharField(max_length=10)
    amount = serializers.DecimalField(max_digits=18, decimal_places=2)
    description = serializers.CharField(required=False, default="Cash Withdrawal")

    def validate_amount(self, value):
        if value <= Decimal("0.00"):
            raise serializers.ValidationError("Amount must be greater than zero.")
        return value


class TransferSerializer(serializers.Serializer):
    source_account = serializers.CharField(max_length=10)
    destination_account = serializers.CharField(max_length=10)
    amount = serializers.DecimalField(max_digits=18, decimal_places=2)
    description = serializers.CharField(required=False, default="Bank Transfer")
    pin = serializers.CharField(required=False, allow_blank=True, write_only=True)

    def validate_amount(self, value):
        if value <= Decimal("0.00"):
            raise serializers.ValidationError("Amount must be greater than zero.")
        return value

    def validate(self, attrs):
        if attrs["source_account"] == attrs["destination_account"]:
            raise serializers.ValidationError("Source and destination cannot be the same.")

        request = self.context.get("request")
        customer = getattr(getattr(request, "user", None), "customer_profile", None)
        if customer is not None and customer.has_transaction_pin:
            if not attrs.get("pin") or not customer.check_transaction_pin(attrs["pin"]):
                raise serializers.ValidationError({"pin": "Incorrect transaction PIN."})

        return attrs


class TransactionSerializer(serializers.ModelSerializer):
    """
    Read-only. Powers TransactionHistoryView (a ListAPIView) -
    `fields = "__all__"` with every field locked read-only so this
    stays safe even if it's ever reused on a writable view.
    """
    class Meta:
        model = Transaction
        fields = "__all__"
        read_only_fields = [f.name for f in Transaction._meta.get_fields() if hasattr(f, "attname")]

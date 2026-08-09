from django.db import transaction

from .models import Customer
from .exceptions import CustomerNotFoundException
from .validators import validate_phone_number


class CustomerService:

    @staticmethod
    def get_customer(user):

        try:
            return Customer.objects.select_related(
                "user"
            ).get(
                user=user
            )

        except Customer.DoesNotExist:
            raise CustomerNotFoundException()

    @staticmethod
    @transaction.atomic
    def update_profile(user, validated_data):

        customer = CustomerService.get_customer(user)

        if "phone_number" in validated_data:

            validated_data["phone_number"] = validate_phone_number(
                validated_data["phone_number"]
            )

        for field, value in validated_data.items():

            setattr(customer, field, value)

        customer.save()

        return customer
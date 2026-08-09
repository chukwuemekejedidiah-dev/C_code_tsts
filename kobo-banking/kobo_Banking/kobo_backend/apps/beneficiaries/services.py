from django.db import transaction

from apps.audit.models import AuditLog
from apps.audit.services import AuditService

from .exceptions import BeneficiaryNotFoundException
from .models import Beneficiary
from .validators import validate_duplicate_beneficiary


class BeneficiaryService:

    @staticmethod
    @transaction.atomic
    def create_beneficiary(customer, validated_data, request=None) -> Beneficiary:
        """
        Create a new beneficiary for a customer.
        """

        validate_duplicate_beneficiary(
            customer=customer,
            account_number=validated_data["account_number"],
            bank_code=validated_data["bank_code"],
        )

        beneficiary = Beneficiary.objects.create(
            customer=customer,
            **validated_data,
        )

        AuditService.log(
            action=AuditLog.Action.BENEFICIARY_ADDED,
            user=customer.user,
            description=f"Beneficiary '{beneficiary.nickname}' added.",
            request=request,
        )

        return beneficiary

    @staticmethod
    def get_beneficiaries(customer):
        """
        Return all beneficiaries belonging to a customer.
        """

        return (
            Beneficiary.objects
            .select_related("customer", "customer__user")
            .filter(customer=customer)
            .order_by("-is_favorite", "nickname")
        )

    @staticmethod
    def get_beneficiary(customer, beneficiary_id):
        """
        Retrieve a single beneficiary.
        """

        try:
            return (
                Beneficiary.objects
                .select_related("customer", "customer__user")
                .get(
                    id=beneficiary_id,
                    customer=customer,
                )
            )

        except Beneficiary.DoesNotExist:
            raise BeneficiaryNotFoundException()

    @staticmethod
    @transaction.atomic
    def update_beneficiary(
        customer,
        beneficiary_id,
        validated_data,
        request=None,
    ):
        """
        Update beneficiary details.
        """

        beneficiary = BeneficiaryService.get_beneficiary(
            customer,
            beneficiary_id,
        )

        for field, value in validated_data.items():
            setattr(beneficiary, field, value)

        beneficiary.save()

        AuditService.log(
            action=AuditLog.Action.BENEFICIARY_UPDATED,
            user=customer.user,
            description=f"Beneficiary '{beneficiary.nickname}' updated.",
            request=request,
        )

        return beneficiary

    @staticmethod
    @transaction.atomic
    def mark_as_favorite(
        customer,
        beneficiary_id,
        request=None,
    ):
        """
        Mark a beneficiary as favorite.
        """

        beneficiary = BeneficiaryService.get_beneficiary(
            customer,
            beneficiary_id,
        )

        beneficiary.is_favorite = True

        beneficiary.save(
            update_fields=[
                "is_favorite",
                "updated_at",
            ]
        )

        AuditService.log(
            action=AuditLog.Action.BENEFICIARY_UPDATED,
            user=customer.user,
            description=f"Beneficiary '{beneficiary.nickname}' marked as favorite.",
            request=request,
        )

        return beneficiary

    @staticmethod
    @transaction.atomic
    def verify_beneficiary(
        beneficiary,
    ):
        """
        Mark beneficiary as verified after successful
        account resolution.
        """

        beneficiary.is_verified = True

        beneficiary.save(
            update_fields=[
                "is_verified",
                "updated_at",
            ]
        )

        return beneficiary

    @staticmethod
    @transaction.atomic
    def delete_beneficiary(
        customer,
        beneficiary,
        request=None,
    ):
        """
        Delete a beneficiary.
        """

        if beneficiary.customer != customer:
            raise PermissionError(
                "You cannot delete this beneficiary."
            )

        AuditService.log(
            action=AuditLog.Action.BENEFICIARY_REMOVED,
            user=customer.user,
            description=f"Beneficiary '{beneficiary.nickname}' removed.",
            request=request,
        )

        beneficiary.delete()
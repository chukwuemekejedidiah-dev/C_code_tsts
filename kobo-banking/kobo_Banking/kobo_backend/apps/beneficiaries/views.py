from rest_framework import generics, filters
from rest_framework.permissions import IsAuthenticated

from .permissions import IsCustomer
from .serializers import (
    BeneficiarySerializer,
    BeneficiaryCreateSerializer,
    BeneficiaryUpdateSerializer,
)
from .services import BeneficiaryService


class BeneficiaryListCreateView(generics.ListCreateAPIView):
    """
    GET supports:
      ?search=<text>            matches nickname, account_name, bank_name
      ?ordering=nickname|-nickname|created_at|-created_at  (default -created_at)
    """

    permission_classes = (
        IsAuthenticated,
        IsCustomer,
    )

    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["nickname", "account_name", "bank_name"]
    ordering_fields = ["nickname", "created_at"]
    ordering = ["-created_at"]

    def get_queryset(self):
        return BeneficiaryService.get_beneficiaries(
            self.request.user.customer_profile
        )

    def get_serializer_class(self):

        if self.request.method == "POST":
            return BeneficiaryCreateSerializer

        return BeneficiarySerializer

    def perform_create(self, serializer):

        beneficiary = BeneficiaryService.create_beneficiary(
            customer=self.request.user.customer_profile,
            validated_data=serializer.validated_data,
            request=self.request,
        )

        serializer.instance = beneficiary


class BeneficiaryRetrieveUpdateView(
    generics.RetrieveUpdateAPIView
):

    permission_classes = (
        IsAuthenticated,
        IsCustomer,
    )

    lookup_field = "id"

    def get_queryset(self):

        return BeneficiaryService.get_beneficiaries(
            self.request.user.customer_profile
        )

    def get_serializer_class(self):

        if self.request.method in ("PUT", "PATCH"):
            return BeneficiaryUpdateSerializer

        return BeneficiarySerializer

    def perform_update(self, serializer):

        beneficiary = BeneficiaryService.update_beneficiary(
            customer=self.request.user.customer_profile,
            beneficiary_id=self.kwargs["id"],
            validated_data=serializer.validated_data,
            request=self.request,
        )

        serializer.instance = beneficiary


class BeneficiaryDeleteView(
    generics.DestroyAPIView
):

    serializer_class = BeneficiarySerializer

    permission_classes = (
        IsAuthenticated,
        IsCustomer,
    )

    lookup_field = "id"

    def get_queryset(self):

        return BeneficiaryService.get_beneficiaries(
            self.request.user.customer_profile
        )

    def perform_destroy(self, instance):

        BeneficiaryService.delete_beneficiary(
            customer=self.request.user.customer_profile,
            beneficiary=instance,
            request=self.request,
        )
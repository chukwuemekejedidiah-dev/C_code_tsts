from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .permissions import IsCustomer
from .serializers import (
    ConsentSerializer,
    GrantConsentSerializer,
)
from .services import ConsentService


class ConsentListCreateView(generics.ListCreateAPIView):
    """
    List all customer consents or grant a new consent.
    """

    permission_classes = (
        IsAuthenticated,
        IsCustomer,
    )

    def get_queryset(self):
        return ConsentService.list_customer_consents(
            self.request.user.customer_profile,
        )

    def get_serializer_class(self):

        if self.request.method == "POST":
            return GrantConsentSerializer

        return ConsentSerializer

    def get_serializer_context(self):

        context = super().get_serializer_context()

        context["customer"] = self.request.user.customer_profile

        return context

    def create(self, request, *args, **kwargs):

        serializer = self.get_serializer(
            data=request.data,
        )

        serializer.is_valid(raise_exception=True)

        consent = ConsentService.grant_consent(
            customer=request.user.customer_profile,
            fintech=serializer.validated_data["fintech_id"],
            accounts=serializer.validated_data["accounts"],
            scopes=serializer.validated_data["scopes"],
            purpose=serializer.validated_data["purpose"],
            days=serializer.validated_data["days"],
            request=request,
        )

        return Response(
            ConsentSerializer(consent).data,
            status=status.HTTP_201_CREATED,
        )


class ConsentRetrieveView(
    generics.RetrieveAPIView,
):
    """
    Retrieve a single consent.
    """

    serializer_class = ConsentSerializer

    permission_classes = (
        IsAuthenticated,
        IsCustomer,
    )

    lookup_field = "id"

    def get_queryset(self):

        return ConsentService.list_customer_consents(
            self.request.user.customer_profile,
        )


class ConsentRevokeView(APIView):
    """
    Revoke an existing consent.
    """

    permission_classes = (
        IsAuthenticated,
        IsCustomer,
    )

    def post(self, request, id):

        consent = ConsentService.revoke_consent(
            customer=request.user.customer_profile,
            consent_id=id,
            request=request,
        )

        return Response(
            ConsentSerializer(consent).data,
            status=status.HTTP_200_OK,
        )
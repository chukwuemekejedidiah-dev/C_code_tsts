from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .serializers import (
    CustomerSerializer,
    CustomerUpdateSerializer,
)

from .services import CustomerService


class CustomerProfileView(APIView):

    permission_classes = [
        IsAuthenticated
    ]

    def get(self, request):

        customer = CustomerService.get_customer(
            request.user
        )

        serializer = CustomerSerializer(customer)

        return Response(
            serializer.data,
            status=status.HTTP_200_OK,
        )


class CustomerUpdateView(APIView):

    permission_classes = [
        IsAuthenticated
    ]

    def patch(self, request):

        serializer = CustomerUpdateSerializer(
            data=request.data,
            partial=True,
        )

        serializer.is_valid(
            raise_exception=True
        )

        customer = CustomerService.update_profile(
            request.user,
            serializer.validated_data,
        )

        return Response(
            CustomerSerializer(customer).data,
            status=status.HTTP_200_OK,
        )
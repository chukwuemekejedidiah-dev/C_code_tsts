from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .serializers import UserSerializer


class CurrentUserView(APIView):
    """
    GET /api/v1/users/me/ -> the logged-in user's account record
    (id, email, role, verification flags). This is separate from
    /api/v1/customers/me/, which holds the customer's personal
    profile (name, BVN, address, etc.), and from
    /api/v1/business/profile/, which holds the business profile
    for BUSINESS-role users.
    """

    permission_classes = (IsAuthenticated,)

    def get(self, request):
        return Response(
            UserSerializer(request.user).data,
            status=status.HTTP_200_OK,
        )

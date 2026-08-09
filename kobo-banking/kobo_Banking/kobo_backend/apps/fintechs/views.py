from rest_framework import generics
from rest_framework.permissions import IsAuthenticated

from .models import Fintech
from .serializers import FintechSerializer


class ActiveFintechListView(generics.ListAPIView):
    """
    GET /api/v1/fintechs/ -> list of ACTIVE fintechs a customer can
    grant consent to. (Only ACTIVE ones - pending/suspended fintechs
    should never be selectable.)
    """

    serializer_class = FintechSerializer
    permission_classes = (IsAuthenticated,)

    def get_queryset(self):
        return Fintech.objects.filter(status=Fintech.Status.ACTIVE)

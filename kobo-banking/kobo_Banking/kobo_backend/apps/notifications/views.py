from rest_framework import generics, status, filters
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Notification
from .serializers import NotificationSerializer
from .services import NotificationService


class NotificationListView(generics.ListAPIView):
    """
    GET /api/v1/notifications/  -> the logged-in user's notifications,
    newest first (model default ordering).

    Supports:
      ?is_read=true|false
      ?type=<notification_type>
      ?ordering=created_at|-created_at
    """

    serializer_class = NotificationSerializer
    permission_classes = (IsAuthenticated,)
    filter_backends = [filters.OrderingFilter]
    ordering_fields = ["created_at"]

    def get_queryset(self):
        queryset = Notification.objects.filter(user=self.request.user)

        params = self.request.query_params

        is_read = params.get("is_read")
        if is_read is not None:
            queryset = queryset.filter(is_read=is_read.lower() == "true")

        notification_type = params.get("type")
        if notification_type:
            queryset = queryset.filter(notification_type=notification_type.upper())

        return queryset


class NotificationMarkReadView(APIView):
    """
    POST /api/v1/notifications/<id>/read/ -> marks one notification
    as read.
    """

    permission_classes = (IsAuthenticated,)

    def post(self, request, notification_id):
        notification = NotificationService.mark_as_read(
            user=request.user,
            notification_id=notification_id,
        )
        return Response(
            NotificationSerializer(notification).data,
            status=status.HTTP_200_OK,
        )

from .models import Notification


class NotificationService:
    """
    Central place for creating notifications. Right now this only
    creates an in-app record. To actually send SMS or email, you'd
    plug a provider call in here too, e.g.:

        from .providers import send_sms
        send_sms(user.phone_number, message)

    Common Nigerian SMS providers: Termii, Africa's Talking, Kudisms.
    Keeping that call inside this one method means the rest of the
    codebase never needs to know or care how a notification is
    actually delivered.
    """

    @staticmethod
    def send(user, title, message, notification_type=Notification.NotificationType.SYSTEM):
        return Notification.objects.create(
            user=user,
            title=title,
            message=message,
            notification_type=notification_type,
        )

    @staticmethod
    def mark_as_read(user, notification_id):
        notification = Notification.objects.get(id=notification_id, user=user)
        notification.is_read = True
        notification.save(update_fields=["is_read"])
        return notification

from .models import AuditLog


class AuditService:
    """
    Every other app calls AuditService.log(...) instead of writing
    to AuditLog directly. That way, if the way audit logs are stored
    ever changes (e.g. moved to a separate database), only this file
    needs to change.
    """

    @staticmethod
    def log(action, user=None, description="", metadata=None, request=None):
        ip_address = None

        if request is not None:
            # X-Forwarded-For is set by load balancers/proxies; fall back
            # to REMOTE_ADDR for direct connections.
            forwarded_for = request.META.get("HTTP_X_FORWARDED_FOR")
            if forwarded_for:
                ip_address = forwarded_for.split(",")[0].strip()
            else:
                ip_address = request.META.get("REMOTE_ADDR")

        return AuditLog.objects.create(
            user=user,
            action=action,
            description=description,
            metadata=metadata or {},
            ip_address=ip_address,
        )

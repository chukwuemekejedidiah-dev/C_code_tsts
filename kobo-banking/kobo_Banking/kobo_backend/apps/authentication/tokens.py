from rest_framework_simplejwt.tokens import RefreshToken


def generate_tokens(user):

    refresh = RefreshToken.for_user(user)

    return {
        "refresh": str(refresh),
        "access": str(refresh.access_token),
    }


def generate_tokens_with_session(user, request=None):
    """
    Like generate_tokens, but also records a LoginSession row tied to
    the new refresh token's JTI, so it shows up in "manage devices"
    and can be individually revoked later.
    """
    from .device_utils import get_client_ip, parse_device_label
    from .models import LoginSession

    refresh = RefreshToken.for_user(user)
    user_agent = request.META.get("HTTP_USER_AGENT", "") if request else ""

    LoginSession.objects.create(
        user=user,
        refresh_token_jti=refresh["jti"],
        device_label=parse_device_label(user_agent),
        ip_address=get_client_ip(request),
        user_agent=user_agent[:255],
    )

    return {
        "refresh": str(refresh),
        "access": str(refresh.access_token),
    }
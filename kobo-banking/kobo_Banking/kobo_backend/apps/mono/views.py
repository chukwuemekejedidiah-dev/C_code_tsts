"""
Mono API views — all require an authenticated user.

Endpoints:
  POST  /api/v1/mono/exchange/          Exchange a Mono Connect code for an account_id
  POST  /api/v1/mono/bvn-verify/        BVN identity lookup via Mono
  GET   /api/v1/mono/linked-accounts/   List linked external accounts
  DELETE /api/v1/mono/linked-accounts/{account_id}/  Unlink an account
"""

import requests
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .models import MonoLinkedAccount
from .services import exchange_code, get_account_details, lookup_bvn


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def exchange_mono_code(request):
    """
    Accept the short-lived code from Mono Connect and exchange it for
    a permanent account_id, then persist the linked account.
    """
    code = request.data.get("code", "").strip()
    if not code:
        return Response(
            {"error": {"message": "code is required."}},
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        data = exchange_code(code)
    except requests.HTTPError as e:
        return Response(
            {"error": {"message": f"Mono rejected the code: {e.response.text}"}},
            status=status.HTTP_502_BAD_GATEWAY,
        )
    except Exception as e:
        return Response(
            {"error": {"message": "Could not reach Mono. Try again shortly."}},
            status=status.HTTP_502_BAD_GATEWAY,
        )

    account_id = data.get("id") or data.get("account_id") or ""
    if not account_id:
        return Response(
            {"error": {"message": "Mono returned an unexpected response."}},
            status=status.HTTP_502_BAD_GATEWAY,
        )

    # Optionally fetch richer account details from Mono.
    try:
        details = get_account_details(account_id)
        account_data = details.get("account", details)
    except Exception:
        account_data = {}

    institution = account_data.get("institution", {})

    linked, created = MonoLinkedAccount.objects.update_or_create(
        mono_account_id=account_id,
        defaults={
            "user": request.user,
            "institution_name": institution.get("name", ""),
            "account_name": account_data.get("name", ""),
            "account_number": account_data.get("accountNumber", ""),
            "account_type": account_data.get("type", ""),
            "currency": account_data.get("currency", "NGN"),
        },
    )

    return Response(
        {
            "account_id": linked.mono_account_id,
            "institution": linked.institution_name,
            "account_name": linked.account_name,
            "account_number": linked.account_number,
            "account_type": linked.account_type,
            "currency": linked.currency,
            "linked_at": linked.linked_at,
        },
        status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
    )


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def verify_bvn(request):
    """
    Verify a BVN via Mono's identity bureau.
    Returns confirmed { full_name, date_of_birth, phone_number, bvn }.
    """
    bvn = request.data.get("bvn", "").strip()
    if not bvn or not bvn.isdigit() or len(bvn) != 11:
        return Response(
            {"error": {"message": "Provide a valid 11-digit BVN."}},
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        result = lookup_bvn(bvn)
    except requests.HTTPError as e:
        return Response(
            {"error": {"message": f"BVN lookup failed: {e.response.text}"}},
            status=status.HTTP_502_BAD_GATEWAY,
        )
    except Exception:
        return Response(
            {"error": {"message": "Could not reach Mono identity service. Try again shortly."}},
            status=status.HTTP_502_BAD_GATEWAY,
        )

    return Response(result, status=status.HTTP_200_OK)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def list_linked_accounts(request):
    accounts = MonoLinkedAccount.objects.filter(user=request.user)
    return Response(
        {
            "results": [
                {
                    "id": str(a.id),
                    "account_id": a.mono_account_id,
                    "institution": a.institution_name,
                    "account_name": a.account_name,
                    "account_number": a.account_number,
                    "account_type": a.account_type,
                    "currency": a.currency,
                    "linked_at": a.linked_at,
                }
                for a in accounts
            ]
        }
    )


@api_view(["DELETE"])
@permission_classes([IsAuthenticated])
def unlink_account(request, account_id):
    try:
        linked = MonoLinkedAccount.objects.get(
            mono_account_id=account_id,
            user=request.user,
        )
        linked.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
    except MonoLinkedAccount.DoesNotExist:
        return Response(
            {"error": {"message": "Linked account not found."}},
            status=status.HTTP_404_NOT_FOUND,
        )

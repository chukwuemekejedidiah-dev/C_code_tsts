from django.contrib.auth.tokens import PasswordResetTokenGenerator
from django.core.cache import cache
from django.test import TestCase
from django.utils.encoding import force_bytes
from django.utils.http import urlsafe_base64_encode
from rest_framework.test import APIClient

from apps.users.models import User

REGISTER_URL = "/api/v1/auth/register/customer/"
LOGIN_URL = "/api/v1/auth/login/"
RESET_REQUEST_URL = "/api/v1/auth/password-reset/"
RESET_CONFIRM_URL = "/api/v1/auth/password-reset/confirm/"

VALID_REGISTRATION = dict(
    username="auth_test_user",
    email="auth.test@kobo.dev",
    password="StrongPass!2026",
    phone_number="08099998888",
    first_name="Auth",
    last_name="Test",
    date_of_birth="1994-01-01",
    bvn="11122233344",
    nin="55566677788",
    address="Lagos",
)


class AuthenticationFlowTests(TestCase):

    def setUp(self):
        cache.clear()
        self.client = APIClient()

    def test_registration_then_login_succeeds(self):
        response = self.client.post(REGISTER_URL, VALID_REGISTRATION, format="json")
        self.assertEqual(response.status_code, 201)

        response = self.client.post(
            LOGIN_URL,
            {"email": VALID_REGISTRATION["email"], "password": VALID_REGISTRATION["password"]},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.assertIn("tokens", response.json())

    def test_registration_sets_verification_flags(self):
        """
        Regression test: registration must actually mark the customer
        as BVN/NIN-verified (format-valid, pending a real provider -
        see AuthenticationService.register_customer) - otherwise the
        UI's "verified" confirmation screen would be lying, and loan
        eligibility (which requires both flags) would be permanently
        unreachable for every customer.
        """
        self.client.post(REGISTER_URL, VALID_REGISTRATION, format="json")
        customer = User.objects.get(email=VALID_REGISTRATION["email"]).customer_profile
        self.assertTrue(customer.is_bvn_verified)
        self.assertTrue(customer.is_nin_verified)

    def test_login_is_rate_limited_after_repeated_failures(self):
        self.client.post(REGISTER_URL, VALID_REGISTRATION, format="json")

        statuses = []
        for _ in range(12):
            response = self.client.post(
                LOGIN_URL,
                {"email": VALID_REGISTRATION["email"], "password": "wrong-password"},
                format="json",
            )
            statuses.append(response.status_code)

        self.assertIn(429, statuses, "Expected the login endpoint to throttle after repeated failed attempts")

    def test_password_reset_request_does_not_leak_whether_email_exists(self):
        self.client.post(REGISTER_URL, VALID_REGISTRATION, format="json")

        known = self.client.post(RESET_REQUEST_URL, {"email": VALID_REGISTRATION["email"]}, format="json")
        unknown = self.client.post(RESET_REQUEST_URL, {"email": "nobody-here@kobo.dev"}, format="json")

        self.assertEqual(known.status_code, 200)
        self.assertEqual(unknown.status_code, 200)
        self.assertEqual(known.json(), unknown.json())

    def test_password_reset_confirm_full_cycle(self):
        self.client.post(REGISTER_URL, VALID_REGISTRATION, format="json")
        user = User.objects.get(email=VALID_REGISTRATION["email"])

        uid = urlsafe_base64_encode(force_bytes(user.pk))
        token = PasswordResetTokenGenerator().make_token(user)

        response = self.client.post(
            RESET_CONFIRM_URL,
            {"uid": uid, "token": token, "new_password": "BrandNewPass!123", "confirm_password": "BrandNewPass!123"},
            format="json",
        )
        self.assertEqual(response.status_code, 200)

        login = self.client.post(
            LOGIN_URL,
            {"email": VALID_REGISTRATION["email"], "password": "BrandNewPass!123"},
            format="json",
        )
        self.assertEqual(login.status_code, 200)

    def test_password_reset_token_cannot_be_reused(self):
        self.client.post(REGISTER_URL, VALID_REGISTRATION, format="json")
        user = User.objects.get(email=VALID_REGISTRATION["email"])

        uid = urlsafe_base64_encode(force_bytes(user.pk))
        token = PasswordResetTokenGenerator().make_token(user)

        payload = {"uid": uid, "token": token, "new_password": "FirstReset!123", "confirm_password": "FirstReset!123"}
        first = self.client.post(RESET_CONFIRM_URL, payload, format="json")
        self.assertEqual(first.status_code, 200)

        second = self.client.post(RESET_CONFIRM_URL, {
            **payload, "new_password": "SecondReset!123", "confirm_password": "SecondReset!123",
        }, format="json")
        self.assertEqual(second.status_code, 400)

    def test_password_reset_confirm_rejects_invalid_token(self):
        self.client.post(REGISTER_URL, VALID_REGISTRATION, format="json")
        user = User.objects.get(email=VALID_REGISTRATION["email"])
        uid = urlsafe_base64_encode(force_bytes(user.pk))

        response = self.client.post(RESET_CONFIRM_URL, {
            "uid": uid, "token": "not-a-real-token",
            "new_password": "WhateverPass!123", "confirm_password": "WhateverPass!123",
        }, format="json")
        self.assertEqual(response.status_code, 400)


class TransactionPINTests(TestCase):

    def setUp(self):
        cache.clear()
        self.client = APIClient()
        self.client.post(REGISTER_URL, VALID_REGISTRATION, format="json")
        login = self.client.post(
            LOGIN_URL,
            {"email": VALID_REGISTRATION["email"], "password": VALID_REGISTRATION["password"]},
            format="json",
        )
        access = login.json()["tokens"]["access"]
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")

    def test_set_pin_then_change_it(self):
        response = self.client.post("/api/v1/auth/pin/set/", {"pin": "1234", "confirm_pin": "1234"}, format="json")
        self.assertEqual(response.status_code, 201)

        # Setting it again should fail - must use change instead.
        response = self.client.post("/api/v1/auth/pin/set/", {"pin": "5678", "confirm_pin": "5678"}, format="json")
        self.assertEqual(response.status_code, 400)

        response = self.client.post("/api/v1/auth/pin/change/", {
            "old_pin": "1234", "new_pin": "5678", "confirm_pin": "5678",
        }, format="json")
        self.assertEqual(response.status_code, 200)

        # Wrong old PIN should be rejected.
        response = self.client.post("/api/v1/auth/pin/change/", {
            "old_pin": "0000", "new_pin": "9999", "confirm_pin": "9999",
        }, format="json")
        self.assertEqual(response.status_code, 400)

    def test_pin_must_be_four_or_six_digits(self):
        response = self.client.post("/api/v1/auth/pin/set/", {"pin": "12", "confirm_pin": "12"}, format="json")
        self.assertEqual(response.status_code, 400)


class SessionManagementTests(TestCase):

    def setUp(self):
        cache.clear()
        self.client = APIClient()
        self.client.post(REGISTER_URL, VALID_REGISTRATION, format="json")

    def test_login_creates_a_listable_session(self):
        login = self.client.post(
            LOGIN_URL,
            {"email": VALID_REGISTRATION["email"], "password": VALID_REGISTRATION["password"]},
            format="json",
        )
        access = login.json()["tokens"]["access"]
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")

        response = self.client.get("/api/v1/auth/sessions/")
        self.assertEqual(response.status_code, 200)
        # Registration itself creates a session too, so expect >= 2.
        self.assertGreaterEqual(len(response.json()), 2)

    def test_revoking_a_session_blacklists_its_refresh_token(self):
        login = self.client.post(
            LOGIN_URL,
            {"email": VALID_REGISTRATION["email"], "password": VALID_REGISTRATION["password"]},
            format="json",
        )
        tokens = login.json()["tokens"]
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {tokens['access']}")

        sessions = self.client.get("/api/v1/auth/sessions/").json()
        most_recent_session_id = sessions[0]["id"]

        revoke = self.client.post(f"/api/v1/auth/sessions/{most_recent_session_id}/revoke/")
        self.assertEqual(revoke.status_code, 200)

        # That session's refresh token must no longer work.
        refresh_attempt = self.client.post("/api/v1/auth/refresh/", {"refresh": tokens["refresh"]}, format="json")
        self.assertEqual(refresh_attempt.status_code, 401)

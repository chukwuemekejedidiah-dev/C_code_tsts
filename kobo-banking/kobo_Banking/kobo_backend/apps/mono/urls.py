from django.urls import path
from . import views

urlpatterns = [
    path("exchange/",          views.exchange_mono_code,   name="mono-exchange"),
    path("bvn-verify/",        views.verify_bvn,           name="mono-bvn-verify"),
    path("linked-accounts/",   views.list_linked_accounts, name="mono-linked-list"),
    path("linked-accounts/<str:account_id>/", views.unlink_account, name="mono-unlink"),
]

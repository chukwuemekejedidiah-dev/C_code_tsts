from django.urls import path

from .views import ActiveFintechListView

urlpatterns = [

    path(
        "",
        ActiveFintechListView.as_view(),
        name="fintech-list",
    ),

]

from django.urls import path

from . import views


urlpatterns = [

    path(
        "create/",
        views.create_donation,
        name="create-donation"
    ),

    path(
        "detect/",
        views.detect_donation,
        name="detect-donation"
    ),

    path(
        "my-donations/",
        views.my_donations,
        name="my-donations"
    ),

]
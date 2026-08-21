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

    path(
        "<int:donation_id>/delete/",
        views.delete_donation,
        name="delete-donation"
    ),

    path(
        "<int:donation_id>/update/",
        views.update_donation_quantity,
        name="update-donation"
    ),

]
from django.urls import path
from . import views


urlpatterns = [

    #   donation APIs
    path(
        "create/",
        views.create_donation,
        name="create-donation"
    ),

    path(
        "my-donations/",
        views.my_donations,
        name="my-donations"
    ),

    #     Donation Image API
    path(
        "upload-image/",
        views.upload_image,
        name="upload-image"
    ),

    #  Donation Item API
    path(
        "add-item/",
        views.add_item,
        name="add-item"
    ),

    #  Donation Cart APIs
    path(
        "cart/add/",
        views.add_to_cart,
        name="add-to-cart"
    ),

    path(
        "cart/",
        views.view_cart,
        name="view-cart"
    ),
]
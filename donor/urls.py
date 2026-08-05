from django.urls import path
from . import views

urlpatterns = [
    path("create/", views.create_donation),
    path("my-donations/", views.my_donations),
]
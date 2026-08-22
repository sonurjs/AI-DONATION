from django.urls import path
from . import views

urlpatterns = [
    path("", views.list_notifications, name="list-notifications"),
    path("<int:notification_id>/read/", views.mark_as_read, name="mark-as-read"),
    path("mark-all-read/", views.mark_all_as_read, name="mark-all-read"),
]

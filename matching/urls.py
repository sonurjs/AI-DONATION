from django.urls import path
from . import views
 
urlpatterns = [
    path("find-matches/", views.find_matches, name="find-matches"),
    path("confirm-match/", views.confirm_match, name="confirm-match"),
    path("find-matches-for-request/", views.find_matches_for_request, name="find-matches-for-request"),
    path("confirm-match-for-request/", views.confirm_match_for_request, name="confirm-match-for-request"),
    path("ngo-matches/", views.ngo_matches, name="ngo-matches"),
    path("donor-matches/", views.donor_matches, name="donor-matches"),
    path("matches/<int:match_id>/confirm-pickup/", views.confirm_pickup, name="confirm-pickup"),
]
 
from django.urls import path
from .views import (
    top_donors_view,
    monthly_top_donors_view,
    my_reward_status_view,
    giving_highlights_view,
    ack_rank_up_view
)

urlpatterns = [
    path('top-donors/', top_donors_view, name='top_donors'),
    path('monthly-top-donors/', monthly_top_donors_view, name='monthly_top_donors'),
    path('my-status/', my_reward_status_view, name='my_reward_status'),
    path('highlights/', giving_highlights_view, name='giving_highlights'),
    path('ack-rank-up/', ack_rank_up_view, name='ack_rank_up'),
]

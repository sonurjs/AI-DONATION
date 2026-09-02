from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response
from rest_framework import status
from django.utils import timezone
from .services import (
    get_top_donors,
    get_monthly_top_donors,
    get_donor_status,
    get_rank_tier
)
from .models import DonorRewardProfile


@api_view(["GET"])
@permission_classes([AllowAny])
def top_donors_view(request):
    """Returns the Top 10 Donors list."""
    try:
        limit = int(request.GET.get("limit", 10))
    except ValueError:
        limit = 10
    limit = min(max(1, limit), 50)
    data = get_top_donors(limit=limit)
    return Response(data, status=status.HTTP_200_OK)


@api_view(["GET"])
@permission_classes([AllowAny])
def monthly_top_donors_view(request):
    """Returns Top Donors for the current calendar month."""
    now = timezone.now()
    try:
        year = int(request.GET.get("year", now.year))
        month = int(request.GET.get("month", now.month))
    except ValueError:
        year = now.year
        month = now.month

    data = get_monthly_top_donors(year=year, month=month, limit=10)
    month_name = now.strftime("%B %Y") if (year == now.year and month == now.month) else f"{month}/{year}"

    return Response({
        "month_name": month_name,
        "donors": data
    }, status=status.HTTP_200_OK)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def my_reward_status_view(request):
    """Returns reward status, points, rank, and progress for the authenticated donor."""
    data = get_donor_status(request.user)
    return Response(data, status=status.HTTP_200_OK)


@api_view(["GET"])
@permission_classes([AllowAny])
def giving_highlights_view(request):
    """Returns dynamic horizontal ticker messages based on live database data."""
    top_donors = get_top_donors(limit=3)
    monthly_top = get_monthly_top_donors(limit=1)

    highlights = []
    if top_donors:
        leader = top_donors[0]
        highlights.append(f"🏆 {leader['username']} is currently #1 on the leaderboard with {leader['reward_points']} points! 👑")

    if monthly_top:
        m_leader = monthly_top[0]
        highlights.append(f"🔥 {m_leader['username']} leads this month's impact with {m_leader['reward_points']} points!")

    highlights.extend([
        "🚀 Complete your deliveries to earn reward points and rise up the ranks!",
        "✨ High urgency NGO requests award a +5 bonus points boost!",
        "🌱 Every verified delivery empowers a community in need."
    ])

    return Response({"highlights": highlights}, status=status.HTTP_200_OK)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def ack_rank_up_view(request):
    """Acknowledges rank-up celebration modal to prevent duplicate popups."""
    profile, _ = DonorRewardProfile.objects.get_or_create(user=request.user)
    current_tier = get_rank_tier(profile.total_reward_points)
    profile.highest_notified_tier = current_tier["name"]
    profile.save()
    return Response({"success": True, "highest_notified_tier": profile.highest_notified_tier})

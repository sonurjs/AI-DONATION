from django.db import transaction
from django.db.models import Sum, Count, Q
from django.contrib.auth.models import User
from django.utils import timezone
from .models import DonorRewardProfile, RewardTransaction


TIERS = [
    {
        "name": "Bronze",
        "icon": "🥉",
        "tagline": "Just Getting Started!",
        "min_points": 0,
        "max_points": 99,
        "next_tier": "Silver",
        "next_threshold": 100,
        "level": 1,
    },
    {
        "name": "Silver",
        "icon": "🥈",
        "tagline": "Giving Feels Good!",
        "min_points": 100,
        "max_points": 299,
        "next_tier": "Gold",
        "next_threshold": 300,
        "level": 2,
    },
    {
        "name": "Gold",
        "icon": "🥇",
        "tagline": "Kindness on Fire!",
        "min_points": 300,
        "max_points": 599,
        "next_tier": "Platinum",
        "next_threshold": 600,
        "level": 3,
    },
    {
        "name": "Platinum",
        "icon": "💎",
        "tagline": "Impact Machine!",
        "min_points": 600,
        "max_points": 999,
        "next_tier": "Diamond",
        "next_threshold": 1000,
        "level": 4,
    },
    {
        "name": "Diamond",
        "icon": "👑",
        "tagline": "Donation Superstar!",
        "min_points": 1000,
        "max_points": 1999,
        "next_tier": "Legend",
        "next_threshold": 2000,
        "level": 5,
    },
    {
        "name": "Legend",
        "icon": "🏆",
        "tagline": "Making the World Better!",
        "min_points": 2000,
        "max_points": float("inf"),
        "next_tier": None,
        "next_threshold": None,
        "level": 6,
    },
]


def get_rank_tier(points):
    """Returns tier dictionary based on total points."""
    pts = max(0, points)
    for tier in TIERS:
        if tier["min_points"] <= pts <= tier["max_points"]:
            return tier
    return TIERS[0]


def get_tier_level(tier_name):
    for t in TIERS:
        if t["name"].lower() == (tier_name or "").lower():
            return t["level"]
    return 1


def award_match_reward(match):
    """
    Awards reward points for a successfully completed DonationMatch.
    Strictly idempotent: will NOT duplicate points if already awarded.
    """
    if not match or match.status != "Completed":
        return None

    donor_user = getattr(getattr(match, "donation", None), "user", None)
    if not donor_user:
        return None

    with transaction.atomic():
        # Check if already rewarded for this match
        if RewardTransaction.objects.filter(donation_match=match).exists():
            return RewardTransaction.objects.get(donation_match=match)

        # Base 10 points; +5 points bonus for High urgency NGO request
        urgency = getattr(getattr(match, "ngo_request", None), "urgency", "Medium")
        points = 15 if urgency == "High" else 10
        reason = f"Completed delivery: {match.matched_quantity} {getattr(match.donation.item, 'name', 'items')} ({urgency} Urgency)"

        tx = RewardTransaction.objects.create(
            user=donor_user,
            donation=match.donation,
            donation_match=match,
            points=points,
            reason=reason
        )

        profile, _ = DonorRewardProfile.objects.get_or_create(user=donor_user)
        old_tier = get_rank_tier(profile.total_reward_points)

        profile.total_reward_points += points
        profile.total_completed_deliveries += 1
        profile.save()

        new_tier = get_rank_tier(profile.total_reward_points)

        # Check for rank up notification
        if new_tier["level"] > old_tier["level"]:
            try:
                from notifications.models import Notification
                Notification.objects.create(
                    recipient=donor_user,
                    notification_type="PICKUP_CONFIRMED",  # Uses existing valid choice or general in-app
                    title=f"🎉 RANK UP! You reached {new_tier['name']}!",
                    message=f"Congratulations! You've advanced to {new_tier['icon']} {new_tier['name']}: \"{new_tier['tagline']}\". Thank you for your impactful contributions!",
                    related_donation=match.donation,
                    related_match=match
                )
            except Exception as e:
                print("Notification trigger error for rank up:", e)

        return tx


def get_eligible_donor_profiles():
    """Returns queryset of DonorRewardProfile for genuine donors (non-staff, non-NGO)."""
    ngo_user_ids = User.objects.filter(ngo__isnull=False).values_list("id", flat=True)
    return DonorRewardProfile.objects.exclude(
        user__is_staff=True
    ).exclude(
        user__is_superuser=True
    ).exclude(
        user_id__in=ngo_user_ids
    ).select_related("user")


def get_top_donors(limit=10):
    """
    Returns Top 10 Donors list ordered by:
    1. total_reward_points DESC
    2. total_completed_deliveries DESC
    3. created_at ASC
    4. id ASC
    """
    profiles = get_eligible_donor_profiles().filter(total_reward_points__gt=0).order_by(
        "-total_reward_points",
        "-total_completed_deliveries",
        "created_at",
        "id"
    )[:limit]

    results = []
    for idx, p in enumerate(profiles, start=1):
        tier = get_rank_tier(p.total_reward_points)
        raw_user = p.user.username
        display_name = p.user.get_full_name() or (raw_user.split('@')[0] if '@' in raw_user else raw_user)
        results.append({
            "rank": idx,
            "username": display_name,
            "reward_points": p.total_reward_points,
            "completed_deliveries": p.total_completed_deliveries,
            "rank_tier": tier["name"],
            "tagline": tier["tagline"],
            "icon": tier["icon"]
        })
    return results


def get_monthly_top_donors(year=None, month=None, limit=10):
    """
    Calculates monthly reward points earned during the calendar month.
    Does NOT reset permanent points; filters RewardTransaction.created_at.
    """
    now = timezone.now()
    year = year or now.year
    month = month or now.month

    ngo_user_ids = User.objects.filter(ngo__isnull=False).values_list("id", flat=True)

    monthly_stats = (
        RewardTransaction.objects.filter(
            created_at__year=year,
            created_at__month=month
        )
        .exclude(user__is_staff=True)
        .exclude(user__is_superuser=True)
        .exclude(user_id__in=ngo_user_ids)
        .values("user_id", "user__username")
        .annotate(
            monthly_points=Sum("points"),
            monthly_deliveries=Count("id")
        )
        .order_by("-monthly_points", "-monthly_deliveries", "user_id")[:limit]
    )

    results = []
    for idx, row in enumerate(monthly_stats, start=1):
        tier = get_rank_tier(row["monthly_points"])
        raw_user = row["user__username"]
        display_name = raw_user.split('@')[0] if '@' in raw_user else raw_user
        results.append({
            "rank": idx,
            "username": display_name,
            "reward_points": row["monthly_points"],
            "completed_deliveries": row["monthly_deliveries"],
            "rank_tier": tier["name"],
            "tagline": tier["tagline"],
            "icon": tier["icon"]
        })
    return results


def get_donor_status(user):
    """
    Returns authenticated donor's reward statistics, rank, tier, progress to next tier.
    """
    profile, _ = DonorRewardProfile.objects.get_or_create(user=user)
    tier = get_rank_tier(profile.total_reward_points)

    # Dynamic Overall Rank calculation
    all_eligible = get_eligible_donor_profiles().order_by(
        "-total_reward_points",
        "-total_completed_deliveries",
        "created_at",
        "id"
    )

    overall_rank = 1
    for idx, p in enumerate(all_eligible, start=1):
        if p.user_id == user.id:
            overall_rank = idx
            break

    # Progress to next rank calculation
    points_to_next_rank = 0
    progress_percentage = 100
    if tier["next_threshold"]:
        points_to_next_rank = max(0, tier["next_threshold"] - profile.total_reward_points)
        tier_span = tier["next_threshold"] - tier["min_points"]
        points_in_tier = profile.total_reward_points - tier["min_points"]
        progress_percentage = min(100, max(0, round((points_in_tier / tier_span) * 100)))

    # Check if a new tier was unlocked that hasn't been acknowledged in modal
    new_tier_unlocked = None
    if get_tier_level(tier["name"]) > get_tier_level(profile.highest_notified_tier):
        new_tier_unlocked = {
            "tier": tier["name"],
            "icon": tier["icon"],
            "tagline": tier["tagline"]
        }

    # Fetch recent transactions
    recent_txs = RewardTransaction.objects.filter(user=user).order_by("-created_at")[:5]
    recent_transactions_data = [
        {
            "id": tx.id,
            "points": tx.points,
            "reason": tx.reason,
            "created_at": tx.created_at.isoformat(),
        }
        for tx in recent_txs
    ]

    return {
        "username": user.username,
        "reward_points": profile.total_reward_points,
        "completed_deliveries": profile.total_completed_deliveries,
        "overall_rank": overall_rank,
        "rank_tier": tier["name"],
        "rank_icon": tier["icon"],
        "tagline": tier["tagline"],
        "next_rank": tier["next_tier"],
        "next_threshold": tier["next_threshold"],
        "points_to_next_rank": points_to_next_rank,
        "progress_percentage": progress_percentage,
        "new_tier_unlocked": new_tier_unlocked,
        "recent_transactions": recent_transactions_data
    }

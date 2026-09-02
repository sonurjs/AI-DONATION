from django.db import models
from django.contrib.auth.models import User


class DonorRewardProfile(models.Model):
    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name="reward_profile"
    )
    total_reward_points = models.PositiveIntegerField(default=0)
    total_completed_deliveries = models.PositiveIntegerField(default=0)
    highest_notified_tier = models.CharField(max_length=50, default="Bronze")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.user.username} - {self.total_reward_points} pts ({self.total_completed_deliveries} deliveries)"


class RewardTransaction(models.Model):
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="reward_transactions"
    )
    donation = models.ForeignKey(
        'donation.Donation',
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="reward_transactions"
    )
    donation_match = models.OneToOneField(
        'matching.DonationMatch',
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="reward_transaction"
    )
    points = models.PositiveIntegerField(default=10)
    reason = models.CharField(max_length=255, default="Completed Donation Delivery")
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"+{self.points} pts to {self.user.username} for Match #{self.donation_match_id or 'None'}"

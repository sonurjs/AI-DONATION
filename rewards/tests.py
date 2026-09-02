from django.test import TestCase
from django.contrib.auth.models import User
from django.utils import timezone
from datetime import timedelta
from rest_framework.test import APIClient
from rest_framework import status
from donation.models import Donation, Item
from ngos.models import NGO, NGORequest
from matching.models import DonationMatch
from rewards.models import DonorRewardProfile, RewardTransaction
from rewards.services import (
    award_match_reward,
    get_rank_tier,
    get_top_donors,
    get_monthly_top_donors,
    get_donor_status
)


class RewardsSystemTestCase(TestCase):
    def setUp(self):
        self.client = APIClient()

        # Create Donors
        self.donor1 = User.objects.create_user(username="donor_alice", password="password123", email="alice@test.com")
        self.donor2 = User.objects.create_user(username="donor_bob", password="password123", email="bob@test.com")
        self.donor3 = User.objects.create_user(username="donor_charlie", password="password123", email="charlie@test.com")

        # Create NGO User & NGO Profile
        self.ngo_user = User.objects.create_user(username="ngo_user", password="password123", email="ngo@test.com")
        self.ngo = NGO.objects.create(
            user=self.ngo_user,
            ngo_name="Helping Hands Foundation",
            status="Approved",
            phone_number="9876543210"
        )

        # Create Item
        self.item = Item.objects.create(name="Notebooks", category="Education", default_unit="unit")

        # Create NGO Request (Normal urgency)
        self.ngo_req_normal = NGORequest.objects.create(
            ngo=self.ngo,
            item=self.item,
            item_name="Notebooks",
            quantity_required=10,
            quantity_remaining=10,
            urgency="Medium",
            status="Pending"
        )

        # Create NGO Request (High urgency)
        self.ngo_req_high = NGORequest.objects.create(
            ngo=self.ngo,
            item=self.item,
            item_name="Notebooks",
            quantity_required=10,
            quantity_remaining=10,
            urgency="High",
            status="Pending"
        )

    def test_1_donor_uploads_donation_zero_points(self):
        """TEST 1: Donor uploads a donation -> 0 reward points."""
        donation = Donation.objects.create(
            user=self.donor1,
            item=self.item,
            quantity=5,
            quantity_remaining=5
        )
        profile = DonorRewardProfile.objects.filter(user=self.donor1).first()
        total_points = profile.total_reward_points if profile else 0
        self.assertEqual(total_points, 0)
        self.assertEqual(RewardTransaction.objects.filter(user=self.donor1).count(), 0)

    def test_2_donation_matched_not_completed_zero_points(self):
        """TEST 2: Donation is matched but not completed -> 0 reward points."""
        donation = Donation.objects.create(
            user=self.donor1,
            item=self.item,
            quantity=5,
            quantity_remaining=3
        )
        match = DonationMatch.objects.create(
            donation=donation,
            ngo_request=self.ngo_req_normal,
            matched_quantity=2,
            status="Matched"
        )
        profile = DonorRewardProfile.objects.filter(user=self.donor1).first()
        total_points = profile.total_reward_points if profile else 0
        self.assertEqual(total_points, 0)
        self.assertEqual(RewardTransaction.objects.filter(user=self.donor1).count(), 0)

    def test_3_delivery_completed_awards_points(self):
        """TEST 3: Donation/delivery becomes completed -> Reward points added exactly once."""
        donation = Donation.objects.create(
            user=self.donor1,
            item=self.item,
            quantity=5,
            quantity_remaining=0
        )
        match = DonationMatch.objects.create(
            donation=donation,
            ngo_request=self.ngo_req_normal,
            matched_quantity=5,
            status="Completed"
        )

        award_match_reward(match)

        profile = DonorRewardProfile.objects.get(user=self.donor1)
        self.assertEqual(profile.total_reward_points, 10)
        self.assertEqual(profile.total_completed_deliveries, 1)
        self.assertEqual(RewardTransaction.objects.filter(user=self.donor1).count(), 1)

    def test_4_call_completion_twice_no_duplicate_points(self):
        """TEST 4: Call completion endpoint/service twice -> Points must NOT be duplicated."""
        donation = Donation.objects.create(
            user=self.donor1,
            item=self.item,
            quantity=5,
            quantity_remaining=0
        )
        match = DonationMatch.objects.create(
            donation=donation,
            ngo_request=self.ngo_req_normal,
            matched_quantity=5,
            status="Completed"
        )

        award_match_reward(match)
        award_match_reward(match)  # Second invocation

        profile = DonorRewardProfile.objects.get(user=self.donor1)
        self.assertEqual(profile.total_reward_points, 10)
        self.assertEqual(profile.total_completed_deliveries, 1)
        self.assertEqual(RewardTransaction.objects.filter(donation_match=match).count(), 1)

    def test_5_donor_crosses_bronze_to_silver_rank_updates(self):
        """TEST 5: Donor crosses Bronze to Silver threshold (>= 100 points) -> Rank updates automatically."""
        profile, _ = DonorRewardProfile.objects.get_or_create(user=self.donor1)
        profile.total_reward_points = 95
        profile.save()

        tier_before = get_rank_tier(profile.total_reward_points)
        self.assertEqual(tier_before["name"], "Bronze")

        # Award 10 points for new completed delivery
        donation = Donation.objects.create(user=self.donor1, item=self.item, quantity=2, quantity_remaining=0)
        match = DonationMatch.objects.create(donation=donation, ngo_request=self.ngo_req_normal, matched_quantity=2, status="Completed")
        award_match_reward(match)

        profile.refresh_from_db()
        self.assertEqual(profile.total_reward_points, 105)
        tier_after = get_rank_tier(profile.total_reward_points)
        self.assertEqual(tier_after["name"], "Silver")
        self.assertEqual(tier_after["tagline"], "Giving Feels Good!")

    def test_6_multiple_donors_correct_top_10_ranking(self):
        """TEST 6: Create multiple donors with different points -> Correct Top 10 ranking."""
        p1, _ = DonorRewardProfile.objects.get_or_create(user=self.donor1, total_reward_points=350, total_completed_deliveries=20)
        p2, _ = DonorRewardProfile.objects.get_or_create(user=self.donor2, total_reward_points=120, total_completed_deliveries=8)
        p3, _ = DonorRewardProfile.objects.get_or_create(user=self.donor3, total_reward_points=650, total_completed_deliveries=40)

        top = get_top_donors(limit=10)
        self.assertEqual(len(top), 3)
        self.assertEqual(top[0]["username"], "donor_charlie")
        self.assertEqual(top[0]["rank"], 1)
        self.assertEqual(top[0]["rank_tier"], "Platinum")

        self.assertEqual(top[1]["username"], "donor_alice")
        self.assertEqual(top[1]["rank"], 2)
        self.assertEqual(top[1]["rank_tier"], "Gold")

        self.assertEqual(top[2]["username"], "donor_bob")
        self.assertEqual(top[2]["rank"], 3)
        self.assertEqual(top[2]["rank_tier"], "Silver")

    def test_7_two_donors_same_points_tie_breaking(self):
        """TEST 7: Two donors have same points -> Higher completed deliveries wins."""
        p1, _ = DonorRewardProfile.objects.get_or_create(user=self.donor1, total_reward_points=200, total_completed_deliveries=10)
        p2, _ = DonorRewardProfile.objects.get_or_create(user=self.donor2, total_reward_points=200, total_completed_deliveries=15)

        top = get_top_donors(limit=10)
        self.assertEqual(top[0]["username"], "donor_bob")  # 15 deliveries > 10 deliveries
        self.assertEqual(top[1]["username"], "donor_alice")

    def test_8_cancelled_donation_no_reward_points(self):
        """TEST 8: Cancelled donation -> No reward points."""
        donation = Donation.objects.create(user=self.donor1, item=self.item, quantity=3, quantity_remaining=0)
        match = DonationMatch.objects.create(donation=donation, ngo_request=self.ngo_req_normal, matched_quantity=3, status="Cancelled")

        award_match_reward(match)
        profile = DonorRewardProfile.objects.filter(user=self.donor1).first()
        self.assertIsNone(profile)
        self.assertEqual(RewardTransaction.objects.filter(user=self.donor1).count(), 0)

    def test_9_partial_donation_multiple_ngos_points_per_completed_portion(self):
        """TEST 9: Partial donation matched to multiple NGOs -> Rewards only awarded for completed portions."""
        donation = Donation.objects.create(user=self.donor1, item=self.item, quantity=5, quantity_remaining=0)

        # Match 1: 2 units to NGO normal (Medium urgency = 10 pts) -> Completed
        match1 = DonationMatch.objects.create(donation=donation, ngo_request=self.ngo_req_normal, matched_quantity=2, status="Completed")
        # Match 2: 3 units to NGO high urgency (High urgency = 15 pts) -> Still Pending
        match2 = DonationMatch.objects.create(donation=donation, ngo_request=self.ngo_req_high, matched_quantity=3, status="Pickup Pending")

        award_match_reward(match1)
        award_match_reward(match2)  # Should NOT award points because status != 'Completed'

        profile = DonorRewardProfile.objects.get(user=self.donor1)
        self.assertEqual(profile.total_reward_points, 10)
        self.assertEqual(profile.total_completed_deliveries, 1)

        # Later, match2 is delivered and completed
        match2.status = "Completed"
        match2.save()
        award_match_reward(match2)

        profile.refresh_from_db()
        self.assertEqual(profile.total_reward_points, 25)  # 10 + 15 (high urgency bonus)
        self.assertEqual(profile.total_completed_deliveries, 2)

    def test_10_monthly_leaderboard_counts_current_month_only(self):
        """TEST 10: Monthly leaderboard only counts transactions created during the current month."""
        now = timezone.now()
        last_month = now - timedelta(days=45)

        # Transaction 1: Last month
        tx_old = RewardTransaction.objects.create(
            user=self.donor1,
            points=50,
            reason="Old delivery"
        )
        RewardTransaction.objects.filter(id=tx_old.id).update(created_at=last_month)

        # Transaction 2: Current month
        RewardTransaction.objects.create(
            user=self.donor1,
            points=30,
            reason="Current delivery"
        )
        RewardTransaction.objects.create(
            user=self.donor2,
            points=80,
            reason="Current delivery"
        )

        monthly = get_monthly_top_donors(year=now.year, month=now.month)
        self.assertEqual(len(monthly), 2)
        self.assertEqual(monthly[0]["username"], "donor_bob")
        self.assertEqual(monthly[0]["reward_points"], 80)
        self.assertEqual(monthly[1]["username"], "donor_alice")
        self.assertEqual(monthly[1]["reward_points"], 30)  # Excludes the 50 pts from last month

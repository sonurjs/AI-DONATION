from django.contrib.auth.models import User
from rest_framework.test import APITestCase
from rest_framework import status
from donation.models import Item, Donation
from ngos.models import NGO, NGORequest
from matching.models import DonationMatch
from matching.views import trigger_auto_match

class MatchingEngineTests(APITestCase):
    def setUp(self):
        # 1. Get or create catalog items
        self.blanket_item, _ = Item.objects.get_or_create(name="Blanket", defaults={"category": "Clothing"})
        
        # 2. Create users
        self.donor_user = User.objects.create_user(username="donor@test.com", password="Password123")
        self.ngo_user_a = User.objects.create_user(username="ngoa@test.com", password="Password123")
        self.ngo_user_b = User.objects.create_user(username="ngob@test.com", password="Password123")
        
        # 3. Create NGO profiles
        self.ngo_a = NGO.objects.create(user=self.ngo_user_a, ngo_name="NGO A", status="Approved")
        self.ngo_b = NGO.objects.create(user=self.ngo_user_b, ngo_name="NGO B", status="Approved")

    def test_scenario_1(self):
        """
        TEST 1:
        NGO: Blanket, High priority, Required = 5
        Donor: Blanket, Quantity = 3
        Expected: Matched = 3, NGO remaining = 2, Donor remaining = 0
        """
        ngo_req = NGORequest.objects.create(
            ngo=self.ngo_a,
            item=self.blanket_item,
            quantity_required=5,
            urgency="High",
            location="Bangalore",
            status="Pending",
            quantity_remaining=5
        )
        
        donation = Donation.objects.create(
            user=self.donor_user,
            item=self.blanket_item,
            quantity=3,
            quantity_remaining=3
        )
        
        trigger_auto_match(donation)
        
        # Refresh
        donation.refresh_from_db()
        ngo_req.refresh_from_db()
        
        self.assertEqual(donation.quantity_remaining, 0)
        self.assertEqual(ngo_req.quantity_remaining, 2)
        self.assertEqual(ngo_req.quantity_fulfilled, 3)
        self.assertEqual(ngo_req.status, "Matched")
        
        self.assertEqual(DonationMatch.objects.count(), 1)
        match = DonationMatch.objects.first()
        self.assertEqual(match.matched_quantity, 3)
        self.assertEqual(match.status, "Matched")

    def test_scenario_2(self):
        """
        TEST 2:
        NGO: Blanket, Required = 10
        Donor: Blanket, Quantity = 50
        Expected: Matched = 10, NGO remaining = 0, Donor remaining = 40
        """
        ngo_req = NGORequest.objects.create(
            ngo=self.ngo_a,
            item=self.blanket_item,
            quantity_required=10,
            urgency="Medium",
            location="Bangalore",
            status="Pending",
            quantity_remaining=10
        )
        
        donation = Donation.objects.create(
            user=self.donor_user,
            item=self.blanket_item,
            quantity=50,
            quantity_remaining=50
        )
        
        trigger_auto_match(donation)
        
        # Refresh
        donation.refresh_from_db()
        ngo_req.refresh_from_db()
        
        self.assertEqual(donation.quantity_remaining, 40)
        self.assertEqual(ngo_req.quantity_remaining, 0)
        self.assertEqual(ngo_req.quantity_fulfilled, 10)
        self.assertEqual(ngo_req.status, "Fulfilled")
        
        match = DonationMatch.objects.first()
        self.assertEqual(match.matched_quantity, 10)

    def test_scenario_3(self):
        """
        TEST 3:
        NGO A: Blanket, High priority, Required = 5
        NGO B: Blanket, Medium priority, Required = 5
        Donor: Blanket, Quantity = 3
        Expected: 3 goes to NGO A, NGO A remaining = 2, NGO B remains unchanged (5).
        """
        ngo_req_a = NGORequest.objects.create(
            ngo=self.ngo_a,
            item=self.blanket_item,
            quantity_required=5,
            urgency="High",
            location="Bangalore",
            status="Pending",
            quantity_remaining=5
        )
        
        ngo_req_b = NGORequest.objects.create(
            ngo=self.ngo_b,
            item=self.blanket_item,
            quantity_required=5,
            urgency="Medium",
            location="Bangalore",
            status="Pending",
            quantity_remaining=5
        )
        
        donation = Donation.objects.create(
            user=self.donor_user,
            item=self.blanket_item,
            quantity=3,
            quantity_remaining=3
        )
        
        trigger_auto_match(donation)
        
        ngo_req_a.refresh_from_db()
        ngo_req_b.refresh_from_db()
        donation.refresh_from_db()
        
        self.assertEqual(donation.quantity_remaining, 0)
        self.assertEqual(ngo_req_a.quantity_remaining, 2)
        self.assertEqual(ngo_req_a.quantity_fulfilled, 3)
        self.assertEqual(ngo_req_b.quantity_remaining, 5)
        self.assertEqual(ngo_req_b.quantity_fulfilled, 0)

    def test_scenario_4(self):
        """
        TEST 4:
        NGO A: Blanket, High priority, Required = 5, Already received = 3, Remaining = 2
        Donor: Blanket, Quantity = 4
        Expected: 2 goes to NGO A, Donor remaining = 2, NGO A becomes Fulfilled.
        """
        ngo_req_a = NGORequest.objects.create(
            ngo=self.ngo_a,
            item=self.blanket_item,
            quantity_required=5,
            quantity_fulfilled=3,
            quantity_remaining=2,
            urgency="High",
            location="Bangalore",
            status="Matched"
        )
        
        donation = Donation.objects.create(
            user=self.donor_user,
            item=self.blanket_item,
            quantity=4,
            quantity_remaining=4
        )
        
        trigger_auto_match(donation)
        
        ngo_req_a.refresh_from_db()
        donation.refresh_from_db()
        
        self.assertEqual(donation.quantity_remaining, 2)
        self.assertEqual(ngo_req_a.quantity_remaining, 0)
        self.assertEqual(ngo_req_a.quantity_fulfilled, 5)
        self.assertEqual(ngo_req_a.status, "Fulfilled")

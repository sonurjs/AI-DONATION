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
        self.assertEqual(ngo_req.status, "Pending")
        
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
        self.assertEqual(ngo_req.status, "Matched")
        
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
        self.assertEqual(ngo_req_a.status, "Matched")

    def test_scenario_book_matching(self):
        """
        Scenario verification:
        NGO A needs 2 Books
        Donor has 5 Books
        Expected: matched = 2, NGO A remaining = 0, Donor remaining = 3.
        Then verify that the remaining 3 donor books are skipped for NGO A and matched with NGO B (needs 5).
        Expected: matched = 3, NGO B remaining = 2, Donor remaining = 0.
        """
        book_item, _ = Item.objects.get_or_create(name="Book", defaults={"category": "Education"})

        ngo_req_a = NGORequest.objects.create(
            ngo=self.ngo_a,
            item=book_item,
            quantity_required=2,
            urgency="High",
            location="Bangalore",
            status="Pending",
            quantity_remaining=2
        )

        donation = Donation.objects.create(
            user=self.donor_user,
            item=book_item,
            quantity=5,
            quantity_remaining=5
        )

        # 1. First trigger match
        trigger_auto_match(donation)

        donation.refresh_from_db()
        ngo_req_a.refresh_from_db()

        self.assertEqual(donation.quantity_remaining, 3)
        self.assertEqual(ngo_req_a.quantity_remaining, 0)
        self.assertEqual(ngo_req_a.quantity_fulfilled, 2)
        self.assertEqual(ngo_req_a.status, "Matched")

        # Verify that match count is 1 and matched quantity is 2
        self.assertEqual(DonationMatch.objects.filter(donation=donation).count(), 1)
        self.assertEqual(DonationMatch.objects.filter(donation=donation).first().matched_quantity, 2)

        # 2. Add second NGO B request for Book (needs 5)
        ngo_req_b = NGORequest.objects.create(
            ngo=self.ngo_b,
            item=book_item,
            quantity_required=5,
            urgency="Medium",
            location="Bangalore",
            status="Pending",
            quantity_remaining=5
        )

        # Trigger match again for the remaining donation
        trigger_auto_match(donation)

        donation.refresh_from_db()
        ngo_req_b.refresh_from_db()

        self.assertEqual(donation.quantity_remaining, 0)
        self.assertEqual(ngo_req_b.quantity_remaining, 2)
        self.assertEqual(ngo_req_b.quantity_fulfilled, 3)
        self.assertEqual(ngo_req_b.status, "Pending")

        # Verify there are now 2 matches under this donation
        self.assertEqual(DonationMatch.objects.filter(donation=donation).count(), 2)

    def test_exclude_unapproved_ngo_requests(self):
        """
        Verify that trigger_auto_match and find_matches exclude requests from Pending/Rejected NGOs.
        """
        self.client.force_authenticate(user=self.donor_user)
        book_item, _ = Item.objects.get_or_create(name="Book", defaults={"category": "Education"})

        # Pending NGO Request
        ngo_user_pending = User.objects.create_user(username="pending_ngo@test.com", password="Password123")
        ngo_pending = NGO.objects.create(user=ngo_user_pending, ngo_name="Pending NGO", status="Pending")
        ngo_req_pending = NGORequest.objects.create(
            ngo=ngo_pending,
            item=book_item,
            quantity_required=5,
            urgency="High",
            location="Bangalore",
            status="Pending",
            quantity_remaining=5
        )

        # Rejected NGO Request
        ngo_user_rejected = User.objects.create_user(username="rejected_ngo@test.com", password="Password123")
        ngo_rejected = NGO.objects.create(user=ngo_user_rejected, ngo_name="Rejected NGO", status="Rejected")
        ngo_req_rejected = NGORequest.objects.create(
            ngo=ngo_rejected,
            item=book_item,
            quantity_required=5,
            urgency="High",
            location="Bangalore",
            status="Pending",
            quantity_remaining=5
        )

        # Donation of 5 Books
        donation = Donation.objects.create(
            user=self.donor_user,
            item=book_item,
            quantity=5,
            quantity_remaining=5
        )

        # Run auto match
        trigger_auto_match(donation)

        donation.refresh_from_db()
        ngo_req_pending.refresh_from_db()
        ngo_req_rejected.refresh_from_db()

        # Should NOT match since both NGOs are Pending/Rejected
        self.assertEqual(donation.quantity_remaining, 5)
        self.assertEqual(ngo_req_pending.quantity_remaining, 5)
        self.assertEqual(ngo_req_rejected.quantity_remaining, 5)
        self.assertEqual(DonationMatch.objects.count(), 0)

        # Verify manual find-matches also returns empty
        response = self.client.post("/api/matching/find-matches/", {"donation_id": donation.id}, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data), 0)

        # Verify manual confirm-match fails for pending/rejected
        response_confirm = self.client.post("/api/matching/confirm-match/", {
            "donation_id": donation.id,
            "ngo_request_id": ngo_req_pending.id
        }, format="json")
        self.assertEqual(response_confirm.status_code, 403)

    def test_unit_system_scenario_1(self):
        # Retrieve or create items
        rice_item, _ = Item.objects.get_or_create(name="Rice", defaults={"category": "Food", "default_unit": "kg"})
        rice_item.default_unit = "kg"
        rice_item.save()

        # TEST 1: NGO: 5 kg Rice, Donor: 3 kg Rice
        ngo_req_1 = NGORequest.objects.create(
            ngo=self.ngo_a,
            item=rice_item,
            quantity_required=5,
            urgency="High",
            location="Bangalore",
            status="Pending",
            quantity_remaining=5
        )
        donation_1 = Donation.objects.create(
            user=self.donor_user,
            item=rice_item,
            quantity=3,
            quantity_remaining=3
        )
        trigger_auto_match(donation_1)
        donation_1.refresh_from_db()
        ngo_req_1.refresh_from_db()
        self.assertEqual(donation_1.quantity_remaining, 0)
        self.assertEqual(ngo_req_1.quantity_remaining, 2)
        self.assertEqual(ngo_req_1.quantity_fulfilled, 3)

    def test_unit_system_scenario_2(self):
        # Retrieve or create items
        rice_item, _ = Item.objects.get_or_create(name="Rice", defaults={"category": "Food", "default_unit": "kg"})
        rice_item.default_unit = "kg"
        rice_item.save()

        # TEST 2: NGO: 10 kg Rice, Donor: 50 kg Rice
        ngo_req_2 = NGORequest.objects.create(
            ngo=self.ngo_a,
            item=rice_item,
            quantity_required=10,
            urgency="Medium",
            location="Bangalore",
            status="Pending",
            quantity_remaining=10
        )
        donation_2 = Donation.objects.create(
            user=self.donor_user,
            item=rice_item,
            quantity=50,
            quantity_remaining=50
        )
        trigger_auto_match(donation_2)
        donation_2.refresh_from_db()
        ngo_req_2.refresh_from_db()
        self.assertEqual(donation_2.quantity_remaining, 40)
        self.assertEqual(ngo_req_2.quantity_remaining, 0)
        self.assertEqual(ngo_req_2.quantity_fulfilled, 10)

    def test_unit_system_scenario_3(self):
        # Retrieve or create items
        rice_item, _ = Item.objects.get_or_create(name="Rice", defaults={"category": "Food", "default_unit": "kg"})
        rice_item.default_unit = "kg"
        rice_item.save()

        # TEST 3: NGO A: 5 kg Rice High priority, NGO B: 5 kg Rice Medium priority, Donor: 3 kg Rice
        ngo_req_3a = NGORequest.objects.create(
            ngo=self.ngo_a,
            item=rice_item,
            quantity_required=5,
            urgency="High",
            location="Bangalore",
            status="Pending",
            quantity_remaining=5
        )
        ngo_req_3b = NGORequest.objects.create(
            ngo=self.ngo_b,
            item=rice_item,
            quantity_required=5,
            urgency="Medium",
            location="Bangalore",
            status="Pending",
            quantity_remaining=5
        )
        donation_3 = Donation.objects.create(
            user=self.donor_user,
            item=rice_item,
            quantity=3,
            quantity_remaining=3
        )
        trigger_auto_match(donation_3)
        ngo_req_3a.refresh_from_db()
        ngo_req_3b.refresh_from_db()
        self.assertEqual(ngo_req_3a.quantity_remaining, 2)
        self.assertEqual(ngo_req_3b.quantity_remaining, 5)

    def test_unit_system_scenario_4(self):
        # Retrieve or create items
        rice_item, _ = Item.objects.get_or_create(name="Rice", defaults={"category": "Food", "default_unit": "kg"})
        cooking_oil_item, _ = Item.objects.get_or_create(name="Cooking Oil", defaults={"category": "Food", "default_unit": "litre"})

        # Make sure Rice has correct unit
        rice_item.default_unit = "kg"
        rice_item.save()
        # Make sure Cooking Oil has correct unit
        cooking_oil_item.default_unit = "litre"
        cooking_oil_item.save()

        # TEST 4: NGO: 10 kg Rice, Donor: 5 litre Cooking Oil -> No Match
        ngo_req_4 = NGORequest.objects.create(
            ngo=self.ngo_a,
            item=rice_item,
            quantity_required=10,
            urgency="High",
            location="Bangalore",
            status="Pending",
            quantity_remaining=10
        )
        donation_4 = Donation.objects.create(
            user=self.donor_user,
            item=cooking_oil_item,
            quantity=5,
            quantity_remaining=5
        )
        trigger_auto_match(donation_4)
        donation_4.refresh_from_db()
        ngo_req_4.refresh_from_db()
        self.assertEqual(donation_4.quantity_remaining, 5)
        self.assertEqual(ngo_req_4.quantity_remaining, 10)

    def test_unit_system_scenario_5(self):
        # Retrieve or create items
        book_item, _ = Item.objects.get_or_create(name="Book", defaults={"category": "Education", "default_unit": "unit"})
        book_item.default_unit = "unit"
        book_item.save()

        # TEST 5: NGO: 10 units Books, Donor: 5 units Books
        ngo_req_5 = NGORequest.objects.create(
            ngo=self.ngo_a,
            item=book_item,
            quantity_required=10,
            urgency="Medium",
            location="Bangalore",
            status="Pending",
            quantity_remaining=10
        )
        donation_5 = Donation.objects.create(
            user=self.donor_user,
            item=book_item,
            quantity=5,
            quantity_remaining=5
        )
        trigger_auto_match(donation_5)
        donation_5.refresh_from_db()
        ngo_req_5.refresh_from_db()
        self.assertEqual(donation_5.quantity_remaining, 0)
        self.assertEqual(ngo_req_5.quantity_remaining, 5)

    def test_cancel_match_success(self):
        # Create requests, donations and a match
        ngo_req = NGORequest.objects.create(
            ngo=self.ngo_a,
            item=self.blanket_item,
            quantity_required=10,
            urgency="Medium",
            location="Bangalore",
            status="Matched",
            quantity_remaining=5,
            quantity_fulfilled=5
        )
        donation = Donation.objects.create(
            user=self.donor_user,
            item=self.blanket_item,
            quantity=10,
            quantity_remaining=5
        )
        match = DonationMatch.objects.create(
            donation=donation,
            ngo_request=ngo_req,
            matched_quantity=5,
            status="Matched"
        )

        self.client.force_authenticate(user=self.donor_user)
        response = self.client.delete(f"/api/matching/matches/{match.id}/delete/")
        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.data["success"])

        # Check that match is deleted
        self.assertFalse(DonationMatch.objects.filter(id=match.id).exists())

        # Check restored quantities
        donation.refresh_from_db()
        ngo_req.refresh_from_db()
        self.assertEqual(donation.quantity_remaining, 10)
        self.assertEqual(ngo_req.quantity_remaining, 10)
        self.assertEqual(ngo_req.quantity_fulfilled, 0)
        self.assertEqual(ngo_req.status, "Pending")





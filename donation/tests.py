from django.test import TestCase
from unittest.mock import patch
from donation.detection_service import process_detection

class FallbackDetectionTestCase(TestCase):

    @patch('donation.detection_service.detect_image_with_rtdetr')
    @patch('donation.detection_service.detect_image_with_yolo')
    @patch('donation.genai.normalize_objects_with_llm')
    def test_pipeline_multi_object_overlap(self, mock_llm_norm, mock_yolo, mock_rtdetr):
        from donation.models import Item
        # Setup catalog items
        item_shirt, _ = Item.objects.get_or_create(name="Shirt", defaults={"category": "Clothing"})
        item_shoes, _ = Item.objects.get_or_create(name="Shoes", defaults={"category": "Footwear"})

        # Mock RT-DETR detections
        mock_rtdetr.return_value = [
            {"object_name": "shirt", "confidence": 0.85, "bbox": {"x1": 10, "y1": 10, "x2": 50, "y2": 50}},
            {"object_name": "shirt", "confidence": 0.90, "bbox": {"x1": 60, "y1": 60, "x2": 100, "y2": 100}}
        ]

        # Mock YOLO detections
        mock_yolo.return_value = [
            {"object_name": "shirt", "confidence": 0.95, "bbox": {"x1": 12, "y1": 12, "x2": 48, "y2": 48}},  # Overlaps with shirt 1
            {"object_name": "shoes", "confidence": 0.75, "bbox": {"x1": 200, "y1": 200, "x2": 250, "y2": 250}}
        ]

        # Mock LLM normalization map
        mock_llm_norm.return_value = {
            "shirt": {"item_name": "Shirt", "item_id": item_shirt.id, "category": "Clothing"},
            "shoes": {"item_name": "Shoes", "item_id": item_shoes.id, "category": "Footwear"}
        }

        # Run pipeline
        result = process_detection("dummy.jpg")

        self.assertTrue(result["success"])
        self.assertEqual(result["model_used"], "RT-DETR+YOLO")
        self.assertEqual(len(result["objects"]), 2)

        # Get results
        shirt_obj = next(o for o in result["objects"] if o["object_name"] == "Shirt")
        shoes_obj = next(o for o in result["objects"] if o["object_name"] == "Shoes")

        # Verifications
        self.assertEqual(shirt_obj["quantity"], 2)
        self.assertAlmostEqual(shirt_obj["confidence"], 0.95)
        self.assertEqual(shirt_obj["item_id"], item_shirt.id)

        self.assertEqual(shoes_obj["quantity"], 1)
        self.assertAlmostEqual(shoes_obj["confidence"], 0.75)
        self.assertEqual(shoes_obj["item_id"], item_shoes.id)



from rest_framework.test import APITestCase
from django.contrib.auth.models import User
from donation.models import Donation, Item

class DonationDeletionTestCase(APITestCase):

    def setUp(self):
        self.donor_user = User.objects.create_user(username="donor@test.com", password="Password123")
        self.other_user = User.objects.create_user(username="other@test.com", password="Password123")
        
        self.item, _ = Item.objects.get_or_create(name="Blanket", defaults={"category": "Clothing"})
        
        # 1. Unmatched donation
        self.unmatched_donation = Donation.objects.create(
            user=self.donor_user,
            item=self.item,
            quantity=5,
            quantity_remaining=5
        )
        
        # 2. Matched donation (remaining < quantity)
        self.matched_donation = Donation.objects.create(
            user=self.donor_user,
            item=self.item,
            quantity=5,
            quantity_remaining=3
        )
        
        # 3. Other user's donation
        self.other_donation = Donation.objects.create(
            user=self.other_user,
            item=self.item,
            quantity=5,
            quantity_remaining=5
        )

    def test_delete_unmatched_donation_success(self):
        self.client.force_authenticate(user=self.donor_user)
        response = self.client.delete(f"/api/donations/{self.unmatched_donation.id}/delete/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["message"], "Donation deleted successfully")
        self.assertFalse(Donation.objects.filter(id=self.unmatched_donation.id).exists())

    def test_delete_matched_donation_failure(self):
        self.client.force_authenticate(user=self.donor_user)
        response = self.client.delete(f"/api/donations/{self.matched_donation.id}/delete/")
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.data["message"], "Matched donations cannot be deleted.")
        self.assertTrue(Donation.objects.filter(id=self.matched_donation.id).exists())

    def test_delete_other_user_donation_forbidden(self):
        self.client.force_authenticate(user=self.donor_user)
        response = self.client.delete(f"/api/donations/{self.other_donation.id}/delete/")
        self.assertEqual(response.status_code, 403)
        self.assertEqual(response.data["message"], "You do not have permission to delete this donation.")
        self.assertTrue(Donation.objects.filter(id=self.other_donation.id).exists())

    def test_delete_non_existent_donation_not_found(self):
        self.client.force_authenticate(user=self.donor_user)
        response = self.client.delete("/api/donations/99999/delete/")
        self.assertEqual(response.status_code, 404)
        self.assertEqual(response.data["message"], "Donation not found.")


from ngos.models import NGORequest, NGO
from matching.models import DonationMatch

class MultiDonationMatchingIntegrationTestCase(APITestCase):

    def setUp(self):
        # 1. Create Donor User
        self.donor = User.objects.create_user(username="donor@test.com", password="Asha@12345")
        self.client.force_authenticate(user=self.donor)

        # 2. Create Items
        self.book, _ = Item.objects.get_or_create(name="Book", defaults={"category": "Education"})
        self.laptop, _ = Item.objects.get_or_create(name="Laptop", defaults={"category": "Electronics"})

        # 3. Create NGO Users and Approved NGO profiles
        self.user_a = User.objects.create_user(username="ngo_a", password="Asha@12345")
        self.ngo_a = NGO.objects.create(user=self.user_a, ngo_name="NGO A", status="Approved")

        self.user_b = User.objects.create_user(username="ngo_b", password="Asha@12345")
        self.ngo_b = NGO.objects.create(user=self.user_b, ngo_name="NGO B", status="Approved")

        self.user_c = User.objects.create_user(username="ngo_c", password="Asha@12345")
        self.ngo_c = NGO.objects.create(user=self.user_c, ngo_name="NGO C", status="Approved")

        # 4. Create NGO Requests
        # NGO A: Book, Required = 2, Priority = High
        self.req_a = NGORequest.objects.create(
            ngo=self.ngo_a,
            item=self.book,
            quantity_required=2,
            quantity_remaining=2,
            urgency="High",
            status="Pending"
        )

        # NGO B: Book, Required = 5, Priority = Medium
        self.req_b = NGORequest.objects.create(
            ngo=self.ngo_b,
            item=self.book,
            quantity_required=5,
            quantity_remaining=5,
            urgency="Medium",
            status="Pending"
        )

        # NGO C: Laptop, Required = 3, Priority = High
        self.req_c = NGORequest.objects.create(
            ngo=self.ngo_c,
            item=self.laptop,
            quantity_required=3,
            quantity_remaining=3,
            urgency="High",
            status="Pending"
        )

    def test_multi_donation_auto_matching(self):
        # Simulation payload
        payload = {
            "items": [
                {"item": self.book.id, "quantity": 5},
                {"item": self.laptop.id, "quantity": 1}
            ],
            "mode": "auto"
        }

        response = self.client.post("/api/donations/create/", payload, format="json")
        self.assertEqual(response.status_code, 201)
        self.assertTrue(response.data["success"])

        # Fetch created donations
        donations = Donation.objects.filter(user=self.donor).order_by("id")
        self.assertEqual(donations.count(), 2)

        donation_book = donations.filter(item=self.book).first()
        donation_laptop = donations.filter(item=self.laptop).first()

        self.assertIsNotNone(donation_book)
        self.assertIsNotNone(donation_laptop)

        # BOOK verification
        self.req_a.refresh_from_db()
        self.req_b.refresh_from_db()
        donation_book.refresh_from_db()

        self.assertEqual(self.req_a.quantity_remaining, 0)
        self.assertEqual(self.req_a.status, "Fulfilled")

        self.assertEqual(self.req_b.quantity_remaining, 2)
        self.assertEqual(self.req_b.status, "Matched")

        self.assertEqual(donation_book.quantity_remaining, 0)

        # LAPTOP verification
        self.req_c.refresh_from_db()
        donation_laptop.refresh_from_db()

        self.assertEqual(self.req_c.quantity_remaining, 2)
        self.assertEqual(self.req_c.status, "Matched")

        self.assertEqual(donation_laptop.quantity_remaining, 0)

        # Verify DonationMatch records
        matches = DonationMatch.objects.filter(donation__user=self.donor)
        self.assertEqual(matches.count(), 3)

        match_a = matches.filter(ngo_request=self.req_a).first()
        match_b = matches.filter(ngo_request=self.req_b).first()
        match_c = matches.filter(ngo_request=self.req_c).first()

        self.assertIsNotNone(match_a)
        self.assertEqual(match_a.matched_quantity, 2)

        self.assertIsNotNone(match_b)
        self.assertEqual(match_b.matched_quantity, 3)

        self.assertIsNotNone(match_c)
        self.assertEqual(match_c.matched_quantity, 1)

    def test_different_items_cannot_match(self):
        # Create a donation for book
        donation = Donation.objects.create(
            user=self.donor,
            item=self.book,
            quantity=1,
            quantity_remaining=1
        )
        
        # Try manual match confirming book donation to laptop request (req_c)
        payload = {
            "donation_id": donation.id,
            "ngo_request_id": self.req_c.id
        }
        
        response = self.client.post("/api/matching/confirm-match/", payload, format="json")
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.data["message"], "Cannot match different catalog items.")




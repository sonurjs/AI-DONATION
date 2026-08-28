from django.test import TestCase
from django.contrib.auth.models import User
from rest_framework.test import APITestCase
from rest_framework import status
from ngos.models import NGO, NGORequest

class NGORequestTests(APITestCase):
    def setUp(self):
        # Create user
        self.user = User.objects.create_user(
            username="testngo@gmail.com",
            email="testngo@gmail.com",
            password="NgoPassword123"
        )
        # Create NGO profile
        self.ngo = NGO.objects.create(
            user=self.user,
            ngo_name="Test NGO",
            registration_number="REG-12345",
            phone_number="9876543210",
            address="Test Address",
            city="Bangalore",
            state="Karnataka",
            pincode="560001",
            status="Approved"
        )
        # Auth client
        self.client.force_authenticate(user=self.user)

    def test_create_request_success(self):
        payload = {
            "item_name": "Blankets",
            "category": "Clothing",
            "quantity_required": 100,
            "urgency": "High",
            "description": "Winter blankets required for children.",
            "needed_by": "2026-08-20",
            "location": "Bangalore"
        }
        response = self.client.post("/api/ngos/requests/", payload, format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(NGORequest.objects.count(), 1)
        req = NGORequest.objects.first()
        self.assertEqual(req.item_name, "Blankets")
        self.assertEqual(req.status, "Pending")
        self.assertEqual(req.ngo, self.ngo)

    def test_create_request_unapproved(self):
        self.ngo.status = "Pending"
        self.ngo.save()
        payload = {
            "item_name": "Blankets",
            "category": "Clothing",
            "quantity_required": 100,
            "urgency": "High",
            "location": "Bangalore"
        }
        response = self.client.post("/api/ngos/requests/", payload, format="json")
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(response.data["message"], "NGO account is not approved.")
        self.assertEqual(NGORequest.objects.count(), 0)

    def test_get_my_requests(self):
        # Create a request
        NGORequest.objects.create(
            ngo=self.ngo,
            item_name="Blankets",
            category="Clothing",
            quantity_required=10,
            urgency="High",
            location="Bangalore",
            status="Pending"
        )
        response = self.client.get("/api/ngos/requests/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(response.data[0]["item_name"], "Blankets")

    def test_update_profile_success(self):
        payload = {
            "ngo_name": "Updated NGO Name",
            "registration_number": "REG-99999",
            "email": "updated_email@test.com",
            "phone_number": "1234567890",
            "website_link": "https://updatedngo.org",
            "address": "Updated Address",
            "city": "Mysuru",
            "state": "Karnataka",
            "pincode": "570001",
            "language": "Kannada"
        }
        response = self.client.put("/api/ngos/update-profile/", payload, format="json")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["message"], "NGO Profile Updated Successfully")
        
        self.ngo.refresh_from_db()
        self.user.refresh_from_db()
        self.assertEqual(self.ngo.ngo_name, "Updated NGO Name")
        self.assertEqual(self.ngo.registration_number, "REG-99999")
        self.assertEqual(self.user.email, "updated_email@test.com")


class ApprovedNGOTests(APITestCase):
    def setUp(self):
        # Create users
        self.donor_user = User.objects.create_user(username="donor@test.com", password="Password123")
        self.user_approved = User.objects.create_user(username="approved@test.com", password="Password123")
        self.user_pending = User.objects.create_user(username="pending@test.com", password="Password123")
        self.user_rejected = User.objects.create_user(username="rejected@test.com", password="Password123")

        # Create NGOs
        self.ngo_approved = NGO.objects.create(
            user=self.user_approved,
            ngo_name="Asha Care Foundation",
            city="Bangalore",
            state="Karnataka",
            status="Approved"
        )
        self.ngo_pending = NGO.objects.create(
            user=self.user_pending,
            ngo_name="Pending NGO",
            city="Bangalore",
            status="Pending"
        )
        self.ngo_rejected = NGO.objects.create(
            user=self.user_rejected,
            ngo_name="Rejected NGO",
            city="Mysuru",
            status="Rejected"
        )

        # Create requests on Approved NGO
        # 1. Active Pending request
        self.req_pending = NGORequest.objects.create(
            ngo=self.ngo_approved,
            item_name="Blankets",
            category="Clothing",
            quantity_required=10,
            quantity_remaining=5,
            urgency="High",
            location="Bangalore",
            status="Pending"
        )
        # 2. Active Matched request
        self.req_matched = NGORequest.objects.create(
            ngo=self.ngo_approved,
            item_name="Rice",
            category="Food",
            quantity_required=20,
            quantity_remaining=20,
            urgency="Medium",
            location="Bangalore",
            status="Matched"
        )
        # 3. Fulfilled request (should be excluded)
        self.req_fulfilled = NGORequest.objects.create(
            ngo=self.ngo_approved,
            item_name="Books",
            category="Education",
            quantity_required=15,
            quantity_remaining=0,
            urgency="Low",
            location="Bangalore",
            status="Fulfilled"
        )
        # 4. Cancelled request (should be excluded)
        self.req_cancelled = NGORequest.objects.create(
            ngo=self.ngo_approved,
            item_name="Medicines",
            category="Healthcare",
            quantity_required=5,
            quantity_remaining=5,
            urgency="High",
            location="Bangalore",
            status="Cancelled"
        )

        # Auth donor user
        self.client.force_authenticate(user=self.donor_user)

    def test_list_approved_ngos_success(self):
        response = self.client.get("/api/ngos/approved/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        
        # Should only return 1 NGO (the approved one)
        self.assertEqual(len(response.data), 1)
        ngo_data = response.data[0]
        self.assertEqual(ngo_data["ngo_name"], "Asha Care Foundation")
        self.assertEqual(ngo_data["status"], "Approved")

        # Verify active requests filtered inside NGO
        active_reqs = ngo_data["active_requests"]
        # Only pending and matched with remaining > 0 should be present
        self.assertEqual(len(active_reqs), 2)
        
        item_names = [r["item_name"] for r in active_reqs]
        self.assertIn("Blankets", item_names)
        self.assertIn("Rice", item_names)
        self.assertNotIn("Books", item_names)
        self.assertNotIn("Medicines", item_names)

    def test_list_approved_ngos_unauthenticated(self):
        self.client.force_authenticate(user=None)
        response = self.client.get("/api/ngos/approved/")
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)


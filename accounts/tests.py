from rest_framework.test import APITestCase
from rest_framework import status
from django.contrib.auth.models import User
from donor.models import Donor
from ngos.models import NGO
from accounts.models import UserOTP


class AccountsViewTests(APITestCase):

    def setUp(self):
        # Create Donor user
        self.donor_user = User.objects.create_user(
            username="testdonor",
            email="donor@example.com",
            password="Password123!"
        )
        self.donor_profile = Donor.objects.create(
            user=self.donor_user,
            phone_number="9876543210",
            language_preference="English",
            address="123 Main St",
            city="Bangalore",
            state="Karnataka",
            pincode="560001"
        )

        # Create NGO user
        self.ngo_user = User.objects.create_user(
            username="testngo",
            email="ngo@example.com",
            password="Password123!"
        )
        self.ngo_profile = NGO.objects.create(
            user=self.ngo_user,
            ngo_name="Helping Hands NGO",
            status="Approved",
            phone_number="9876543211",
            city="Bangalore",
            state="Karnataka"
        )

        # Create Admin user
        self.admin_user = User.objects.create_user(
            username="testadmin",
            email="admin@example.com",
            password="Password123!",
            is_staff=True,
            is_superuser=True
        )

    def test_donor_login_success(self):
        payload = {
            "username": "testdonor",
            "password": "Password123!",
            "user_type": "DONOR"
        }
        res = self.client.post("/api/accounts/login/", payload, format="json")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertIn("access", res.data)
        self.assertIn("refresh", res.data)

    def test_ngo_login_success(self):
        payload = {
            "username": "testngo",
            "password": "Password123!",
            "user_type": "NGO"
        }
        res = self.client.post("/api/accounts/login/", payload, format="json")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data["ngo_name"], "Helping Hands NGO")

    def test_login_invalid_credentials(self):
        payload = {
            "username": "testdonor",
            "password": "WrongPassword!",
            "user_type": "DONOR"
        }
        res = self.client.post("/api/accounts/login/", payload, format="json")
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_profile_get_donor(self):
        self.client.force_authenticate(user=self.donor_user)
        res = self.client.get("/api/accounts/profile/")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data["user_type"], "DONOR")
        self.assertEqual(res.data["username"], "testdonor")

    def test_profile_get_ngo(self):
        self.client.force_authenticate(user=self.ngo_user)
        res = self.client.get("/api/accounts/profile/")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data["user_type"], "NGO")
        self.assertEqual(res.data["ngo_name"], "Helping Hands NGO")

    def test_update_profile_donor(self):
        self.client.force_authenticate(user=self.donor_user)
        payload = {
            "city": "Mysore",
            "phone_number": "9123456789"
        }
        res = self.client.put("/api/accounts/update-profile/", payload, format="json")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.donor_profile.refresh_from_db()
        self.assertEqual(self.donor_profile.city, "Mysore")
        self.assertEqual(self.donor_profile.phone_number, "9123456789")

    def test_admin_stats(self):
        self.client.force_authenticate(user=self.admin_user)
        res = self.client.get("/api/accounts/admin/stats/")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertIn("total_donors", res.data)
        self.assertIn("total_ngos", res.data)

    def test_admin_stats_forbidden_for_non_admin(self):
        self.client.force_authenticate(user=self.donor_user)
        res = self.client.get("/api/accounts/admin/stats/")
        self.assertEqual(res.status_code, status.HTTP_403_FORBIDDEN)

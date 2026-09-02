from django.contrib.auth.models import User
from django.test import TestCase
from rest_framework.test import APITestCase
from rest_framework import status

from donation.models import Item, Donation
from ngos.models import NGO, NGORequest
from matching.models import DonationMatch
from matching.views import trigger_auto_match
from notifications.models import Notification


class NotificationSystemTests(APITestCase):
    def setUp(self):
        # 1. Create items
        self.rice_item, _ = Item.objects.get_or_create(name="Rice", defaults={"category": "Food", "default_unit": "kg"})
        self.rice_item.default_unit = "kg"
        self.rice_item.save()

        self.cooking_oil, _ = Item.objects.get_or_create(name="Cooking Oil", defaults={"category": "Food", "default_unit": "litre"})
        self.cooking_oil.default_unit = "litre"
        self.cooking_oil.save()

        # 2. Create users
        self.donor_user_1 = User.objects.create_user(username="donor1@test.com", password="Password123")
        self.donor_user_2 = User.objects.create_user(username="donor2@test.com", password="Password123")
        self.ngo_user_a = User.objects.create_user(username="ngoa@test.com", password="Password123")
        
        # 3. Create NGO profiles
        self.ngo_a = NGO.objects.create(user=self.ngo_user_a, ngo_name="NGO A", status="Approved")

    def test_ngo_creates_request_notifies_eligible_donors(self):
        """
        TEST 1:
        NGO creates request -> relevant donor receives notification.
        At minimum, filter based on the common Item catalog.
        """
        # Create a past donation of Rice for donor_user_1 so they are considered "eligible" (Rice / Food category)
        Donation.objects.create(
            user=self.donor_user_1,
            item=self.rice_item,
            quantity=5,
            quantity_remaining=5
        )

        # NGO creates request for Rice
        self.client.force_authenticate(user=self.ngo_user_a)
        payload = {
            "item": self.rice_item.id,
            "quantity_required": 10,
            "urgency": "High",
            "needed_by": "2026-08-25",
            "location": "Bangalore"
        }
        response = self.client.post("/api/ngos/requests/", payload, format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

        # Check donor_user_1 received a notification
        donor_notifications = Notification.objects.filter(recipient=self.donor_user_1)
        self.assertEqual(donor_notifications.count(), 1)
        notif = donor_notifications.first()
        self.assertEqual(notif.notification_type, "NGO_REQUEST_CREATED")
        self.assertIn("Rice", notif.message)
        self.assertIn("HIGH", notif.message)

        # donor_user_2 should not receive it since they have no matching donation history
        self.assertEqual(Notification.objects.filter(recipient=self.donor_user_2).count(), 0)

    def test_donor_creates_donation_notifies_ngo(self):
        """
        TEST 2:
        Donor creates donation -> relevant NGO receives notification.
        """
        # NGO has active request for Rice
        NGORequest.objects.create(
            ngo=self.ngo_a,
            item=self.rice_item,
            quantity_required=10,
            quantity_remaining=10,
            urgency="Medium",
            location="Bangalore",
            status="Pending"
        )

        # Donor uploads donation of Rice
        self.client.force_authenticate(user=self.donor_user_1)
        payload = {
            "item": self.rice_item.id,
            "quantity": 5
        }
        response = self.client.post("/api/donations/create/", payload, format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

        # Check NGO receives notification
        ngo_notifications = Notification.objects.filter(recipient=self.ngo_user_a)
        self.assertEqual(ngo_notifications.count(), 1)
        notif = ngo_notifications.first()
        self.assertEqual(notif.notification_type, "DONATION_SUBMITTED")
        self.assertIn("Rice", notif.message)
        self.assertIn("5 kg", notif.message)

    def test_donation_match_creates_notifications(self):
        """
        TEST 3:
        Donation and NGO request match -> donor and NGO receive match notifications.
        TEST 4:
        Partial match -> NGO receives remaining quantity notification.
        """
        ngo_req = NGORequest.objects.create(
            ngo=self.ngo_a,
            item=self.rice_item,
            quantity_required=10,
            quantity_remaining=10,
            urgency="Medium",
            location="Bangalore",
            status="Pending"
        )

        donation = Donation.objects.create(
            user=self.donor_user_1,
            item=self.rice_item,
            quantity=6,
            quantity_remaining=6
        )

        trigger_auto_match(donation)

        # NGO notifications
        ngo_notifications = Notification.objects.filter(recipient=self.ngo_user_a, notification_type="PARTIAL_MATCH")
        self.assertEqual(ngo_notifications.count(), 1)
        ngo_notif = ngo_notifications.first()
        self.assertIn("partially fulfilled", ngo_notif.message)
        self.assertIn("6 kg matched", ngo_notif.message)
        self.assertIn("4 kg still required", ngo_notif.message)

        # Donor notifications
        donor_notifications = Notification.objects.filter(recipient=self.donor_user_1, notification_type="PARTIAL_MATCH")
        self.assertEqual(donor_notifications.count(), 1)
        donor_notif = donor_notifications.first()
        self.assertIn("matched with NGO A", donor_notif.message)

    def test_full_match_notifies_completed(self):
        """
        TEST 5:
        Full match -> NGO receives fulfilled notification.
        """
        ngo_req = NGORequest.objects.create(
            ngo=self.ngo_a,
            item=self.rice_item,
            quantity_required=5,
            quantity_remaining=5,
            urgency="Medium",
            location="Bangalore",
            status="Pending"
        )

        donation = Donation.objects.create(
            user=self.donor_user_1,
            item=self.rice_item,
            quantity=5,
            quantity_remaining=5
        )

        trigger_auto_match(donation)

        # NGO receives FULL_MATCH notification
        ngo_notif = Notification.objects.filter(recipient=self.ngo_user_a, notification_type="FULL_MATCH").first()
        self.assertIsNotNone(ngo_notif)
        self.assertIn("fully fulfilled", ngo_notif.message)

        # Donor receives FULL_MATCH notification
        donor_notif = Notification.objects.filter(recipient=self.donor_user_1, notification_type="FULL_MATCH").first()
        self.assertIsNotNone(donor_notif)
        self.assertIn("fully matched", donor_notif.message)

    def test_pickup_scheduled_notifies_both(self):
        """
        TEST 6:
        Pickup scheduled -> donor + NGO receive notification.
        """
        ngo_req = NGORequest.objects.create(
            ngo=self.ngo_a,
            item=self.rice_item,
            quantity_required=5,
            quantity_remaining=5,
            status="Pending"
        )

        donation = Donation.objects.create(
            user=self.donor_user_1,
            item=self.rice_item,
            quantity=5,
            quantity_remaining=5
        )

        # Create a match
        match = DonationMatch.objects.create(
            donation=donation,
            ngo_request=ngo_req,
            matched_quantity=5,
            status="Matched"
        )

        # Call confirm_pickup endpoint as donor
        self.client.force_authenticate(user=self.donor_user_1)
        payload = {
            "pickup_time": "2026-08-18T22:16:00Z"
        }
        response = self.client.post(f"/api/matching/matches/{match.id}/confirm-pickup/", payload, format="json")
        self.assertEqual(response.status_code, status.HTTP_200_OK)

        # Verify Pickup Scheduled notifications
        self.assertEqual(Notification.objects.filter(notification_type="PICKUP_SCHEDULED").count(), 2)
        donor_sch = Notification.objects.filter(recipient=self.donor_user_1, notification_type="PICKUP_SCHEDULED").first()
        self.assertIsNotNone(donor_sch)
        self.assertIn("scheduled for Aug 18 at 10:16 PM", donor_sch.message)

        ngo_sch = Notification.objects.filter(recipient=self.ngo_user_a, notification_type="PICKUP_SCHEDULED").first()
        self.assertIsNotNone(ngo_sch)
        self.assertIn("scheduled for Aug 18 at 10:16 PM", ngo_sch.message)

        # Verify Pickup Confirmed notification (sent to NGO)
        self.assertEqual(Notification.objects.filter(notification_type="PICKUP_CONFIRMED").count(), 1)
        ngo_conf = Notification.objects.filter(recipient=self.ngo_user_a, notification_type="PICKUP_CONFIRMED").first()
        self.assertIsNotNone(ngo_conf)
        self.assertIn("confirmed the pickup", ngo_conf.message)

    def test_unread_count_and_read_endpoints_and_privacy(self):
        """
        TEST 7: User A cannot access User B's notifications.
        TEST 8: Unread count is correct.
        TEST 9: Mark notification as read works.
        TEST 10: Polling/get notifications does NOT create duplicates.
        """
        # Create a notification for User A (donor_user_1)
        notif_a = Notification.objects.create(
            recipient=self.donor_user_1,
            notification_type="DONATION_SUBMITTED",
            title="Title A",
            message="Message A"
        )
        # Create a notification for User B (donor_user_2)
        notif_b = Notification.objects.create(
            recipient=self.donor_user_2,
            notification_type="DONATION_SUBMITTED",
            title="Title B",
            message="Message B"
        )

        # Authenticate as User A
        self.client.force_authenticate(user=self.donor_user_1)

        # 1. Check User A lists only their notifications (TEST 7)
        response = self.client.get("/api/notifications/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(response.data[0]["id"], notif_a.id)

        # 2. Check User A cannot mark User B's notification as read (TEST 7)
        response_read_b = self.client.post(f"/api/notifications/{notif_b.id}/read/")
        self.assertEqual(response_read_b.status_code, 404)

        # 3. Check unread count (TEST 8)
        response_count = self.client.get("/api/notifications/unread-count/")
        self.assertEqual(response_count.status_code, 200)
        self.assertEqual(response_count.data["count"], 1)

        # 4. Mark read works (TEST 9)
        response_read_a = self.client.post(f"/api/notifications/{notif_a.id}/read/")
        self.assertEqual(response_read_a.status_code, 200)
        self.assertTrue(response_read_a.data["is_read"])

        # Check unread count again
        response_count = self.client.get("/api/notifications/unread-count/")
        self.assertEqual(response_count.data["count"], 0)

        # 5. Polling/get does not create duplicates (TEST 10)
        initial_count = Notification.objects.count()
        self.client.get("/api/notifications/")
        self.client.get("/api/notifications/unread-count/")
        self.assertEqual(Notification.objects.count(), initial_count)

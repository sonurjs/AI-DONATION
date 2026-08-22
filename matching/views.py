from django.db import transaction, models
from django.db.models import Case, When, Value, IntegerField
from django.utils import timezone
from datetime import timedelta
 
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
 
from donation.models import Donation, Item
from ngos.models import NGORequest
from notifications.models import Notification
from .models import DonationMatch
from .serializers import DonationMatchSerializer
 
 
# ============================================================
# HELPER: CREATE NOTIFICATION
# ============================================================
def create_notification(user, notification_type, message):
    Notification.objects.create(
        user=user,
        notification_type=notification_type,
        message=message
    )
 
 
# ============================================================
# HELPER: RUN AUTO MATCHING ENGINE (MODE 2)
# DONATION -> NGO REQUESTS
# ============================================================
def trigger_auto_match(donation):
    if not donation.item or donation.quantity_remaining <= 0:
        return None
 
    # Priority sorting order: High (1) > Medium (2) > Low (3)
    priority_order = Case(
        When(urgency='High', then=Value(1)),
        When(urgency='Medium', then=Value(2)),
        When(urgency='Low', then=Value(3)),
        output_field=IntegerField(),
    )
 
    # Find active requests for the same item
    ngo_requests = NGORequest.objects.filter(
        item=donation.item,
        quantity_remaining__gt=0,
        status__in=['Pending', 'Matched']
    ).annotate(
        priority_val=priority_order
    ).order_by('priority_val', 'created_at')
 
    matches_made = []
 
    with transaction.atomic():
        # Re-fetch donation with select_for_update for safety
        donation = Donation.objects.select_for_update().get(id=donation.id)
 
        for req in ngo_requests:
            # Lock the request row
            req = NGORequest.objects.select_for_update().get(id=req.id)
 
            if donation.quantity_remaining <= 0:
                break
            if req.quantity_remaining <= 0:
                continue
 
            matched_qty = min(donation.quantity_remaining, req.quantity_remaining)
 
            if matched_qty > 0:
                # Create the match record
                match = DonationMatch.objects.create(
                    donation=donation,
                    ngo_request=req,
                    matched_quantity=matched_qty,
                    status="Matched",
                    pickup_time=timezone.now() + timedelta(days=2)  # Proposed pickup time: 2 days later
                )
 
                # Update donation
                donation.quantity_remaining -= matched_qty
                donation.save()
 
                # Update NGO request
                req.quantity_remaining -= matched_qty
                req.quantity_fulfilled += matched_qty
                if req.quantity_remaining == 0:
                    req.status = "Fulfilled"
                    create_notification(
                        req.ngo.user,
                        "Fulfilled",
                        f"Your request for {req.item.name if req.item else 'an item'} has been fully fulfilled."
                    )
                else:
                    req.status = "Matched"
                req.save()
 
                # Notify both sides about the new match
                create_notification(
                    donation.user,
                    "Match",
                    f"Your donation of {donation.item.name if donation.item else 'an item'} was matched with {req.ngo.ngo_name}."
                )
                create_notification(
                    req.ngo.user,
                    "Match",
                    f"A donor matched your request for {req.item.name if req.item else 'an item'} ({matched_qty} units)."
                )
 
                matches_made.append(DonationMatchSerializer(match).data)
 
    return matches_made if len(matches_made) > 0 else None
 
 
# ============================================================
# HELPER: REVERSE AUTO MATCH (MODE 2)
# NGO REQUEST -> DONATIONS
# ============================================================
def trigger_auto_match_for_request(ngo_request):
    if not ngo_request.item or ngo_request.quantity_remaining <= 0:
        return None
 
    # Find active, unmatched donations for the same item, oldest first
    donations = Donation.objects.filter(
        item=ngo_request.item,
        quantity_remaining__gt=0
    ).order_by('created_at')
 
    matches_made = []
 
    with transaction.atomic():
        # Re-fetch request with select_for_update for safety
        ngo_request = NGORequest.objects.select_for_update().get(id=ngo_request.id)
 
        for donation in donations:
            # Lock the donation row
            donation = Donation.objects.select_for_update().get(id=donation.id)
 
            if ngo_request.quantity_remaining <= 0:
                break
            if donation.quantity_remaining <= 0:
                continue
 
            matched_qty = min(donation.quantity_remaining, ngo_request.quantity_remaining)
 
            if matched_qty > 0:
                # Create the match record
                match = DonationMatch.objects.create(
                    donation=donation,
                    ngo_request=ngo_request,
                    matched_quantity=matched_qty,
                    status="Matched",
                    pickup_time=timezone.now() + timedelta(days=2)  # Proposed pickup time: 2 days later
                )
 
                # Update donation
                donation.quantity_remaining -= matched_qty
                donation.save()
 
                # Update NGO request
                ngo_request.quantity_remaining -= matched_qty
                ngo_request.quantity_fulfilled += matched_qty
                if ngo_request.quantity_remaining == 0:
                    ngo_request.status = "Fulfilled"
                    create_notification(
                        ngo_request.ngo.user,
                        "Fulfilled",
                        f"Your request for {ngo_request.item.name if ngo_request.item else 'an item'} has been fully fulfilled."
                    )
                else:
                    ngo_request.status = "Matched"
                ngo_request.save()
 
                # Notify both sides about the new match
                create_notification(
                    donation.user,
                    "Match",
                    f"Your donation of {donation.item.name if donation.item else 'an item'} was matched with {ngo_request.ngo.ngo_name}."
                )
                create_notification(
                    ngo_request.ngo.user,
                    "Match",
                    f"A donor matched your request for {ngo_request.item.name if ngo_request.item else 'an item'} ({matched_qty} units)."
                )
 
                matches_made.append(DonationMatchSerializer(match).data)
 
    return matches_made if len(matches_made) > 0 else None
 
 
# ============================================================
# API: FIND MATCHES (MODE 1) - DONOR SIDE
# ============================================================
@api_view(["POST"])
@permission_classes([IsAuthenticated])
def find_matches(request):
    donation_id = request.data.get("donation_id")
    if not donation_id:
        return Response({"message": "donation_id is required."}, status=status.HTTP_400_BAD_REQUEST)
 
    try:
        donation = Donation.objects.get(id=donation_id, user=request.user)
    except Donation.DoesNotExist:
        return Response({"message": "Donation not found."}, status=status.HTTP_404_NOT_FOUND)
 
    if donation.quantity_remaining <= 0:
        return Response([], status=status.HTTP_200_OK)
 
    # Priority sorting order: High (1) > Medium (2) > Low (3)
    priority_order = Case(
        When(urgency='High', then=Value(1)),
        When(urgency='Medium', then=Value(2)),
        When(urgency='Low', then=Value(3)),
        output_field=IntegerField(),
    )
 
    ngo_requests = NGORequest.objects.filter(
        item=donation.item,
        quantity_remaining__gt=0,
        status__in=['Pending', 'Matched']
    ).annotate(
        priority_val=priority_order
    ).order_by('priority_val', 'created_at')
 
    result = []
    for req in ngo_requests:
        matchable_qty = min(donation.quantity_remaining, req.quantity_remaining)
        result.append({
            "ngo_request_id": req.id,
            "ngo_name": req.ngo.ngo_name,
            "urgency": req.urgency,
            "location": req.location,
            "quantity_required": req.quantity_required,
            "quantity_remaining": req.quantity_remaining,
            "quantity_fulfilled": req.quantity_fulfilled,
            "matchable_quantity": matchable_qty,
            "created_at": req.created_at
        })
 
    return Response(result, status=status.HTTP_200_OK)
 
 
# ============================================================
# API: FIND MATCHES (MODE 1) - NGO SIDE
# Given an ngo_request_id, show unmatched donations for that item
# ============================================================
@api_view(["POST"])
@permission_classes([IsAuthenticated])
def find_matches_for_request(request):
    ngo_request_id = request.data.get("ngo_request_id")
    if not ngo_request_id:
        return Response({"message": "ngo_request_id is required."}, status=status.HTTP_400_BAD_REQUEST)
 
    try:
        ngo_request = NGORequest.objects.get(id=ngo_request_id, ngo__user=request.user)
    except NGORequest.DoesNotExist:
        return Response({"message": "NGO request not found."}, status=status.HTTP_404_NOT_FOUND)
 
    if ngo_request.quantity_remaining <= 0:
        return Response([], status=status.HTTP_200_OK)
 
    donations = Donation.objects.filter(
        item=ngo_request.item,
        quantity_remaining__gt=0
    ).order_by('created_at')
 
    result = []
    for donation in donations:
        matchable_qty = min(donation.quantity_remaining, ngo_request.quantity_remaining)
        result.append({
            "donation_id": donation.id,
            "donor_username": donation.user.username,
            "item_name": donation.item.name if donation.item else None,
            "quantity_remaining": donation.quantity_remaining,
            "condition": getattr(donation, "condition", None),
            "matchable_quantity": matchable_qty,
            "created_at": donation.created_at
        })
 
    return Response(result, status=status.HTTP_200_OK)
 
 
# ============================================================
# API: CONFIRM MATCH (MODE 1 MANUAL SELECT) - DONOR SIDE
# ============================================================
@api_view(["POST"])
@permission_classes([IsAuthenticated])
def confirm_match(request):
    donation_id = request.data.get("donation_id")
    ngo_request_id = request.data.get("ngo_request_id")
 
    if not donation_id or not ngo_request_id:
        return Response({"message": "donation_id and ngo_request_id are required."}, status=status.HTTP_400_BAD_REQUEST)
 
    try:
        donation = Donation.objects.get(id=donation_id, user=request.user)
    except Donation.DoesNotExist:
        return Response({"message": "Donation not found."}, status=status.HTTP_404_NOT_FOUND)
 
    try:
        req = NGORequest.objects.get(id=ngo_request_id)
    except NGORequest.DoesNotExist:
        return Response({"message": "NGO request not found."}, status=status.HTTP_404_NOT_FOUND)
 
    if donation.quantity_remaining <= 0:
        return Response({"message": "Donation has no remaining available quantity."}, status=status.HTTP_400_BAD_REQUEST)
 
    if req.quantity_remaining <= 0 or req.status in ["Fulfilled", "Cancelled"]:
        return Response({"message": "NGO request has already been fulfilled or cancelled."}, status=status.HTTP_400_BAD_REQUEST)
 
    with transaction.atomic():
        # Select for update to prevent race conditions
        donation = Donation.objects.select_for_update().get(id=donation.id)
        req = NGORequest.objects.select_for_update().get(id=req.id)
 
        matched_qty = min(donation.quantity_remaining, req.quantity_remaining)
 
        if matched_qty <= 0:
            return Response({"message": "Cannot match 0 items."}, status=status.HTTP_400_BAD_REQUEST)
 
        # Create the match record
        match = DonationMatch.objects.create(
            donation=donation,
            ngo_request=req,
            matched_quantity=matched_qty,
            status="Matched",
            pickup_time=timezone.now() + timedelta(days=2)  # Proposed pickup: 2 days later
        )
 
        # Update donation
        donation.quantity_remaining -= matched_qty
        donation.save()
 
        # Update NGO request
        req.quantity_remaining -= matched_qty
        req.quantity_fulfilled += matched_qty
        if req.quantity_remaining == 0:
            req.status = "Fulfilled"
            create_notification(
                req.ngo.user,
                "Fulfilled",
                f"Your request for {req.item.name if req.item else 'an item'} has been fully fulfilled."
            )
        else:
            req.status = "Matched"
        req.save()
 
        # Notify both sides about the new match
        create_notification(
            donation.user,
            "Match",
            f"Your donation of {donation.item.name if donation.item else 'an item'} was matched with {req.ngo.ngo_name}."
        )
        create_notification(
            req.ngo.user,
            "Match",
            f"A donor matched your request for {req.item.name if req.item else 'an item'} ({matched_qty} units)."
        )
 
    return Response(
        {
            "success": True,
            "message": "Match created successfully.",
            "match": DonationMatchSerializer(match).data
        },
        status=status.HTTP_201_CREATED
    )
 
 
# ============================================================
# API: CONFIRM MATCH (MODE 1 MANUAL SELECT) - NGO SIDE
# NGO picks a donation to match against their own request
# ============================================================
@api_view(["POST"])
@permission_classes([IsAuthenticated])
def confirm_match_for_request(request):
    ngo_request_id = request.data.get("ngo_request_id")
    donation_id = request.data.get("donation_id")
 
    if not donation_id or not ngo_request_id:
        return Response({"message": "donation_id and ngo_request_id are required."}, status=status.HTTP_400_BAD_REQUEST)
 
    try:
        req = NGORequest.objects.get(id=ngo_request_id, ngo__user=request.user)
    except NGORequest.DoesNotExist:
        return Response({"message": "NGO request not found."}, status=status.HTTP_404_NOT_FOUND)
 
    try:
        donation = Donation.objects.get(id=donation_id)
    except Donation.DoesNotExist:
        return Response({"message": "Donation not found."}, status=status.HTTP_404_NOT_FOUND)
 
    if donation.quantity_remaining <= 0:
        return Response({"message": "Donation has no remaining available quantity."}, status=status.HTTP_400_BAD_REQUEST)
 
    if req.quantity_remaining <= 0 or req.status in ["Fulfilled", "Cancelled"]:
        return Response({"message": "NGO request has already been fulfilled or cancelled."}, status=status.HTTP_400_BAD_REQUEST)
 
    with transaction.atomic():
        donation = Donation.objects.select_for_update().get(id=donation.id)
        req = NGORequest.objects.select_for_update().get(id=req.id)
 
        matched_qty = min(donation.quantity_remaining, req.quantity_remaining)
 
        if matched_qty <= 0:
            return Response({"message": "Cannot match 0 items."}, status=status.HTTP_400_BAD_REQUEST)
 
        match = DonationMatch.objects.create(
            donation=donation,
            ngo_request=req,
            matched_quantity=matched_qty,
            status="Matched",
            pickup_time=timezone.now() + timedelta(days=2)
        )
 
        donation.quantity_remaining -= matched_qty
        donation.save()
 
        req.quantity_remaining -= matched_qty
        req.quantity_fulfilled += matched_qty
        if req.quantity_remaining == 0:
            req.status = "Fulfilled"
            create_notification(
                req.ngo.user,
                "Fulfilled",
                f"Your request for {req.item.name if req.item else 'an item'} has been fully fulfilled."
            )
        else:
            req.status = "Matched"
        req.save()
 
        # Notify both sides about the new match
        create_notification(
            donation.user,
            "Match",
            f"Your donation of {donation.item.name if donation.item else 'an item'} was matched with {req.ngo.ngo_name}."
        )
        create_notification(
            req.ngo.user,
            "Match",
            f"A donor matched your request for {req.item.name if req.item else 'an item'} ({matched_qty} units)."
        )
 
    return Response(
        {
            "success": True,
            "message": "Match created successfully.",
            "match": DonationMatchSerializer(match).data
        },
        status=status.HTTP_201_CREATED
    )
 
 
# ============================================================
# API: VIEW LIVE MATCHES (DONOR / NGO)
# ============================================================
@api_view(["GET"])
@permission_classes([IsAuthenticated])
def ngo_matches(request):
    try:
        ngo = request.user.ngo
    except Exception:
        return Response({"message": "User profile is not registered as an NGO."}, status=status.HTTP_400_BAD_REQUEST)
 
    matches = DonationMatch.objects.filter(
        ngo_request__ngo=ngo
    ).order_by('-created_at')
 
    serializer = DonationMatchSerializer(matches, many=True)
    return Response(serializer.data, status=status.HTTP_200_OK)
 
 
@api_view(["GET"])
@permission_classes([IsAuthenticated])
def donor_matches(request):
    matches = DonationMatch.objects.filter(
        donation__user=request.user
    ).order_by('-created_at')
 
    serializer = DonationMatchSerializer(matches, many=True)
    return Response(serializer.data, status=status.HTTP_200_OK)
 
 
# ============================================================
# API: SCHEDULE / CONFIRM PICKUP
# ============================================================
@api_view(["POST"])
@permission_classes([IsAuthenticated])
def confirm_pickup(request, match_id):
    try:
        # Confirm that the user is the donor of this match
        match = DonationMatch.objects.get(id=match_id, donation__user=request.user)
    except DonationMatch.DoesNotExist:
        return Response({"message": "Match record not found."}, status=status.HTTP_404_NOT_FOUND)
 
    pickup_time_str = request.data.get("pickup_time")
    if pickup_time_str:
        try:
            match.pickup_time = timezone.datetime.fromisoformat(pickup_time_str)
        except ValueError:
            return Response({"message": "Invalid ISO datetime format for pickup_time."}, status=status.HTTP_400_BAD_REQUEST)
 
    match.pickup_confirmed = True
    match.status = "Pickup Confirmed"
    match.save()
 
    # Notify the NGO that pickup has been confirmed
    create_notification(
        match.ngo_request.ngo.user,
        "Pickup",
        f"Pickup confirmed for {match.donation.item.name if match.donation.item else 'your matched item'} — {match.pickup_time.strftime('%b %d, %I:%M %p')}."
    )
 
    return Response(
        {
            "success": True,
            "message": "Pickup scheduled and confirmed successfully.",
            "match": DonationMatchSerializer(match).data
        },
        status=status.HTTP_200_OK
    )
 
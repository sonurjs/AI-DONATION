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
from .models import DonationMatch
from .serializers import DonationMatchSerializer


# ============================================================
# HELPER: RUN AUTO MATCHING ENGINE (MODE 2)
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

    # Find active requests for the same item from Approved NGOs
    ngo_requests = NGORequest.objects.filter(
        item=donation.item,
        ngo__status="Approved",
        quantity_remaining__gt=0,
        status__in=['Pending', 'Matched']
    ).annotate(
        priority_val=priority_order
    ).order_by('priority_val', 'created_at', 'ngo__ngo_name')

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

            # Verify item and unit compatibility
            if donation.item != req.item or donation.item.default_unit != req.item.default_unit:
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
                    req.status = "Matched"
                else:
                    req.status = "Pending"
                req.save()

                # Trigger notification
                try:
                    from notifications.services import notify_match_created
                    notify_match_created(match)
                except Exception as e:
                    print("Notification trigger failed:", str(e))

                matches_made.append(DonationMatchSerializer(match).data)
                break

    return matches_made if len(matches_made) > 0 else None


# ============================================================
# API: FIND MATCHES (MODE 1)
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
        ngo__status="Approved",
        quantity_remaining__gt=0,
        status__in=['Pending', 'Matched']
    ).annotate(
        priority_val=priority_order
    ).order_by('priority_val', 'created_at', 'ngo__ngo_name')

    result = []
    for req in ngo_requests:
        # Verify item and unit compatibility
        if donation.item != req.item or donation.item.default_unit != req.item.default_unit:
            continue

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
            "unit": req.item.default_unit if req.item else "unit",
            "created_at": req.created_at
        })

    return Response(result, status=status.HTTP_200_OK)


# ============================================================
# API: CONFIRM MATCH (MODE 1 MANUAL SELECT)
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

    if req.ngo.status != "Approved":
        return Response({"message": "NGO account is not approved."}, status=status.HTTP_403_FORBIDDEN)

    if donation.item_id != req.item_id:
        return Response({"message": "Cannot match different catalog items."}, status=status.HTTP_400_BAD_REQUEST)

    if donation.item.default_unit != req.item.default_unit:
        return Response({"message": "Cannot match items with incompatible units."}, status=status.HTTP_400_BAD_REQUEST)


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
            req.status = "Matched"
        else:
            req.status = "Pending"
        req.save()

        # Trigger notification
        try:
            from notifications.services import notify_match_created
            notify_match_created(match)
        except Exception as e:
            print("Notification trigger failed:", str(e))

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
    time_scheduled = False
    if pickup_time_str:
        try:
            clean_time_str = pickup_time_str.replace("Z", "+00:00")
            parsed_dt = timezone.datetime.fromisoformat(clean_time_str)
            if timezone.is_naive(parsed_dt):
                parsed_dt = timezone.make_aware(parsed_dt)
            match.pickup_time = parsed_dt
            time_scheduled = True
        except ValueError:
            return Response({"message": "Invalid ISO datetime format for pickup_time."}, status=status.HTTP_400_BAD_REQUEST)
    
    pickup_location = request.data.get("pickup_location")
    if pickup_location:
        match.pickup_location = pickup_location
    
    match.pickup_confirmed = True
    match.status = "Pickup Confirmed"
    match.save()

    # Trigger notifications
    try:
        from notifications.services import notify_pickup_scheduled, notify_pickup_confirmed
        if time_scheduled:
            notify_pickup_scheduled(match)
        notify_pickup_confirmed(match)
    except Exception as e:
        print("Notification trigger failed:", str(e))

    return Response(
        {
            "success": True,
            "message": "Pickup scheduled and confirmed successfully.",
            "match": DonationMatchSerializer(match).data
        },
        status=status.HTTP_200_OK
    )


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def complete_match(request, match_id):
    try:
        # Strictly ensure that ONLY the receiving NGO (or admin staff) can confirm delivery & complete match
        match = DonationMatch.objects.get(id=match_id)
        if match.ngo_request.ngo.user != request.user and not request.user.is_staff:
            return Response(
                {"message": "Only the receiving NGO can confirm receipt and mark this delivery as completed."},
                status=status.HTTP_403_FORBIDDEN
            )
    except DonationMatch.DoesNotExist:
        return Response({"message": "Match record not found."}, status=status.HTTP_404_NOT_FOUND)

    match.status = "Completed"
    match.save()

    # Check and update NGO request status to Fulfilled if all matches are completed and no quantity remains
    req = match.ngo_request
    all_matches = req.matches.all()
    non_cancelled_matches = all_matches.exclude(status="Cancelled")
    if non_cancelled_matches.exists() and all(m.status == "Completed" for m in non_cancelled_matches):
        if req.quantity_remaining == 0:
            req.status = "Fulfilled"
            req.save()

    # Trigger notification to donor and NGO
    try:
        from notifications.services import notify_pickup_completed
        notify_pickup_completed(match)
    except Exception as e:
        print("Notification trigger error on match completion:", e)

    # Award reward points to donor for verified completed delivery
    try:
        from rewards.services import award_match_reward
        award_match_reward(match)
    except Exception as e:
        print("Reward award trigger error on match completion:", e)

    return Response(
        {
            "success": True,
            "message": "Delivery confirmed and marked as completed successfully by NGO.",
            "match": DonationMatchSerializer(match).data
        },
        status=status.HTTP_200_OK
    )


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def run_ai_match(request):
    donation_id = request.data.get("donation_id")
    if not donation_id:
        return Response({"message": "donation_id is required."}, status=status.HTTP_400_BAD_REQUEST)

    try:
        donation = Donation.objects.get(id=donation_id, user=request.user)
    except Donation.DoesNotExist:
        return Response({"message": "Donation not found."}, status=status.HTTP_404_NOT_FOUND)

    if donation.quantity_remaining <= 0:
        return Response({"message": "Donation is already fully matched/distributed."}, status=status.HTTP_400_BAD_REQUEST)

    # Find the single best approved NGO request for this item
    priority_order = Case(
        When(urgency='High', then=Value(1)),
        When(urgency='Medium', then=Value(2)),
        When(urgency='Low', then=Value(3)),
        output_field=IntegerField(),
    )

    best_request = NGORequest.objects.filter(
        item=donation.item,
        ngo__status="Approved",
        quantity_remaining__gt=0,
        status__in=['Pending', 'Matched']
    ).annotate(
        priority_val=priority_order
    ).order_by('priority_val', 'created_at', 'ngo__ngo_name').first()

    if not best_request:
        return Response({"message": "No matching active NGO requests found for this item."}, status=status.HTTP_404_NOT_FOUND)

    # Create one single match
    with transaction.atomic():
        donation = Donation.objects.select_for_update().get(id=donation.id)
        req = NGORequest.objects.select_for_update().get(id=best_request.id)

        matched_qty = min(donation.quantity_remaining, req.quantity_remaining)
        if matched_qty <= 0:
            return Response({"message": "Compatible quantity is 0."}, status=status.HTTP_400_BAD_REQUEST)

        # Create match
        match = DonationMatch.objects.create(
            donation=donation,
            ngo_request=req,
            matched_quantity=matched_qty,
            status="Matched",
        )

        # Update donation
        donation.quantity_remaining -= matched_qty
        donation.save()

        # Update request
        req.quantity_remaining -= matched_qty
        req.quantity_fulfilled += matched_qty
        if req.quantity_remaining == 0:
            req.status = "Matched"
        else:
            req.status = "Pending"
        req.save()

        # Trigger notification
        try:
            from notifications.services import notify_match_created
            notify_match_created(match)
        except Exception:
            pass

    return Response({
        "success": True,
        "message": f"Successfully matched with {req.ngo.ngo_name}.",
        "match": DonationMatchSerializer(match).data
    }, status=status.HTTP_201_CREATED)


@api_view(["DELETE"])
@permission_classes([IsAuthenticated])
def cancel_match(request, match_id):
    try:
        # Confirm that the user is the donor of this match
        match = DonationMatch.objects.get(id=match_id, donation__user=request.user)
    except DonationMatch.DoesNotExist:
        return Response({"message": "Match record not found."}, status=status.HTTP_404_NOT_FOUND)

    if match.status == "Completed":
        return Response({"message": "Completed matches cannot be deleted."}, status=status.HTTP_400_BAD_REQUEST)

    with transaction.atomic():
        donation = Donation.objects.select_for_update().get(id=match.donation.id)
        req = NGORequest.objects.select_for_update().get(id=match.ngo_request.id)

        # Restore quantities
        donation.quantity_remaining += match.matched_quantity
        donation.save()

        req.quantity_remaining += match.matched_quantity
        req.quantity_fulfilled -= match.matched_quantity
        if req.quantity_remaining == req.quantity_required:
            req.status = "Pending"
        else:
            req.status = "Matched"
        req.save()

        match.delete()

    return Response({
        "success": True,
        "message": "Match cancelled and quantities restored successfully."
    }, status=status.HTTP_200_OK)



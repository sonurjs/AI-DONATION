from django.contrib.auth.models import User
from django.db import models
from donation.models import Donation
from ngos.models import NGORequest
from .models import Notification


def notify_ngo_request_created(request_obj):
    if not request_obj.item:
        return

    item_name = request_obj.item.name
    category = request_obj.item.category
    urgency = request_obj.urgency.upper()

    # Identify relevant donors (who have previously donated this item or same category)
    ngo_user_ids = User.objects.filter(ngo__isnull=False).values_list('id', flat=True)

    donor_user_ids = Donation.objects.filter(
        models.Q(item=request_obj.item) | models.Q(item__category=category)
    ).exclude(user_id__in=ngo_user_ids).values_list('user_id', flat=True).distinct()

    donors = User.objects.filter(id__in=donor_user_ids).exclude(is_staff=True).exclude(is_superuser=True)

    unit = request_obj.item.default_unit
    readable_unit = dict(request_obj.item.UNIT_CHOICES).get(unit, unit)

    message = (
        f"An NGO is requesting {request_obj.quantity_required} {readable_unit} of {item_name}.\n\n"
        f"Priority: {urgency}\n"
        f"Location: {request_obj.location}"
    )

    for donor in donors:
        Notification.objects.create(
            recipient=donor,
            notification_type="NGO_REQUEST_CREATED",
            title="New Donation Request",
            message=message,
            related_ngo_request=request_obj
        )


def notify_donation_submitted(donation_obj):
    if not donation_obj.item:
        return

    item_name = donation_obj.item.name
    unit = donation_obj.item.default_unit
    readable_unit = dict(donation_obj.item.UNIT_CHOICES).get(unit, unit)

    # Find NGOs with active requests for this item
    active_requests = NGORequest.objects.filter(
        item=donation_obj.item,
        ngo__status="Approved",
        quantity_remaining__gt=0,
        status__in=['Pending', 'Matched']
    ).select_related('ngo__user')

    for req in active_requests:
        message = (
            f"A donor has submitted {donation_obj.quantity} {readable_unit} of {item_name} that may match your active request.\n\n"
            f"Item: {item_name}\n"
            f"Available: {donation_obj.quantity} {readable_unit}"
        )
        if req.urgency == "High":
            message += f"\nRemaining requirement: {req.quantity_remaining} {readable_unit}"

        Notification.objects.create(
            recipient=req.ngo.user,
            notification_type="DONATION_SUBMITTED",
            title="New Donation Available",
            message=message,
            related_donation=donation_obj,
            related_ngo_request=req
        )


def notify_match_created(match_obj):
    donation = match_obj.donation
    req = match_obj.ngo_request
    matched_qty = match_obj.matched_quantity

    if not donation.item:
        return

    item_name = donation.item.name
    unit = donation.item.default_unit
    readable_unit = dict(donation.item.UNIT_CHOICES).get(unit, unit)

    ngo_name = req.ngo.ngo_name
    ngo_location = req.location

    # Check if this match fully fulfilled the request
    is_full_match = (req.quantity_remaining == 0)

    # 1. Notify NGO
    if is_full_match:
        ngo_msg = f"Your {item_name} request has been fully fulfilled."
    else:
        ngo_msg = f"Your request was partially fulfilled. {matched_qty} {readable_unit} matched, {req.quantity_remaining} {readable_unit} still required."

    Notification.objects.create(
        recipient=req.ngo.user,
        notification_type="FULL_MATCH" if is_full_match else "PARTIAL_MATCH",
        title="Donation Matched",
        message=ngo_msg,
        related_donation=donation,
        related_ngo_request=req,
        related_match=match_obj
    )

    # 2. Notify Donor
    if is_full_match:
        donor_msg = f"Your {matched_qty} {readable_unit} {item_name} donation has been fully matched with {ngo_name}.\n\nNGO: {ngo_name}\nLocation: {ngo_location}"
    else:
        donor_msg = f"Your {matched_qty} {readable_unit} {item_name} donation has been matched with {ngo_name}.\n\nNGO: {ngo_name}\nLocation: {ngo_location}"

    Notification.objects.create(
        recipient=donation.user,
        notification_type="FULL_MATCH" if is_full_match else "PARTIAL_MATCH",
        title="Donation Matched",
        message=donor_msg,
        related_donation=donation,
        related_ngo_request=req,
        related_match=match_obj
    )


def notify_pickup_scheduled(match_obj):
    donation = match_obj.donation
    req = match_obj.ngo_request
    matched_qty = match_obj.matched_quantity

    if not donation.item:
        return

    item_name = donation.item.name
    unit = donation.item.default_unit
    readable_unit = dict(donation.item.UNIT_CHOICES).get(unit, unit)

    if match_obj.pickup_time:
        formatted_time = match_obj.pickup_time.strftime("%b %d at %I:%M %p")
    else:
        formatted_time = "TBD"

    donor_msg = f"Pickup for your {matched_qty} {readable_unit} {item_name} donation is scheduled for {formatted_time}."
    ngo_msg = f"Pickup for {matched_qty} {readable_unit} {item_name} matched to your request is scheduled for {formatted_time}."

    # Notify donor
    Notification.objects.create(
        recipient=donation.user,
        notification_type="PICKUP_SCHEDULED",
        title="Pickup Scheduled",
        message=donor_msg,
        related_donation=donation,
        related_ngo_request=req,
        related_match=match_obj
    )

    # Notify NGO
    Notification.objects.create(
        recipient=req.ngo.user,
        notification_type="PICKUP_SCHEDULED",
        title="Pickup Scheduled",
        message=ngo_msg,
        related_donation=donation,
        related_ngo_request=req,
        related_match=match_obj
    )


def notify_pickup_confirmed(match_obj):
    donation = match_obj.donation
    req = match_obj.ngo_request
    matched_qty = match_obj.matched_quantity

    if not donation.item:
        return

    item_name = donation.item.name
    unit = donation.item.default_unit
    readable_unit = dict(donation.item.UNIT_CHOICES).get(unit, unit)

    ngo_msg = f"The donor has confirmed the pickup for {matched_qty} {readable_unit} {item_name}."

    # Notify NGO
    Notification.objects.create(
        recipient=req.ngo.user,
        notification_type="PICKUP_CONFIRMED",
        title="Pickup Confirmed",
        message=ngo_msg,
        related_donation=donation,
        related_ngo_request=req,
        related_match=match_obj
    )


def notify_pickup_completed(match_obj):
    donation = match_obj.donation
    req = match_obj.ngo_request
    matched_qty = match_obj.matched_quantity

    if not donation.item:
        return

    item_name = donation.item.name
    unit = donation.item.default_unit
    readable_unit = dict(donation.item.UNIT_CHOICES).get(unit, unit)
    ngo_name = req.ngo.ngo_name

    donor_msg = f"Your donation of {matched_qty} {readable_unit} {item_name} has been received and confirmed by {ngo_name}. Thank you for your contribution!"
    ngo_msg = f"Delivery confirmed and completed for {matched_qty} {readable_unit} {item_name} from {donation.user.get_full_name() or donation.user.username}."

    # Notify donor
    Notification.objects.create(
        recipient=donation.user,
        notification_type="PICKUP_CONFIRMED",
        title="Donation Received & Completed",
        message=donor_msg,
        related_donation=donation,
        related_ngo_request=req,
        related_match=match_obj
    )

    # Notify NGO
    Notification.objects.create(
        recipient=req.ngo.user,
        notification_type="PICKUP_CONFIRMED",
        title="Delivery Completed",
        message=ngo_msg,
        related_donation=donation,
        related_ngo_request=req,
        related_match=match_obj
    )


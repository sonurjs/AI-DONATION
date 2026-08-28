import os
import tempfile

from django.core.files import File
from django.contrib.auth.models import User
from django.db import transaction

from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status

from .models import Donation, DetectedObject, Item
from .detection_service import process_detection

# ============================================================
# NORMALIZATION MAP FOR AI DETECTION TO CENTRAL CATALOG
# ============================================================
NORMALIZATION_MAP = {
    "blanket": "Blanket",
    "blankets": "Blanket",
    "shirt": "Shirt",
    "shirts": "Shirt",
    "t-shirt": "T-Shirt",
    "tshirt": "T-Shirt",
    "t-shirts": "T-Shirt",
    "pants": "Pants",
    "pant": "Pants",
    "jeans": "Jeans",
    "dress": "Dress",
    "dresses": "Dress",
    "saree": "Dress",
    "sarees": "Dress",
    "jacket": "Jacket",
    "jackets": "Jacket",
    "sweater": "Sweater",
    "sweaters": "Sweater",
    "coat": "Coat",
    "coats": "Coat",
    
    "book": "Book",
    "books": "Book",
    "notebook": "Notebook",
    "notebooks": "Notebook",
    "textbook": "Textbook",
    "textbooks": "Textbook",
    "pen": "Pen",
    "pens": "Pen",
    "pencil": "Pencil",
    "pencils": "Pencil",
    "school bag": "School Bag",
    "schoolbag": "School Bag",
    
    "rice": "Rice",
    "wheat": "Wheat",
    "pulses": "Pulses",
    "pulse": "Pulses",
    "flour": "Flour",
    "cooking oil": "Cooking Oil",
    "oil": "Cooking Oil",
    "sugar": "Sugar",
    "groceries": "Groceries",
    "grocery": "Groceries",
    
    "medicine": "Medicine",
    "medicines": "Medicine",
    "first aid kit": "First Aid Kit",
    "first aid": "First Aid Kit",
    "first-aid": "First Aid Kit",
    "toothbrush": "Toothbrush",
    "toothbrushes": "Toothbrush",
    "medical kit": "Medical Kit",
    
    "shoes": "Shoes",
    "shoe": "Shoes",
    "sneakers": "Shoes",
    "boots": "Shoes",
    "slippers": "Slippers",
    "slipper": "Slippers",
    "sandals": "Sandals",
    "sandal": "Sandals",
    
    "backpack": "Backpack",
    "backpacks": "Backpack",
    "handbag": "Handbag",
    "handbags": "Handbag",
    "wallet": "Wallet",
    "wallets": "Wallet",
}

def map_detected_object_to_item(detected_name):
    if not detected_name:
        return None
    normalized_name = detected_name.strip().lower()
    
    # 1. Try normalization map
    mapped_name = NORMALIZATION_MAP.get(normalized_name)
    if mapped_name:
        try:
            return Item.objects.get(name=mapped_name)
        except Item.DoesNotExist:
            pass
            
    # 2. Try exact case-insensitive match in DB
    try:
        return Item.objects.get(name__iexact=normalized_name)
    except Item.DoesNotExist:
        pass
        
    # 3. Try substring match in DB
    try:
        return Item.objects.filter(name__icontains=normalized_name).first()
    except:
        return None


# ============================================================
# CREATE / CONFIRM DONATION
# ============================================================

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def create_donation(request):
    items_data = []
    global_mode = "donor"
    global_donation_id = None

    if isinstance(request.data, list):
        items_data = request.data
    elif isinstance(request.data, dict):
        if "items" in request.data:
            items_data = request.data["items"]
            global_mode = request.data.get("mode", "donor")
            global_donation_id = request.data.get("donation_id")
        else:
            items_data = [request.data]
    else:
        return Response(
            {"success": False, "message": "Invalid donation data format."},
            status=status.HTTP_400_BAD_REQUEST
        )

    if not items_data:
        return Response(
            {"success": False, "message": "No donation data provided."},
            status=status.HTTP_400_BAD_REQUEST
        )

    created_donations_info = []

    with transaction.atomic():
        first_donation = None
        for idx, item_data in enumerate(items_data):
            donation_id = item_data.get("donation_id") or (global_donation_id if idx == 0 else None)
            item_id = item_data.get("item")
            mode = item_data.get("mode") or global_mode
            
            try:
                quantity = int(item_data.get("quantity", 1))
            except (ValueError, TypeError):
                return Response(
                    {"success": False, "message": "Invalid quantity."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            if not item_id:
                return Response(
                    {"success": False, "message": "Item ID is required."},
                    status=status.HTTP_400_BAD_REQUEST
                )
                
            try:
                item_obj = Item.objects.get(id=item_id)
            except Item.DoesNotExist:
                return Response(
                    {"success": False, "message": f"Catalog item ID {item_id} does not exist."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            if donation_id:
                # Update existing donation from detection flow
                try:
                    donation = Donation.objects.get(id=donation_id, user=request.user)
                    donation.item = item_obj
                    donation.quantity = quantity
                    donation.quantity_remaining = quantity
                    donation.save()
                except Donation.DoesNotExist:
                    return Response(
                        {"success": False, "message": "Donation record not found."},
                        status=status.HTTP_404_NOT_FOUND
                    )
            else:
                # Create new donation
                # If subsequent donation item, reuse the first donation's image
                image_file = None
                if idx > 0 and first_donation and first_donation.image:
                    image_file = first_donation.image
                else:
                    image_file = request.FILES.get("image")
                    
                donation = Donation.objects.create(
                    user=request.user,
                    item=item_obj,
                    quantity=quantity,
                    quantity_remaining=quantity,
                    image=image_file
                )

            if idx == 0:
                first_donation = donation

            # Trigger notification
            try:
                from notifications.services import notify_donation_submitted
                notify_donation_submitted(donation)
            except Exception as e:
                print("Notification trigger failed:", str(e))

            # Trigger matching
            match_details = None
            target_ngo_request_id = request.data.get("target_ngo_request_id")
            if target_ngo_request_id:
                try:
                    from ngos.models import NGORequest
                    from matching.models import DonationMatch
                    ngo_req = NGORequest.objects.get(id=target_ngo_request_id)
                    matched_qty = min(donation.quantity_remaining, ngo_req.quantity_remaining)
                    if matched_qty > 0:
                        match = DonationMatch.objects.create(
                            donation=donation,
                            ngo_request=ngo_req,
                            matched_quantity=matched_qty,
                            status="Matched"
                        )
                        
                        donation.quantity_remaining -= matched_qty
                        donation.save()
                        
                        ngo_req.quantity_remaining -= matched_qty
                        ngo_req.quantity_fulfilled += matched_qty
                        if ngo_req.quantity_remaining == 0:
                            ngo_req.status = "Matched"
                        else:
                            ngo_req.status = "Pending"
                        ngo_req.save()
                        
                        try:
                            from notifications.services import notify_match_created
                            notify_match_created(match)
                        except Exception:
                            pass
                        
                        match_details = match
                except Exception as e:
                    print("Direct matching failed:", str(e))
            elif mode == "auto":
                from matching.views import trigger_auto_match
                match_details = trigger_auto_match(donation)

            created_donations_info.append({
                "donation_id": donation.id,
                "item_name": item_obj.name,
                "quantity": quantity,
                "matched": match_details is not None
            })

    first_donation_info = created_donations_info[0] if created_donations_info else {}
    return Response(
        {
            "success": True,
            "message": "Donation submitted successfully.",
            "donations": created_donations_info,
            "donation_id": first_donation_info.get("donation_id"),
            "matched": first_donation_info.get("matched", False)
        },
        status=status.HTTP_201_CREATED
    )


# ============================================================
# DETECT DONATION OBJECTS
# ============================================================

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def detect_donation(request):
    uploaded_file = request.FILES.get("file")

    if not uploaded_file:
        return Response(
            {
                "success": False,
                "message": "No image uploaded.",
                "instruction": "Use form-data field 'file'."
            },
            status=status.HTTP_400_BAD_REQUEST
        )

    file_extension = os.path.splitext(uploaded_file.name)[1]
    tmp_fd, tmp_path = tempfile.mkstemp(suffix=file_extension)

    try:
        with os.fdopen(tmp_fd, "wb") as temp_file:
            for chunk in uploaded_file.chunks():
                temp_file.write(chunk)

        result = process_detection(tmp_path, original_filename=uploaded_file.name)

        if not result["success"]:
            return Response(
                {
                    "success": False,
                    "model_used": "none",
                    "objects": [],
                    "message": result.get("message", "Unable to confidently identify the donated item. Please enter the item manually.")
                },
                status=status.HTTP_200_OK
            )

        with open(tmp_path, "rb") as image_file:
            # Clean up ALL orphan donations (no item set) for this user
            Donation.objects.filter(
                user=request.user,
                item__isnull=True,
            ).delete()

            donation = Donation.objects.create(user=request.user)
            donation.image.save(uploaded_file.name, File(image_file), save=True)


        mapped_objects = []
        for obj in result["objects"]:
            # Save raw object info to DB
            DetectedObject.objects.create(
                donation=donation,
                object_name=obj["object_name"],
                quantity=obj["quantity"],
                confidence=obj["confidence"]
            )
            
            default_unit = "unit"
            if obj.get("item_id"):
                try:
                    item_obj = Item.objects.get(id=obj["item_id"])
                    default_unit = item_obj.default_unit
                except Item.DoesNotExist:
                    pass

            mapped_objects.append({
                "object_name": obj["object_name"],
                "quantity": obj["quantity"],
                "confidence": obj["confidence"],
                "category": obj["category"],
                "item_id": obj["item_id"],
                "item_name": obj["object_name"],
                "default_unit": default_unit
            })

        return Response(
            {
                "success": True,
                "model_used": result["model_used"],
                "donation_id": donation.id,
                "objects": mapped_objects
            },
            status=status.HTTP_200_OK
        )

    except Exception as e:
        return Response(
            {
                "success": False,
                "message": "Object detection failed.",
                "error": str(e)
            },
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )
    finally:
        try:
            os.remove(tmp_path)
        except Exception:
            pass


# ============================================================
# VIEW MY DONATIONS
# ============================================================

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def my_donations(request):
    donations = Donation.objects.filter(
        user=request.user
    ).select_related('item').prefetch_related('matches', 'matches__ngo_request__ngo').order_by('-created_at')

    result = []
    for donation in donations:
        matches = []
        for match in donation.matches.all():
            matches.append({
                "match_id": match.id,
                "ngo_name": match.ngo_request.ngo.ngo_name,
                "matched_quantity": match.matched_quantity,
                "status": match.status,
                "pickup_time": match.pickup_time,
                "pickup_confirmed": match.pickup_confirmed,
                "created_at": match.created_at,
                "unit": match.donation.item.default_unit if match.donation and match.donation.item else "unit"
            })

        result.append({
            "id": donation.id,
            "donation_id": donation.id,
            "item_id": donation.item.id if donation.item else None,
            "item_name": donation.item.name if donation.item else "Unknown",
            "category": donation.item.category if donation.item else "General",
            "quantity": donation.quantity,
            "quantity_remaining": donation.quantity_remaining,
            "unit": donation.item.default_unit if donation.item else "unit",
            "image": request.build_absolute_uri(donation.image.url) if donation.image else None,
            "created_at": donation.created_at,
            "matches": matches
        })

    return Response(result, status=status.HTTP_200_OK)


# ============================================================
# LIST CATALOG ITEMS
# ============================================================

@api_view(["GET"])
def list_items(request):
    items = Item.objects.filter(is_active=True).order_by('category', 'name')
    result = [
        {
            "id": item.id,
            "name": item.name,
            "category": item.category,
            "default_unit": item.default_unit
        }
        for item in items
    ]
    return Response(result, status=status.HTTP_200_OK)


@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def delete_donation(request, donation_id):
    try:
        donation = Donation.objects.get(id=donation_id)
    except Donation.DoesNotExist:
        return Response({"message": "Donation not found."}, status=status.HTTP_404_NOT_FOUND)

    # Verify ownership
    if donation.user != request.user:
        return Response({"message": "You do not have permission to delete this donation."}, status=status.HTTP_403_FORBIDDEN)

    # Check remaining quantity (cannot delete if already matched)
    if donation.quantity_remaining != donation.quantity:
        return Response({"message": "Matched donations cannot be deleted."}, status=status.HTTP_400_BAD_REQUEST)

    # Safe to delete
    donation.delete()
    return Response({"message": "Donation deleted successfully"}, status=status.HTTP_200_OK)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def update_donation_quantity(request, donation_id):
    try:
        donation = Donation.objects.get(id=donation_id, user=request.user)
    except Donation.DoesNotExist:
        return Response({"message": "Donation not found."}, status=status.HTTP_404_NOT_FOUND)

    new_quantity = request.data.get("quantity")
    if new_quantity is None:
        return Response({"message": "Quantity is required."}, status=status.HTTP_400_BAD_REQUEST)
        
    try:
        new_quantity = int(new_quantity)
    except ValueError:
        return Response({"message": "Invalid quantity."}, status=status.HTTP_400_BAD_REQUEST)
        
    if new_quantity <= 0:
        return Response({"message": "Quantity must be greater than 0."}, status=status.HTTP_400_BAD_REQUEST)
        
    original = donation.quantity
    remaining = donation.quantity_remaining
    matched = original - remaining
    
    if new_quantity < matched:
        return Response(
            {"message": f"Cannot reduce quantity below matched quantity ({matched})."},
            status=status.HTTP_400_BAD_REQUEST
        )
        
    # Update quantity & quantity_remaining
    donation.quantity = new_quantity
    donation.quantity_remaining = new_quantity - matched
    donation.save()
    
    return Response({
        "success": True,
        "message": "Donation updated successfully.",
        "quantity": donation.quantity,
        "quantity_remaining": donation.quantity_remaining
    }, status=status.HTTP_200_OK)

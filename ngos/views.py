from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from rest_framework_simplejwt.tokens import RefreshToken
from django.contrib.auth import authenticate

from .serializers import NGORegisterSerializer, NGORequestSerializer, ApprovedNGOSerializer
from .models import NGO, NGORequest


@api_view(['POST'])
def register(request):

    serializer = NGORegisterSerializer(data=request.data)

    if serializer.is_valid():

        serializer.save()

        return Response(
            {
                "message": "NGO Registered Successfully",
                "status": "Pending Approval"
            },
            status=status.HTTP_201_CREATED
        )

    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


# ==========================
# NGO LOGIN API
# ==========================
@api_view(['POST'])
def login(request):

    username = request.data.get("username")
    password = request.data.get("password")

    user = authenticate(username=username, password=password)

    if user is None:
        return Response(
            {"message": "Invalid username or password"},
            status=status.HTTP_400_BAD_REQUEST,
        )

    # If the user is staff/superuser allow login regardless of NGO status
    if not (user.is_staff or user.is_superuser):
        # Ensure this user has an NGO profile and that it is approved
        try:
            ngo_profile = user.ngo
        except NGO.DoesNotExist:
            return Response(
                {"message": "Account is not registered as an NGO."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if ngo_profile.status != "Approved":
            return Response(
                {"message": "NGO account not approved yet. Please wait for admin approval."},
                status=status.HTTP_403_FORBIDDEN,
            )

    refresh = RefreshToken.for_user(user)

    return Response({
        "message": "Login Successful",
        "user_type": "NGO",
        "username": user.username,
        "access": str(refresh.access_token),
        "refresh": str(refresh),
    })

@api_view(['PUT'])
@permission_classes([IsAuthenticated])
def update_profile(request):

    ngo = NGO.objects.get(user=request.user)

    request.user.email = request.data.get(
        "email",
        request.user.email
    )
    request.user.save()

    ngo.ngo_name = request.data.get(
        "ngo_name",
        ngo.ngo_name
    )

    ngo.description = request.data.get(
        "description",
        ngo.description
    )

    ngo.registration_number = request.data.get(
        "registration_number",
        ngo.registration_number
    )

    ngo.phone_number = request.data.get(
        "phone_number",
        ngo.phone_number
    )

    ngo.website_link = request.data.get(
        "website_link",
        ngo.website_link
    )

    ngo.address = request.data.get(
        "address",
        ngo.address
    )

    ngo.city = request.data.get(
        "city",
        ngo.city
    )

    ngo.state = request.data.get(
        "state",
        ngo.state
    )

    ngo.pincode = request.data.get(
        "pincode",
        ngo.pincode
    )

    ngo.language = request.data.get(
        "language",
        ngo.language
    )

    ngo.save()

    return Response({
        "message": "NGO Profile Updated Successfully"
    })


from django.db import transaction

@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def create_request(request):
    try:
        ngo = request.user.ngo
    except NGO.DoesNotExist:
        return Response(
            {"message": "NGO profile not found."},
            status=status.HTTP_404_NOT_FOUND
        )

    if request.method == 'GET':
        requests = NGORequest.objects.filter(ngo=ngo).order_by('-created_at')
        serializer = NGORequestSerializer(requests, many=True)
        return Response(serializer.data)

    # POST logic
    if ngo.status != "Approved":
        return Response(
            {"message": "NGO account is not approved."},
            status=status.HTTP_403_FORBIDDEN
        )

    serializer = NGORequestSerializer(data=request.data)
    if serializer.is_valid():
        item = serializer.validated_data.get('item')
        category = serializer.validated_data.get('category')
        
        # Populate category from selected catalog Item
        if item and not category:
            category = item.category
            
        request_obj = serializer.save(
            ngo=ngo,
            category=category or "Other",
            status="Pending",
            quantity_remaining=serializer.validated_data.get('quantity_required', 0),
            quantity_fulfilled=0
        )

        # Trigger notification
        try:
            from notifications.services import notify_ngo_request_created
            notify_ngo_request_created(request_obj)
        except Exception as e:
            print("Notification trigger failed:", str(e))

        return Response(
            NGORequestSerializer(request_obj).data,
            status=status.HTTP_201_CREATED
        )
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def my_requests(request):
    try:
        ngo = request.user.ngo
    except NGO.DoesNotExist:
        return Response(
            {"message": "NGO profile not found."},
            status=status.HTTP_404_NOT_FOUND
        )

    requests = NGORequest.objects.filter(ngo=ngo).order_by('-created_at')
    serializer = NGORequestSerializer(requests, many=True)
    return Response(serializer.data)


@api_view(['GET', 'PUT', 'DELETE'])
@permission_classes([IsAuthenticated])
def request_detail(request, pk):
    try:
        ngo_request = NGORequest.objects.get(id=pk, ngo__user=request.user)
    except NGORequest.DoesNotExist:
        return Response(
            {"message": "NGO request not found."},
            status=status.HTTP_404_NOT_FOUND
        )

    if request.method == 'GET':
        serializer = NGORequestSerializer(ngo_request)
        return Response(serializer.data)

    elif request.method == 'PUT':
        # Used for cancelling request, reopening, or updates
        new_status = request.data.get("status")
        if new_status and new_status == "Cancelled":
            with transaction.atomic():
                ngo_request.status = "Cancelled"
                ngo_request.save()
                
                # Cancel active matches and restore donor remaining quantities
                active_matches = ngo_request.matches.filter(status__in=["Matched", "Pickup Pending", "Pickup Confirmed"])
                for match in active_matches:
                    match.status = "Cancelled"
                    match.save()
                    
                    donation = match.donation
                    donation.quantity_remaining += match.matched_quantity
                    donation.save()
            return Response({"message": "Request cancelled successfully and quantities restored."})

        elif new_status and new_status == "Fulfilled":
            # NGO clicks "Received" to mark request as fulfilled manually
            with transaction.atomic():
                ngo_request.status = "Fulfilled"
                ngo_request.save()
                
                # Mark all active/scheduled matches for this request as Completed and award rewards
                active_matches = ngo_request.matches.filter(status__in=["Matched", "Pickup Pending", "Pickup Confirmed"])
                for match in active_matches:
                    match.status = "Completed"
                    match.save()
                    try:
                        from rewards.services import award_match_reward
                        award_match_reward(match)
                    except Exception as e:
                        print("Reward award error in request fulfill:", e)
            return Response({"message": "Request marked as Received/Fulfilled successfully."})

        elif new_status and new_status == "Pending":
            # Reopen request logic
            ngo_request.status = "Pending"
            remaining = ngo_request.quantity_required - ngo_request.quantity_fulfilled
            if remaining < 0:
                remaining = 0
            ngo_request.quantity_remaining = remaining
            
            if remaining == 0:
                ngo_request.status = "Matched"
            elif ngo_request.quantity_fulfilled > 0:
                ngo_request.status = "Matched"
            else:
                ngo_request.status = "Pending"
                
            ngo_request.save()
            return Response({"message": "Request re-opened successfully."})

        serializer = NGORequestSerializer(ngo_request, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    elif request.method == 'DELETE':
        ngo_request.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def list_approved_ngos(request):
    ngos = NGO.objects.filter(
        status="Approved", 
        user__isnull=False,
        donation_requests__quantity_remaining__gt=0,
        donation_requests__status__in=["Pending", "Matched"]
    ).distinct()
    serializer = ApprovedNGOSerializer(ngos, many=True)
    return Response(serializer.data)
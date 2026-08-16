from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from rest_framework_simplejwt.tokens import RefreshToken

from .serializers import RegisterSerializer, LoginSerializer
from donor.models import Donor
from django.db import IntegrityError


# -----------------------------
# Register API
# -----------------------------
@api_view(['POST'])
def register(request):
    serializer = RegisterSerializer(data=request.data)

    if serializer.is_valid():
        serializer.save()

        return Response(
            {
                "message": "Donor Registered Successfully"
            },
            status=status.HTTP_201_CREATED
        )

    return Response(
        {
            "message": "Registration Failed",
            "errors": serializer.errors
        },
        status=status.HTTP_400_BAD_REQUEST
    )


# -----------------------------
# Login API
# -----------------------------
@api_view(['POST'])
def login(request):

    serializer = LoginSerializer(data=request.data)

    if serializer.is_valid():

        user = serializer.validated_data["user"]
        user_type = serializer.validated_data["user_type"].upper()

        refresh = RefreshToken.for_user(user)

        name = user.get_full_name() or user.username
        if user_type == "NGO":
            name = getattr(getattr(user, 'ngo', None), 'ngo_name', name)

        return Response({
            "message": "Login Successful",
            "user_type": user_type,
            "username": user.username,
            "name": name,
            "ngo_name": getattr(getattr(user, 'ngo', None), 'ngo_name', None),
            "access": str(refresh.access_token),
            "refresh": str(refresh)
        })

    return Response(
        {
            "message": "Login Failed",
            "errors": serializer.errors
        },
        status=status.HTTP_400_BAD_REQUEST
    )


# -----------------------------
# Profile API
# -----------------------------
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def profile(request):

    user_type = request.query_params.get("user_type", "").upper()

    if user_type == "DONOR":

        try:
            donor = Donor.objects.get(user=request.user)

            return Response({
                "user_type": "DONOR",
                "username": request.user.username,
                "email": request.user.email,
                "phone_number": donor.phone_number,
                "language_preference": donor.language_preference,
                "address": donor.address,
                "city": donor.city,
                "state": donor.state,
                "pincode": donor.pincode,
                "registered_at": donor.registered_at,
            })

        except Donor.DoesNotExist:
            return Response(
                {"message": "Donor profile not found."},
                status=404
            )

    elif user_type == "NGO":

        try:
            ngo = request.user.ngo

            return Response({
                "user_type": "NGO",
                "username": request.user.username,
                "name": ngo.ngo_name,
                "email": request.user.email,
                "ngo_name": ngo.ngo_name,
                "description": ngo.description,
                "registration_number": ngo.registration_number,
                "phone_number": ngo.phone_number,
                "website_link": ngo.website_link,
                "address": ngo.address,
                "city": ngo.city,
                "state": ngo.state,
                "pincode": ngo.pincode,
                "language": ngo.language,
                "status": ngo.status,
                "registered_at": ngo.registered_at,
            })

        except:
            return Response(
                {"message": "NGO profile not found."},
                status=404
            )

    # If user_type is missing, infer the model from related objects.
    if not user_type:
        try:
            donor = Donor.objects.get(user=request.user)
            return Response({
                "user_type": "DONOR",
                "username": request.user.username,
                "email": request.user.email,
                "phone_number": donor.phone_number,
                "language_preference": donor.language_preference,
                "address": donor.address,
                "city": donor.city,
                "state": donor.state,
                "pincode": donor.pincode,
                "registered_at": donor.registered_at,
            })
        except Donor.DoesNotExist:
            try:
                ngo = request.user.ngo
                return Response({
                    "user_type": "NGO",
                    "username": request.user.username,
                    "name": ngo.ngo_name,
                    "email": request.user.email,
                    "ngo_name": ngo.ngo_name,
                    "description": ngo.description,
                    "registration_number": ngo.registration_number,
                    "phone_number": ngo.phone_number,
                    "website_link": ngo.website_link,
                    "address": ngo.address,
                    "city": ngo.city,
                    "state": ngo.state,
                    "pincode": ngo.pincode,
                    "language": ngo.language,
                    "status": ngo.status,
                    "registered_at": ngo.registered_at,
                })
            except Exception:
                return Response(
                    {"message": "Profile not found."},
                    status=404
                )

    return Response(
        {"message": "Invalid user type."},
        status=400
    )
# -----------------------------
# Update Profile API
# -----------------------------
@api_view(['PUT'])
@permission_classes([IsAuthenticated])
def update_profile(request):

    donor = Donor.objects.get(user=request.user)

    # Allow updating username and email
    new_username = request.data.get("username", None)
    if new_username:
        try:
            request.user.username = new_username
            request.user.save()
        except IntegrityError:
            return Response({"message": "Username already taken."}, status=400)

    request.user.email = request.data.get(
        "email",
        request.user.email
    )
    request.user.save()

    donor.phone_number = request.data.get(
        "phone_number",
        donor.phone_number
    )

    donor.language_preference = request.data.get(
        "language_preference",
        donor.language_preference
    )

    donor.address = request.data.get(
        "address",
        donor.address
    )

    donor.city = request.data.get(
        "city",
        donor.city
    )

    donor.state = request.data.get(
        "state",
        donor.state
    )

    donor.pincode = request.data.get(
        "pincode",
        donor.pincode
    )

    donor.save()

    return Response({
        "message": "Profile Updated Successfully"
    })
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from rest_framework_simplejwt.tokens import RefreshToken

from .serializers import RegisterSerializer, LoginSerializer
from donor.models import Donor
from django.db import IntegrityError
from django.contrib.auth.models import User
from django.core.mail import send_mail
from .models import UserOTP
from ngos.models import NGO, NGORequest
from matching.models import DonationMatch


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
# Login API (Step 1: Credentials -> Send OTP)
# -----------------------------
@api_view(['POST'])
def login(request):

    serializer = LoginSerializer(data=request.data)

    if serializer.is_valid():

        user = serializer.validated_data["user"]
        user_type = serializer.validated_data["user_type"].upper()

        # NGO Certificate Approval Check
        if user_type == "NGO":
            ngo_profile = getattr(user, 'ngo', None)
            if ngo_profile and ngo_profile.status != "Approved":
                return Response({
                    "message": f"Your NGO account status is '{ngo_profile.status}'. Please wait for admin approval.",
                    "errors": {
                        "non_field_errors": [f"NGO account status is '{ngo_profile.status}'"]
                    }
                }, status=status.HTTP_400_BAD_REQUEST)

        # Generate JWT tokens directly without OTP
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
# Send Login OTP API (Custom Phone OTP Send)
# -----------------------------
@api_view(['POST'])
def send_login_otp(request):
    username = request.data.get("username")
    phone_number = request.data.get("phone_number")
    user_type = request.data.get("user_type", "").upper()

    if not username or not phone_number:
        return Response({"message": "username and phone_number are required."}, status=status.HTTP_400_BAD_REQUEST)

    try:
        user = User.objects.get(username=username)
    except User.DoesNotExist:
        return Response({"message": "User not found."}, status=status.HTTP_404_NOT_FOUND)

    # NGO Approval Check
    if user_type == "NGO":
        ngo_profile = getattr(user, 'ngo', None)
        if ngo_profile and ngo_profile.status != "Approved":
            return Response({"message": "NGO is not approved."}, status=status.HTTP_403_FORBIDDEN)

    # Generate 2-Step Verification OTP
    otp_code = UserOTP.generate_otp(user)

    # Mock send OTP via SMS (and print in console)
    sms_body = f"Your DonateAI 2-Step Verification code is: {otp_code}. Valid for 5 minutes."
    print(f"\n=======================================================")
    print(f"[SMS OUTBOX] Sending SMS OTP to: {phone_number}")
    print(f"SMS Body: {sms_body}")
    print(f"=======================================================\n")

    # Optionally support Twilio if credentials are configured
    import os
    twilio_sid = os.getenv("TWILIO_ACCOUNT_SID")
    twilio_token = os.getenv("TWILIO_AUTH_TOKEN")
    twilio_number = os.getenv("TWILIO_PHONE_NUMBER")
    
    if twilio_sid and twilio_token and twilio_number and phone_number:
        try:
            from twilio.rest import Client
            client = Client(twilio_sid, twilio_token)
            target_phone = phone_number
            if not target_phone.startswith('+'):
                target_phone = f"+91{target_phone}"
            client.messages.create(
                body=sms_body,
                from_=twilio_number,
                to=target_phone
            )
            print("[SMS OUTBOX] Real Twilio SMS sent successfully!")
        except Exception as e:
            print(f"[SMS OUTBOX] Real Twilio SMS send failed: {e}")

    # Fallback email sending (as backup)
    subject = "Your DonateAI 2-Step Verification Code"
    message = f"Hello {user.get_full_name() or user.username},\n\nYour one-time passcode for DonateAI is: {otp_code}\n\nThis code will expire in 5 minutes.\n\nThank you,\nDonateAI Team"
    try:
        send_mail(
            subject,
            message,
            "no-reply@donateai.org",
            [user.email or "test@example.com"],
            fail_silently=True,
        )
    except Exception:
        pass

    return Response({
        "success": True,
        "message": f"Verification code sent to {phone_number}."
    })



# -----------------------------
# Verify OTP API (Step 2: Confirm OTP -> Return Tokens)
# -----------------------------
@api_view(['POST'])
def verify_otp(request):
    username = request.data.get("username")
    otp = request.data.get("otp")
    user_type = request.data.get("user_type", "").upper()

    if not username or not otp:
        return Response({
            "message": "Username and OTP are required"
        }, status=status.HTTP_400_BAD_REQUEST)

    try:
        user = User.objects.get(username=username)
    except User.DoesNotExist:
        return Response({
            "message": "User not found"
        }, status=status.HTTP_404_NOT_FOUND)

    # Fetch latest unverified OTP code
    latest_otp = UserOTP.objects.filter(user=user, is_verified=False).order_by('-created_at').first()

    if not latest_otp or latest_otp.otp.zfill(6) != str(otp).strip().zfill(6) or not latest_otp.is_valid():
        return Response({
            "message": "Invalid or expired verification code."
        }, status=status.HTTP_400_BAD_REQUEST)

    # Mark as verified
    latest_otp.is_verified = True
    latest_otp.save()

    # Successful login, generate JWT tokens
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


# -------------------------------------------------------------
# Admin Dashboard APIs
# -------------------------------------------------------------

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def admin_stats(request):
    if not request.user.is_staff:
        return Response({"message": "Forbidden"}, status=403)
        
    total_donors = Donor.objects.count()
    total_ngos = NGO.objects.count()
    total_requests = NGORequest.objects.count()
    total_completed_deliveries = DonationMatch.objects.filter(status="Completed").count()
    
    return Response({
        "total_donors": total_donors,
        "total_ngos": total_ngos,
        "total_requests": total_requests,
        "total_completed_deliveries": total_completed_deliveries
    })


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def admin_donors(request):
    if not request.user.is_staff:
        return Response({"message": "Forbidden"}, status=403)
        
    donors = Donor.objects.select_related('user').all().order_by('-registered_at')
    data = []
    for d in donors:
        data.append({
            "id": d.id,
            "user_id": d.user.id,
            "username": d.user.username,
            "email": d.user.email,
            "phone_number": d.phone_number,
            "is_active": d.user.is_active,
            "registered_at": d.registered_at
        })
    return Response(data)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def admin_toggle_donor_active(request, user_id):
    if not request.user.is_staff:
        return Response({"message": "Forbidden"}, status=403)
        
    try:
        user = User.objects.get(id=user_id)
        user.is_active = not user.is_active
        user.save()
        return Response({"success": True, "is_active": user.is_active, "message": f"User active status toggled to {user.is_active}"})
    except User.DoesNotExist:
        return Response({"message": "User not found"}, status=404)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def admin_ngos(request):
    if not request.user.is_staff:
        return Response({"message": "Forbidden"}, status=403)
        
    ngos = NGO.objects.select_related('user').all().order_by('-registered_at')
    data = []
    for n in ngos:
        certificate_url = ""
        if n.certificate_file:
            certificate_url = request.build_absolute_uri(n.certificate_file.url)
        data.append({
            "id": n.id,
            "user_id": n.user.id,
            "ngo_name": n.ngo_name,
            "email": n.user.email,
            "phone_number": n.phone_number,
            "status": n.status,
            "is_active": n.user.is_active,
            "registered_at": n.registered_at,
            "certificate_file": certificate_url,
            "registration_number": n.registration_number,
            "description": n.description
        })
    return Response(data)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def admin_verify_ngo(request, ngo_id):
    if not request.user.is_staff:
        return Response({"message": "Forbidden"}, status=403)
        
    try:
        ngo = NGO.objects.get(id=ngo_id)
        new_status = request.data.get("status")
        if new_status not in ["Pending", "Approved", "Rejected"]:
            return Response({"message": "Invalid status"}, status=400)
        ngo.status = new_status
        ngo.save()
        return Response({"success": True, "status": ngo.status, "message": f"NGO status updated to {ngo.status}"})
    except NGO.DoesNotExist:
        return Response({"message": "NGO not found"}, status=404)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def admin_toggle_ngo_active(request, user_id):
    if not request.user.is_staff:
        return Response({"message": "Forbidden"}, status=403)
        
    try:
        user = User.objects.get(id=user_id)
        user.is_active = not user.is_active
        user.save()
        return Response({"success": True, "is_active": user.is_active, "message": f"NGO user active status toggled to {user.is_active}"})
    except User.DoesNotExist:
        return Response({"message": "User not found"}, status=404)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def admin_deliveries(request):
    if not request.user.is_staff:
        return Response({"message": "Forbidden"}, status=403)
        
    matches = DonationMatch.objects.select_related('donation', 'donation__user', 'ngo_request', 'ngo_request__ngo').all().order_by('-created_at')
    data = []
    for m in matches:
        donor_name = m.donation.user.get_full_name() or m.donation.user.username if m.donation.user else "Anonymous"
        data.append({
            "id": m.id,
            "donor_name": donor_name,
            "ngo_name": m.ngo_request.ngo.ngo_name,
            "item_name": m.donation.item.name if m.donation.item else "Unknown Item",
            "quantity": m.matched_quantity,
            "status": m.status,
            "created_at": m.created_at,
            "pickup_time": m.pickup_time,
            "pickup_confirmed": m.pickup_confirmed,
            "pickup_location": m.pickup_location
        })
    return Response(data)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def admin_update_delivery_status(request, match_id):
    if not request.user.is_staff:
        return Response({"message": "Forbidden"}, status=403)
        
    try:
        m = DonationMatch.objects.get(id=match_id)
        new_status = request.data.get("status")
        if new_status not in ["Matched", "Pickup Pending", "Pickup Confirmed", "Completed", "Cancelled"]:
            return Response({"message": "Invalid status"}, status=400)
        m.status = new_status
        m.save()
        return Response({"success": True, "status": m.status, "message": f"Delivery status updated to {m.status}"})
    except DonationMatch.DoesNotExist:
        return Response({"message": "Delivery not found"}, status=404)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def admin_donations(request):
    if not request.user.is_staff:
        return Response({"message": "Forbidden"}, status=403)
        
    from donation.models import Donation
    donations = Donation.objects.select_related('user', 'item').all().order_by('-created_at')
    
    data = []
    for d in donations:
        donor_name = d.user.get_full_name() or d.user.username if d.user else "Anonymous"
        image_url = ""
        if d.image and d.image.name:
            image_url = request.build_absolute_uri(d.image.url)
            
        data.append({
            "id": d.id,
            "donor_name": donor_name,
            "donor_email": d.user.email if d.user else "",
            "item_name": d.item.name if d.item else "Unknown Item",
            "category": d.item.category if d.item else "General",
            "quantity": d.quantity,
            "quantity_remaining": d.quantity_remaining,
            "image": image_url,
            "created_at": d.created_at,
            "unit": d.item.default_unit if d.item else "unit"
        })
    return Response(data)
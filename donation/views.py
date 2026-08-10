from django.shortcuts import render

# Create your views here.
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status

from .models import Donation
from .serializers import DonationSerializer
import tempfile
import os
from django.conf import settings

try:
    import cv2
    import numpy as np
except Exception:
    cv2 = None
    np = None


# -----------------------------
# Create Donation
# -----------------------------
@api_view(['POST'])
@permission_classes([IsAuthenticated])
def create_donation(request):

    serializer = DonationSerializer(data=request.data)

    if serializer.is_valid():

        serializer.save(donor=request.user)

        return Response(
            {
                "message": "Donation Created Successfully"
            },
            status=status.HTTP_201_CREATED
        )

    return Response(
        serializer.errors,
        status=status.HTTP_400_BAD_REQUEST
    )


# -----------------------------
# View My Donations
# -----------------------------
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def my_donations(request):

    donations = Donation.objects.filter(donor=request.user)

    serializer = DonationSerializer(
        donations,
        many=True
    )

    return Response(serializer.data)


# -----------------------------
# Detect donation item (image -> object detection)
# -----------------------------
@api_view(['POST'])
@permission_classes([IsAuthenticated])
def detect_donation(request):
    """Accepts an image file in 'file' form field and returns detected object(s)

    Requires YOLOv4 files to be available under <BASE_DIR>/yolo/
    - yolov4.cfg
    - yolov4.weights
    - coco.names

    If OpenCV is not installed or model files are missing, returns helpful errors.
    """
    if cv2 is None or np is None:
        return Response({"message": "OpenCV (cv2) or numpy not available on server."}, status=500)

    uploaded = request.FILES.get('file')
    if not uploaded:
        return Response({"message": "No file uploaded (use form field 'file')"}, status=400)

    yolo_dir = os.path.join(settings.BASE_DIR, 'yolo')
    cfg_path = os.path.join(yolo_dir, 'yolov4.cfg')
    weights_path = os.path.join(yolo_dir, 'yolov4.weights')
    names_path = os.path.join(yolo_dir, 'coco.names')

    missing = [p for p in (cfg_path, weights_path, names_path) if not os.path.exists(p)]
    if missing:
        return Response({"message": "Missing YOLO files", "missing": missing}, status=500)

    # save upload to temp file
    tmp_fd, tmp_path = tempfile.mkstemp(suffix=os.path.splitext(uploaded.name)[1])
    try:
        with os.fdopen(tmp_fd, 'wb') as f:
            for chunk in uploaded.chunks():
                f.write(chunk)

        # load model
        net = cv2.dnn.readNetFromDarknet(cfg_path, weights_path)
        net.setPreferableBackend(cv2.dnn.DNN_BACKEND_OPENCV)
        net.setPreferableTarget(cv2.dnn.DNN_TARGET_CPU)

        with open(names_path, 'r') as fh:
            classes = [c.strip() for c in fh.readlines() if c.strip()]

        image = cv2.imdecode(np.fromfile(tmp_path, dtype=np.uint8), cv2.IMREAD_COLOR)
        if image is None:
            # fallback to standard open
            image = cv2.imread(tmp_path)

        (H, W) = image.shape[:2]

        # create blob and perform a forward pass
        blob = cv2.dnn.blobFromImage(image, 1/255.0, (416, 416), swapRB=True, crop=False)
        net.setInput(blob)
        ln = [net.getLayerNames()[i[0]-1] for i in net.getUnconnectedOutLayers()]

        layerOutputs = net.forward(ln)

        boxes = []
        confidences = []
        classIDs = []

        for output in layerOutputs:
            for detection in output:
                scores = detection[5:]
                classID = int(np.argmax(scores))
                confidence = float(scores[classID])
                if confidence > 0.35:
                    box = detection[0:4] * np.array([W, H, W, H])
                    (centerX, centerY, width, height) = box.astype('int')
                    x = int(centerX - (width / 2))
                    y = int(centerY - (height / 2))
                    boxes.append([x, y, int(width), int(height)])
                    confidences.append(float(confidence))
                    classIDs.append(classID)

        idxs = cv2.dnn.NMSBoxes(boxes, confidences, 0.35, 0.3)

        detections = []
        if len(idxs) > 0:
            for i in idxs.flatten():
                cls = classes[classIDs[i]]
                conf = confidences[i]
                x, y, w, h = boxes[i]
                detections.append({
                    "class": cls,
                    "confidence": round(float(conf), 3),
                    "bbox": {"x": int(x), "y": int(y), "w": int(w), "h": int(h)}
                })

        # simple mapping from class to estimated value
        VALUE_MAP = {
            'person': 0,
            'bottle': 100,
            'book': 200,
            'cup': 50,
            'cell phone': 500,
            'laptop': 2000,
            'potted plant': 150,
            'knife': 50,
        }

        # choose top detection
        if detections:
            top = max(detections, key=lambda d: d['confidence'])
            cls_name = top['class']
            est_value = VALUE_MAP.get(cls_name.lower(), 400)
            return Response({
                "detected": detections,
                "primary": {
                    "name": cls_name,
                    "confidence": top['confidence'],
                    "bbox": top['bbox'],
                    "estimated_value": est_value,
                }
            })

        return Response({"detected": [], "message": "No confident detections"})
    finally:
        try:
            os.remove(tmp_path)
        except Exception:
            pass
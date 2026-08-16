from pathlib import Path

from ultralytics import RTDETR, YOLO


# ============================================================
# BASE DIRECTORY
# ============================================================

BASE_DIR = Path(__file__).resolve().parent.parent


# ============================================================
# MODEL PATHS
# ============================================================

RTDETR_MODEL_PATH = BASE_DIR / "rtdetr-l.pt"
YOLO_MODEL_PATH = BASE_DIR / "yolo11n.pt"


# ============================================================
# MODEL INSTANCES
# Models are loaded only when needed
# ============================================================

rtdetr_model = None
yolo_model = None


# ============================================================
# CONFIDENCE THRESHOLDS
# ============================================================

# General/default threshold
CONFIDENCE_THRESHOLD = 0.50

# RT-DETR must be at least 70% confident
# to be considered a successful first prediction.
RTDETR_CONFIDENCE_THRESHOLD = 0.70

# YOLO must be at least 75% confident
# to be considered a successful fallback prediction.
YOLO_CONFIDENCE_THRESHOLD = 0.75


# ============================================================
# LOAD RT-DETR MODEL
# ============================================================

def get_rtdetr_model():

    global rtdetr_model

    if rtdetr_model is None:

        if not RTDETR_MODEL_PATH.exists():

            raise FileNotFoundError(
                f"RT-DETR model not found at: "
                f"{RTDETR_MODEL_PATH}"
            )

        print("Loading RT-DETR model...")

        rtdetr_model = RTDETR(
            str(RTDETR_MODEL_PATH)
        )

        print("RT-DETR model loaded successfully.")

    return rtdetr_model


# ============================================================
# LOAD YOLO MODEL
# ============================================================

def get_yolo_model():

    global yolo_model

    if yolo_model is None:

        if not YOLO_MODEL_PATH.exists():

            raise FileNotFoundError(
                f"YOLO model not found at: "
                f"{YOLO_MODEL_PATH}"
            )

        print("Loading YOLO model...")

        yolo_model = YOLO(
            str(YOLO_MODEL_PATH)
        )

        print("YOLO model loaded successfully.")

    return yolo_model


# ============================================================
# RT-DETR OBJECT DETECTION
# ============================================================

def detect_image_with_rtdetr(image_path):

    model = get_rtdetr_model()

    print(
        f"Running RT-DETR with confidence "
        f"threshold: {RTDETR_CONFIDENCE_THRESHOLD}"
    )

    results = model(
        str(image_path),
        conf=RTDETR_CONFIDENCE_THRESHOLD
    )

    detections = []

    for result in results:

        for box in result.boxes:

            # Class ID
            class_id = int(
                box.cls[0]
            )

            # Confidence
            confidence = float(
                box.conf[0]
            )

            # Object name
            object_name = result.names[
                class_id
            ]

            # Bounding box
            x1, y1, x2, y2 = (
                box.xyxy[0].tolist()
            )

            detections.append({

                "object_name":
                    object_name,

                "confidence":
                    round(
                        confidence,
                        3
                    ),

                "bbox": {

                    "x1":
                        round(x1),

                    "y1":
                        round(y1),

                    "x2":
                        round(x2),

                    "y2":
                        round(y2)
                }
            })

    print(
        "RT-DETR detections:",
        detections
    )

    return detections


# ============================================================
# YOLO OBJECT DETECTION
# ============================================================

def detect_image_with_yolo(image_path):

    model = get_yolo_model()

    print(
        f"Running YOLO with confidence "
        f"threshold: {YOLO_CONFIDENCE_THRESHOLD}"
    )

    results = model(
        str(image_path),
        conf=YOLO_CONFIDENCE_THRESHOLD
    )

    detections = []

    for result in results:

        for box in result.boxes:

            # Class ID
            class_id = int(
                box.cls[0]
            )

            # Confidence
            confidence = float(
                box.conf[0]
            )

            # Object name
            object_name = result.names[
                class_id
            ]

            # Bounding box
            x1, y1, x2, y2 = (
                box.xyxy[0].tolist()
            )

            detections.append({

                "object_name":
                    object_name,

                "confidence":
                    round(
                        confidence,
                        3
                    ),

                "bbox": {

                    "x1":
                        round(x1),

                    "y1":
                        round(y1),

                    "x2":
                        round(x2),

                    "y2":
                        round(y2)
                }
            })

    print(
        "YOLO detections:",
        detections
    )

    return detections
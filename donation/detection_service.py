from .detection import (
    detect_image_with_rtdetr,
    detect_image_with_yolo,
    CONFIDENCE_THRESHOLD
)

from .genai import detect_image_with_genai


# ============================================================
# CONFIDENCE SETTINGS
# ============================================================

# RT-DETR is the primary model.
# We only accept its result directly when confidence is >= 70%.
PRIMARY_CONFIDENCE_THRESHOLD = 0.70

# YOLO is the second model.
# If YOLO gives a reasonable result, we accept it.
SECONDARY_CONFIDENCE_THRESHOLD = 0.50

# GenAI fallback
GENAI_CONFIDENCE_THRESHOLD = 0.50


# ============================================================
# CATEGORY MAPPING
# ============================================================

CATEGORY_MAPPING = {

    # ----------------------------
    # Clothing
    # ----------------------------

    "shirt": "Clothing",
    "pants": "Clothing",
    "dress": "Clothing",
    "saree": "Clothing",
    "jeans": "Clothing",
    "jacket": "Clothing",
    "sweater": "Clothing",
    "coat": "Clothing",
    "t-shirt": "Clothing",
    "clothing": "Clothing",

    # Blanket is a donation category item.
    "blanket": "Household",

    # ----------------------------
    # Footwear
    # ----------------------------

    "shoes": "Footwear",
    "sneakers": "Footwear",
    "boots": "Footwear",
    "slipper": "Footwear",
    "footwear": "Footwear",

    # ----------------------------
    # Accessories
    # ----------------------------

    "bag": "Accessories",
    "backpack": "Accessories",
    "handbag": "Accessories",
    "wallet": "Accessories",
    "belt": "Accessories",

    # ----------------------------
    # Education
    # ----------------------------

    "book": "Education",
    "notebook": "Education",
    "textbook": "Education",
    "pen": "Education",
    "pencil": "Education",
    "stationery": "Education",

    # ----------------------------
    # Food
    # ----------------------------

    "rice": "Food",
    "food": "Food",
    "meal": "Food",
    "grain": "Food",
    "pulse": "Food",
    "groceries": "Food",
    "vegetable": "Food",
    "banana": "Food",
    "apple": "Food",
    "orange": "Food",
    "sandwich": "Food",
    "pizza": "Food",
    "donut": "Food",

    # ----------------------------
    # Healthcare
    # ----------------------------

    "medicine": "Healthcare",
    "first aid": "Healthcare",
    "medical": "Healthcare",
    "health": "Healthcare",
    "kit": "Healthcare",
    "toothbrush": "Healthcare",
    "syringe": "Healthcare",
    "pill": "Healthcare",
}


# ============================================================
# CATEGORY MAPPING FUNCTION
# ============================================================

def map_class_to_category(item_name):

    if not item_name:
        return "General"

    normalized = item_name.strip().lower()

    # Exact match first
    if normalized in CATEGORY_MAPPING:
        return CATEGORY_MAPPING[normalized]

    # Substring match
    for keyword, category in CATEGORY_MAPPING.items():

        if keyword in normalized:
            return category

    return "General"


# ============================================================
# GROUP DETECTIONS
# ============================================================

def group_detections(detections):

    grouped = {}

    for detection in detections:

        name = detection["object_name"]

        if name not in grouped:

            grouped[name] = {
                "object_name": name,
                "quantity": 0,
                "confidences": []
            }

        grouped[name]["quantity"] += 1

        grouped[name]["confidences"].append(
            float(detection["confidence"])
        )

    summary = []

    for name, info in grouped.items():

        average_confidence = (
            sum(info["confidences"])
            / len(info["confidences"])
        )

        summary.append({

            "object_name": name,

            "quantity": info["quantity"],

            "confidence": round(
                average_confidence,
                3
            ),

            "category": map_class_to_category(name)
        })

    return summary


# ============================================================
# MAIN MULTI-MODEL PIPELINE
# ============================================================

def process_detection(image_path):

    # ========================================================
    # MODEL 1 — RT-DETR
    # ========================================================

    print("\n===================================")
    print("STEP 1: Running RT-DETR")
    print("===================================")

    try:

        rtdetr_detections = detect_image_with_rtdetr(
            image_path
        )

        print(
            "RT-DETR raw detections:",
            rtdetr_detections
        )

        # Only accept RT-DETR if confidence >= 70%
        # AND the detected object is actually a recognizable
        # donation item (not a random COCO class like "hot dog").
        valid_rtdetr = [
            detection
            for detection in rtdetr_detections
            if float(
                detection["confidence"]
            ) >= PRIMARY_CONFIDENCE_THRESHOLD
            and map_class_to_category(
                detection["object_name"]
            ) != "General"
        ]

        if valid_rtdetr:

            print(
                "RT-DETR accepted."
            )

            summary = group_detections(
                valid_rtdetr
            )

            return {

                "success": True,

                "model_used": "RT-DETR",

                "objects": summary
            }

        print(
            "RT-DETR result is below "
            "confidence threshold or not "
            "a recognizable donation item."
        )

        print(
            f"Highest accepted threshold: "
            f"{PRIMARY_CONFIDENCE_THRESHOLD}"
        )

    except Exception as e:

        print(
            "RT-DETR failed:",
            str(e)
        )


    # ========================================================
    # MODEL 2 — YOLO
    # ========================================================

    print("\n===================================")
    print("STEP 2: Running YOLO")
    print("===================================")

    try:

        yolo_detections = detect_image_with_yolo(
            image_path
        )

        print(
            "YOLO raw detections:",
            yolo_detections
        )

        # Same fix applied here: confidence AND a real category.
        valid_yolo = [
            detection
            for detection in yolo_detections
            if float(
                detection["confidence"]
            ) >= SECONDARY_CONFIDENCE_THRESHOLD
            and map_class_to_category(
                detection["object_name"]
            ) != "General"
        ]

        if valid_yolo:

            print(
                "YOLO accepted."
            )

            summary = group_detections(
                valid_yolo
            )

            return {

                "success": True,

                "model_used": "YOLO",

                "objects": summary
            }

        print(
            "YOLO did not produce a "
            "confident, recognizable detection."
        )

    except Exception as e:

        print(
            "YOLO failed:",
            str(e)
        )


    # ========================================================
    # MODEL 3 — GENAI
    # ========================================================

    print("\n===================================")
    print("STEP 3: Running GenAI")
    print("===================================")

    try:

        genai_objects = detect_image_with_genai(
            image_path
        )

        print(
            "GenAI result:",
            genai_objects
        )

        valid_genai = [

            obj

            for obj in genai_objects

            if float(
                obj.get("confidence", 0)
            ) >= GENAI_CONFIDENCE_THRESHOLD
        ]

        if valid_genai:

            summary = []

            for obj in valid_genai:

                object_name = obj[
                    "object_name"
                ]

                summary.append({

                    "object_name":
                        object_name,

                    "quantity":
                        int(
                            obj.get(
                                "quantity",
                                1
                            )
                        ),

                    "confidence":
                        round(
                            float(
                                obj.get(
                                    "confidence",
                                    0
                                )
                            ),
                            3
                        ),

                    "category":
                        map_class_to_category(
                            object_name
                        )
                })

            return {

                "success": True,

                "model_used": "GenAI",

                "objects": summary
            }

    except Exception as e:

        print(
            "GenAI failed:",
            str(e)
        )


    # ========================================================
    # ALL MODELS FAILED
    # ========================================================

    print("\n===================================")
    print("ALL DETECTION METHODS FAILED")
    print("===================================")

    return {

        "success": False,

        "model_used": "none",

        "objects": [],

        "message":
            "Unable to confidently identify "
            "the donated item. Please enter "
            "the item manually."
    }

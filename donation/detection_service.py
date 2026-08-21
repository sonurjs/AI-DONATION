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

def calculate_iou(box1, box2):
    # Determine the coordinates of the intersection rectangle
    x_left = max(box1['x1'], box2['x1'])
    y_top = max(box1['y1'], box2['y1'])
    x_right = min(box1['x2'], box2['x2'])
    y_bottom = min(box1['y2'], box2['y2'])

    if x_right < x_left or y_bottom < y_top:
        return 0.0

    # The area of overlap rectangle
    intersection_area = (x_right - x_left) * (y_bottom - y_top)

    # Calculate the area of both rectangles
    box1_area = (box1['x2'] - box1['x1']) * (box1['y2'] - box1['y1'])
    box2_area = (box2['x2'] - box2['x1']) * (box2['y2'] - box2['y1'])

    # Calculate the union area
    union_area = float(box1_area + box2_area - intersection_area)
    if union_area == 0.0:
        return 0.0

    return intersection_area / union_area


def merge_rtdetr_yolo(rtdetr_dets, yolo_dets, iou_threshold=0.50):
    merged = []
    
    # Start with all RT-DETR detections
    for r in rtdetr_dets:
        merged.append({
            "object_name": r["object_name"],
            "confidence": r["confidence"],
            "bbox": r["bbox"],
            "source": "RT-DETR"
        })
        
    # For each YOLO detection, check if it overlaps significantly with an existing detection of the same class in merged
    for y in yolo_dets:
        y_name = y["object_name"].lower()
        y_bbox = y["bbox"]
        y_conf = y["confidence"]
        
        duplicate_found = False
        for idx, m in enumerate(merged):
            m_name = m["object_name"].lower()
            m_bbox = m["bbox"]
            
            if y_name == m_name:
                iou = calculate_iou(y_bbox, m_bbox)
                if iou >= iou_threshold:
                    duplicate_found = True
                    # Keep the one with the higher confidence
                    if y_conf > m["confidence"]:
                        merged[idx] = {
                            "object_name": y["object_name"],
                            "confidence": y_conf,
                            "bbox": y_bbox,
                            "source": "YOLO"
                        }
                    break
        
        if not duplicate_found:
            merged.append({
                "object_name": y["object_name"],
                "confidence": y_conf,
                "bbox": y_bbox,
                "source": "YOLO"
            })
            
    return merged


def process_detection(image_path):
    print("\n===================================")
    print("STEP 1: Running RT-DETR")
    print("===================================")
    rtdetr_detections = []
    try:
        rtdetr_detections = detect_image_with_rtdetr(image_path, conf=0.50)
        print("RT-DETR raw detections:", rtdetr_detections)
    except Exception as e:
        print("RT-DETR failed:", str(e))

    print("\n===================================")
    print("STEP 2: Running YOLO")
    print("===================================")
    yolo_detections = []
    try:
        yolo_detections = detect_image_with_yolo(image_path, conf=0.50)
        print("YOLO raw detections:", yolo_detections)
    except Exception as e:
        print("YOLO failed:", str(e))

    print("\n===================================")
    print("STEP 3: Merging & Normalizing Detections")
    print("===================================")
    
    # 1. Merge overlapping bounding boxes of the same class (IoU >= 0.50)
    merged_detections = merge_rtdetr_yolo(rtdetr_detections, yolo_detections, iou_threshold=0.50)
    print("Merged detections:", merged_detections)

    if not merged_detections:
        print("No objects detected above 0.50 threshold by RT-DETR or YOLO.")
        return {
            "success": False,
            "model_used": "none",
            "objects": [],
            "message": "Unable to confidently identify any donation items. Please add items manually."
        }

    # 2. Group detections to get quantity and max confidence per class
    grouped = {}
    for d in merged_detections:
        name = d["object_name"]
        conf = d["confidence"]
        if name not in grouped:
            grouped[name] = {
                "object_name": name,
                "quantity": 0,
                "max_confidence": 0.0
            }
        grouped[name]["quantity"] += 1
        if conf > grouped[name]["max_confidence"]:
            grouped[name]["max_confidence"] = conf

    grouped_list = list(grouped.values())

    # 3. Normalize object names using the LLM Catalog Mapping Layer
    detected_names = [g["object_name"] for g in grouped_list]
    
    from .genai import normalize_objects_with_llm, fallback_local_normalization
    
    normalized_map = {}
    try:
        normalized_map = normalize_objects_with_llm(detected_names)
    except Exception as e:
        print("LLM Normalization call failed, falling back to local:", str(e))
        
    final_objects = []
    for g in grouped_list:
        raw_name = g["object_name"]
        qty = g["quantity"]
        conf = g["max_confidence"]
        
        # Resolve catalog details
        norm_info = normalized_map.get(raw_name.lower())
        if not norm_info:
            # Local fallback matching
            local_map = fallback_local_normalization([raw_name])
            norm_info = local_map.get(raw_name.lower())
            
        if norm_info:
            final_objects.append({
                "object_name": norm_info["item_name"],
                "confidence": conf,
                "quantity": qty,
                "item_id": norm_info["item_id"],
                "category": norm_info["category"]
            })
        else:
            final_objects.append({
                "object_name": raw_name.capitalize(),
                "confidence": conf,
                "quantity": qty,
                "item_id": None,
                "category": "General"
            })

    print("Final normalized objects:", final_objects)
    
    return {
        "success": True,
        "model_used": "RT-DETR+YOLO",
        "objects": final_objects
    }
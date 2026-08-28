import os
import json
import base64
import mimetypes

from dotenv import load_dotenv
from google import genai
from google.genai import types


load_dotenv(override=True)


MODEL_NAME = "gemini-3.6-flash"


def detect_image_with_genai(image_path):

    api_key = os.environ.get("GEMINI_API_KEY")

    if not api_key:
        print("Gemini Error: GEMINI_API_KEY is not set.")
        return []

    try:
        # Read image
        with open(image_path, "rb") as image_file:
            image_data = image_file.read()

        mime_type, _ = mimetypes.guess_type(image_path)

        if not mime_type:
            mime_type = "image/jpeg"

        # Create Gemini client
        client = genai.Client(
            api_key=api_key
        )

        # Prompt
        prompt = """
You are the final fallback vision system for an AI donation management system.

Analyze the uploaded image carefully.

Identify the actual physical donation objects visible in the image.

Rules:

1. Do NOT use the filename to identify the object.
2. Only identify objects actually visible in the image.
3. Count the visible objects.
4. Do not estimate monetary value.
5. Do not invent objects.
6. If the object cannot be identified confidently, return an empty list.
7. Return simple object names such as:
   blanket, shirt, book, shoes, bag, rice,
   toy, laptop, bottle, medicine, etc.
8. Quantity must be the number of visible instances.

Return ONLY JSON in this format:

{
    "objects": [
        {
            "object_name": "blanket",
            "quantity": 1,
            "confidence": 0.95
        }
    ]
}

If nothing can be confidently identified:

{
    "objects": []
}

Confidence must be between 0.0 and 1.0.
"""

        # Gemini request
        response = client.models.generate_content(

            model=MODEL_NAME,

            contents=[
                types.Part.from_bytes(
                    data=image_data,
                    mime_type=mime_type
                ),

                prompt
            ],

            config=types.GenerateContentConfig(

                temperature=0,

                response_mime_type="application/json"
            )
        )

        # Get response
        content = response.text

        print("Gemini raw response:")
        print(content)

        # Parse JSON
        parsed = json.loads(content)

        objects = parsed.get(
            "objects",
            []
        )

        valid_objects = []

        for obj in objects:

            if not isinstance(obj, dict):
                continue

            object_name = obj.get(
                "object_name"
            )

            if not object_name:
                continue

            try:
                quantity = int(
                    obj.get(
                        "quantity",
                        1
                    )
                )
            except:
                quantity = 1

            try:
                confidence = float(
                    obj.get(
                        "confidence",
                        0
                    )
                )
            except:
                confidence = 0

            quantity = max(
                quantity,
                1
            )

            confidence = min(
                max(
                    confidence,
                    0.0
                ),
                1.0
            )

            valid_objects.append({

                "object_name":
                    str(object_name).strip(),

                "quantity":
                    quantity,

                "confidence":
                    round(
                        confidence,
                        3
                    )
            })

        return valid_objects

    except Exception as e:

        print(
            f"Gemini Vision Error: {e}"
        )

        return []


def normalize_objects_with_llm(detected_names):
    from donation.models import Item
    import json
    
    catalog_items = [
        {"id": item.id, "name": item.name, "category": item.category}
        for item in Item.objects.filter(is_active=True)
    ]
    
    api_key = os.environ.get("GEMINI_API_KEY")
    if not api_key:
        print("Gemini Error: GEMINI_API_KEY is not set.")
        return {}

    try:
        client = genai.Client(api_key=api_key)
        
        prompt = f"""
You are a strict catalog-mapping assistant for a donation management system.
We have a controlled catalog of donation items:
{json.dumps(catalog_items)}

Your task is to map each detected object name to the SINGLE BEST matching catalog item.
Detected objects:
{json.dumps(detected_names)}

Critical Mapping Rules:
1. PREFER EXACT OR NEAR-EXACT matches above all else.
   - "book", "books", "novel", "storybook", "hardcover", "paperback" -> "Book" (id=10). NOTE: Book is a printed publication, NOT a writing notebook.
   - "notebook", "blank notebook", "writing pad", "notepad", "exercise book" -> "Notebook" (id=11). A Notebook is blank pages for writing.
   - "textbook", "school book", "educational book" -> "Textbook" (id=12)
   - "shirt", "shirts" -> "Shirt"; "t-shirt", "tshirt", "tee" -> "T-Shirt"
   - "shoes", "sneakers", "boots", "footwear" -> "Shoes"
   - "rice", "rice grains", "rice bag" -> "Rice"
   - "blanket", "blankets", "quilt" -> "Blanket"
2. Do NOT confuse similar-sounding items. Book ≠ Notebook ≠ Textbook.
3. Match plural/singular forms correctly (e.g. "books" -> "Book").
4. If a detected object does not match any catalog item, map it to null.
5. Do NOT invent new catalog items.
6. Do not include confidence or quantity in your response.

Return ONLY JSON in this exact format:
{{
    "mappings": [
        {{
            "detected_name": "books",
            "mapped_name": "Book",
            "item_id": 10,
            "category": "Education"
        }}
    ]
}}
"""

        response = client.models.generate_content(
            model=MODEL_NAME,
            contents=[prompt],
            config=types.GenerateContentConfig(
                temperature=0,
                response_mime_type="application/json"
            )
        )
        
        content = response.text
        print("Gemini normalization raw response:")
        print(content)
        
        parsed = json.loads(content)
        mappings = parsed.get("mappings", [])
        
        result_map = {}
        for m in mappings:
            det_name = m.get("detected_name")
            mapped_name = m.get("mapped_name")
            item_id = m.get("item_id")
            category = m.get("category")
            if det_name and mapped_name and item_id:
                result_map[det_name.lower()] = {
                    "item_name": mapped_name,
                    "item_id": int(item_id),
                    "category": category
                }
        return result_map

    except Exception as e:
        print(f"Gemini Normalization Error: {e}")
        return {}


def fallback_local_normalization(detected_names):
    from donation.models import Item
    result_map = {}
    catalog = Item.objects.filter(is_active=True)
    for det_name in detected_names:
        normalized = det_name.strip().lower()
        # Try exact match first
        best_match = None
        for item in catalog:
            item_lower = item.name.lower()
            if normalized == item_lower or normalized == item_lower + "s" or normalized + "s" == item_lower:
                best_match = item
                break
        if not best_match:
            # Try substring match
            for item in catalog:
                item_lower = item.name.lower()
                if item_lower in normalized or normalized in item_lower:
                    best_match = item
                    break
        if best_match:
            result_map[det_name.lower()] = {
                "item_name": best_match.name,
                "item_id": best_match.id,
                "category": best_match.category
            }
    return result_map
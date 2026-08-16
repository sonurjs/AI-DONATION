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
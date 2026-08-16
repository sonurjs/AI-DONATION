from django.test import TestCase
from unittest.mock import patch
from donation.detection_service import process_detection

class FallbackDetectionTestCase(TestCase):

    @patch('donation.detection_service.detect_image_with_rtdetr')
    @patch('donation.detection_service.detect_image_with_yolo')
    @patch('donation.detection_service.detect_image_with_genai')
    def test_rtdetr_succeeds(self, mock_genai, mock_yolo, mock_rtdetr):
        # Setup: RT-DETR returns a valid detection above threshold (0.50)
        mock_rtdetr.return_value = [
            {"object_name": "shirt", "confidence": 0.85, "bbox": {"x1": 1, "y1": 1, "x2": 2, "y2": 2}},
            {"object_name": "shirt", "confidence": 0.90, "bbox": {"x1": 2, "y1": 2, "x2": 3, "y2": 3}}
        ]
        
        result = process_detection("dummy_path.jpg")
        
        self.assertTrue(result["success"])
        self.assertEqual(result["model_used"], "RT-DETR")
        self.assertEqual(len(result["objects"]), 1)
        self.assertEqual(result["objects"][0]["object_name"], "shirt")
        self.assertEqual(result["objects"][0]["quantity"], 2)
        # Average confidence = (0.85 + 0.90) / 2 = 0.875
        self.assertAlmostEqual(result["objects"][0]["confidence"], 0.875)
        self.assertEqual(result["objects"][0]["category"], "Clothing")
        
        # Verify YOLO and GenAI were NOT called
        mock_yolo.assert_not_called()
        mock_genai.assert_not_called()

    @patch('donation.detection_service.detect_image_with_rtdetr')
    @patch('donation.detection_service.detect_image_with_yolo')
    @patch('donation.detection_service.detect_image_with_genai')
    def test_rtdetr_fails_yolo_succeeds(self, mock_genai, mock_yolo, mock_rtdetr):
        # Setup: RT-DETR returns no detections or below threshold
        mock_rtdetr.return_value = [
            {"object_name": "shirt", "confidence": 0.30, "bbox": {"x1": 1, "y1": 1, "x2": 2, "y2": 2}}
        ]
        # YOLO returns a valid detection above threshold
        mock_yolo.return_value = [
            {"object_name": "shoes", "confidence": 0.75, "bbox": {"x1": 1, "y1": 1, "x2": 2, "y2": 2}}
        ]
        
        result = process_detection("dummy_path.jpg")
        
        self.assertTrue(result["success"])
        self.assertEqual(result["model_used"], "YOLO")
        self.assertEqual(len(result["objects"]), 1)
        self.assertEqual(result["objects"][0]["object_name"], "shoes")
        self.assertEqual(result["objects"][0]["quantity"], 1)
        self.assertEqual(result["objects"][0]["confidence"], 0.75)
        self.assertEqual(result["objects"][0]["category"], "Footwear")
        
        # Verify GenAI was NOT called
        mock_genai.assert_not_called()

    @patch('donation.detection_service.detect_image_with_rtdetr')
    @patch('donation.detection_service.detect_image_with_yolo')
    @patch('donation.detection_service.detect_image_with_genai')
    def test_both_fail_genai_succeeds(self, mock_genai, mock_yolo, mock_rtdetr):
        # Setup: RT-DETR and YOLO fail
        mock_rtdetr.return_value = []
        mock_yolo.return_value = []
        # GenAI returns a valid list of objects
        mock_genai.return_value = [
            {"object_name": "book", "quantity": 3, "confidence": 0.88}
        ]
        
        result = process_detection("dummy_path.jpg")
        
        self.assertTrue(result["success"])
        self.assertEqual(result["model_used"], "GenAI")
        self.assertEqual(len(result["objects"]), 1)
        self.assertEqual(result["objects"][0]["object_name"], "book")
        self.assertEqual(result["objects"][0]["quantity"], 3)
        self.assertEqual(result["objects"][0]["confidence"], 0.88)
        self.assertEqual(result["objects"][0]["category"], "Education")

    @patch('donation.detection_service.detect_image_with_rtdetr')
    @patch('donation.detection_service.detect_image_with_yolo')
    @patch('donation.detection_service.detect_image_with_genai')
    def test_all_fail(self, mock_genai, mock_yolo, mock_rtdetr):
        # Setup: All models fail
        mock_rtdetr.return_value = []
        mock_yolo.return_value = []
        mock_genai.return_value = []
        
        result = process_detection("dummy_path.jpg")
        
        self.assertFalse(result["success"])
        self.assertEqual(result["model_used"], "none")
        self.assertEqual(len(result["objects"]), 0)

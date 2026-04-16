"""
Convert and save test images from attachments
Then test classification
"""

from PIL import Image
import os
from pathlib import Path

# Create temp_uploads if it doesn't exist
os.makedirs("temp_uploads", exist_ok=True)

print("\n" + "="*80)
print("📥 Image Preparation for Testing")
print("="*80)

print("\n✅ Temp uploads folder ready at: temp_uploads/")

print("\n" + "="*80)
print("📋 Next Steps to Test Your Images:")
print("="*80)

print("""
You uploaded 3 civic issue images:

1️⃣  POTHOLE/ROAD DAMAGE IMAGE
   - Rural road with multiple potholes and damaged surface
   
2️⃣  GARBAGE/LITTER IMAGE  
   - Urban street with trash and debris scattered on road
   
3️⃣  FLOODING/WATER IMAGE
   - City street flooded after heavy rainfall

To test them with the AI classifier:

STEP 1: Save the images to the temp_uploads folder
   - Right-click image → Save As
   - Navigate to: e:\\Major\\Project\\ml-service\\temp_uploads\\
   - Name them:
     • test_pothole.jpg
     • test_garbage.jpg
     • test_flooding.jpg

STEP 2: Run the test in PowerShell:
   cd e:\\Major\\Project\\ml-service
   python test_images_civic_issues.py

STEP 3: View results
   - AI will classify each image
   - Show category, confidence, severity
   - Generate titles and descriptions

OR test individually:
   python test_classifier.py temp_uploads/test_pothole.jpg
   python test_classifier.py temp_uploads/test_garbage.jpg
   python test_classifier.py temp_uploads/test_flooding.jpg
""")

print("="*80)

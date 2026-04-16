"""
Test script to classify multiple civic issue images
Tests the CLIP image classifier with real-world examples
"""

from image_classifier import classifier
import os
from pathlib import Path

def test_multiple_images():
    """
    Test multiple civic issue images
    """
    print("\n" + "=" * 80)
    print("🧪 Testing CivicPulse AI Image Classifier with Multiple Images")
    print("=" * 80)
    
    # Test image paths (will be in temp_uploads)
    test_images = [
        ("temp_uploads/test_pothole.jpg", "Pothole/Road Damage"),
        ("temp_uploads/test_garbage.jpg", "Garbage/Litter"),
        ("temp_uploads/test_flooding.jpg", "Flooding/Water Issue")
    ]
    
    results = []
    
    for image_path, description in test_images:
        if not os.path.exists(image_path):
            print(f"\n⚠️  Image not found: {image_path}")
            continue
            
        print(f"\n" + "-" * 80)
        print(f"📸 Testing: {description}")
        print(f"   File: {image_path}")
        print("   Running AI analysis...\n")
        
        # Run classification
        result = classifier.classify_image(image_path)
        
        if result['success']:
            print("✅ Classification Successful!")
            print(f"\n   Category: {result['category']}")
            print(f"   Confidence: {result['categoryConfidence']*100:.1f}%")
            print(f"   Subcategory: {result['subcategory']}")
            print(f"\n   Severity: {result['severity']}")
            print(f"   Severity Confidence: {result['severityConfidence']*100:.1f}%")
            print(f"\n   💡 Suggested Title:")
            print(f"      {result['suggestedTitle']}")
            print(f"\n   📝 Suggested Description:")
            print(f"      {result['suggestedDescription']}")
            print(f"\n   🤖 AI Model: {result['aiModel']}")
            
            results.append({
                'image': description,
                'category': result['category'],
                'confidence': result['categoryConfidence']
            })
        else:
            print("❌ Classification Failed!")
            print(f"   Error: {result.get('error', 'Unknown error')}")
    
    # Summary
    print("\n" + "=" * 80)
    print("📊 Classification Summary")
    print("=" * 80)
    if results:
        for i, r in enumerate(results, 1):
            print(f"\n{i}. {r['image']}")
            print(f"   → Category: {r['category']} ({r['confidence']*100:.1f}% confidence)")
        print(f"\n✅ Successfully classified {len(results)} images")
    else:
        print("❌ No images were successfully classified")
    
    print("\n" + "=" * 80)

if __name__ == "__main__":
    test_multiple_images()

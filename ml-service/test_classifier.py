"""
Test script for AI Image Classifier
Run this to verify the AI models are working correctly
"""

from image_classifier import classifier
import sys

def test_classification():
    """
    Test the AI classifier
    """
    print("\n" + "=" * 60)
    print("🧪 Testing CivicPulse AI Image Classifier")
    print("=" * 60)
    
    # Check if test image provided
    if len(sys.argv) < 2:
        print("\n⚠️  No test image provided")
        print("\nUsage:")
        print("   python test_classifier.py <path-to-image>")
        print("\nExample:")
        print("   python test_classifier.py ../backend/uploads/image-1760378099985-693087537.jpg")
        print("\n" + "=" * 60)
        return
    
    image_path = sys.argv[1]
    
    print(f"\n📸 Testing with image: {image_path}")
    print("   Running AI analysis...\n")
    
    # Run classification
    result = classifier.classify_image(image_path)
    
    if result['success']:
        print("✅ Classification Successful!")
        print("\n📊 AI Results:")
        print(f"   Category: {result['category']}")
        print(f"   Confidence: {result['categoryConfidence']*100:.1f}%")
        print(f"   Subcategory: {result['subcategory']}")
        print(f"\n   Severity: {result['severity']}")
        print(f"   Confidence: {result['severityConfidence']*100:.1f}%")
        print(f"\n💡 Suggested Title:")
        print(f"   {result['suggestedTitle']}")
        print(f"\n📝 Suggested Description:")
        print(f"   {result['suggestedDescription']}")
        print(f"\n🤖 AI Model: {result['aiModel']}")
        print(f"   Method: {result['method']}")
    else:
        print("❌ Classification Failed!")
        print(f"   Error: {result.get('error', 'Unknown error')}")
    
    print("\n" + "=" * 60)

def test_categories():
    """
    Test category list
    """
    print("\n" + "=" * 60)
    print("📋 Supported Categories")
    print("=" * 60)
    
    categories = classifier.get_categories()
    
    for i, category in enumerate(categories, 1):
        print(f"   {i}. {category}")
    
    print(f"\n   Total: {len(categories)} categories")
    print("=" * 60)

def test_custom_category():
    """
    Test adding custom category (demonstrates zero-shot learning)
    """
    print("\n" + "=" * 60)
    print("🧪 Testing Custom Category Addition")
    print("=" * 60)
    
    result = classifier.add_custom_category(
        "Graffiti",
        ["graffiti on wall", "spray paint vandalism", "wall art", "unauthorized painting"]
    )
    
    if result['success']:
        print("✅ Custom category added successfully!")
        print(f"   Category: Graffiti")
        print(f"   Descriptions: 4 variations")
        print("\n   This demonstrates zero-shot learning:")
        print("   - No retraining required")
        print("   - AI understands new category instantly")
        print("   - Works immediately for classification")
    else:
        print(f"❌ Failed: {result['message']}")
    
    print("=" * 60)

if __name__ == "__main__":
    print("\n🤖 CivicPulse AI Classifier Test Suite")
    
    # Test 1: Category list
    test_categories()
    
    # Test 2: Classification (if image provided)
    test_classification()
    
    # Test 3: Custom category
    test_custom_category()
    
    print("\n✅ All tests complete!\n")


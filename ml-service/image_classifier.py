"""
CivicPulse AI Image Classifier
Uses CLIP (OpenAI) for zero-shot image classification
Self-hosted, no external APIs required
"""

from transformers import CLIPProcessor, CLIPModel
from PIL import Image
import torch
import numpy as np

class CivicIssueClassifier:
    """
    AI-powered image classifier for civic issues
    Uses CLIP vision transformer for zero-shot classification
    """
    
    def __init__(self):
        print("🤖 Loading AI Image Classification Model...")
        print("   This may take a few minutes on first run (downloading ~600MB)")
        
        # Load CLIP model (downloads once, cached forever)
        self.model = CLIPModel.from_pretrained("openai/clip-vit-base-patch32")
        self.processor = CLIPProcessor.from_pretrained("openai/clip-vit-base-patch32")
        
        # Set to evaluation mode
        self.model.eval()
        
        print("✅ AI Model Loaded Successfully!")
        
        # Define civic issue categories with natural language descriptions
        self.categories = {
            "Infrastructure": [
                "pothole in road",
                "broken road surface",
                "damaged pavement",
                "cracked street",
                "road construction issue",
                "damaged road",
                "hole in street"
            ],
            "Streetlight": [
                "broken streetlight",
                "non-working lamp post",
                "damaged street light",
                "streetlight not working",
                "faulty street lamp",
                "dark street light"
            ],
            "Garbage": [
                "garbage pile",
                "waste accumulation",
                "trash heap",
                "littering problem",
                "overflowing dustbin",
                "garbage dump",
                "waste disposal issue"
            ],
            "Drainage": [
                "clogged drain",
                "water logging",
                "blocked sewer",
                "drainage problem",
                "flooded street",
                "water accumulation",
                "sewage overflow"
            ],
            "Electricity": [
                "broken electric pole",
                "hanging electrical wires",
                "damaged transformer",
                "electrical hazard",
                "open electric wire",
                "power line damage"
            ],
            "Water": [
                "water pipe leakage",
                "broken water line",
                "burst water pipe",
                "water supply issue",
                "leaking water main",
                "water leak problem"
            ],
            "Parks": [
                "damaged park equipment",
                "broken playground",
                "park maintenance issue",
                "damaged park bench",
                "park vandalism",
                "broken swing"
            ],
            "Trees": [
                "fallen tree",
                "dangerous tree branch",
                "tree blocking road",
                "diseased tree",
                "tree maintenance needed",
                "uprooted tree"
            ],
            "Buildings": [
                "damaged building",
                "crumbling structure",
                "unsafe building",
                "building repair needed",
                "dilapidated building",
                "building with cracks"
            ],
            "Traffic": [
                "broken traffic signal",
                "missing road sign",
                "damaged traffic light",
                "faded road marking",
                "traffic safety issue",
                "damaged road sign"
            ]
        }
        
        # Severity level descriptions
        self.severity_levels = {
            "Critical": [
                "extremely dangerous situation",
                "severe damage requiring immediate attention",
                "life threatening hazard",
                "emergency situation",
                "critical infrastructure failure"
            ],
            "High": [
                "major damage requiring urgent attention",
                "significant safety hazard",
                "serious problem affecting many people",
                "large scale damage",
                "important infrastructure issue"
            ],
            "Medium": [
                "moderate damage needing attention",
                "noticeable problem",
                "infrastructure issue requiring repair",
                "problem affecting some people"
            ],
            "Low": [
                "minor damage",
                "small maintenance issue",
                "slight problem",
                "cosmetic damage",
                "non-urgent repair needed"
            ]
        }
    
    def classify_image(self, image_path: str) -> dict:
        """
        Main classification function
        Returns category, severity, and confidence scores
        """
        try:
            # Load and preprocess image
            image = Image.open(image_path).convert('RGB')
            
            # Classify category
            category_result = self._classify_category(image)
            
            # Classify severity
            severity_result = self._classify_severity(image)
            
            # Generate suggestions
            title = self._generate_title(category_result['category'])
            description = self._generate_description(
                category_result['category'],
                category_result['subcategory'],
                severity_result['severity']
            )
            
            return {
                "success": True,
                "category": category_result['category'],
                "subcategory": category_result['subcategory'],
                "categoryConfidence": float(category_result['confidence']),
                "severity": severity_result['severity'],
                "severityConfidence": float(severity_result['confidence']),
                "suggestedTitle": title,
                "suggestedDescription": description,
                "aiModel": "CLIP-ViT-B/32 (OpenAI)",
                "method": "Zero-shot Classification with Vision Transformer"
            }
            
        except Exception as e:
            print(f"❌ Classification error: {e}")
            return {
                "success": False,
                "error": str(e),
                "message": "Failed to classify image"
            }
    
    def _classify_category(self, image: Image) -> dict:
        """
        Classify civic issue category using CLIP zero-shot learning
        """
        # Prepare all category labels
        all_labels = []
        label_to_category = {}
        
        for category, descriptions in self.categories.items():
            for description in descriptions:
                all_labels.append(description)
                label_to_category[description] = category
        
        # Process inputs through CLIP
        inputs = self.processor(
            text=all_labels,
            images=image,
            return_tensors="pt",
            padding=True
        )
        
        # Get predictions from AI model
        with torch.no_grad():
            outputs = self.model(**inputs)
            logits_per_image = outputs.logits_per_image
            probs = logits_per_image.softmax(dim=1)
        
        # Get top prediction
        top_prob, top_idx = probs[0].max(dim=0)
        predicted_label = all_labels[top_idx.item()]
        predicted_category = label_to_category[predicted_label]
        
        return {
            "category": predicted_category,
            "subcategory": predicted_label,
            "confidence": top_prob.item()
        }
    
    def _classify_severity(self, image: Image) -> dict:
        """
        Classify severity level using CLIP
        """
        # Prepare severity labels
        all_labels = []
        label_to_severity = {}
        
        for severity, descriptions in self.severity_levels.items():
            for description in descriptions:
                all_labels.append(description)
                label_to_severity[description] = severity
        
        # Process through CLIP
        inputs = self.processor(
            text=all_labels,
            images=image,
            return_tensors="pt",
            padding=True
        )
        
        # Get AI predictions
        with torch.no_grad():
            outputs = self.model(**inputs)
            logits_per_image = outputs.logits_per_image
            probs = logits_per_image.softmax(dim=1)
        
        # Get top prediction
        top_prob, top_idx = probs[0].max(dim=0)
        predicted_label = all_labels[top_idx.item()]
        predicted_severity = label_to_severity[predicted_label]
        
        return {
            "severity": predicted_severity,
            "confidence": top_prob.item()
        }
    
    def _generate_title(self, category: str) -> str:
        """Generate suggested title based on category"""
        templates = {
            "Infrastructure": "Damaged Road - Repair Required",
            "Streetlight": "Non-Functional Streetlight",
            "Garbage": "Garbage Accumulation Issue",
            "Drainage": "Drainage Blockage Problem",
            "Electricity": "Electrical Hazard",
            "Water": "Water Supply Problem",
            "Parks": "Park Maintenance Required",
            "Trees": "Tree Hazard",
            "Buildings": "Building Damage",
            "Traffic": "Traffic Safety Issue"
        }
        return templates.get(category, "Civic Issue Report")
    
    def _generate_description(self, category: str, subcategory: str, severity: str) -> str:
        """Generate suggested description"""
        return (
            f"AI Analysis: Detected {subcategory} with {severity.lower()} severity. "
            f"This appears to be a {category.lower()} issue that requires attention. "
            f"Please verify the details and add specific location information."
        )
    
    def get_categories(self) -> list:
        """Return list of all supported categories"""
        return list(self.categories.keys())
    
    def add_custom_category(self, category: str, descriptions: list) -> dict:
        """
        Add custom category dynamically (zero-shot learning advantage)
        No retraining needed!
        """
        if category in self.categories:
            return {
                "success": False,
                "message": f"Category '{category}' already exists"
            }
        
        self.categories[category] = descriptions
        return {
            "success": True,
            "message": f"Successfully added category: {category}",
            "descriptions": descriptions
        }

# Initialize classifier (singleton)
print("=" * 60)
print("🚀 Initializing CivicPulse AI Classifier")
print("=" * 60)
classifier = CivicIssueClassifier()
print("=" * 60)
print("✅ Ready to classify civic issues!")
print("=" * 60)


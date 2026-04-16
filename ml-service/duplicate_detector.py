"""
CivicPulse AI Duplicate Detector
Uses Sentence-BERT + CLIP for intelligent duplicate detection
Self-hosted, no external APIs required
"""

from sentence_transformers import SentenceTransformer, util
from transformers import CLIPProcessor, CLIPModel
from PIL import Image
import torch
import numpy as np

class AIDuplicateDetector:
    """
    AI-powered duplicate detection using:
    1. Sentence-BERT for text semantic similarity
    2. CLIP for image similarity
    """
    
    def __init__(self):
        print("🤖 Loading AI Duplicate Detection Models...")
        
        # Text similarity model (Sentence-BERT)
        print("   Loading Sentence-BERT...")
        self.text_model = SentenceTransformer('all-MiniLM-L6-v2')
        
        # Image similarity model (CLIP)
        print("   Loading CLIP...")
        self.image_model = CLIPModel.from_pretrained("openai/clip-vit-base-patch32")
        self.image_processor = CLIPProcessor.from_pretrained("openai/clip-vit-base-patch32")
        
        print("✅ Duplicate Detection Models Loaded!")
        
        # Configuration
        self.DUPLICATE_THRESHOLD = 0.75  # 75% similarity = duplicate
    
    def check_duplicate(
        self,
        title1: str,
        description1: str,
        image1_path: str,
        title2: str,
        description2: str,
        image2_path: str,
    ) -> dict:
        """
        Check if two reports are duplicates using AI
        
        Returns:
            dict with isDuplicate, confidence, and detailed scores
        """
        try:
            # Generate text embeddings using Sentence-BERT
            text_similarity = self._calculate_text_similarity(
                title1, description1, title2, description2
            )
            
            # Generate image embeddings using CLIP
            image_similarity = self._calculate_image_similarity(
                image1_path, image2_path
            )
            
            # Combined AI score (weighted)
            # Text is slightly more important for civic issues
            combined_score = (text_similarity * 0.6) + (image_similarity * 0.4)
            
            # Determine if duplicate
            is_duplicate = combined_score >= self.DUPLICATE_THRESHOLD
            
            return {
                "isDuplicate": is_duplicate,
                "confidence": float(combined_score),
                "textSimilarity": float(text_similarity),
                "imageSimilarity": float(image_similarity),
                "threshold": self.DUPLICATE_THRESHOLD,
                "method": "AI - Sentence-BERT + CLIP",
                "models": {
                    "text": "all-MiniLM-L6-v2 (Sentence Transformers)",
                    "image": "CLIP-ViT-B/32 (OpenAI)"
                }
            }
            
        except Exception as e:
            print(f"❌ Duplicate detection error: {e}")
            return {
                "isDuplicate": False,
                "confidence": 0.0,
                "error": str(e)
            }
    
    def _calculate_text_similarity(
        self,
        title1: str,
        desc1: str,
        title2: str,
        desc2: str,
    ) -> float:
        """
        Calculate semantic text similarity using Sentence-BERT neural network
        """
        # Combine title and description
        text1 = f"{title1}. {desc1}"
        text2 = f"{title2}. {desc2}"
        
        # Generate embeddings using AI (384-dimensional vectors)
        embeddings = self.text_model.encode([text1, text2], convert_to_tensor=True)
        
        # Calculate cosine similarity
        similarity = util.cos_sim(embeddings[0], embeddings[1])
        
        return float(similarity[0][0])
    
    def _calculate_image_similarity(
        self,
        image1_path: str,
        image2_path: str,
    ) -> float:
        """
        Calculate image similarity using CLIP vision transformer
        """
        # Load images
        image1 = Image.open(image1_path).convert('RGB')
        image2 = Image.open(image2_path).convert('RGB')
        
        # Process images through CLIP
        inputs1 = self.image_processor(images=image1, return_tensors="pt")
        inputs2 = self.image_processor(images=image2, return_tensors="pt")
        
        # Generate embeddings using AI (512-dimensional vectors)
        with torch.no_grad():
            features1 = self.image_model.get_image_features(**inputs1)
            features2 = self.image_model.get_image_features(**inputs2)
        
        # Normalize embeddings
        features1 = features1 / features1.norm(dim=-1, keepdim=True)
        features2 = features2 / features2.norm(dim=-1, keepdim=True)
        
        # Calculate cosine similarity
        similarity = (features1 @ features2.T).item()
        
        return float(similarity)
    
    def generate_embeddings(
        self,
        title: str,
        description: str,
        image_path: str,
    ) -> dict:
        """
        Generate AI embeddings for a report (for database storage)
        """
        try:
            # Text embedding
            text = f"{title}. {description}"
            text_embedding = self.text_model.encode(text, convert_to_tensor=True)
            
            # Image embedding
            image = Image.open(image_path).convert('RGB')
            inputs = self.image_processor(images=image, return_tensors="pt")
            
            with torch.no_grad():
                image_embedding = self.image_model.get_image_features(**inputs)
            
            # Normalize
            image_embedding = image_embedding / image_embedding.norm(dim=-1, keepdim=True)
            
            return {
                "success": True,
                "textEmbedding": text_embedding.cpu().numpy().tolist(),
                "imageEmbedding": image_embedding.cpu().numpy().tolist()[0],
                "dimensions": {
                    "text": 384,  # Sentence-BERT dimension
                    "image": 512,  # CLIP dimension
                }
            }
        except Exception as e:
            print(f"❌ Embedding generation error: {e}")
            return {
                "success": False,
                "error": str(e)
            }

# Initialize detector (singleton)
print("=" * 60)
print("🚀 Initializing CivicPulse AI Duplicate Detector")
print("=" * 60)
detector = AIDuplicateDetector()
print("=" * 60)
print("✅ Ready to detect duplicates!")
print("=" * 60)


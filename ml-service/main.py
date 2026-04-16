"""
CivicPulse AI Service - FastAPI Server
Provides AI-powered image classification and duplicate detection
100% Self-hosted, no external APIs
"""

from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pathlib import Path
import shutil
from typing import Optional
import uvicorn

from image_classifier import classifier
from duplicate_detector import detector
from vision_text_enhancer import vision_enhancer
from fake_image_detector import detector as fake_detector

# Initialize FastAPI app
app = FastAPI(
    title="CivicPulse AI Service",
    description="Self-hosted AI for civic issue classification and duplicate detection",
    version="1.0.0"
)

# Enable CORS for React Native
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Create temp directory for uploaded images
UPLOAD_DIR = Path("temp_uploads")
UPLOAD_DIR.mkdir(exist_ok=True)

@app.get("/")
async def root():
    """Health check and service info"""
    return {
        "service": "CivicPulse AI Service",
        "status": "running",
        "version": "1.0.0",
        "features": {
            "imageClassification": True,
            "duplicateDetection": True,
            "zeroShot": True,
            "selfHosted": True
        },
        "models": {
            "classifier": "CLIP-ViT-B/32 (OpenAI - 151M parameters)",
            "duplicateText": "Sentence-BERT all-MiniLM-L6-v2 (22M parameters)",
            "duplicateImage": "CLIP-ViT-B/32"
        },
        "endpoints": {
            "classify": "/api/classify-image",
            "duplicate": "/api/check-duplicate",
            "embeddings": "/api/generate-embeddings",
            "categories": "/api/categories"
        }
    }

@app.get("/health")
async def health_check():
    """Kubernetes/Docker health check endpoint"""
    return {
        "status": "healthy",
        "models_loaded": True
    }

@app.post("/api/classify-image")
async def classify_image(image: UploadFile = File(...)):
    """
    AI-powered image classification for civic issues
    
    Returns:
        - category: Detected issue category
        - severity: Detected severity level
        - confidence scores
        - suggested title and description
    """
    # Validate file type
    if not image.content_type.startswith('image/'):
        raise HTTPException(status_code=400, detail="File must be an image")
    
    # Save uploaded image temporarily
    image_path = UPLOAD_DIR / f"classify_{image.filename}"
    
    try:
        with open(image_path, "wb") as f:
            shutil.copyfileobj(image.file, f)
        
        # Run AI classification
        result = classifier.classify_image(str(image_path))
        
        return result
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Classification failed: {str(e)}")
    
    finally:
        # Cleanup
        if image_path.exists():
            image_path.unlink()

@app.post("/api/check-duplicate")
async def check_duplicate(
    title1: str = Form(...),
    description1: str = Form(...),
    image1: UploadFile = File(...),
    title2: str = Form(...),
    description2: str = Form(...),
    image2: UploadFile = File(...),
):
    """
    AI-powered duplicate detection
    
    Compares two reports using:
    - Text semantic similarity (Sentence-BERT)
    - Image visual similarity (CLIP)
    
    Returns:
        - isDuplicate: boolean
        - confidence: overall similarity score
        - textSimilarity: text-only score
        - imageSimilarity: image-only score
    """
    # Validate file types
    if not image1.content_type.startswith('image/') or not image2.content_type.startswith('image/'):
        raise HTTPException(status_code=400, detail="Both files must be images")
    
    # Save uploaded images temporarily
    image1_path = UPLOAD_DIR / f"dup1_{image1.filename}"
    image2_path = UPLOAD_DIR / f"dup2_{image2.filename}"
    
    try:
        # Save images
        with open(image1_path, "wb") as f:
            shutil.copyfileobj(image1.file, f)
        
        with open(image2_path, "wb") as f:
            shutil.copyfileobj(image2.file, f)
        
        # Run AI duplicate detection
        result = detector.check_duplicate(
            title1, description1, str(image1_path),
            title2, description2, str(image2_path)
        )
        
        return result
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Duplicate detection failed: {str(e)}")
    
    finally:
        # Cleanup
        if image1_path.exists():
            image1_path.unlink()
        if image2_path.exists():
            image2_path.unlink()

@app.post("/api/generate-embeddings")
async def generate_embeddings(
    title: str = Form(...),
    description: str = Form(...),
    image: UploadFile = File(...),
):
    """
    Generate AI embeddings for a report
    
    Returns:
        - textEmbedding: 384-dimensional vector (Sentence-BERT)
        - imageEmbedding: 512-dimensional vector (CLIP)
    
    These can be stored in database for fast similarity searches
    """
    if not image.content_type.startswith('image/'):
        raise HTTPException(status_code=400, detail="File must be an image")
    
    image_path = UPLOAD_DIR / f"embed_{image.filename}"
    
    try:
        # Save image
        with open(image_path, "wb") as f:
            shutil.copyfileobj(image.file, f)
        
        # Generate embeddings using AI
        result = detector.generate_embeddings(title, description, str(image_path))
        
        return result
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Embedding generation failed: {str(e)}")
    
    finally:
        # Cleanup
        if image_path.exists():
            image_path.unlink()

@app.get("/api/categories")
async def get_categories():
    """
    Get all supported classification categories
    """
    categories = classifier.get_categories()
    return {
        "success": True,
        "categories": categories,
        "count": len(categories)
    }

@app.post("/api/add-category")
async def add_category(
    category: str = Form(...),
    descriptions: str = Form(...),  # Comma-separated
):
    """
    Add custom category dynamically (zero-shot learning)
    No retraining required!
    
    Example:
        category: "Graffiti"
        descriptions: "graffiti on wall, spray paint vandalism, wall art"
    """
    # Parse descriptions
    desc_list = [d.strip() for d in descriptions.split(',')]
    
    result = classifier.add_custom_category(category, desc_list)
    return result

@app.post("/api/enhance-with-vision")
async def enhance_with_vision(
    image: UploadFile = File(...),
    description: str = Form(...),
    category: str = Form(default="general"),
):
    """
    Enhance description using pure AI vision analysis
    
    The LLaVA model analyzes the image and generates a professional
    description based on what it actually sees. NO templates or hardcoded text!
    
    Args:
        image: The civic issue photo
        description: User's brief description
        category: Issue category for context
    
    Returns:
        100% AI-generated enhanced description
    """
    # Save image temporarily
    image_path = UPLOAD_DIR / f"enhance_{image.filename}"
    
    try:
        with open(image_path, "wb") as f:
            shutil.copyfileobj(image.file, f)
        
        print(f"👁️ Vision AI analyzing image for text enhancement...")
        result = vision_enhancer.enhance_with_vision(
            str(image_path),
            description,
            category
        )
        
        return result
        
    except Exception as e:
        raise HTTPException(
            status_code=500, 
            detail=f"Vision enhancement failed: {str(e)}"
        )
    
    finally:
        # Cleanup
        if image_path.exists():
            image_path.unlink()

@app.post("/api/check-authenticity")
async def check_authenticity(image: UploadFile = File(...)):
    """
    Check if image is real or AI-generated/manipulated
    
    Uses multi-technique analysis:
    - Frequency domain analysis (FFT)
    - EXIF metadata verification
    - Statistical anomaly detection
    - Color distribution analysis
    
    Returns:
        - is_authentic: boolean (true if real photo)
        - confidence: float (0-1)
        - fake_probability: float (0-1)
        - flags: list of suspicious indicators
        - details: breakdown of each check
    """
    # Validate file type
    if not image.content_type.startswith('image/'):
        raise HTTPException(status_code=400, detail="File must be an image")
    
    # Save uploaded image temporarily
    image_path = UPLOAD_DIR / f"authenticity_{image.filename}"
    
    try:
        with open(image_path, "wb") as f:
            shutil.copyfileobj(image.file, f)
        
        # Run AI authenticity check
        print(f"🔍 Checking image authenticity: {image.filename}")
        result = fake_detector.check_authenticity(str(image_path))
        
        if result['success']:
            print(f"✅ Authenticity check complete: {'Authentic' if result['is_authentic'] else 'Suspicious'}")
        
        return result
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Authenticity check failed: {str(e)}")
    
    finally:
        # Cleanup
        if image_path.exists():
            image_path.unlink()


@app.get("/api/stats")
async def get_stats():
    """
    Get AI service statistics
    """
    return {
        "service": "CivicPulse AI",
        "totalCategories": len(classifier.get_categories()),
        "modelParameters": {
            "classifier": "151M",
            "textDuplicateDetector": "22M",
            "imageDuplicateDetector": "151M",
            "visionTextEnhancer": "7B (LLaVA)"
        },
        "capabilities": {
            "zeroShot": True,
            "multimodal": True,
            "noTrainingDataNeeded": True,
            "dynamicCategories": True,
            "visionTextEnhancement": True,
            "pureAI": True
        }
    }

if __name__ == "__main__":
    print("\n" + "=" * 60)
    print("🚀 Starting CivicPulse AI Service")
    print("=" * 60)
    print("📍 URL: http://localhost:8000")
    print("📚 Docs: http://localhost:8000/docs")
    print("🔍 Health: http://localhost:8000/health")
    print("=" * 60 + "\n")
    
    uvicorn.run(
        app,
        host="0.0.0.0",
        port=8000,
        log_level="info"
    )


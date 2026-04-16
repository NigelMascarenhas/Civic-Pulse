"""
CivicPulse AI-Generated Image Detector
Uses multi-technique approach to detect fake/AI-generated images
Self-hosted, no external APIs required
"""

import numpy as np
from PIL import Image
from PIL.ExifTags import TAGS
import cv2
from scipy import fft
from typing import Dict, List, Any
import io

class FakeImageDetector:
    """
    Detects AI-generated or manipulated images using:
    1. Frequency domain analysis (FFT)
    2. EXIF metadata verification
    3. Statistical anomaly detection
    4. Color distribution analysis
    """
    
    def __init__(self):
        print("🔍 Initializing Fake Image Detector...")
        
        # Detection thresholds (tuned through testing)
        self.FREQUENCY_THRESHOLD = 0.65
        self.STATISTICAL_THRESHOLD = 0.60
        self.OVERALL_THRESHOLD = 0.70  # If score > 0.7, likely fake
        
        print("✅ Fake Image Detector Ready!")
    
    def check_authenticity(self, image_path: str) -> Dict[str, Any]:
        """
        Main authenticity check function
        Returns comprehensive analysis of image authenticity
        """
        try:
            # Load image
            image = Image.open(image_path)
            image_rgb = image.convert('RGB')
            image_array = np.array(image_rgb)
            
            # Run all detection techniques
            exif_flags = self._check_exif_metadata(image)
            frequency_score = self._analyze_frequency_spectrum(image_array)
            statistical_score = self._analyze_statistical_anomalies(image_array)
            color_score = self._analyze_color_distribution(image_array)
            
            # Combine scores (weighted average)
            combined_score = (
                frequency_score * 0.40 +
                statistical_score * 0.30 +
                color_score * 0.30
            )
            
            # Determine if authentic
            is_authentic = combined_score < self.OVERALL_THRESHOLD
            
            # Collect flags
            flags = []
            if exif_flags:
                flags.extend(exif_flags)
            if frequency_score > self.FREQUENCY_THRESHOLD:
                flags.append("frequency_anomaly")
            if statistical_score > self.STATISTICAL_THRESHOLD:
                flags.append("statistical_anomaly")
            if color_score > 0.65:
                flags.append("color_distribution_anomaly")
            
            return {
                "success": True,
                "is_authentic": is_authentic,
                "confidence": float(1 - combined_score) if is_authentic else float(combined_score),
                "authenticity_score": float(1 - combined_score),
                "fake_probability": float(combined_score),
                "flags": flags,
                "details": {
                    "exif_check": "missing" if "no_exif" in flags else "present",
                    "frequency_score": float(frequency_score),
                    "statistical_score": float(statistical_score),
                    "color_score": float(color_score)
                },
                "method": "Multi-technique Analysis (FFT + Statistics + Color)"
            }
            
        except Exception as e:
            print(f"❌ Authenticity check error: {e}")
            return {
                "success": False,
                "is_authentic": True,  # Fail-safe: assume authentic on error
                "confidence": 0.0,
                "error": str(e),
                "message": "Could not verify authenticity (assumed authentic)"
            }
    
    def _check_exif_metadata(self, image: Image) -> List[str]:
        """
        Check for EXIF camera metadata
        Real photos usually have EXIF, AI images usually don't
        """
        flags = []
        
        try:
            exif_data = image._getexif()
            
            if exif_data is None or len(exif_data) == 0:
                flags.append("no_exif")
                return flags
            
            # Check for camera-specific tags
            camera_tags = ['Make', 'Model', 'DateTime', 'ExposureTime', 'FNumber']
            has_camera_data = False
            
            for tag_id, value in exif_data.items():
                tag_name = TAGS.get(tag_id, tag_id)
                if tag_name in camera_tags:
                    has_camera_data = True
                    break
            
            if not has_camera_data:
                flags.append("missing_camera_metadata")
                
        except:
            flags.append("no_exif")
        
        return flags
    
    def _analyze_frequency_spectrum(self, image_array: np.ndarray) -> float:
        """
        Analyze frequency domain using FFT
        AI-generated images have distinct frequency patterns
        """
        try:
            # Convert to grayscale
            if len(image_array.shape) == 3:
                gray = cv2.cvtColor(image_array, cv2.COLOR_RGB2GRAY)
            else:
                gray = image_array
            
            # Resize for consistency (smaller = faster)
            gray = cv2.resize(gray, (256, 256))
            
            # Apply 2D FFT
            f_transform = fft.fft2(gray)
            f_shift = fft.fftshift(f_transform)
            magnitude_spectrum = np.abs(f_shift)
            
            # Analyze high-frequency components
            # AI images often have unusual high-frequency patterns
            h, w = magnitude_spectrum.shape
            center_h, center_w = h // 2, w // 2
            
            # Get high-frequency region (outer 30% of spectrum)
            mask = np.ones((h, w), dtype=bool)
            y, x = np.ogrid[:h, :w]
            inner_radius = int(min(h, w) * 0.35)
            mask_circle = (x - center_w)**2 + (y - center_h)**2 <= inner_radius**2
            mask[mask_circle] = False
            
            high_freq_energy = np.sum(magnitude_spectrum[mask])
            total_energy = np.sum(magnitude_spectrum)
            
            # Calculate ratio
            high_freq_ratio = high_freq_energy / (total_energy + 1e-10)
            
            # AI images typically have lower high-freq ratio (smoother)
            # Real photos have more natural noise
            # Normalize to 0-1 score (higher = more likely fake)
            if high_freq_ratio < 0.01:
                score = 0.9  # Very low high-freq = suspicious
            elif high_freq_ratio < 0.03:
                score = 0.7
            elif high_freq_ratio < 0.06:
                score = 0.5
            else:
                score = 0.2  # Normal range for real photos
            
            return score
            
        except Exception as e:
            print(f"Frequency analysis error: {e}")
            return 0.5  # Neutral score on error
    
    def _analyze_statistical_anomalies(self, image_array: np.ndarray) -> float:
        """
        Analyze statistical properties of the image
        AI images have different noise patterns than real cameras
        """
        try:
            # Convert to grayscale if needed
            if len(image_array.shape) == 3:
                gray = cv2.cvtColor(image_array, cv2.COLOR_RGB2GRAY)
            else:
                gray = image_array
            
            # Calculate local variance (noise level)
            # Real cameras have specific noise patterns
            local_var = np.var(gray)
            
            # Calculate gradient magnitude (edge sharpness)
            sobelx = cv2.Sobel(gray, cv2.CV_64F, 1, 0, ksize=3)
            sobely = cv2.Sobel(gray, cv2.CV_64F, 0, 1, ksize=3)
            gradient_magnitude = np.sqrt(sobelx**2 + sobely**2)
            avg_gradient = np.mean(gradient_magnitude)
            
            # AI images tend to have:
            # - Very low noise (too smooth)
            # - Overly sharp or overly smooth edges
            
            # Noise score (too low = suspicious)
            noise_score = 0.0
            if local_var < 50:
                noise_score = 0.8  # Suspiciously low noise
            elif local_var < 150:
                noise_score = 0.4
            else:
                noise_score = 0.1  # Normal noise level
            
            # Edge score
            edge_score = 0.0
            if avg_gradient < 5 or avg_gradient > 50:
                edge_score = 0.6  # Unusual edge characteristics
            else:
                edge_score = 0.2
            
            # Combined statistical score
            combined = (noise_score + edge_score) / 2
            
            return combined
            
        except Exception as e:
            print(f"Statistical analysis error: {e}")
            return 0.5
    
    def _analyze_color_distribution(self, image_array: np.ndarray) -> float:
        """
        Analyze color distribution patterns
        AI images sometimes have unnatural color distributions
        """
        try:
            # Calculate color histograms for each channel
            hist_r = cv2.calcHist([image_array], [0], None, [256], [0, 256])
            hist_g = cv2.calcHist([image_array], [1], None, [256], [0, 256])
            hist_b = cv2.calcHist([image_array], [2], None, [256], [0, 256])
            
            # Normalize
            hist_r = hist_r / (hist_r.sum() + 1e-10)
            hist_g = hist_g / (hist_g.sum() + 1e-10)
            hist_b = hist_b / (hist_b.sum() + 1e-10)
            
            # Calculate entropy (color diversity)
            # AI images sometimes have lower entropy (less diverse colors)
            entropy_r = -np.sum(hist_r * np.log2(hist_r + 1e-10))
            entropy_g = -np.sum(hist_g * np.log2(hist_g + 1e-10))
            entropy_b = -np.sum(hist_b * np.log2(hist_b + 1e-10))
            
            avg_entropy = (entropy_r + entropy_g + entropy_b) / 3
            
            # Lower entropy = more suspicious
            if avg_entropy < 5.0:
                score = 0.8
            elif avg_entropy < 6.0:
                score = 0.5
            else:
                score = 0.2
            
            return score
            
        except Exception as e:
            print(f"Color analysis error: {e}")
            return 0.5

# Initialize detector (singleton)
print("\n" + "=" * 60)
print("🚀 Initializing Fake Image Detector")
print("=" * 60)
detector = FakeImageDetector()
print("=" * 60)
print("✅ Ready to detect fake images!")
print("=" * 60 + "\n")

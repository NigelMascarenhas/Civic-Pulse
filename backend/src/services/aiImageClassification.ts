import axios from 'axios';
import FormData from 'form-data';
import fs from 'fs';

interface ClassificationResult {
  success: boolean;
  category: string;
  subcategory: string;
  categoryConfidence: number;
  severity: string;
  severityConfidence: number;
  suggestedTitle: string;
  suggestedDescription: string;
  aiModel: string;
  method: string;
}

interface DuplicateCheckResult {
  isDuplicate: boolean;
  confidence: number;
  textSimilarity: number;
  imageSimilarity: number;
  threshold: number;
  method: string;
}

interface EmbeddingResult {
  success: boolean;
  textEmbedding: number[];
  imageEmbedding: number[];
  dimensions: {
    text: number;
    image: number;
  };
}

interface AuthenticityResult {
  success: boolean;
  is_authentic: boolean;
  confidence: number;
  authenticity_score: number;
  fake_probability: number;
  flags: string[];
  details?: {
    exif_check: string;
    frequency_score: number;
    statistical_score: number;
    color_score: number;
  };
  method: string;
}

class AIImageClassificationService {
  private AI_SERVICE_URL =
    process.env.AI_SERVICE_URL || 'http://localhost:8000';

  /**
   * Classify civic issue from image using AI
   */
  async classifyImage(imagePath: string): Promise<ClassificationResult> {
    try {
      const formData = new FormData();
      formData.append('image', fs.createReadStream(imagePath));

      const response = await axios.post(
        `${this.AI_SERVICE_URL}/api/classify-image`,
        formData,
        {
          headers: formData.getHeaders(),
          timeout: 30000, // 30 seconds
        },
      );

      return response.data;
    } catch (error: any) {
      console.error('AI classification error:', error.message);
      
      // Return a fallback response instead of throwing
      return {
        success: false,
        category: 'Infrastructure',
        subcategory: 'unknown issue',
        categoryConfidence: 0,
        severity: 'Medium',
        severityConfidence: 0,
        suggestedTitle: 'Civic Issue Report',
        suggestedDescription: 'AI classification unavailable. Please fill details manually.',
        aiModel: 'N/A',
        method: 'Fallback',
      } as ClassificationResult;
    }
  }

  /**
   * Check if two reports are duplicates using AI
   */
  async checkDuplicate(
    report1: {
      title: string;
      description: string;
      imagePath: string;
    },
    report2: {
      title: string;
      description: string;
      imagePath: string;
    },
  ): Promise<DuplicateCheckResult> {
    try {
      const formData = new FormData();

      formData.append('title1', report1.title);
      formData.append('description1', report1.description);
      formData.append('image1', fs.createReadStream(report1.imagePath));

      formData.append('title2', report2.title);
      formData.append('description2', report2.description);
      formData.append('image2', fs.createReadStream(report2.imagePath));

      const response = await axios.post(
        `${this.AI_SERVICE_URL}/api/check-duplicate`,
        formData,
        {
          headers: formData.getHeaders(),
          timeout: 30000,
        },
      );

      return response.data;
    } catch (error: any) {
      console.error('AI duplicate detection error:', error.message);
      
      // Return false on error (fail-safe)
      return {
        isDuplicate: false,
        confidence: 0,
        textSimilarity: 0,
        imageSimilarity: 0,
        threshold: 0.75,
        method: 'Fallback (AI unavailable)',
      };
    }
  }

  /**
   * Generate AI embeddings for a report
   */
  async generateEmbeddings(
    title: string,
    description: string,
    imagePath: string,
  ): Promise<EmbeddingResult> {
    try {
      const formData = new FormData();

      formData.append('title', title);
      formData.append('description', description);
      formData.append('image', fs.createReadStream(imagePath));

      const response = await axios.post(
        `${this.AI_SERVICE_URL}/api/generate-embeddings`,
        formData,
        {
          headers: formData.getHeaders(),
          timeout: 30000,
        },
      );

      return response.data;
    } catch (error: any) {
      console.error('AI embedding generation error:', error.message);
      throw error;
    }
  }

  /**
   * Get all supported categories
   */
  async getCategories(): Promise<string[]> {
    try {
      const response = await axios.get(
        `${this.AI_SERVICE_URL}/api/categories`,
        { timeout: 5000 },
      );
      return response.data.categories || [];
    } catch (error) {
      console.error('Get categories error:', error);
      return [];
    }
  }

  /**
   * Check if image is real or AI-generated
   */
  async checkAuthenticity(imagePath: string): Promise<AuthenticityResult> {
    try {
      const formData = new FormData();
      formData.append('image', fs.createReadStream(imagePath));

      const response = await axios.post(
        `${this.AI_SERVICE_URL}/api/check-authenticity`,
        formData,
        {
          headers: formData.getHeaders(),
          timeout: 10000, // 10 seconds
        },
      );

      return response.data;
    } catch (error: any) {
      console.error('AI authenticity check error:', error.message);
      
      // Return safe default on error (assume authentic)
      return {
        success: false,
        is_authentic: true,
        confidence: 0,
        authenticity_score: 0,
        fake_probability: 0,
        flags: ['check_failed'],
        method: 'Fallback (AI unavailable)',
      };
    }
  }

  /**
   * Check if AI service is available
   */
  async isAvailable(): Promise<boolean> {
    try {
      const response = await axios.get(`${this.AI_SERVICE_URL}/health`, {
        timeout: 3000,
      });
      return response.data.status === 'healthy';
    } catch (error) {
      return false;
    }
  }
}

export default new AIImageClassificationService();


import apiClient from './apiClient';

export interface AIClassificationResult {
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

export interface AIDuplicateCheckResult {
  isDuplicate: boolean;
  confidence: number;
  textSimilarity: number;
  imageSimilarity: number;
  threshold: number;
  method: string;
}

export interface AIEmbeddingResult {
  success: boolean;
  textEmbedding: number[];
  imageEmbedding: number[];
  dimensions: {
    text: number;
    image: number;
  };
}

export interface AIHealthStatus {
  success: boolean;
  status: string;
  aiService?: {
    status: string;
    models_loaded: boolean;
  };
  message: string;
}

export interface AIStats {
  success: boolean;
  stats: {
    service: string;
    totalCategories: number;
    modelParameters: {
      classifier: string;
      textDuplicateDetector: string;
      imageDuplicateDetector: string;
    };
    capabilities: {
      zeroShot: boolean;
      multimodal: boolean;
      noTrainingDataNeeded: boolean;
      dynamicCategories: boolean;
    };
  };
}

export interface AIAuthenticityResult {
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

class AIService {
  /**
   * Check if AI service is available and healthy
   */
  async checkHealth(): Promise<AIHealthStatus> {
    try {
      const response = await apiClient.get('/ai/health');
      return response.data;
    } catch (error: any) {
      console.error('AI health check error:', error);
      return {
        success: false,
        status: 'unavailable',
        message: error.response?.data?.message || 'AI service is not available',
      };
    }
  }

  /**
   * Classify an image using AI
   * @param imageUri - URI of the image to classify
   */
  async classifyImage(
    imageUri: string,
  ): Promise<AIClassificationResult | null> {
    try {
      const formData = new FormData();

      // Create file object from URI
      const filename = imageUri.split('/').pop() || 'image.jpg';
      const fileType = filename.split('.').pop()?.toLowerCase() || 'jpg';
      const mimeType = `image/${fileType}`;

      formData.append('image', {
        uri: imageUri,
        type: mimeType,
        name: filename,
      } as any);

      const response = await apiClient.post('/ai/classify-image', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        timeout: 30000, // 30 seconds
      });

      return response.data.classification;
    } catch (error: any) {
      console.error('AI classification error:', error);

      // Return null if classification fails (graceful degradation)
      return null;
    }
  }

  /**
   * Check if two reports are duplicates using AI (multipart; works from device URIs)
   */
  async checkDuplicate(
    report1: {
      title: string;
      description: string;
      imageUri: string;
    },
    report2: {
      title: string;
      description: string;
      imageUri: string;
    },
  ): Promise<AIDuplicateCheckResult | null> {
    try {
      const formData = new FormData();
      formData.append('title1', report1.title);
      formData.append('description1', report1.description);
      formData.append('title2', report2.title);
      formData.append('description2', report2.description);

      const appendPart = (field: string, uri: string) => {
        const filename = uri.split('/').pop()?.split('?')[0] || 'image.jpg';
        const ext = filename.split('.').pop()?.toLowerCase() || 'jpg';
        const mimeType =
          ext === 'png'
            ? 'image/png'
            : ext === 'webp'
              ? 'image/webp'
              : 'image/jpeg';
        formData.append(field, {
          uri,
          type: mimeType,
          name: filename,
        } as any);
      };

      appendPart('image1', report1.imageUri);
      appendPart('image2', report2.imageUri);

      const response = await apiClient.post(
        '/ai/check-duplicate-upload',
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
          timeout: 60000,
        },
      );

      return response.data.duplicateCheck;
    } catch (error: any) {
      console.error('AI duplicate check error:', error);
      return null;
    }
  }

  /**
   * Generate AI embeddings for a report
   */
  async generateEmbeddings(
    title: string,
    description: string,
    imageUri: string,
  ): Promise<AIEmbeddingResult | null> {
    try {
      const formData = new FormData();

      formData.append('title', title);
      formData.append('description', description);

      const filename = imageUri.split('/').pop() || 'image.jpg';
      const fileType = filename.split('.').pop()?.toLowerCase() || 'jpg';
      const mimeType = `image/${fileType}`;

      formData.append('image', {
        uri: imageUri,
        type: mimeType,
        name: filename,
      } as any);

      const response = await apiClient.post(
        '/ai/generate-embeddings',
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
          timeout: 30000,
        },
      );

      return response.data.embeddings;
    } catch (error: any) {
      console.error('AI embedding generation error:', error);
      return null;
    }
  }

  /**
   * Get all supported AI categories
   */
  async getCategories(): Promise<string[]> {
    try {
      const response = await apiClient.get('/ai/categories');
      return response.data.categories || [];
    } catch (error: any) {
      console.error('Get AI categories error:', error);
      return [];
    }
  }

  /**
   * Get AI service statistics
   */
  async getStats(): Promise<AIStats | null> {
    try {
      const response = await apiClient.get('/ai/stats');
      return response.data;
    } catch (error: any) {
      console.error('Get AI stats error:', error);
      return null;
    }
  }

  /**
   * Quick check if AI is available (with caching)
   */
  private lastHealthCheck: { time: number; available: boolean } | null = null;
  private CACHE_DURATION = 30000; // 30 seconds

  async isAvailable(): Promise<boolean> {
    // Return cached result if recent
    if (
      this.lastHealthCheck &&
      Date.now() - this.lastHealthCheck.time < this.CACHE_DURATION
    ) {
      return this.lastHealthCheck.available;
    }

    // Check health
    const health = await this.checkHealth();
    const available = health.success && health.status === 'healthy';

    // Cache result
    this.lastHealthCheck = {
      time: Date.now(),
      available,
    };

    return available;
  }

  /**
   * Check if image is real or AI-generated
   * @param imageUri - URI of the image to check
   */
  async checkAuthenticity(
    imageUri: string,
  ): Promise<AIAuthenticityResult | null> {
    try {
      const formData = new FormData();

      const filename = imageUri.split('/').pop() || 'image.jpg';
      const fileType = filename.split('.').pop()?.toLowerCase() || 'jpg';
      const mimeType = `image/${fileType}`;

      formData.append('image', {
        uri: imageUri,
        type: mimeType,
        name: filename,
      } as any);

      const response = await apiClient.post(
        '/ai/check-authenticity',
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
          timeout: 15000, // 15 seconds
        },
      );

      return response.data;
    } catch (error: any) {
      console.error('AI authenticity check error:', error);
      // Return null on error (graceful degradation)
      return null;
    }
  }

  /**
   * Enhance description using LLaVA vision analysis
   * Pure AI - NO templates or hardcoded text!
   *
   * @param imageUri - URI of the image
   * @param description - Original description
   * @param category - Issue category
   */
  async enhanceWithVision(
    imageUri: string,
    description: string,
    category: string = 'general',
  ): Promise<any> {
    try {
      const formData = new FormData();

      const filename = imageUri.split('/').pop() || 'image.jpg';
      const fileType = filename.split('.').pop()?.toLowerCase() || 'jpg';
      const mimeType = `image/${fileType}`;

      formData.append('image', {
        uri: imageUri,
        type: mimeType,
        name: filename,
      } as any);

      formData.append('description', description);
      formData.append('category', category);

      const response = await apiClient.post(
        '/ai/enhance-with-vision',
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
          timeout: 25000, // 25 seconds for LLaVA processing
        },
      );

      return response.data.enhancement;
    } catch (error: any) {
      console.error('Vision-based enhancement error:', error);
      return null;
    }
  }
}

export default new AIService();

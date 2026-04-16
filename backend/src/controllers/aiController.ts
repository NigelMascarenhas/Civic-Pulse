import { Request, Response } from "express";
import aiService from "../services/aiImageClassification";
import axios from "axios";

// @desc    AI Service Health Check
// @route   GET /api/ai/health
// @access  Public
export const healthCheck = async (req: Request, res: Response) => {
  try {
    const isAvailable = await aiService.isAvailable();

    if (isAvailable) {
      // Get detailed health info from ML service
      const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:8000';
      const response = await axios.get(`${AI_SERVICE_URL}/health`);

      res.json({
        success: true,
        status: "healthy",
        aiService: response.data,
        message: "AI service is running and ready",
      });
    } else {
      res.status(503).json({
        success: false,
        status: "unavailable",
        message: "AI service is not available. Please ensure ML service is running.",
        instructions: "Run: cd ml-service && python main.py",
      });
    }
  } catch (error: any) {
    console.error("AI health check error:", error.message);
    res.status(503).json({
      success: false,
      status: "error",
      message: "Unable to connect to AI service",
      error: error.message,
    });
  }
};

// @desc    Classify image using AI
// @route   POST /api/ai/classify-image
// @access  Private
export const classifyImage = async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Image file is required",
      });
    }

    console.log("🤖 Classifying image with AI...");

    const result = await aiService.classifyImage(req.file.path);

    res.json({
      success: true,
      classification: result,
      message: "Image classified successfully",
    });
  } catch (error: any) {
    console.error("AI classification error:", error);
    res.status(500).json({
      success: false,
      message: "Image classification failed",
      error: error.message,
    });
  }
};

// @desc    Check for duplicate reports using AI
// @route   POST /api/ai/check-duplicate
// @access  Private
export const checkDuplicate = async (req: Request, res: Response) => {
  try {
    const { report1, report2 } = req.body;

    if (!report1 || !report2) {
      return res.status(400).json({
        success: false,
        message: "Two reports are required for comparison",
      });
    }

    console.log("🤖 Checking for duplicates with AI...");

    const result = await aiService.checkDuplicate(report1, report2);

    res.json({
      success: true,
      duplicateCheck: result,
      message: result.isDuplicate
        ? `Possible duplicate detected (${(result.confidence * 100).toFixed(1)}% confidence)`
        : "No duplicate detected",
    });
  } catch (error: any) {
    console.error("AI duplicate check error:", error);
    res.status(500).json({
      success: false,
      message: "Duplicate detection failed",
      error: error.message,
    });
  }
};

// @desc    Compare two reports via uploaded images (mobile / multipart)
// @route   POST /api/ai/check-duplicate-upload
// @access  Private
export const checkDuplicateUpload = async (req: Request, res: Response) => {
  try {
    const files = req.files as
      | { [fieldname: string]: Express.Multer.File[] }
      | undefined;
    const f1 = files?.image1?.[0];
    const f2 = files?.image2?.[0];

    if (!f1 || !f2) {
      return res.status(400).json({
        success: false,
        message: "image1 and image2 files are required",
      });
    }

    const title1 = String(req.body.title1 || "");
    const description1 = String(req.body.description1 || "");
    const title2 = String(req.body.title2 || "");
    const description2 = String(req.body.description2 || "");

    const result = await aiService.checkDuplicate(
      {
        title: title1,
        description: description1,
        imagePath: f1.path,
      },
      {
        title: title2,
        description: description2,
        imagePath: f2.path,
      }
    );

    res.json({
      success: true,
      duplicateCheck: result,
      message: result.isDuplicate
        ? `Possible duplicate detected (${(result.confidence * 100).toFixed(1)}% confidence)`
        : "No duplicate detected",
    });
  } catch (error: any) {
    console.error("AI duplicate upload check error:", error);
    res.status(500).json({
      success: false,
      message: "Duplicate detection failed",
      error: error.message,
    });
  }
};

// @desc    Generate AI embeddings for a report
// @route   POST /api/ai/generate-embeddings
// @access  Private
export const generateEmbeddings = async (req: Request, res: Response) => {
  try {
    const { title, description } = req.body;

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Image file is required",
      });
    }

    if (!title || !description) {
      return res.status(400).json({
        success: false,
        message: "Title and description are required",
      });
    }

    console.log("🤖 Generating AI embeddings...");

    const result = await aiService.generateEmbeddings(
      title,
      description,
      req.file.path
    );

    res.json({
      success: true,
      embeddings: result,
      message: "Embeddings generated successfully",
    });
  } catch (error: any) {
    console.error("AI embedding generation error:", error);
    res.status(500).json({
      success: false,
      message: "Embedding generation failed",
      error: error.message,
    });
  }
};

// @desc    Get all supported AI categories
// @route   GET /api/ai/categories
// @access  Public
export const getCategories = async (req: Request, res: Response) => {
  try {
    const categories = await aiService.getCategories();

    res.json({
      success: true,
      categories,
      count: categories.length,
      message: "Categories retrieved successfully",
    });
  } catch (error: any) {
    console.error("Get categories error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to retrieve categories",
      error: error.message,
    });
  }
};

// @desc    Get AI service statistics
// @route   GET /api/ai/stats
// @access  Public
export const getAIStats = async (req: Request, res: Response) => {
  try {
    const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:8000';

    // Get stats from ML service
    const response = await axios.get(`${AI_SERVICE_URL}/api/stats`, {
      timeout: 5000,
    });

    res.json({
      success: true,
      stats: response.data,
      message: "AI statistics retrieved successfully",
    });
  } catch (error: any) {
    console.error("Get AI stats error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to retrieve AI statistics",
      error: error.message,
    });
  }
};

// @desc    Enhance text with LLaVA vision analysis
// @route   POST /api/ai/enhance-with-vision
// @access  Private
export const enhanceWithVision = async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Image file is required for vision enhancement',
      });
    }

    const { description, category } = req.body;

    if (!description) {
      return res.status(400).json({
        success: false,
        message: 'Description text is required',
      });
    }

    console.log('👁️ Enhancing text with LLaVA vision AI...');

    const FormData = require('form-data');
    const fs = require('fs');
    const formData = new FormData();

    formData.append('description', description);
    formData.append('category', category || 'general');
    formData.append('image', fs.createReadStream(req.file.path));

    const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:8000';

    const response = await axios.post(
      `${AI_SERVICE_URL}/api/enhance-with-vision`,
      formData,
      {
        headers: formData.getHeaders(),
        timeout: 20000, // 20 seconds for vision processing
      }
    );

    res.json({
      success: true,
      enhancement: response.data,
      message: 'Description enhanced with pure AI vision analysis',
    });
  } catch (error: any) {
    console.error('Vision enhancement error:', error);
    res.status(500).json({
      success: false,
      message: 'Vision-based enhancement failed',
      error: error.message,
    });
  }
};

// @desc    Check if image is real or AI-generated
// @route   POST /api/ai/check-authenticity
// @access  Private
export const checkAuthenticity = async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Image file is required for authenticity check',
      });
    }

    console.log('🔍 Checking image authenticity with AI...');

    const result = await aiService.checkAuthenticity(req.file.path);

    if (result.success) {
      res.json(result);
    } else {
      res.status(500).json(result);
    }
  } catch (error: any) {
    console.error('Authenticity check error:', error);
    res.status(500).json({
      success: false,
      message: 'Authenticity check failed',
      error: error.message,
    });
  }
};

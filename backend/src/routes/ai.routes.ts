import { Router } from "express";
import {
  healthCheck,
  classifyImage,
  checkDuplicate,
  checkDuplicateUpload,
  generateEmbeddings,
  getCategories,
  getAIStats,
  enhanceWithVision,
  checkAuthenticity,
} from "../controllers/aiController";
import { protect } from "../middleware/auth.middleware";
import { uploadSingle, uploadDuplicatePair } from "../middleware/upload.middleware";

const router = Router();

// Public routes
router.get("/health", healthCheck);
router.get("/categories", getCategories);
router.get("/stats", getAIStats);

// Protected routes
router.post("/classify-image", protect, uploadSingle, classifyImage);
router.post("/check-duplicate", protect, checkDuplicate);
router.post(
  "/check-duplicate-upload",
  protect,
  uploadDuplicatePair,
  checkDuplicateUpload
);
router.post("/generate-embeddings", protect, uploadSingle, generateEmbeddings);
router.post("/enhance-with-vision", protect, uploadSingle, enhanceWithVision);
router.post("/check-authenticity", protect, uploadSingle, checkAuthenticity);

export default router;



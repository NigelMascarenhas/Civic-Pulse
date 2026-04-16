import { Router } from "express";
import {
  getAllReports,
  createReport,
  getReportById,
  updateReport,
  deleteReport,
  upvoteReport,
  getUserReports,
  updateReportStatus,
  previewClassification,
  getNearbyReports,
  getReportsInBounds,
} from "../controllers/reportController";
import { protect, authority } from "../middleware/auth.middleware";
import { uploadSingle } from "../middleware/upload.middleware";
import { validateReport } from "../middleware/validation.middleware";

const router = Router();

// Public routes
router.get("/", getAllReports);
router.get("/nearby", getNearbyReports); // Get reports near location
router.get("/in-bounds", getReportsInBounds); // Get reports in map bounds
router.get("/user/:userId", getUserReports);
router.get("/:id", getReportById);

// Protected routes
router.post("/", protect, uploadSingle, validateReport, createReport);
router.post("/preview-classification", protect, uploadSingle, previewClassification);
router.put("/:id", protect, updateReport);
router.delete("/:id", protect, deleteReport);
router.post("/:id/upvote", protect, upvoteReport);

// Authority routes
router.put("/:id/status", protect, authority, updateReportStatus);

export default router;

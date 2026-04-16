import { Router } from "express";
import {
  getBalance,
  getLeaderboard,
  getPointsHistory,
  getAllBadges,
} from "../controllers/rewardController";
import { protect } from "../middleware/auth.middleware";

const router = Router();

// Public routes
router.get("/leaderboard", getLeaderboard);
router.get("/badges", getAllBadges);

// Protected routes
router.get("/balance", protect, getBalance);
router.get("/history", protect, getPointsHistory);

export default router;

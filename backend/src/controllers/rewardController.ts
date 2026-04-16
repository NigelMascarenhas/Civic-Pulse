import { Request, Response } from "express";
import User from "../models/User";
import PointsTransaction from "../models/PointsTransaction";
import Badge from "../models/Badge";

// @desc    Get user points balance and badges
// @route   GET /api/rewards/balance
// @access  Private
export const getBalance = async (req: Request, res: Response) => {
  try {
    const userId = req.user?._id;

    const user = await User.findById(userId).populate("badges");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // Get user's rank
    const higherRankedUsers = await User.countDocuments({
      points: { $gt: user.points },
    });
    const rank = higherRankedUsers + 1;

    // Get points history
    const pointsHistory = await PointsTransaction.find({ user: userId })
      .sort({ createdAt: -1 })
      .limit(10)
      .populate("relatedReport", "title")
      .populate("relatedPost", "title");

    res.json({
      success: true,
      points: user.points,
      rank,
      badges: user.badges,
      pointsHistory: pointsHistory.map((transaction) => ({
        id: transaction._id,
        action: transaction.description,
        points: transaction.points,
        date: transaction.createdAt.toISOString().split("T")[0],
      })),
    });
  } catch (error: any) {
    console.error("Get balance error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Server error",
    });
  }
};

// @desc    Get leaderboard
// @route   GET /api/rewards/leaderboard
// @access  Public
export const getLeaderboard = async (req: Request, res: Response) => {
  try {
    const period = (req.query.period as string) || "alltime";
    const limit = parseInt(req.query.limit as string) || 10;
    const currentUserId = req.user?._id;

    let dateFilter = {};

    if (period === "monthly") {
      const startOfMonth = new Date();
      startOfMonth.setDate(1);
      startOfMonth.setHours(0, 0, 0, 0);
      dateFilter = { createdAt: { $gte: startOfMonth } };
    }

    // Get top users
    const topUsers = await User.find()
      .select("fullName avatar points")
      .sort({ points: -1 })
      .limit(limit);

    const leaderboard = topUsers.map((user, index) => ({
      id: user._id,
      name: user.fullName,
      points: user.points,
      rank: index + 1,
      isCurrentUser: user._id.toString() === currentUserId?.toString(),
    }));

    res.json({
      success: true,
      leaderboard,
    });
  } catch (error: any) {
    console.error("Get leaderboard error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Server error",
    });
  }
};

// @desc    Get points history
// @route   GET /api/rewards/history
// @access  Private
export const getPointsHistory = async (req: Request, res: Response) => {
  try {
    const userId = req.user?._id;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const skip = (page - 1) * limit;

    const history = await PointsTransaction.find({ user: userId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("relatedReport", "title")
      .populate("relatedPost", "title");

    const totalCount = await PointsTransaction.countDocuments({ user: userId });

    res.json({
      success: true,
      history: history.map((transaction) => ({
        id: transaction._id,
        action: transaction.description,
        points: transaction.points,
        date: transaction.createdAt.toISOString().split("T")[0],
        relatedItem: transaction.relatedReport || transaction.relatedPost,
      })),
      totalCount,
      currentPage: page,
      hasMore: page * limit < totalCount,
    });
  } catch (error: any) {
    console.error("Get history error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Server error",
    });
  }
};

// @desc    Get all badges
// @route   GET /api/rewards/badges
// @access  Public
export const getAllBadges = async (req: Request, res: Response) => {
  try {
    const badges = await Badge.find().sort({ "criteria.threshold": 1 });

    res.json({
      success: true,
      badges,
    });
  } catch (error: any) {
    console.error("Get badges error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Server error",
    });
  }
};

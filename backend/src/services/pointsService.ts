import User from "../models/User";
import PointsTransaction from "../models/PointsTransaction";
import Badge from "../models/Badge";
import { POINTS, BADGE_CRITERIA } from "../config/constants";
import { ClientSession } from "mongoose";

export const awardPoints = async (
  userId: string,
  action: string,
  points: number,
  description: string,
  relatedReport?: string,
  relatedPost?: string,
  session?: ClientSession
) => {
  try {
    // Create points transaction
    await PointsTransaction.create(
      [
        {
          user: userId,
          action,
          points,
          relatedReport,
          relatedPost,
          description,
        },
      ],
      session ? { session } : undefined
    );

    // Update user points
    const user = await User.findById(userId).session(session || null);
    if (user) {
      user.points += points;
      await user.save(session ? { session } : undefined);

      // Check for badge eligibility
      await checkBadgeEligibility(user, session);
    }

    return true;
  } catch (error) {
    console.error("Error awarding points:", error);
    return false;
  }
};

export const awardReportPoints = async (
  userId: string,
  severity: string,
  reportId: string,
  session?: ClientSession
) => {
  // Award base points for report submission
  await awardPoints(
    userId,
    "report_submitted",
    POINTS.REPORT_SUBMITTED,
    "Report submitted",
    reportId,
    undefined,
    session
  );

  // Award severity bonus
  let severityPoints = 0;
  switch (severity) {
    case "Low":
      severityPoints = POINTS.SEVERITY_LOW;
      break;
    case "Medium":
      severityPoints = POINTS.SEVERITY_MEDIUM;
      break;
    case "High":
      severityPoints = POINTS.SEVERITY_HIGH;
      break;
    case "Critical":
      severityPoints = POINTS.SEVERITY_CRITICAL;
      break;
  }

  if (severityPoints > 0) {
    await awardPoints(
      userId,
      "severity_bonus",
      severityPoints,
      `${severity} severity bonus`,
      reportId,
      undefined,
      session
    );
  }
};

export const checkBadgeEligibility = async (
  user: any,
  session?: ClientSession
) => {
  try {
    const badges = await Badge.find().session(session || null);

    for (const badge of badges) {
      // Check if user already has this badge
      if (user.badges.includes(badge._id)) {
        continue;
      }

      let eligible = false;

      switch (badge.criteria.type) {
        case "points":
          eligible = user.points >= badge.criteria.threshold;
          break;
        case "reports":
          eligible = user.stats.reportsSubmitted >= badge.criteria.threshold;
          break;
        case "votes":
          eligible = user.stats.votesCast >= badge.criteria.threshold;
          break;
        case "resolved":
          eligible = user.stats.reportsResolved >= badge.criteria.threshold;
          break;
      }

      if (eligible) {
        user.badges.push(badge._id);
        await user.save(session ? { session } : undefined);
        console.log(`🏆 Badge awarded: ${badge.name} to user ${user.fullName}`);

        // 📱 Send push notification for badge earned
        const { notifyBadgeEarned } = await import('./notificationService');
        notifyBadgeEarned(
          user._id.toString(),
          badge.name,
          badge.description
        ).catch(err => console.error('Notify badge error:', err));
      }
    }
  } catch (error) {
    console.error("Error checking badge eligibility:", error);
  }
};

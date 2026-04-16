import mongoose from "mongoose";
import dotenv from "dotenv";
import Badge from "../models/Badge";
import { BADGE_CRITERIA } from "../config/constants";

dotenv.config();

const badges = [
  {
    name: "Civic Hero",
    description: "Earned 100+ points for civic contributions",
    icon: "🏆",
    criteria: {
      type: "points" as const,
      threshold: BADGE_CRITERIA.CIVIC_HERO.points,
    },
  },
  {
    name: "Top Reporter",
    description: "Submitted 10+ issue reports",
    icon: "📝",
    criteria: {
      type: "reports" as const,
      threshold: BADGE_CRITERIA.TOP_REPORTER.reports,
    },
  },
  {
    name: "Community Helper",
    description: "Cast 50+ votes on community issues",
    icon: "🤝",
    criteria: {
      type: "votes" as const,
      threshold: BADGE_CRITERIA.COMMUNITY_HELPER.votes,
    },
  },
  {
    name: "Problem Solver",
    description: "Had 5+ reports resolved",
    icon: "🔧",
    criteria: {
      type: "resolved" as const,
      threshold: BADGE_CRITERIA.PROBLEM_SOLVER.resolved,
    },
  },
];

const seedBadges = async () => {
  try {
    await mongoose.connect(
      process.env.MONGODB_URI || "mongodb://localhost:27017/civicpulse"
    );
    console.log("✅ MongoDB Connected");

    // Clear existing badges
    await Badge.deleteMany({});
    console.log("🗑️  Cleared existing badges");

    // Insert new badges
    await Badge.insertMany(badges);
    console.log("✅ Seeded 4 badges successfully");

    process.exit(0);
  } catch (error) {
    console.error("❌ Error seeding badges:", error);
    process.exit(1);
  }
};

seedBadges();

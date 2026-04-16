export const POINTS = {
  SIGNUP_BONUS: 10,
  REPORT_SUBMITTED: 1,
  AI_VERIFIED_GENUINE: 5,
  SEVERITY_LOW: 2,
  SEVERITY_MEDIUM: 5,
  SEVERITY_HIGH: 10,
  SEVERITY_CRITICAL: 20,
  REPORT_RESOLVED: 10,
  UPVOTE_ISSUE: 1,
  CONFIRM_ISSUE: 1,
  CONFIRM_RESOLUTION: 3,
  POST_CREATED: 2,
};

export const BADGE_CRITERIA = {
  CIVIC_HERO: { points: 100 },
  TOP_REPORTER: { reports: 10 },
  COMMUNITY_HELPER: { votes: 50 },
  PROBLEM_SOLVER: { resolved: 5 },
};

export const REPORT_STATUS = {
  PENDING: "Pending",
  VERIFIED: "Verified",
  IN_PROGRESS: "In Progress",
  RESOLVED: "Resolved",
  REJECTED: "Rejected",
};

export const SEVERITY_LEVELS = {
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
  CRITICAL: "Critical",
};

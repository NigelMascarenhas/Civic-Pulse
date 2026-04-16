import mongoose, { Schema, Document } from "mongoose";

export interface IPointsTransaction extends Document {
  user: mongoose.Types.ObjectId;
  action: string;
  points: number;
  relatedReport?: mongoose.Types.ObjectId;
  relatedPost?: mongoose.Types.ObjectId;
  description: string;
  createdAt: Date;
}

const PointsTransactionSchema = new Schema<IPointsTransaction>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    action: {
      type: String,
      required: [true, "Action is required"],
      enum: [
        "signup_bonus",
        "report_submitted",
        "ai_verified",
        "severity_bonus",
        "report_resolved",
        "upvote",
        "confirm_issue",
        "confirm_resolution",
        "post_created",
        "comment_posted",
      ],
    },
    points: {
      type: Number,
      required: [true, "Points value is required"],
    },
    relatedReport: {
      type: Schema.Types.ObjectId,
      ref: "Report",
    },
    relatedPost: {
      type: Schema.Types.ObjectId,
      ref: "Post",
    },
    description: {
      type: String,
      required: [true, "Description is required"],
    },
  },
  { timestamps: true }
);

// Index for user points history queries
PointsTransactionSchema.index({ user: 1, createdAt: -1 });

export default mongoose.model<IPointsTransaction>(
  "PointsTransaction",
  PointsTransactionSchema
);

import mongoose, { Schema, Document } from "mongoose";

export interface IBadge extends Document {
  name: string;
  description: string;
  icon: string;
  criteria: {
    type: "reports" | "points" | "votes" | "streak" | "resolved";
    threshold: number;
  };
  createdAt: Date;
}

const BadgeSchema = new Schema<IBadge>(
  {
    name: {
      type: String,
      required: [true, "Badge name is required"],
      unique: true,
      trim: true,
    },
    description: {
      type: String,
      required: [true, "Badge description is required"],
    },
    icon: {
      type: String,
      required: [true, "Badge icon is required"],
    },
    criteria: {
      type: {
        type: String,
        enum: ["reports", "points", "votes", "streak", "resolved"],
        required: true,
      },
      threshold: {
        type: Number,
        required: true,
        min: 1,
      },
    },
  },
  { timestamps: true }
);

export default mongoose.model<IBadge>("Badge", BadgeSchema);

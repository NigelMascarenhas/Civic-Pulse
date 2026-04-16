import mongoose, { Schema, Document } from "mongoose";

export interface IReport extends Document {
  title: string;
  description: string;
  imageUrl: string;
  imagePublicId?: string;
  location: {
    address: string;
    coordinates: {
      type: string;
      coordinates: [number, number]; // [longitude, latitude]
    };
  };
  severity: "Low" | "Medium" | "High" | "Critical";
  status: "Pending" | "Verified" | "In Progress" | "Resolved" | "Rejected";
  category: string;
  reportedBy: mongoose.Types.ObjectId;
  upvotes: mongoose.Types.ObjectId[];
  downvotes: mongoose.Types.ObjectId[];
  aiVerificationStatus: "pending" | "genuine" | "fake" | "unclear";
  aiMetadata?: {
    classification: {
      category: string;
      subcategory: string;
      categoryConfidence: number;
      severity: string;
      severityConfidence: number;
    };
    model: string;
    method: string;
    classifiedAt: Date;
  };
  statusHistory: Array<{
    status: string;
    comment?: string;
    updatedBy: mongoose.Types.ObjectId;
    updatedAt: Date;
  }>;
  viewCount: number;
  assignedTo?: mongoose.Types.ObjectId;
  estimatedCompletionDate?: Date;
  actualCompletionDate?: Date;
  /** Set by seed:demo-reports for idempotent cleanup */
  isDemoSeed?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ReportSchema = new Schema<IReport>(
  {
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
      maxlength: [200, "Title cannot exceed 200 characters"],
    },
    description: {
      type: String,
      required: [true, "Description is required"],
      maxlength: [2000, "Description cannot exceed 2000 characters"],
    },
    imageUrl: {
      type: String,
      required: [true, "Image is required"],
    },
    imagePublicId: { type: String },
    location: {
      address: {
        type: String,
        required: [true, "Location address is required"],
      },
      coordinates: {
        type: {
          type: String,
          enum: ["Point"],
          default: "Point",
        },
        coordinates: {
          type: [Number],
          required: true,
          validate: {
            validator: function (v: number[]) {
              return v.length === 2;
            },
            message:
              "Coordinates must have exactly 2 values [longitude, latitude]",
          },
        },
      },
    },
    severity: {
      type: String,
      enum: ["Low", "Medium", "High", "Critical"],
      required: [true, "Severity is required"],
    },
    status: {
      type: String,
      enum: ["Pending", "Verified", "In Progress", "Resolved", "Rejected"],
      default: "Pending",
      index: true,
    },
    category: {
      type: String,
      default: "Infrastructure",
    },
    reportedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    upvotes: [{ type: Schema.Types.ObjectId, ref: "User" }],
    downvotes: [{ type: Schema.Types.ObjectId, ref: "User" }],
    aiVerificationStatus: {
      type: String,
      enum: ["pending", "genuine", "fake", "unclear"],
      default: "pending",
    },
    aiMetadata: {
      classification: {
        category: String,
        subcategory: String,
        categoryConfidence: Number,
        severity: String,
        severityConfidence: Number,
      },
      model: String,
      method: String,
      classifiedAt: Date,
    },
    statusHistory: [
      {
        status: { type: String, required: true },
        comment: String,
        updatedBy: { type: Schema.Types.ObjectId, ref: "User" },
        updatedAt: { type: Date, default: Date.now },
      },
    ],
    viewCount: { type: Number, default: 0 },
    assignedTo: { type: Schema.Types.ObjectId, ref: "User" },
    estimatedCompletionDate: Date,
    actualCompletionDate: Date,
    isDemoSeed: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

// Indexes for better query performance
ReportSchema.index({ createdAt: -1 });
ReportSchema.index({ "location.coordinates": "2dsphere" });
ReportSchema.index({ reportedBy: 1, status: 1 });

export default mongoose.model<IReport>("Report", ReportSchema);

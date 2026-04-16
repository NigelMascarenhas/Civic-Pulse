import mongoose, { Schema, Document } from "mongoose";
import bcrypt from "bcryptjs";
import { generateToken } from "../config/jwt";

export interface IUser extends Document {
  fullName: string;
  email: string;
  password: string;
  avatar?: string;
  phone?: string;
  role: "user" | "admin" | "authority";
  isVerified: boolean;
  points: number;
  badges: mongoose.Types.ObjectId[];
  fcmToken?: string; // Firebase Cloud Messaging token for push notifications
  resetPasswordToken?: string;
  resetPasswordExpires?: Date;
  stats: {
    reportsSubmitted: number;
    votesCast: number;
    commentsPosted: number;
    reportsResolved: number;
  };
  preferences: {
    darkMode: boolean;
    language: string;
    notifications: boolean;
  };
  comparePassword(candidatePassword: string): Promise<boolean>;
  generateAuthToken(): string;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    fullName: {
      type: String,
      required: [true, "Full name is required"],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: 6,
      select: false,
    },
    avatar: { type: String },
    phone: { type: String },
    fcmToken: { type: String }, // Store FCM token for push notifications
    resetPasswordToken: { type: String, select: false },
    resetPasswordExpires: { type: Date, select: false },
    role: {
      type: String,
      enum: ["user", "admin", "authority"],
      default: "user",
    },
    isVerified: { type: Boolean, default: false },
    points: { type: Number, default: 0 },
    badges: [{ type: Schema.Types.ObjectId, ref: "Badge" }],
    stats: {
      reportsSubmitted: { type: Number, default: 0 },
      votesCast: { type: Number, default: 0 },
      commentsPosted: { type: Number, default: 0 },
      reportsResolved: { type: Number, default: 0 },
    },
    preferences: {
      darkMode: { type: Boolean, default: false },
      language: { type: String, default: "en" },
      notifications: { type: Boolean, default: true },
    },
  },
  { timestamps: true }
);

// Pre-save hook to hash password
UserSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();

  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error: any) {
    next(error);
  }
});

// Method to compare passwords
UserSchema.methods.comparePassword = async function (
  candidatePassword: string
): Promise<boolean> {
  try {
    return await bcrypt.compare(candidatePassword, this.password);
  } catch (error) {
    return false;
  }
};

// Method to generate JWT token
UserSchema.methods.generateAuthToken = function (): string {
  return generateToken(this._id.toString(), this.email);
};

export default mongoose.model<IUser>("User", UserSchema);

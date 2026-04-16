import mongoose, { Schema, Document } from "mongoose";

export interface IComment extends Document {
  content: string;
  author: mongoose.Types.ObjectId;
  report?: mongoose.Types.ObjectId;
  post?: mongoose.Types.ObjectId;
  parentComment?: mongoose.Types.ObjectId;
  likes: mongoose.Types.ObjectId[];
  isAuthorityResponse: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const CommentSchema = new Schema<IComment>(
  {
    content: {
      type: String,
      required: [true, "Comment content is required"],
      trim: true,
      maxlength: [500, "Comment cannot exceed 500 characters"],
    },
    author: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    report: {
      type: Schema.Types.ObjectId,
      ref: "Report",
      index: true,
    },
    post: {
      type: Schema.Types.ObjectId,
      ref: "Post",
      index: true,
    },
    parentComment: {
      type: Schema.Types.ObjectId,
      ref: "Comment",
    },
    likes: [{ type: Schema.Types.ObjectId, ref: "User" }],
    isAuthorityResponse: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

// Ensure comment is associated with either a report or a post
CommentSchema.pre("save", function (next) {
  if (!this.report && !this.post) {
    next(
      new Error("Comment must be associated with either a report or a post")
    );
  } else {
    next();
  }
});

export default mongoose.model<IComment>("Comment", CommentSchema);

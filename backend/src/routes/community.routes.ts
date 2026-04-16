import { Router } from "express";
import {
  getAllPosts,
  createPost,
  getPostById,
  updatePost,
  deletePost,
  upvotePost,
  getPostComments,
  addPostComment,
} from "../controllers/communityController";
import { protect } from "../middleware/auth.middleware";
import {
  validatePost,
  validateComment,
} from "../middleware/validation.middleware";

const router = Router();

// Public routes
router.get("/posts", getAllPosts);
router.get("/posts/:id", getPostById);
router.get("/posts/:id/comments", getPostComments);

// Protected routes
router.post("/posts", protect, validatePost, createPost);
router.put("/posts/:id", protect, updatePost);
router.delete("/posts/:id", protect, deletePost);
router.post("/posts/:id/upvote", protect, upvotePost);
router.post("/posts/:id/comments", protect, validateComment, addPostComment);

export default router;

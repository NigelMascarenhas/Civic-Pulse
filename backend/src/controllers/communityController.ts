import { Request, Response } from "express";
import Post from "../models/Post";
import Comment from "../models/Comment";
import User from "../models/User";
import { awardPoints } from "../services/pointsService";
import { POINTS } from "../config/constants";

// @desc    Get all posts
// @route   GET /api/community/posts
// @access  Public
export const getAllPosts = async (req: Request, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const skip = (page - 1) * limit;

    const posts = await Post.find()
      .populate("author", "fullName avatar email")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const totalCount = await Post.countDocuments();

    res.json({
      success: true,
      posts,
      totalCount,
      currentPage: page,
      hasMore: page * limit < totalCount,
    });
  } catch (error: any) {
    console.error("Get posts error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Server error",
    });
  }
};

// @desc    Create new post
// @route   POST /api/community/posts
// @access  Private
export const createPost = async (req: Request, res: Response) => {
  try {
    const { title, description, tags } = req.body;
    const userId = req.user?._id;

    const post = await Post.create({
      title,
      description,
      author: userId,
      tags: tags || [],
    });

    // Award points for creating post
    await awardPoints(
      userId!.toString(),
      "post_created",
      POINTS.POST_CREATED,
      "Created a community post",
      undefined,
      post._id.toString()
    );

    const populatedPost = await Post.findById(post._id).populate(
      "author",
      "fullName avatar email"
    );

    res.status(201).json({
      success: true,
      postId: post._id,
      post: populatedPost,
      message: "Post created successfully",
    });
  } catch (error: any) {
    console.error("Create post error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Server error",
    });
  }
};

// @desc    Get single post
// @route   GET /api/community/posts/:id
// @access  Public
export const getPostById = async (req: Request, res: Response) => {
  try {
    const post = await Post.findById(req.params.id)
      .populate("author", "fullName avatar email")
      .populate({
        path: "comments",
        populate: { path: "author", select: "fullName avatar" },
      });

    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Post not found",
      });
    }

    // Increment view count
    post.viewCount += 1;
    await post.save();

    res.json({
      success: true,
      post,
    });
  } catch (error: any) {
    console.error("Get post error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Server error",
    });
  }
};

// @desc    Update post
// @route   PUT /api/community/posts/:id
// @access  Private
export const updatePost = async (req: Request, res: Response) => {
  try {
    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Post not found",
      });
    }

    // Check if user owns the post
    if (post.author.toString() !== req.user?._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to update this post",
      });
    }

    const { title, description, tags } = req.body;

    if (title) post.title = title;
    if (description) post.description = description;
    if (tags) post.tags = tags;

    await post.save();

    res.json({
      success: true,
      post,
    });
  } catch (error: any) {
    console.error("Update post error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Server error",
    });
  }
};

// @desc    Delete post
// @route   DELETE /api/community/posts/:id
// @access  Private
export const deletePost = async (req: Request, res: Response) => {
  try {
    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Post not found",
      });
    }

    // Check if user owns the post or is admin
    if (
      post.author.toString() !== req.user?._id.toString() &&
      req.user?.role !== "admin"
    ) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to delete this post",
      });
    }

    // Delete associated comments
    await Comment.deleteMany({ post: post._id });

    await post.deleteOne();

    res.json({
      success: true,
      message: "Post deleted successfully",
    });
  } catch (error: any) {
    console.error("Delete post error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Server error",
    });
  }
};

// @desc    Upvote post
// @route   POST /api/community/posts/:id/upvote
// @access  Private
export const upvotePost = async (req: Request, res: Response) => {
  try {
    const post = await Post.findById(req.params.id);
    const userId = req.user?._id;

    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Post not found",
      });
    }

    const upvoteIndex = post.upvotes.indexOf(userId!);
    let userVoted = false;

    if (upvoteIndex > -1) {
      // Remove upvote
      post.upvotes.splice(upvoteIndex, 1);
    } else {
      // Add upvote
      post.upvotes.push(userId!);
      userVoted = true;

      // Remove from downvotes if exists
      const downvoteIndex = post.downvotes.indexOf(userId!);
      if (downvoteIndex > -1) {
        post.downvotes.splice(downvoteIndex, 1);
      }

      // Update user stats
      await User.findByIdAndUpdate(userId, {
        $inc: { "stats.votesCast": 1 },
      });
    }

    await post.save();

    res.json({
      success: true,
      upvotes: post.upvotes.length,
      downvotes: post.downvotes.length,
      userVoted,
    });
  } catch (error: any) {
    console.error("Upvote post error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Server error",
    });
  }
};

// @desc    Get post comments
// @route   GET /api/community/posts/:id/comments
// @access  Public
export const getPostComments = async (req: Request, res: Response) => {
  try {
    const comments = await Comment.find({ post: req.params.id })
      .populate("author", "fullName avatar")
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      comments,
    });
  } catch (error: any) {
    console.error("Get comments error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Server error",
    });
  }
};

// @desc    Add comment to post
// @route   POST /api/community/posts/:id/comments
// @access  Private
export const addPostComment = async (req: Request, res: Response) => {
  try {
    const { content } = req.body;
    const post = await Post.findById(req.params.id).populate('author', 'fullName');

    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Post not found",
      });
    }

    const comment = await Comment.create({
      content,
      author: req.user?._id,
      post: post._id,
    });

    // Add comment to post
    post.comments.push(comment._id);
    await post.save();

    // Update user stats
    await User.findByIdAndUpdate(req.user?._id, {
      $inc: { "stats.commentsPosted": 1 },
    });

    const populatedComment = await Comment.findById(comment._id).populate(
      "author",
      "fullName avatar"
    );

    // 📱 Send push notification to post author (if not commenting on own post)
    if (post.author._id.toString() !== req.user?._id.toString()) {
      const commenter = await User.findById(req.user?._id);
      if (commenter) {
        const { notifyNewComment } = await import('../services/notificationService');
        notifyNewComment(
          post.author._id.toString(),
          post._id.toString(),
          post.title,
          commenter.fullName,
          content
        ).catch(err => console.error('Notify comment error:', err));
      }
    }

    res.status(201).json({
      success: true,
      comment: populatedComment,
    });
  } catch (error: any) {
    console.error("Add comment error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Server error",
    });
  }
};

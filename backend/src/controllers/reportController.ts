import { Request, Response } from "express";
import mongoose from "mongoose";
import path from "path";
import fs from "fs";
import os from "os";
import axios from "axios";
import Report from "../models/Report";
import User from "../models/User";
import { awardPoints, awardReportPoints } from "../services/pointsService";
import { POINTS } from "../config/constants";
import aiImageClassification from "../services/aiImageClassification";
import {
  emitReportStatusUpdate,
  emitNewReport,
  emitReportUpvoted,
} from "../services/socketService";
import {
  notifyReportStatusChange,
  notifyReportResolved,
  notifyReportUpvoted,
  notifyNearbyUsers,
} from "../services/notificationService";

const DUP_CHECK_RADIUS_M = 400;
const DUP_CHECK_MAX_NEIGHBORS = 5;

async function resolveExistingReportImagePathForDup(
  imageUrl: string
): Promise<{ filePath: string; cleanup: boolean } | null> {
  if (!imageUrl) return null;
  const clean = imageUrl.split("?")[0];
  if (clean.includes("/uploads/")) {
    const fn = path.basename(clean);
    const disk = path.join(process.cwd(), "uploads", fn);
    if (fs.existsSync(disk)) {
      return { filePath: disk, cleanup: false };
    }
    return null;
  }
  if (clean.startsWith("http://") || clean.startsWith("https://")) {
    try {
      const urlPath = new URL(clean).pathname;
      const ext = path.extname(urlPath) || ".jpg";
      const tmp = path.join(
        os.tmpdir(),
        `cp-dup-${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`
      );
      const res = await axios.get(clean, {
        responseType: "arraybuffer",
        timeout: 20000,
        maxContentLength: 15 * 1024 * 1024,
      });
      fs.writeFileSync(tmp, Buffer.from(res.data));
      return { filePath: tmp, cleanup: true };
    } catch (e) {
      console.warn("Duplicate check: could not fetch existing image:", e);
      return null;
    }
  }
  return null;
}

// @desc    Get all reports
// @route   GET /api/reports
// @access  Public
export const getAllReports = async (req: Request, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const status = req.query.status as string;
    const severity = req.query.severity as string;
    const search = req.query.search as string;

    const skip = (page - 1) * limit;

    // Build query
    const query: any = {};
    if (status && status !== "all") {
      query.status = status;
    }
    if (severity) {
      query.severity = severity;
    }
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
      ];
    }

    const reports = await Report.find(query)
      .populate("reportedBy", "fullName avatar email")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const totalCount = await Report.countDocuments(query);

    res.json({
      success: true,
      reports,
      totalCount,
      currentPage: page,
      totalPages: Math.ceil(totalCount / limit),
      hasMore: page * limit < totalCount,
    });
  } catch (error: any) {
    console.error("Get reports error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Server error",
    });
  }
};

// @desc    Create new report
// @route   POST /api/reports
// @access  Private
export const createReport = async (req: Request, res: Response) => {
  const session = await mongoose.startSession();
  try {
    const { title, description, location, coordinates, severity, category } =
      req.body;
    const userId = req.user?._id;

    // Check if image was uploaded
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Image is required",
      });
    }

    let coords: any = coordinates;
    if (typeof coordinates === "string") {
      coords = JSON.parse(coordinates);
    }

    const latN = coords?.lat ?? coords?.latitude ?? 0;
    const lngN = coords?.lng ?? coords?.longitude ?? 0;
    const allowDuplicateOverride =
      req.body.allowDuplicateOverride === "true" ||
      req.body.allowDuplicateOverride === true;

    const hasMeaningfulCoords =
      Math.abs(latN) > 0.0001 || Math.abs(lngN) > 0.0001;

    if (!allowDuplicateOverride && hasMeaningfulCoords) {
      try {
        const aiOk = await aiImageClassification.isAvailable();
        if (aiOk) {
          const nearby = await Report.find({
            "location.coordinates": {
              $near: {
                $geometry: {
                  type: "Point",
                  coordinates: [lngN, latN],
                },
                $maxDistance: DUP_CHECK_RADIUS_M,
              },
            },
          })
            .sort({ createdAt: -1 })
            .limit(DUP_CHECK_MAX_NEIGHBORS);

          const draftTitle =
            title || String(description || "").substring(0, 100);
          const newImagePath = (req.file as { path: string }).path;

          for (const r of nearby) {
            const resolved = await resolveExistingReportImagePathForDup(
              String(r.imageUrl || "")
            );
            if (!resolved) continue;
            try {
              const dup = await aiImageClassification.checkDuplicate(
                {
                  title: draftTitle,
                  description: description || "",
                  imagePath: newImagePath,
                },
                {
                  title: r.title || "",
                  description: r.description || "",
                  imagePath: resolved.filePath,
                }
              );
              const threshold = dup.threshold ?? 0.75;
              if (dup.isDuplicate && (dup.confidence ?? 0) >= threshold) {
                return res.status(409).json({
                  success: false,
                  code: "POSSIBLE_DUPLICATE",
                  message:
                    "This report looks similar to an existing report nearby.",
                  duplicateReportId: r._id.toString(),
                  confidence: dup.confidence,
                });
              }
            } finally {
              if (resolved.cleanup) {
                try {
                  fs.unlinkSync(resolved.filePath);
                } catch {
                  /* ignore */
                }
              }
            }
          }
        }
      } catch (dupErr) {
        console.warn("Server duplicate check skipped:", dupErr);
      }
    }

    // 🤖 AI IMAGE CLASSIFICATION
    let aiClassification: any = null;
    let authenticityCheck: any = null;
    let finalCategory = category || "Infrastructure";
    let finalSeverity = severity || "Medium";

    try {
      // Check if AI service is available
      const aiAvailable = await aiImageClassification.isAvailable();

      if (aiAvailable) {
        console.log("🤖 Running AI image classification...");
        aiClassification = await aiImageClassification.classifyImage(
          req.file.path
        );

        if (aiClassification.success) {
          // Use AI-detected values if not provided by user
          finalCategory = category || aiClassification.category;
          finalSeverity = severity || aiClassification.severity;

          console.log("✅ AI Classification:", {
            category: aiClassification.category,
            confidence: `${(aiClassification.categoryConfidence * 100).toFixed(1)}%`,
            severity: aiClassification.severity,
          });
        }

        // 🔍 Check image authenticity (AI-generated detection)
        console.log("🔍 Checking image authenticity...");
        authenticityCheck = await aiImageClassification.checkAuthenticity(
          req.file.path
        );

        if (authenticityCheck.success) {
          console.log("✅ Authenticity Check:", {
            is_authentic: authenticityCheck.is_authentic,
            confidence: `${(authenticityCheck.confidence * 100).toFixed(1)}%`,
            fake_probability: `${(authenticityCheck.fake_probability * 100).toFixed(1)}%`,
            flags: authenticityCheck.flags.join(", "),
          });

          // Warn if suspicious but don't reject
          if (!authenticityCheck.is_authentic && authenticityCheck.confidence > 0.7) {
            console.warn("⚠️ Suspicious image detected - flagged for review");
          }
        }
      } else {
        console.log("⚠️  AI service not available, using manual input");
      }
    } catch (aiError) {
      console.error("⚠️  AI classification failed, continuing with manual values:", aiError);
    }

    // Handle both local and cloudinary storage
    let imageUrl: string;
    let imagePublicId: string;

    if (process.env.NODE_ENV === 'production') {
      // Cloudinary storage
      imageUrl = (req.file as any).path;
      imagePublicId = (req.file as any).filename;
    } else {
      // Local storage - create accessible URL
      imageUrl = `/uploads/${(req.file as any).filename}`;
      imagePublicId = (req.file as any).filename;
    }

    // Create report with AI metadata
    const reportData: any = {
      title,
      description,
      imageUrl,
      imagePublicId,
      location: {
        address: location,
        coordinates: {
          type: "Point",
          coordinates: [
            coords.lng || coords.longitude,
            coords.lat || coords.latitude,
          ],
        },
      },
      severity: finalSeverity,
      category: finalCategory,
      reportedBy: userId,
      statusHistory: [
        {
          status: "Pending",
          comment: aiClassification?.success
            ? `Report submitted and AI-classified as ${finalCategory} with ${(aiClassification.categoryConfidence * 100).toFixed(0)}% confidence`
            : "Report submitted",
          updatedBy: userId,
          updatedAt: new Date(),
        },
      ],
    };

    // Add AI metadata if classification was successful
    if (aiClassification?.success) {
      reportData.aiMetadata = {
        classification: {
          category: aiClassification.category,
          subcategory: aiClassification.subcategory,
          categoryConfidence: aiClassification.categoryConfidence,
          severity: aiClassification.severity,
          severityConfidence: aiClassification.severityConfidence,
        },
        model: aiClassification.aiModel,
        method: aiClassification.method,
        classifiedAt: new Date(),
      };

      // Add authenticity check results if available
      if (authenticityCheck?.success) {
        reportData.aiMetadata.authenticity = {
          isAuthentic: authenticityCheck.is_authentic,
          confidence: authenticityCheck.confidence,
          fakeProbability: authenticityCheck.fake_probability,
          flags: authenticityCheck.flags,
          details: authenticityCheck.details,
          method: authenticityCheck.method,
          checkedAt: new Date(),
        };
      }
    }

    session.startTransaction();
    const [report] = await Report.create([reportData], { session });

    // Award points for report submission
    await awardReportPoints(
      userId!.toString(),
      finalSeverity,
      report._id.toString(),
      session
    );

    // Update user stats
    await User.findByIdAndUpdate(
      userId,
      {
        $inc: { "stats.reportsSubmitted": 1 },
      },
      { session }
    );
    await session.commitTransaction();

    // 🔌 Emit new report event via WebSocket
    emitNewReport(report);

    // 📱 Send push notification to nearby users (non-blocking)
    notifyNearbyUsers(
      report._id.toString(),
      title,
      finalCategory,
      location,
      userId!.toString()
    ).catch(err => console.error('Notify nearby users error:', err));

    res.status(201).json({
      success: true,
      reportId: report._id,
      status: report.status,
      message: aiClassification?.success
        ? "Report created with AI classification"
        : "Report created successfully",
      aiClassification: aiClassification?.success
        ? {
          category: aiClassification.category,
          categoryConfidence: aiClassification.categoryConfidence,
          severity: aiClassification.severity,
          severityConfidence: aiClassification.severityConfidence,
        }
        : undefined,
    });
  } catch (error: any) {
    await session.abortTransaction();
    console.error("Create report error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Server error creating report",
    });
  } finally {
    session.endSession();
  }
};

// @desc    Get single report
// @route   GET /api/reports/:id
// @access  Public
export const getReportById = async (req: Request, res: Response) => {
  try {
    const report = await Report.findById(req.params.id)
      .populate("reportedBy", "fullName avatar email")
      .populate("statusHistory.updatedBy", "fullName role");

    if (!report) {
      return res.status(404).json({
        success: false,
        message: "Report not found",
      });
    }

    // Increment view count
    report.viewCount += 1;
    await report.save();

    res.json({
      success: true,
      report,
    });
  } catch (error: any) {
    console.error("Get report error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Server error",
    });
  }
};

// @desc    Update report
// @route   PUT /api/reports/:id
// @access  Private
export const updateReport = async (req: Request, res: Response) => {
  try {
    const report = await Report.findById(req.params.id);

    if (!report) {
      return res.status(404).json({
        success: false,
        message: "Report not found",
      });
    }

    // Check if user owns the report
    if (report.reportedBy.toString() !== req.user?._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to update this report",
      });
    }

    const { title, description, severity } = req.body;

    if (title) report.title = title;
    if (description) report.description = description;
    if (severity) report.severity = severity;

    await report.save();

    res.json({
      success: true,
      report,
    });
  } catch (error: any) {
    console.error("Update report error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Server error",
    });
  }
};

// @desc    Delete report
// @route   DELETE /api/reports/:id
// @access  Private
export const deleteReport = async (req: Request, res: Response) => {
  try {
    const report = await Report.findById(req.params.id);

    if (!report) {
      return res.status(404).json({
        success: false,
        message: "Report not found",
      });
    }

    // Check if user owns the report or is admin
    if (
      report.reportedBy.toString() !== req.user?._id.toString() &&
      req.user?.role !== "admin"
    ) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to delete this report",
      });
    }

    await report.deleteOne();

    res.json({
      success: true,
      message: "Report deleted successfully",
    });
  } catch (error: any) {
    console.error("Delete report error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Server error",
    });
  }
};

// @desc    Upvote report
// @route   POST /api/reports/:id/upvote
// @access  Private
export const upvoteReport = async (req: Request, res: Response) => {
  const session = await mongoose.startSession();
  try {
    session.startTransaction();
    const report = await Report.findById(req.params.id).session(session);
    const userId = req.user?._id;

    if (!report) {
      return res.status(404).json({
        success: false,
        message: "Report not found",
      });
    }

    const upvoteIndex = report.upvotes.indexOf(userId!);
    let userVoted = false;

    if (upvoteIndex > -1) {
      // Remove upvote
      report.upvotes.splice(upvoteIndex, 1);
    } else {
      // Add upvote
      report.upvotes.push(userId!);
      userVoted = true;

      // Remove from downvotes if exists
      const downvoteIndex = report.downvotes.indexOf(userId!);
      if (downvoteIndex > -1) {
        report.downvotes.splice(downvoteIndex, 1);
      }

      // Award points for upvoting
      await awardPoints(
        userId!.toString(),
        "upvote",
        POINTS.UPVOTE_ISSUE,
        "Upvoted an issue",
        report._id.toString(),
        undefined,
        session
      );

      // Update user stats
      await User.findByIdAndUpdate(
        userId,
        {
          $inc: { "stats.votesCast": 1 },
        },
        { session }
      );
    }

    await report.save({ session });
    await session.commitTransaction();

    // 🔌 Emit upvote event via WebSocket
    emitReportUpvoted(report._id.toString(), report.upvotes.length);

    // 📱 Send push notification to report owner (only when upvoted, not removed)
    if (userVoted && report.reportedBy.toString() !== userId!.toString()) {
      const populatedReport = await Report.findById(report._id).populate('reportedBy', 'fullName');
      const voter = await User.findById(userId);
      if (populatedReport && voter) {
        notifyReportUpvoted(
          report.reportedBy.toString(),
          report._id.toString(),
          populatedReport.title,
          voter.fullName
        ).catch(err => console.error('Notify upvote error:', err));
      }
    }

    res.json({
      success: true,
      upvotes: report.upvotes.length,
      downvotes: report.downvotes.length,
      userVoted,
    });
  } catch (error: any) {
    await session.abortTransaction();
    console.error("Upvote report error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Server error",
    });
  } finally {
    session.endSession();
  }
};

// @desc    Get user's reports
// @route   GET /api/reports/user/:userId
// @access  Public
export const getUserReports = async (req: Request, res: Response) => {
  try {
    const reports = await Report.find({ reportedBy: req.params.userId })
      .sort({ createdAt: -1 })
      .populate("reportedBy", "fullName avatar");

    res.json({
      success: true,
      userReports: reports,
      count: reports.length,
    });
  } catch (error: any) {
    console.error("Get user reports error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Server error",
    });
  }
};

// @desc    Preview AI classification before submitting report
// @route   POST /api/reports/preview-classification
// @access  Private
export const previewClassification = async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Image is required for classification",
      });
    }

    console.log("🤖 Running AI preview classification...");

    const aiClassification = await aiImageClassification.classifyImage(
      req.file.path
    );

    if (aiClassification.success) {
      res.json({
        success: true,
        classification: aiClassification,
        message: "AI classification completed successfully",
      });
    } else {
      res.status(500).json({
        success: false,
        message: "AI classification failed",
        error: aiClassification,
      });
    }
  } catch (error: any) {
    console.error("Preview classification error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Server error during classification",
    });
  }
};

// @desc    Update report status (Authority only)
// @route   PUT /api/reports/:id/status
// @access  Private/Authority
export const updateReportStatus = async (req: Request, res: Response) => {
  const session = await mongoose.startSession();
  try {
    const { status, comment } = req.body;
    session.startTransaction();
    const report = await Report.findById(req.params.id).session(session);

    if (!report) {
      return res.status(404).json({
        success: false,
        message: "Report not found",
      });
    }

    // Update status
    report.status = status;
    report.statusHistory.push({
      status,
      comment: comment || "",
      updatedBy: req.user!._id,
      updatedAt: new Date(),
    });

    // If resolved, award points to reporter
    if (status === "Resolved") {
      report.actualCompletionDate = new Date();
      await awardPoints(
        report.reportedBy.toString(),
        "report_resolved",
        POINTS.REPORT_RESOLVED,
        "Your report was resolved",
        report._id.toString(),
        undefined,
        session
      );

      // Update reporter stats
      await User.findByIdAndUpdate(
        report.reportedBy,
        {
          $inc: { "stats.reportsResolved": 1 },
        },
        { session }
      );
    }

    await report.save({ session });
    await session.commitTransaction();

    // 🔌 Emit status update event via WebSocket
    const populatedReport = await Report.findById(report._id)
      .populate("reportedBy", "fullName avatar")
      .populate("statusHistory.updatedBy", "fullName role");
    emitReportStatusUpdate(report._id.toString(), status, populatedReport);

    // 📱 Send push notification to report owner
    if (status === "Resolved") {
      // Special notification for resolved status
      notifyReportResolved(
        report.reportedBy.toString(),
        report._id.toString(),
        populatedReport!.title
      ).catch(err => console.error('Notify resolved error:', err));
    } else {
      // General status change notification
      notifyReportStatusChange(
        report.reportedBy.toString(),
        report._id.toString(),
        populatedReport!.title,
        status
      ).catch(err => console.error('Notify status change error:', err));
    }

    res.json({
      success: true,
      report,
    });
  } catch (error: any) {
    await session.abortTransaction();
    console.error("Update status error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Server error",
    });
  } finally {
    session.endSession();
  }
};

// @desc    Get reports near a location (for map view)
// @route   GET /api/reports/nearby?lat=<lat>&lng=<lng>&radius=<meters>
// @access  Public
export const getNearbyReports = async (req: Request, res: Response) => {
  try {
    const { lat, lng, radius = "5000" } = req.query;

    if (!lat || !lng) {
      return res.status(400).json({
        success: false,
        message: "Latitude and longitude are required",
      });
    }

    const latitude = parseFloat(lat as string);
    const longitude = parseFloat(lng as string);
    const maxDistance = parseInt(radius as string);

    // Find reports near the location using geospatial query
    const reports = await Report.find({
      "location.coordinates": {
        $near: {
          $geometry: {
            type: "Point",
            coordinates: [longitude, latitude], // GeoJSON format: [lng, lat]
          },
          $maxDistance: maxDistance, // in meters
        },
      },
    })
      .populate("reportedBy", "fullName avatar")
      .limit(100) // Limit to 100 nearest reports
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      reports,
      count: reports.length,
      center: { lat: latitude, lng: longitude },
      radius: maxDistance,
    });
  } catch (error: any) {
    console.error("Get nearby reports error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Server error",
    });
  }
};

// @desc    Get reports within map bounds (for map view)
// @route   GET /api/reports/in-bounds?swLat=<>&swLng=<>&neLat=<>&neLng=<>
// @access  Public
export const getReportsInBounds = async (req: Request, res: Response) => {
  try {
    const { swLat, swLng, neLat, neLng } = req.query;

    if (!swLat || !swLng || !neLat || !neLng) {
      return res.status(400).json({
        success: false,
        message: "All boundary coordinates are required (swLat, swLng, neLat, neLng)",
      });
    }

    const southWestLat = parseFloat(swLat as string);
    const southWestLng = parseFloat(swLng as string);
    const northEastLat = parseFloat(neLat as string);
    const northEastLng = parseFloat(neLng as string);

    // Find reports within the bounding box
    const reports = await Report.find({
      "location.coordinates": {
        $geoWithin: {
          $box: [
            [southWestLng, southWestLat], // Southwest corner [lng, lat]
            [northEastLng, northEastLat], // Northeast corner [lng, lat]
          ],
        },
      },
    })
      .populate("reportedBy", "fullName avatar")
      .limit(500) // Limit to 500 reports for performance
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      reports,
      count: reports.length,
      bounds: {
        southwest: { lat: southWestLat, lng: southWestLng },
        northeast: { lat: northEastLat, lng: northEastLng },
      },
    });
  } catch (error: any) {
    console.error("Get reports in bounds error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Server error",
    });
  }
};

import { Router } from 'express';
import { protect } from '../middleware/auth.middleware';
import User from '../models/User';
import { upload } from '../middleware/upload.middleware';
import {
  getProfile,
  updateProfile,
  uploadAvatar,
  updatePassword,
  updatePreferences,
  getUserById,
} from '../controllers/userController';

const router = Router();

/**
 * @route   GET /api/users/profile
 * @desc    Get user profile
 * @access  Private
 */
router.get('/profile', protect, getProfile);

/**
 * @route   PUT /api/users/profile
 * @desc    Update user profile
 * @access  Private
 */
router.put('/profile', protect, updateProfile);

/**
 * @route   POST /api/users/avatar
 * @desc    Upload user avatar
 * @access  Private
 */
router.post('/avatar', protect, upload.single('image'), uploadAvatar);

/**
 * @route   PUT /api/users/password
 * @desc    Update user password
 * @access  Private
 */
router.put('/password', protect, updatePassword);

/**
 * @route   PUT /api/users/preferences
 * @desc    Update user preferences
 * @access  Private
 */
router.put('/preferences', protect, updatePreferences);

/**
 * @route   GET /api/users/:userId
 * @desc    Get public user profile
 * @access  Public
 */
router.get('/:userId', getUserById);

/**
 * @route   POST /api/users/fcm-token
 * @desc    Save FCM token for push notifications
 * @access  Private
 */
router.post('/fcm-token', protect, async (req, res) => {
  try {
    const { fcmToken } = req.body;
    const userId = req.user?._id;

    if (!fcmToken) {
      return res.status(400).json({
        success: false,
        message: 'FCM token is required',
      });
    }

    // Update user's FCM token
    await User.findByIdAndUpdate(userId, { fcmToken });

    console.log(`✅ FCM token saved for user: ${userId}`);

    res.json({
      success: true,
      message: 'FCM token saved successfully',
    });
  } catch (error: any) {
    console.error('Save FCM token error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Server error',
    });
  }
});

/**
 * @route   DELETE /api/users/fcm-token
 * @desc    Remove FCM token (on logout)
 * @access  Private
 */
router.delete('/fcm-token', protect, async (req, res) => {
  try {
    const userId = req.user?._id;

    // Remove FCM token
    await User.findByIdAndUpdate(userId, { $unset: { fcmToken: 1 } });

    console.log(`🗑️  FCM token removed for user: ${userId}`);

    res.json({
      success: true,
      message: 'FCM token removed successfully',
    });
  } catch (error: any) {
    console.error('Remove FCM token error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Server error',
    });
  }
});

export default router;

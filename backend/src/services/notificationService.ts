import User from '../models/User';
import {
    sendPushNotification,
    sendPushNotificationToMultiple,
    isFirebaseInitialized,
} from './firebaseService';

/**
 * Send notification when report status changes
 */
export const notifyReportStatusChange = async (
    userId: string,
    reportId: string,
    reportTitle: string,
    newStatus: string
) => {
    try {
        const user = await User.findById(userId);
        if (!user || !user.fcmToken) {
            console.log('⚠️  User has no FCM token, skipping notification');
            return;
        }

        await sendPushNotification(user.fcmToken, {
            title: 'Report Status Updated',
            body: `"${reportTitle}" is now ${newStatus}`,
            data: {
                type: 'status_update',
                userId,
                reportId,
                status: newStatus,
            },
        });
    } catch (error) {
        console.error('Notify status change error:', error);
    }
};

/**
 * Send notification when report is resolved
 */
export const notifyReportResolved = async (
    userId: string,
    reportId: string,
    reportTitle: string
) => {
    try {
        const user = await User.findById(userId);
        if (!user || !user.fcmToken) return;

        await sendPushNotification(user.fcmToken, {
            title: '🎉 Report Resolved!',
            body: `Your report "${reportTitle}" has been resolved. Thank you for making your community better!`,
            data: {
                type: 'resolved',
                userId,
                reportId,
            },
        });
    } catch (error) {
        console.error('Notify resolved error:', error);
    }
};

/**
 * Send notification when someone upvotes user's report
 */
export const notifyReportUpvoted = async (
    reportOwnerId: string,
    reportId: string,
    reportTitle: string,
    voterName: string
) => {
    try {
        const user = await User.findById(reportOwnerId);
        if (!user || !user.fcmToken) return;

        await sendPushNotification(user.fcmToken, {
            title: '👍 Your Report Got an Upvote!',
            body: `${voterName} upvoted "${reportTitle}"`,
            data: {
                type: 'upvote',
                reportOwnerId,
                reportId,
            },
        });
    } catch (error) {
        console.error('Notify upvote error:', error);
    }
};

/**
 * Send notification when user comments on report
 */
export const notifyNewComment = async (
    reportOwnerId: string,
    reportId: string,
    reportTitle: string,
    commenterName: string,
    commentText: string
) => {
    try {
        const user = await User.findById(reportOwnerId);
        if (!user || !user.fcmToken) return;

        await sendPushNotification(user.fcmToken, {
            title: '💬 New Comment on Your Report',
            body: `${commenterName}: ${commentText.substring(0, 50)}${commentText.length > 50 ? '...' : ''
                }`,
            data: {
                type: 'comment',
                reportOwnerId,
                reportId,
            },
        });
    } catch (error) {
        console.error('Notify comment error:', error);
    }
};

/**
 * Send notification to nearby users about new report
 */
export const notifyNearbyUsers = async (
    reportId: string,
    reportTitle: string,
    category: string,
    location: string,
    excludeUserId?: string
) => {
    try {
        // Get users who want notifications for this category
        // (You can add preferences to User model later)
        const users = await User.find({
            _id: { $ne: excludeUserId },
            fcmToken: { $exists: true, $ne: null },
        }).limit(100); // Limit to avoid spam

        const fcmTokens = users.map(u => u.fcmToken!).filter(Boolean);

        if (fcmTokens.length > 0) {
            await sendPushNotificationToMultiple(fcmTokens, {
                title: `New ${category} Report Nearby`,
                body: `"${reportTitle}" reported in ${location}`,
                data: {
                    type: 'new_report',
                    reportId,
                    category,
                },
            });
        }
    } catch (error) {
        console.error('Notify nearby users error:', error);
    }
};

/**
 * Send welcome notification to new user
 */
export const sendWelcomeNotification = async (userId: string) => {
    try {
        const user = await User.findById(userId);
        if (!user || !user.fcmToken) return;

        await sendPushNotification(user.fcmToken, {
            title: 'Welcome to CivicPulse! 👋',
            body: 'Thank you for joining us. Together we make our communities better!',
            data: {
                type: 'welcome',
                userId,
            },
        });
    } catch (error) {
        console.error('Send welcome notification error:', error);
    }
};

/**
 * Send badge earned notification
 */
export const notifyBadgeEarned = async (
    userId: string,
    badgeName: string,
    badgeDescription: string
) => {
    try {
        const user = await User.findById(userId);
        if (!user || !user.fcmToken) return;

        await sendPushNotification(user.fcmToken, {
            title: `🏆 Badge Earned: ${badgeName}!`,
            body: badgeDescription,
            data: {
                type: 'badge',
                userId,
                badgeName,
            },
        });
    } catch (error) {
        console.error('Notify badge error:', error);
    }
};

export default {
    notifyReportStatusChange,
    notifyReportResolved,
    notifyReportUpvoted,
    notifyNewComment,
    notifyNearbyUsers,
    sendWelcomeNotification,
    notifyBadgeEarned,
};

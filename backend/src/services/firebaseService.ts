import admin from 'firebase-admin';
import path from 'path';
import fs from 'fs';
import { validateAndGetEnv } from '../config/env';

let firebaseInitialized = false;

/**
 * Initialize Firebase Admin SDK
 */
export const initializeFirebase = () => {
    if (firebaseInitialized) {
        console.log('🔥 Firebase already initialized');
        return;
    }

    try {
        const env = validateAndGetEnv();
        const configuredPath =
            process.env.FIREBASE_SERVICE_ACCOUNT_PATH ||
            path.join(__dirname, '../../config/firebase-adminsdk.json');
        const serviceAccountPath = path.isAbsolute(configuredPath)
            ? configuredPath
            : path.join(process.cwd(), configuredPath);

        let serviceAccount: admin.ServiceAccount;
        if (env.firebaseServiceAccountJson?.trim()) {
            serviceAccount = JSON.parse(env.firebaseServiceAccountJson);
        } else {
            if (!fs.existsSync(serviceAccountPath)) {
                throw new Error(
                    `Firebase service account file not found at: ${serviceAccountPath}`
                );
            }
            serviceAccount = require(serviceAccountPath);
        }

        admin.initializeApp({
            credential: admin.credential.cert(serviceAccount),
        });

        firebaseInitialized = true;
        console.log('✅ Firebase Admin SDK initialized successfully');
    } catch (error: any) {
        console.error('❌ Firebase initialization error:', error.message);
        if (process.env.NODE_ENV === 'production') {
            throw error;
        }
        console.warn('⚠️  Push notifications will be disabled.');
    }
};

/**
 * Check if Firebase is initialized
 */
export const isFirebaseInitialized = (): boolean => {
    return firebaseInitialized;
};

/**
 * Send push notification to a specific device
 */
export const sendPushNotification = async (
    fcmToken: string,
    notification: {
        title: string;
        body: string;
        data?: any;
    }
) => {
    if (!firebaseInitialized) {
        console.warn('⚠️  Firebase not initialized, skipping notification');
        return null;
    }

    try {
        const message = {
            token: fcmToken,
            notification: {
                title: notification.title,
                body: notification.body,
            },
            data: notification.data || {},
            android: {
                priority: 'high' as const,
                notification: {
                    sound: 'default',
                    channelId: 'civicpulse_notifications',
                },
            },
            apns: {
                payload: {
                    aps: {
                        sound: 'default',
                        badge: 1,
                    },
                },
            },
        };

        const response = await admin.messaging().send(message);
        console.log('📤 Push notification sent successfully:', response);
        return response;
    } catch (error: any) {
        console.error('❌ Push notification error:', error.message);
        return null;
    }
};

/**
 * Send push notification to multiple devices
 */
export const sendPushNotificationToMultiple = async (
    fcmTokens: string[],
    notification: {
        title: string;
        body: string;
        data?: any;
    }
) => {
    if (!firebaseInitialized) {
        console.warn('⚠️  Firebase not initialized, skipping notifications');
        return null;
    }

    if (!fcmTokens || fcmTokens.length === 0) {
        console.warn('⚠️  No FCM tokens provided');
        return null;
    }

    try {
        const message = {
            tokens: fcmTokens,
            notification: {
                title: notification.title,
                body: notification.body,
            },
            data: notification.data || {},
            android: {
                priority: 'high' as const,
                notification: {
                    sound: 'default',
                    channelId: 'civicpulse_notifications',
                },
            },
            apns: {
                payload: {
                    aps: {
                        sound: 'default',
                        badge: 1,
                    },
                },
            },
        };

        const response = await admin.messaging().sendEachForMulticast(message);
        console.log(
            `📤 Push notifications sent: ${response.successCount}/${fcmTokens.length} successful`
        );
        return response;
    } catch (error: any) {
        console.error('❌ Batch push notification error:', error.message);
        return null;
    }
};

/**
 * Send notification to topic
 */
export const sendNotificationToTopic = async (
    topic: string,
    notification: {
        title: string;
        body: string;
        data?: any;
    }
) => {
    if (!firebaseInitialized) {
        console.warn('⚠️  Firebase not initialized, skipping notification');
        return null;
    }

    try {
        const message = {
            topic,
            notification: {
                title: notification.title,
                body: notification.body,
            },
            data: notification.data || {},
        };

        const response = await admin.messaging().send(message);
        console.log(`📤 Topic notification sent to '${topic}':`, response);
        return response;
    } catch (error: any) {
        console.error('❌ Topic notification error:', error.message);
        return null;
    }
};

/**
 * Subscribe device to topic
 */
export const subscribeToTopic = async (
    fcmToken: string,
    topic: string
): Promise<boolean> => {
    if (!firebaseInitialized) {
        return false;
    }

    try {
        await admin.messaging().subscribeToTopic([fcmToken], topic);
        console.log(`✅ Subscribed to topic: ${topic}`);
        return true;
    } catch (error: any) {
        console.error('❌ Subscribe to topic error:', error.message);
        return false;
    }
};

/**
 * Unsubscribe device from topic
 */
export const unsubscribeFromTopic = async (
    fcmToken: string,
    topic: string
): Promise<boolean> => {
    if (!firebaseInitialized) {
        return false;
    }

    try {
        await admin.messaging().unsubscribeFromTopic([fcmToken], topic);
        console.log(`✅ Unsubscribed from topic: ${topic}`);
        return true;
    } catch (error: any) {
        console.error('❌ Unsubscribe from topic error:', error.message);
        return false;
    }
};

export default {
    initializeFirebase,
    isFirebaseInitialized,
    sendPushNotification,
    sendPushNotificationToMultiple,
    sendNotificationToTopic,
    subscribeToTopic,
    unsubscribeFromTopic,
};

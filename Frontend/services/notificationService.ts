import messaging from '@react-native-firebase/messaging';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert, Platform } from 'react-native';
import apiClient from './apiClient';

class NotificationService {
    /**
     * Request notification permissions from user
     */
    async requestPermission(): Promise<boolean> {
        try {
            const authStatus = await messaging().requestPermission();
            const enabled =
                authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
                authStatus === messaging.AuthorizationStatus.PROVISIONAL;

            if (enabled) {
                console.log('✅ Notification permission granted');
                return true;
            } else {
                console.log('❌ Notification permission denied');
                return false;
            }
        } catch (error) {
            console.error('Permission request error:', error);
            return false;
        }
    }

    /**
     * Get FCM token for this device
     */
    async getFCMToken(): Promise<string | null> {
        try {
            // Check if permission granted
            const hasPermission = await this.checkPermission();
            if (!hasPermission) {
                console.log('⚠️  No notification permission');
                return null;
            }

            // Get token
            const token = await messaging().getToken();
            console.log('📱 FCM Token:', token);

            // Save locally
            await AsyncStorage.setItem('fcmToken', token);

            return token;
        } catch (error) {
            console.error('Get FCM token error:', error);
            return null;
        }
    }

    /**
     * Check if notification permission is granted
     */
    async checkPermission(): Promise<boolean> {
        const authStatus = await messaging().hasPermission();
        return (
            authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
            authStatus === messaging.AuthorizationStatus.PROVISIONAL
        );
    }

    /**
     * Save FCM token to backend
     */
    async saveFCMTokenToBackend(token: string): Promise<boolean> {
        try {
            const response = await apiClient.post('/users/fcm-token', { fcmToken: token });
            console.log('✅ FCM token saved to backend');
            return response.data.success;
        } catch (error) {
            console.error('Save FCM token error:', error);
            return false;
        }
    }

    /**
     * Initialize notification service
     */
    async initialize() {
        try {
            // Request permission
            const hasPermission = await this.requestPermission();

            if (!hasPermission) {
                console.log('⚠️  Notification permission not granted');
                return;
            }

            // Get and save FCM token
            const token = await this.getFCMToken();
            if (token) {
                await this.saveFCMTokenToBackend(token);
            }

            // Listen for token refresh
            messaging().onTokenRefresh(async newToken => {
                console.log('🔄 FCM Token refreshed:', newToken);
                await AsyncStorage.setItem('fcmToken', newToken);
                await this.saveFCMTokenToBackend(newToken);
            });

            // Handle foreground notifications
            messaging().onMessage(async remoteMessage => {
                console.log('📬 Foreground notification received:', remoteMessage);

                // Show alert when app is in foreground
                if (remoteMessage.notification) {
                    Alert.alert(
                        remoteMessage.notification.title || 'Notification',
                        remoteMessage.notification.body || '',
                        [
                            {
                                text: 'OK',
                                onPress: () => {
                                    // Handle notification tap
                                    if (remoteMessage.data) {
                                        this.handleNotificationData(remoteMessage.data);
                                    }
                                },
                            },
                        ]
                    );
                }
            });

            console.log('✅ Notification service initialized');
        } catch (error) {
            console.error('Notification service initialization error:', error);
        }
    }

    /**
     * Handle background notification tap
     */
    setupBackgroundHandler(navigation: any) {
        // Handle notification when app is opened from quit state
        messaging()
            .getInitialNotification()
            .then(remoteMessage => {
                if (remoteMessage) {
                    console.log('📬 Notification opened app from quit state:', remoteMessage);
                    this.navigateToScreen(navigation, remoteMessage.data);
                }
            });

        // Handle notification when app is in background
        messaging().onNotificationOpenedApp(remoteMessage => {
            console.log('📬 Notification opened app from background:', remoteMessage);
            this.navigateToScreen(navigation, remoteMessage.data);
        });
    }

    /**
     * Navigate to appropriate screen based on notification data
     */
    private navigateToScreen(navigation: any, data: any) {
        if (!data) return;

        try {
            switch (data.type) {
                case 'status_update':
                case 'resolved':
                    // Navigate to Track Status screen
                    if (data.reportId) {
                        navigation.navigate('TrackStatus', { reportId: data.reportId });
                    }
                    break;

                case 'upvote':
                case 'comment':
                    // Navigate to Report Details
                    if (data.reportId) {
                        navigation.navigate('ReportDetails', { reportId: data.reportId });
                    }
                    break;

                case 'new_report':
                    // Navigate to Home
                    navigation.navigate('Home');
                    break;

                case 'badge':
                    // Navigate to Badges screen
                    navigation.navigate('Badges');
                    break;

                default:
                    console.log('Unknown notification type:', data.type);
            }
        } catch (error) {
            console.error('Navigation error:', error);
        }
    }

    /**
     * Handle notification data
     */
    private handleNotificationData(data: any) {
        console.log('Handling notification data:', data);
        // You can trigger specific actions based on notification type
    }

    /**
     * Subscribe to topic
     */
    async subscribeToTopic(topic: string): Promise<boolean> {
        try {
            await messaging().subscribeToTopic(topic);
            console.log(`✅ Subscribed to topic: ${topic}`);
            return true;
        } catch (error) {
            console.error('Subscribe to topic error:', error);
            return false;
        }
    }

    /**
     * Unsubscribe from topic
     */
    async unsubscribeFromTopic(topic: string): Promise<boolean> {
        try {
            await messaging().unsubscribeFromTopic(topic);
            console.log(`✅ Unsubscribed from topic: ${topic}`);
            return true;
        } catch (error) {
            console.error('Unsubscribe from topic error:', error);
            return false;
        }
    }

    /**
     * Get notification badge count (iOS only)
     */
    async getBadgeCount(): Promise<number> {
        if (Platform.OS === 'ios') {
            return await messaging().getBadge();
        }
        return 0;
    }

    /**
     * Set notification badge count (iOS only)
     */
    async setBadgeCount(count: number) {
        if (Platform.OS === 'ios') {
            await messaging().setBadge(count);
        }
    }
}

export default new NotificationService();

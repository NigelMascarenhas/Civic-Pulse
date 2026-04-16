import { io, Socket } from 'socket.io-client';
import AsyncStorage from '@react-native-async-storage/async-storage';
import API_CONFIG from './config';

const SOCKET_URL = API_CONFIG.BACKEND_HOST;

class SocketService {
    private socket: Socket | null = null;
    private connected: boolean = false;

    /**
     * Initialize and connect to Socket.io server
     */
    async connect() {
        if (this.socket && this.connected) {
            console.log('🔌 Socket already connected');
            return;
        }

        try {
            // Get user token for authentication (if needed)
            const token = await AsyncStorage.getItem('authToken');

            this.socket = io(SOCKET_URL, {
                transports: ['websocket', 'polling'],
                auth: {
                    token, // Send token for authentication
                },
                reconnection: true,
                reconnectionDelay: 1000,
                reconnectionAttempts: 5,
            });

            // Connection success handler
            this.socket.on('connect', () => {
                console.log('🔌 Socket.io connected successfully');
                this.connected = true;
            });

            // Connection error handler
            this.socket.on('connect_error', error => {
                console.log('⚠️ Socket connection error:', error.message);
                this.connected = false;
            });

            // Disconnect handler
            this.socket.on('disconnect', reason => {
                console.log('⚡ Socket disconnected:', reason);
                this.connected = false;
            });

            // Reconnection attempt
            this.socket.on('reconnect_attempt', attempt => {
                console.log(`🔄 Reconnection attempt ${attempt}`);
            });

            // Reconnection success
            this.socket.on('reconnect', () => {
                console.log('✅ Socket reconnected successfully');
                this.connected = true;
            });
        } catch (error) {
            console.error('❌ Socket connection failed:', error);
        }
    }

    /**
     * Disconnect from Socket.io server
     */
    disconnect() {
        if (this.socket) {
            this.socket.disconnect();
            this.socket = null;
            this.connected = false;
            console.log('👋 Socket disconnected');
        }
    }

    /**
     * Join user-specific room
     */
    joinUserRoom(userId: string) {
        if (this.socket && this.connected) {
            this.socket.emit('join:user', userId);
            console.log(`👤 Joined user room: ${userId}`);
        }
    }

    /**
     * Join report-specific room
     */
    joinReportRoom(reportId: string) {
        if (this.socket && this.connected) {
            this.socket.emit('join:report', reportId);
            console.log(`📝 Joined report room: ${reportId}`);
        }
    }

    /**
     * Leave report room
     */
    leaveReportRoom(reportId: string) {
        if (this.socket && this.connected) {
            this.socket.emit('leave:report', reportId);
            console.log(`👋 Left report room: ${reportId}`);
        }
    }

    /**
     * Listen for report status updates
     */
    onReportStatusUpdate(callback: (data: any) => void) {
        if (this.socket) {
            this.socket.on('report:status:update', callback);
            console.log('👂 Listening for report status updates');
        }
    }

    /**
     * Listen for new reports
     */
    onNewReport(callback: (data: any) => void) {
        if (this.socket) {
            this.socket.on('report:new', callback);
            console.log('👂 Listening for new reports');
        }
    }

    /**
     * Listen for report upvotes
     */
    onReportUpvoted(callback: (data: any) => void) {
        if (this.socket) {
            this.socket.on('report:upvoted', callback);
            console.log('👂 Listening for report upvotes');
        }
    }

    /**
     * Listen for user notifications
     */
    onNotification(callback: (data: any) => void) {
        if (this.socket) {
            this.socket.on('notification', callback);
            console.log('👂 Listening for notifications');
        }
    }

    /**
     * Remove specific event listener
     */
    off(eventName: string, callback?: (...args: any[]) => void) {
        if (this.socket) {
            if (callback) {
                this.socket.off(eventName, callback);
            } else {
                this.socket.off(eventName);
            }
            console.log(`🔇 Stopped listening to: ${eventName}`);
        }
    }

    /**
     * Remove all listeners for an event
     */
    removeAllListeners(eventName?: string) {
        if (this.socket) {
            this.socket.removeAllListeners(eventName);
            console.log(`🔇 Removed all listeners${eventName ? ` for ${eventName}` : ''}`);
        }
    }

    /**
     * Check if socket is connected
     */
    isConnected(): boolean {
        return this.connected && this.socket !== null;
    }

    /**
     * Get socket instance
     */
    getSocket(): Socket | null {
        return this.socket;
    }
}

export default new SocketService();

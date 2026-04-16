import React, { useEffect } from 'react';
import AppNavigator from './navigation/AppNavigator';
import { ThemeProvider } from './context/ThemeContext';
import { LanguageProvider } from './context/LanguageContext';
import socketService from './services/socketService';
import notificationService from './services/notificationService';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getUserId } from './utils/auth';

const App = () => {
  // Initialize Socket.io connection
  useEffect(() => {
    const initializeSocket = async () => {
      // Connect to Socket.io server
      await socketService.connect();

      // Join user room if logged in
      const userStr = await AsyncStorage.getItem('user');
      if (userStr) {
        const user = JSON.parse(userStr);
        const userId = getUserId(user);
        if (userId) {
          socketService.joinUserRoom(userId);
        }
      }
    };

    initializeSocket();

    // Cleanup on unmount
    return () => {
      socketService.disconnect();
    };
  }, []);

  // Initialize push notifications
  useEffect(() => {
    const initializeNotifications = async () => {
      await notificationService.initialize();
    };

    initializeNotifications();
  }, []);

  return (
    <ThemeProvider>
      <LanguageProvider>
        <AppNavigator />
      </LanguageProvider>
    </ThemeProvider>
  );
};

export default App;

import apiClient from './apiClient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { normalizeUser } from '../utils/auth';

export const authService = {
  /**
   * Login user
   */
  login: async (email: string, password: string) => {
    try {
      const response = await apiClient.post('/auth/login', { email, password });

      if (response.data.success && response.data.token) {
        const normalizedUser = normalizeUser(response.data.user);
        // Store token and user data
        await AsyncStorage.setItem('authToken', response.data.token);
        await AsyncStorage.setItem('user', JSON.stringify(normalizedUser));

        // Optionally store expiry details if provided by backend
        const expiresIn: string | undefined = response.data.expiresIn;
        if (expiresIn) {
          // Convert simple duration like "7d" to an absolute timestamp for quick checks
          const now = Date.now();
          let ms = 0;
          // basic parser: supports s, m, h, d
          const match = /^([0-9]+)([smhd])$/.exec(expiresIn);
          if (match) {
            const value = parseInt(match[1], 10);
            const unit = match[2];
            if (unit === 's') ms = value * 1000;
            if (unit === 'm') ms = value * 60 * 1000;
            if (unit === 'h') ms = value * 60 * 60 * 1000;
            if (unit === 'd') ms = value * 24 * 60 * 60 * 1000;
          }
          if (ms > 0) {
            const expiresAt = new Date(now + ms).toISOString();
            await AsyncStorage.setItem('authTokenExpiresAt', expiresAt);
          } else {
            // fallback: 7 days from now if unparseable
            const fallback = new Date(
              now + 7 * 24 * 60 * 60 * 1000,
            ).toISOString();
            await AsyncStorage.setItem('authTokenExpiresAt', fallback);
          }
        }
      }

      return response.data;
    } catch (error: any) {
      throw error;
    }
  },

  /**
   * Signup new user
   */
  signup: async (fullName: string, email: string, password: string) => {
    try {
      const response = await apiClient.post('/auth/signup', {
        fullName,
        email,
        password,
      });

      if (response.data.success && response.data.token) {
        const normalizedUser = normalizeUser(response.data.user);
        // Store token and user data
        await AsyncStorage.setItem('authToken', response.data.token);
        await AsyncStorage.setItem('user', JSON.stringify(normalizedUser));
      }

      return response.data;
    } catch (error: any) {
      throw error;
    }
  },

  /**
   * Logout user
   */
  logout: async () => {
    try {
      await apiClient.post('/auth/logout');
      // Clear local storage
      await AsyncStorage.removeItem('authToken');
      await AsyncStorage.removeItem('user');
    } catch (error: any) {
      // Even if API call fails, clear local storage
      await AsyncStorage.removeItem('authToken');
      await AsyncStorage.removeItem('user');
      throw error;
    }
  },

  /**
   * Get current user
   */
  getCurrentUser: async () => {
    try {
      const response = await apiClient.get('/auth/me');

      if (response.data.success && response.data.user) {
        const normalizedUser = normalizeUser(response.data.user);
        // Update stored user data
        await AsyncStorage.setItem('user', JSON.stringify(normalizedUser));
      }

      return response.data;
    } catch (error: any) {
      throw error;
    }
  },

  /**
   * Get stored user from AsyncStorage
   */
  getStoredUser: async () => {
    try {
      const userStr = await AsyncStorage.getItem('user');
      return userStr ? JSON.parse(userStr) : null;
    } catch (error) {
      console.error('Error getting stored user:', error);
      return null;
    }
  },

  /**
   * Check if user is authenticated
   */
  isAuthenticated: async () => {
    try {
      const token = await AsyncStorage.getItem('authToken');
      if (!token) return false;
      const expiresAt = await AsyncStorage.getItem('authTokenExpiresAt');
      if (!expiresAt) return true; // token exists; no expiry stored
      const now = Date.now();
      return now < new Date(expiresAt).getTime();
    } catch (error) {
      return false;
    }
  },

  /**
   * Get token and optional expiry
   */
  getAuthState: async () => {
    const token = await AsyncStorage.getItem('authToken');
    const expiresAt = await AsyncStorage.getItem('authTokenExpiresAt');
    const userStr = await AsyncStorage.getItem('user');
    return {
      token,
      expiresAt,
      user: userStr ? JSON.parse(userStr) : null,
    };
  },

  /**
   * Request password reset
   */
  forgotPassword: async (email: string) => {
    try {
      const response = await apiClient.post('/auth/forgot-password', { email });
      return response.data;
    } catch (error: any) {
      throw error;
    }
  },

  /**
   * Reset password with token
   */
  resetPassword: async (token: string, newPassword: string) => {
    try {
      const response = await apiClient.post('/auth/reset-password', {
        token,
        newPassword,
      });
      return response.data;
    } catch (error: any) {
      throw error;
    }
  },
};

export default authService;

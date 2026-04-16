import apiClient from './apiClient';

export const userService = {
  /**
   * Get user profile
   */
  getProfile: async () => {
    try {
      const response = await apiClient.get('/users/profile');
      return response.data;
    } catch (error: any) {
      throw error;
    }
  },

  /**
   * Update user profile
   */
  updateProfile: async (fullName?: string, email?: string, phone?: string) => {
    try {
      const response = await apiClient.put('/users/profile', {
        fullName,
        email,
        phone,
      });
      return response.data;
    } catch (error: any) {
      throw error;
    }
  },

  /**
   * Upload user avatar
   */
  uploadAvatar: async (imageUri: string) => {
    try {
      const formData = new FormData();
      formData.append('image', {
        uri: imageUri,
        type: 'image/jpeg',
        name: 'avatar.jpg',
      } as any);

      const response = await apiClient.post('/users/avatar', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    } catch (error: any) {
      throw error;
    }
  },

  /**
   * Update user password
   */
  updatePassword: async (currentPassword: string, newPassword: string) => {
    try {
      const response = await apiClient.put('/users/password', {
        currentPassword,
        newPassword,
      });
      return response.data;
    } catch (error: any) {
      throw error;
    }
  },

  /**
   * Update user preferences
   */
  updatePreferences: async (darkMode?: boolean, language?: string, notifications?: boolean) => {
    try {
      const response = await apiClient.put('/users/preferences', {
        darkMode,
        language,
        notifications,
      });
      return response.data;
    } catch (error: any) {
      throw error;
    }
  },

  /**
   * Get user by ID
   */
  getUserById: async (userId: string) => {
    try {
      const response = await apiClient.get(`/users/${userId}`);
      return response.data;
    } catch (error: any) {
      throw error;
    }
  },
};

export default userService;


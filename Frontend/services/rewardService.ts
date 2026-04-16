import apiClient from './apiClient';

export const rewardService = {
  /**
   * Get user points balance and badges
   */
  getBalance: async () => {
    try {
      const response = await apiClient.get('/rewards/balance');
      return response.data;
    } catch (error: any) {
      throw error;
    }
  },

  /**
   * Get leaderboard
   */
  getLeaderboard: async (period: 'monthly' | 'alltime' = 'monthly', limit: number = 10) => {
    try {
      const response = await apiClient.get('/rewards/leaderboard', {
        params: { period, limit },
      });
      return response.data;
    } catch (error: any) {
      throw error;
    }
  },

  /**
   * Get points history
   */
  getHistory: async (page: number = 1, limit: number = 20) => {
    try {
      const response = await apiClient.get('/rewards/history', {
        params: { page, limit },
      });
      return response.data;
    } catch (error: any) {
      throw error;
    }
  },

  /**
   * Get all available badges
   */
  getBadges: async () => {
    try {
      const response = await apiClient.get('/rewards/badges');
      return response.data;
    } catch (error: any) {
      throw error;
    }
  },
};

export default rewardService;


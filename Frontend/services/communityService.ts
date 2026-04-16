import apiClient from './apiClient';

export const communityService = {
  /**
   * Get all community posts
   */
  getAllPosts: async (page: number = 1, limit: number = 20) => {
    try {
      const response = await apiClient.get('/community/posts', {
        params: { page, limit },
      });
      return response.data;
    } catch (error: any) {
      throw error;
    }
  },

  /**
   * Create new post
   */
  createPost: async (title: string, description: string, tags?: string[]) => {
    try {
      const response = await apiClient.post('/community/posts', {
        title,
        description,
        tags,
      });
      return response.data;
    } catch (error: any) {
      throw error;
    }
  },

  /**
   * Get single post by ID
   */
  getPostById: async (postId: string) => {
    try {
      const response = await apiClient.get(`/community/posts/${postId}`);
      return response.data;
    } catch (error: any) {
      throw error;
    }
  },

  /**
   * Update post
   */
  updatePost: async (postId: string, data: any) => {
    try {
      const response = await apiClient.put(`/community/posts/${postId}`, data);
      return response.data;
    } catch (error: any) {
      throw error;
    }
  },

  /**
   * Delete post
   */
  deletePost: async (postId: string) => {
    try {
      const response = await apiClient.delete(`/community/posts/${postId}`);
      return response.data;
    } catch (error: any) {
      throw error;
    }
  },

  /**
   * Upvote a post
   */
  upvotePost: async (postId: string) => {
    try {
      const response = await apiClient.post(`/community/posts/${postId}/upvote`);
      return response.data;
    } catch (error: any) {
      throw error;
    }
  },

  /**
   * Get post comments
   */
  getComments: async (postId: string) => {
    try {
      const response = await apiClient.get(`/community/posts/${postId}/comments`);
      return response.data;
    } catch (error: any) {
      throw error;
    }
  },

  /**
   * Add comment to post
   */
  addComment: async (postId: string, content: string) => {
    try {
      const response = await apiClient.post(`/community/posts/${postId}/comments`, {
        content,
      });
      return response.data;
    } catch (error: any) {
      throw error;
    }
  },
};

export default communityService;


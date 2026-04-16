import apiClient from './apiClient';

export const reportService = {
  /**
   * Get all reports with pagination and filters
   */
  getAllReports: async (
    page: number = 1,
    limit: number = 10,
    status: string = 'all',
    severity?: string,
    search?: string,
  ) => {
    try {
      const params: any = { page, limit, status };
      if (severity) params.severity = severity;
      if (search) params.search = search;

      const response = await apiClient.get('/reports', { params });
      return response.data;
    } catch (error: any) {
      throw error;
    }
  },

  /**
   * Create new report with image
   */
  createReport: async (formData: FormData) => {
    try {
      const response = await apiClient.post('/reports', formData, {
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
   * Get single report by ID
   */
  getReportById: async (reportId: string) => {
    try {
      const response = await apiClient.get(`/reports/${reportId}`);
      return response.data;
    } catch (error: any) {
      throw error;
    }
  },

  /**
   * Update report
   */
  updateReport: async (reportId: string, data: any) => {
    try {
      const response = await apiClient.put(`/reports/${reportId}`, data);
      return response.data;
    } catch (error: any) {
      throw error;
    }
  },

  /**
   * Delete report
   */
  deleteReport: async (reportId: string) => {
    try {
      const response = await apiClient.delete(`/reports/${reportId}`);
      return response.data;
    } catch (error: any) {
      throw error;
    }
  },

  /**
   * Upvote a report
   */
  upvoteReport: async (reportId: string) => {
    try {
      const response = await apiClient.post(`/reports/${reportId}/upvote`);
      return response.data;
    } catch (error: any) {
      throw error;
    }
  },

  /**
   * Get user's reports
   */
  getUserReports: async (userId: string) => {
    try {
      const response = await apiClient.get(`/reports/user/${userId}`);
      return response.data;
    } catch (error: any) {
      throw error;
    }
  },

  /**
   * Update report status (Authority only)
   */
  updateReportStatus: async (
    reportId: string,
    status: string,
    comment?: string,
  ) => {
    try {
      const response = await apiClient.put(`/reports/${reportId}/status`, {
        status,
        comment,
      });
      return response.data;
    } catch (error: any) {
      throw error;
    }
  },

  /**
   * Track report status by ID (alias for getReportById)
   */
  trackReportStatus: async (reportId: string) => {
    try {
      const response = await apiClient.get(`/reports/${reportId}`);
      return response.data;
    } catch (error: any) {
      throw error;
    }
  },

  /**
   * Preview AI classification for an image before submitting report
   */
  previewClassification: async (formData: FormData) => {
    try {
      const response = await apiClient.post(
        '/reports/preview-classification',
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        },
      );
      return response.data;
    } catch (error: any) {
      throw error;
    }
  },
};

export default reportService;

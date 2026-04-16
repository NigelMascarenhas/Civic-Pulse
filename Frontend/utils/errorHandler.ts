/**
 * Extract error message from API error response
 */
export const getErrorMessage = (error: any): string => {
  if (error.response) {
    // Server responded with error
    return error.response.data?.message || 'Something went wrong on the server';
  } else if (error.request) {
    // No response from server
    return 'Network error. Please check your internet connection';
  } else {
    // Request setup error
    return error.message || 'An unexpected error occurred';
  }
};

/**
 * Handle API errors consistently
 */
export const handleApiError = (error: any, showAlert: boolean = true): string => {
  const message = getErrorMessage(error);
  
  if (showAlert && typeof Alert !== 'undefined') {
    // Only use Alert if available (React Native)
    const { Alert } = require('react-native');
    Alert.alert('Error', message);
  }
  
  console.error('API Error:', message, error);
  return message;
};

export default {
  getErrorMessage,
  handleApiError,
};


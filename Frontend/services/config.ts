import { Platform } from 'react-native';
import { DEV_BACKEND_HOST as ENV_DEV_BACKEND_HOST } from '@env';

const defaultDevBackendHost =
  Platform.OS === 'android' ? 'http://10.0.2.2:3000' : 'http://localhost:3000';

const devBackendHost = (() => {
  const fromEnv = (ENV_DEV_BACKEND_HOST ?? '').trim();
  if (fromEnv) {
    return fromEnv.replace(/\/+$/, '');
  }
  return defaultDevBackendHost;
})();

const PROD_BACKEND_HOST =
  'https://civicpulsecivicpulse-backend-production.up.railway.app';

const BACKEND_HOST = __DEV__ ? devBackendHost : PROD_BACKEND_HOST;
const API_BASE_URL = `${BACKEND_HOST}/api`;

export const API_CONFIG = {
  BACKEND_HOST,
  API_BASE_URL,
  DEFAULT_TIMEOUT: 10000,
  ML_TIMEOUT: 30000,
};

export const resolveServerAssetUrl = (pathOrUrl?: string): string => {
  if (!pathOrUrl) return '';
  if (pathOrUrl.startsWith('http://') || pathOrUrl.startsWith('https://')) {
    return pathOrUrl;
  }
  if (pathOrUrl.startsWith('/')) {
    return `${BACKEND_HOST}${pathOrUrl}`;
  }
  return `${BACKEND_HOST}/${pathOrUrl}`;
};

export default API_CONFIG;

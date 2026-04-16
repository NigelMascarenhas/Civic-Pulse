# Environment Configuration for CivicPulse Frontend

## Development
- Backend API: http://10.0.2.2:3001/api
- ML Service: http://10.0.2.2:8000

## Production (Update after deployment)
- Backend API: https://your-backend.up.railway.app/api
- ML Service: https://your-ml-service.up.railway.app

## Instructions
After deploying to Railway, you will need to:
1. Copy the Railway URLs from your deployments
2. Update `apiClient.ts` line 10 with your backend URL
3. Update any ML service references with your ML service URL
4. Rebuild the APK

## Example Production URLs (after deployment)
Backend: https://civicpulse-backend.up.railway.app/api
ML Service: https://civicpulse-ml.up.railway.app

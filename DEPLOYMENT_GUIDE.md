# CivicPulse Production Deployment Guide

> **Ready to Deploy!** Use `backend/.env.example` as the source of truth for variable names; see also `DEPLOY_NOW.md` for the full production checklist.

## Geo location vs EXIF in JPEGs

CivicPulse records **where the report applies** using device GPS at capture time: latitude and longitude (and reverse-geocoded address text) are sent with the report and stored as GeoJSON on the server. The camera image file is **not** rewritten to embed GPS inside JPEG EXIF. That is intentional: it keeps the pipeline simple and matches how the backend and map features consume location. If you later need **EXIF-embedded coordinates** (e.g. for external archives or forensic metadata), add a dedicated native or post-processing step; it is not required for in-app map, duplicate checks, or nearby queries.

## 📋 Quick Start Checklist

### Phase 1: MongoDB Atlas (15 minutes)
1. **Create Account**: https://www.mongodb.com/cloud/atlas/register
2. **Create FREE Cluster** (M0)
3. **Add Database User**: Username: `civicpulse_admin`, set password
4. **Network Access**: Allow 0.0.0.0/0 (all IPs)
5. **Get Connection String**: Format: `mongodb+srv://username:password@cluster.mongodb.net/civicpulse`

### Phase 2: Deploy Backend to Railway (10 minutes)
1. **Create Account**: https://railway.app (sign up with GitHub/Google/Email)
2. **Install Railway CLI**:
   ```bash
   npm install -g @railway/cli
   ```
3. **Deploy Backend**:
   ```bash
   cd path/to/CivicPulse-main/backend
   railway login
   railway init
   railway up
   ```
4. **Add Environment Variables** in Railway (match `backend/.env.example` and `DEPLOY_NOW.md` checklist). Example CLI:
   ```bash
   railway variables set MONGODB_URI="mongodb+srv://username:password@cluster.mongodb.net/civicpulse"
   railway variables set JWT_SECRET="YOUR_STRONG_RANDOM_SECRET"
   railway variables set JWT_EXPIRES_IN="7d"
   railway variables set CLOUDINARY_CLOUD_NAME="YOUR_CLOUD_NAME"
   railway variables set CLOUDINARY_API_KEY="YOUR_KEY"
   railway variables set CLOUDINARY_API_SECRET="YOUR_SECRET"
   railway variables set NODE_ENV="production"
   railway variables set CORS_ORIGINS="https://your-allowed-origin.example"
   # Plus Firebase: FIREBASE_SERVICE_ACCOUNT_JSON or FIREBASE_SERVICE_ACCOUNT_PATH
   ```
5. **Get Backend URL**: Run `railway domain` or check Railway dashboard

### Phase 3: Deploy ML Service to Railway (10 minutes)
1. **Deploy ML Service**:
   ```bash
   cd e:\Major\Project\ml-service
   railway init
   railway up
   ```
2. **Get ML Service URL**: Run `railway domain` or check Railway dashboard

### Phase 4: Update Frontend (5 minutes)
Edit `e:\Major\Project\Frontend\services\apiClient.ts`:
```typescript
const API_BASE_URL = __DEV__
  ? 'http://10.0.2.2:3001/api'
  : 'https://YOUR-BACKEND-URL.up.railway.app/api'; // Replace with your Railway URL
```

### Phase 5: Build APK (5 minutes)
```bash
cd e:\Major\Project\Frontend
cd android
./gradlew clean
./gradlew assembleRelease
```

APK location: `android\app\build\outputs\apk\release\app-release.apk`

---

## 🎯 Next Steps for You

I've prepared all the configuration files. Now you need to:

1. **Create MongoDB Atlas account** and get connection string
2. **Create Railway account** and deploy both services
3. **Let me know the URLs** so I can update the frontend configuration
4. **Build the final APK**

Would you like me to help you with any specific step?

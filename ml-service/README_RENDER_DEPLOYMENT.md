# CivicPulse ML Service - Render Deployment Guide

## Why Render?
- ✅ **100% FREE** - 750 hours/month (enough for demos)
- ✅ **No credit card required** for free tier
- ✅ **Auto HTTPS** - Secure endpoints automatically
- ⚠️ **Cold starts** - First request after 15 min inactivity takes 30-60 seconds

---

## Quick Deployment Steps

### 1. Push Code to GitHub (if not already)

Your ML service needs to be in a GitHub repository for Render to access it.

```bash
# If not already in git, initialize
cd E:/Major/Project
git add ml-service/
git commit -m "Add ML service for Render deployment"
git push origin main
```

### 2. Sign Up for Render

1. Go to [render.com](https://render.com)
2. Click **"Get Started"**
3. Sign up with GitHub (easiest - auto-connects repos)
4. No credit card needed for free tier

### 3. Create New Web Service

1. Click **"New +"** → **"Web Service"**
2. Connect your GitHub repository
3. Render will scan and find your repo

### 4. Configure Service

Fill in these settings:

| Field | Value |
|-------|-------|
| **Name** | `civicpulse-ml-service` |
| **Region** | Choose closest to you (e.g., Oregon, Frankfurt) |
| **Branch** | `main` (or your default branch) |
| **Root Directory** | `ml-service` |
| **Runtime** | `Python 3` |
| **Build Command** | `pip install -r requirements.txt` |
| **Start Command** | `uvicorn main:app --host 0.0.0.0 --port $PORT` |
| **Plan** | **Free** |

### 5. Advanced Settings (Optional)

Click **"Advanced"** and set:
- **Auto-Deploy**: Yes (updates on git push)
- **Health Check Path**: `/health`

### 6. Deploy!

1. Click **"Create Web Service"**
2. Render will start building (15-20 minutes first time)
3. Watch the logs - you'll see model downloads
4. Once deployed, you'll get a URL like: `https://civicpulse-ml-service.onrender.com`

---

## After Deployment

### Step 1: Test Your ML Service

```bash
# Test health endpoint
curl https://YOUR-SERVICE-NAME.onrender.com/health

# Expected response:
# {"status": "healthy", "models_loaded": true}
```

### Step 2: Update Railway Backend

1. Go to [Railway Dashboard](https://railway.app)
2. Open your **backend** project
3. Go to **Variables** tab
4. Add/Update:
   ```
   AI_SERVICE_URL=https://YOUR-SERVICE-NAME.onrender.com
   ```
5. Click **"Deploy"** or trigger redeploy

### Step 3: Verify Backend Integration

```bash
# Test backend AI health endpoint
curl https://civicpulsecivicpulse-backend-production.up.railway.app/api/ai/health

# Expected: {"success": true, "status": "healthy", ...}
```

### Step 4: Build Production APK

Now that everything is deployed:

```bash
cd E:/Major/Project/Frontend

# Clean previous builds
cd android
./gradlew clean

# Build release APK
./gradlew assembleRelease
```

APK location: `android/app/build/outputs/apk/release/app-release.apk`

---

## Important: Handling Cold Starts for Demo

Render free tier "sleeps" after 15 minutes of inactivity. Here's how to handle it:

### Before Your Demo (5 minutes before)

**Warm up the service** by making a test request:

```bash
# Option 1: Use curl
curl https://YOUR-SERVICE-NAME.onrender.com/health

# Option 2: Visit in browser
# Just open: https://YOUR-SERVICE-NAME.onrender.com/health
```

Wait 30-60 seconds for it to wake up. Once you see `{"status": "healthy"}`, subsequent requests will be fast!

### During Demo

- First AI classification will be instant (service is warm)
- Service stays awake for 15 minutes
- If demo is longer, make another test request midway

### Pro Tip: Keep-Alive Script

Create a simple script to ping your service every 10 minutes before demo:

```bash
# run-before-demo.bat (Windows)
@echo off
echo Keeping ML service warm...
for /L %%i in (1,1,6) do (
    curl https://YOUR-SERVICE-NAME.onrender.com/health
    echo Ping %%i/6 - Waiting 10 minutes...
    timeout /t 600 /nobreak
)
echo Service is warm and ready for demo!
```

Run this 1 hour before your demo starts.

---

## Troubleshooting

### Build Failed - Out of Memory
**Issue**: ML models too large for free tier build
**Fix**: Render free tier has 512MB RAM. Your models should fit, but if not:
1. Check `requirements.txt` versions match exactly
2. Consider upgrading to Render's $7/month plan temporarily for demo

### Service Not Responding
**Issue**: First request after sleep is timing out
**Fix**: 
1. Increase timeout in backend (`timeout: 60000` instead of 30000)
2. Make sure to warm up service before demo

### Models Not Loading
**Issue**: `/health` returns `"models_loaded": false`
**Fix**: Check Render logs for download errors. Models download on first deploy, which takes time.

---

## Monitoring Your Service

### View Logs
1. Render Dashboard → Your Service
2. Click **"Logs"** tab
3. Watch real-time requests and errors

### Check Status
- **"Live"** = Service is running
- **"Sleeping"** = No recent requests, will wake on next request
- **"Build Failed"** = Check build logs

---

## Cost Breakdown

| Component | Service | Cost |
|-----------|---------|------|
| ML Service | Render Free | **$0** |
| Backend | Railway Trial ($5 credit) | **$0** (for ~2 months) |
| Database | MongoDB Atlas Free | **$0** |
| Firebase | Spark Plan | **$0** |
| **TOTAL** | | **$0** |

Perfect for demos! 🎉

---

## After Demo

If you want to keep the app running after demo:
- Render free tier continues working indefinitely
- Railway trial credit lasts until depleted
- Can upgrade either service if needed for production

## Need Help?

- Render Docs: https://render.com/docs
- Community: https://community.render.com
- Railway Docs: https://docs.railway.app

# 🚀 CivicPulse Deployment Instructions

Follow these steps in order to deploy your application to production.

---

## Prerequisites Checklist
- [x] Railway CLI installed ✅
- [ ] Railway account created (https://railway.app)
- [ ] MongoDB Atlas account created (https://mongodb.com/cloud/atlas)
- [ ] MongoDB connection string ready
- [ ] Backend `.env` filled from `backend/.env.example` (local) or Railway Variables (production)

### Local demo data (optional)

Populate the Home feed with sample reports (MongoDB must be running):

```bash
cd backend
npm run seed:demo-reports
```

Re-run with replacement: `npm run seed:demo-reports -- --force`. Optional: `DEMO_SEED_LAT` / `DEMO_SEED_LNG` to center pins on a map. Creates user `civicpulse-demo@seed.local` (password `DemoSeed123!`) if missing. Reports are tagged with `isDemoSeed` for safe cleanup.

---

## Production environment checklist (backend)

The API **fails fast on boot** if required variables are missing. Copy `backend/.env.example` to `backend/.env` for local runs; on Railway, set the same keys under **Variables**.

| Variable | Required | Notes |
|----------|----------|--------|
| `MONGODB_URI` | Always | Atlas or local Mongo connection string |
| `JWT_SECRET` | Always | Strong random string; never use a sample default |
| `JWT_EXPIRES_IN` | Optional | Default `7d` |
| `CLOUDINARY_CLOUD_NAME` | Always | Required for image uploads |
| `CLOUDINARY_API_KEY` | Always | |
| `CLOUDINARY_API_SECRET` | Always | |
| `NODE_ENV` | Recommended | Set to `production` on Railway |
| `PORT` | Optional | Default `3000`; Railway usually injects `PORT` |
| `CORS_ORIGINS` | **Production only** | Comma-separated allowed web origins (no spaces). Mobile native requests without `Origin` are still allowed. |
| `FIREBASE_SERVICE_ACCOUNT_JSON` **or** `FIREBASE_SERVICE_ACCOUNT_PATH` | **Production only** | Push notifications; JSON string (one line) or path to key file |
| `AI_SERVICE_URL` | Optional | ML service URL; default `http://localhost:8000` |
| `OPENROUTE_API_KEY` | Optional | OpenRouteService key for `/api/navigation/directions` (in-app directions); if unset, directions return `503` |
| `LOG_LEVEL` | Optional | e.g. `info`, `debug` |

**Smoke checks after deploy**

- Liveness: `GET https://YOUR_BACKEND/health`
- Readiness (MongoDB + Firebase): `GET https://YOUR_BACKEND/ready` — expect `200` when both are up

### Manual E2E checklist (before a release)

Run these on a device or simulator with a known-good backend URL.

1. **MongoDB** — Backend logs show a connected database (no `ECONNREFUSED` on `MONGODB_URI`). Signup and login complete successfully.
2. **ML service** — `AI_SERVICE_URL` points at a running ML app (or accept graceful fallback). Open **Report issue**, capture a photo: classification runs or the form still submits with manual category/severity.
3. **AI text enhance** — On the same screen, use **Improve with AI** on the description; confirm success or a clear failure message without a crash.
4. **Map and navigation** — Open the map, confirm markers load. Select a report, tap **Navigate**; route loads when `OPENROUTE_API_KEY` is set (otherwise expect a clear error, not a silent hang).
5. **Duplicate reports** — Submit a report very close to an existing one (similar photo/text). You should see a **Possible duplicate** flow; **Submit anyway** should send `allowDuplicateOverride` and succeed. A raw API client without that flag should receive `409` with `POSSIBLE_DUPLICATE` when the server-side check applies.
6. **Production API URL** — For a release build, confirm `Frontend/services/config.ts` `PROD_BACKEND_HOST` matches your deployed API.

---

## Step 1: MongoDB Atlas Setup (15 minutes)

1. **Create Account**: Go to https://www.mongodb.com/cloud/atlas/register
2. **Create FREE Cluster**: Select M0 tier (free forever)
3. **Create Database User**:
   - Username: `civicpulse_admin` 
   - Password: (save this securely!)
4. **Configure Network Access**:
   - Click "Network Access" → "Add IP Address"
   - Select "Allow Access from Anywhere" (0.0.0.0/0)
5. **Get Connection String**:
   - Click "Connect" on your cluster
   - Choose "Connect your application"
   - Copy the connection string
   - Format: `mongodb+srv://civicpulse_admin:YOUR_PASSWORD@cluster.xxxxx.mongodb.net/civicpulse`
   - **Save this connection string - you'll need it!**

---

## Step 2: Deploy Backend (10 minutes)

### Option A: Automated (Windows)
```bash
cd path\to\CivicPulse-main\backend
deploy.bat
```

### Option B: Manual (any OS)
```bash
cd path/to/CivicPulse-main/backend
railway login     # Browser will open - sign in
railway init      # Create new project or select existing
railway up        # Deploy!
```

### After Deployment:
1. **Set Environment Variables** (choose one method):

   **Method 1 - Railway Dashboard:**
   - Go to https://railway.app
   - Select your backend project
   - Click "Variables" tab
   - Add each variable listed in **Production environment checklist** above (see also `backend/.env.example` and `RAILWAY_ENV_VARS.txt` for CLI-style examples).

   **Method 2 - Railway CLI (example — replace placeholders):**
   ```bash
   cd path/to/CivicPulse-main/backend
   railway variables set MONGODB_URI="YOUR_ATLAS_CONNECTION_STRING"
   railway variables set JWT_SECRET="YOUR_STRONG_RANDOM_SECRET"
   railway variables set JWT_EXPIRES_IN="7d"
   railway variables set CLOUDINARY_CLOUD_NAME="YOUR_CLOUD_NAME"
   railway variables set CLOUDINARY_API_KEY="YOUR_KEY"
   railway variables set CLOUDINARY_API_SECRET="YOUR_SECRET"
   railway variables set NODE_ENV="production"
   railway variables set CORS_ORIGINS="https://your-web-origin.example"
   railway variables set OPENROUTE_API_KEY="YOUR_OPENROUTESERVICE_KEY"
   # Firebase: either paste minified JSON or set a path the build can read
   # railway variables set FIREBASE_SERVICE_ACCOUNT_JSON='{"type":"service_account",...}'
   ```

2. **Get Backend URL:**
   ```bash
   railway domain
   ```
   Or check Railway dashboard. It will be like: `https://backend-production-xxxx.up.railway.app`
   
   **SAVE THIS URL!** You'll need it for the frontend.

---

## Step 3: Deploy ML Service (10 minutes)

### Option A: Automated (Recommended)
```bash
cd path/to/CivicPulse-main/ml-service
./deploy.bat
```

### Option B: Manual
```bash
cd path/to/CivicPulse-main/ml-service
railway login     # If not already logged in
railway init      # Create new project
railway up        # Deploy!
```

### After Deployment:
**Get ML Service URL:**
```bash
railway domain
```
Or check Railway dashboard. It will be like: `https://ml-service-production-xxxx.up.railway.app`

**SAVE THIS URL!** You'll need it for the frontend.

---

## Step 4: Update Frontend (5 minutes)

Point the app at your deployed API:

- **Production release builds:** edit `Frontend/services/config.ts` — set `PROD_BACKEND_HOST` to your Railway URL (no trailing slash), e.g. `https://your-service.up.railway.app`.
- **Local dev:** Android emulator uses `http://10.0.2.2:3000`, iOS Simulator uses `http://localhost:3000` (backend default port `3000`).

If you use a separate ML service, configure its URL wherever the frontend calls the ML API (see `Frontend/services/config.ts` and any AI-related services).

---

## Step 5: Build APK (5 minutes)

After I update the frontend URLs, run:

```bash
cd path/to/CivicPulse-main/Frontend/android
./gradlew clean
./gradlew assembleRelease
```

APK: `Frontend/android/app/build/outputs/apk/release/app-release.apk`

---

## Quick Reference

| Task | Command | Location |
|------|---------|----------|
| Deploy Backend | `deploy.bat` (Windows) or `railway up` | `backend/` |
| Deploy ML Service | `deploy.bat` (Windows) or `railway up` | `ml-service/` |
| Env template | `backend/.env.example` | `backend/` |
| Set Railway vars | Dashboard or CLI; see checklist above | Railway project |
| Get Service URL | `railway domain` | In service directory |
| Build APK | `./gradlew assembleRelease` | `Frontend/android` |

---

## Troubleshooting

**Railway login fails:**
- Make sure your default browser can open
- Try: `railway login --browserless`

**Deployment fails:**
- Check Railway dashboard for build logs
- Verify all files are present
- Ensure `railway.json` exists

**APK build fails:**
- Run `./gradlew clean` first
- Check you updated the frontend URLs

---

## What's Next?

1. **Create Railway account** (if not done): https://railway.app
2. **Create MongoDB Atlas cluster** (follow Step 1 above)
3. **Run backend deployment**: `cd CivicPulse-main/backend` then `deploy.bat` (Windows) or `railway up`
4. **Run ML deployment**: `cd CivicPulse-main/ml-service` then `deploy.bat` (Windows) or `railway up`
5. **Give me both URLs** so I can update the frontend
6. **Build your APK**!

Ready to start? Let me know if you need help with any step! 🚀

# 🔔 Firebase Push Notifications - Setup Instructions

## ⚠️ IMPORTANT: You Need to Set Up Firebase First!

Before push notifications will work, you must complete these steps:

---

## Step 1: Create Firebase Project (5 minutes)

1. Go to https://console.firebase.google.com/
2. Click **"Add project"** or **"Create a project"**
3. **Project name:** `CivicPulse` (or any name you like)
4. Click Continue
5. **Disable Google Analytics** (optional, not needed for this project)
6. Click **"Create project"**
7. Wait for Firebase to provision your project
8. Click **"Continue"** when ready

---

## Step 2: Add Android App to Firebase

1. In Firebase Console, click the **Android icon** (robot icon)

2. Fill in the form:
   - **Android package name:** `com.project`
   - **App nickname:** `CivicPulse Android` (optional)
   - **Debug signing certificate:** Leave blank for now
   - Click **"Register app"**

3. **Download `google-services.json`**
   - Click the **"Download google-services.json"** button
   - Save this file

4. **Place the file in your project:**
   - Copy `google-services.json`
   - Paste it to: `Frontend/android/app/google-services.json`
   ```
   E:\Major\Project\Frontend\android\app\google-services.json
   ```

5. Click **"Next"** → **"Next"** → **"Continue to console"**

---

## Step 3: Get Firebase Admin SDK Credentials (for Backend)

1. In Firebase Console, click the ⚙️ **gear icon** → **"Project settings"**

2. Go to **"Service accounts"** tab

3. Click **"Generate new private key"**

4. In the popup, click **"Generate key"**

5. A JSON file will download (e.g., `civicpulse-xxxxx-firebase-adminsdk-xxxxx.json`)

6. **Rename it to:** `firebase-adminsdk.json`

7. **Place in backend:**
   ```
   E:\Major\Project\backend\config\firebase-adminsdk.json
   ```

8. **IMPORTANT:** Add to `.gitignore`:
   ```
   # In backend/.gitignore
   config/firebase-adminsdk.json
   ```

---

## Step 4: Install Frontend Dependencies

```bash
cd Frontend
npm install
```

This will install:
- `@react-native-firebase/app`
- `@react-native-firebase/messaging`

---

## Step 5: Verify Android Configuration

The following files have been configured for you:

✅ `Frontend/android/build.gradle` - Google Services plugin added
✅ `Frontend/android/app/build.gradle` - Google Services applied (see bottom of file)
✅ `Frontend/services/notificationService.ts` - Notification handling service created

**You need to add:** `Frontend/android/app/google-services.json` (from Step 2)

---

## Step 6: Test on Physical Device

⚠️ **Push notifications require a PHYSICAL Android device with Google Play Services.**

Emulators without Google Play Services won't work!

**To test:**
```bash
# Connect physical device via USB
# Enable USB debugging on device

cd Frontend
npx react-native run-android
```

---

## Step 7: Verify It Works

**Backend logs (when server starts):**
```
✅ Firebase Admin SDK initialized successfully
```

**Frontend logs (when app opens):**
```
✅ Notification permission granted
📱 FCM Token: [long token string]
✅ FCM token saved to backend
✅ Notification service initialized
```

---

## Troubleshooting

### ❌ "Firebase service account file not found"
- Make sure `firebase-adminsdk.json` is in `backend/config/`
- Check the file path is correct

### ❌ "google-services.json is missing"
- Download from Firebase Console → Project Settings → Your Android app
- Place in `Frontend/android/app/google-services.json`

### ❌ "Null is not an object (evaluating 'messaging')"
- Install dependencies: `cd Frontend && npm install`
- Rebuild app: `npx react-native run-android`

### ❌ "Notifications not appearing"
- Test on physical device (not emulator)
- Check notification permissions in device settings
- Verify FCM token saved to backend

---

## Quick Checklist

- [ ] Firebase project created
- [ ] Android app added to Firebase
- [ ] `google-services.json` downloaded and placed in `Frontend/android/app/`
- [ ] `firebase-adminsdk.json` downloaded and placed in `backend/config/`
- [ ] `firebase-adminsdk.json` added to `.gitignore`
- [ ] Frontend dependencies installed (`npm install`)
- [ ] Testing on physical Android device

---

## Next Steps After Setup

Once Firebase is configured, the notifications will automatically work for:

✅ Report status changes
✅ Report resolved
✅ Someone upvotes your report  
✅ New comments on your reports
✅ Badge earned
✅ Welcome notification

**The code is already implemented!** You just need the Firebase credentials.

---

## Need Help?

If you get stuck, check:
- Firebase Console: https://console.firebase.google.com/
- React Native Firebase Docs: https://rnfirebase.io/
- This guide: `FIREBASE_PUSH_NOTIFICATIONS_SETUP.md`

---

**Once you have the two config files, everything will work automatically!** 🚀

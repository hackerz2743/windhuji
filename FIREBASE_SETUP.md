# Firebase + Gmail Setup Guide for ChaosPrep Clone

This app works **both** in Local + WebSocket mode out-of-the-box and with full **Firebase Auth (Google / Gmail Sign-In) + Cloud Firestore live Peers sync**.

## Option A — Paste Config Directly in the App (Fastest)
1. Go to [Firebase Console](https://console.firebase.google.com) -> **Create a project**.
2. Enable **Authentication -> Sign-in method**:
   - Turn on **Google** (Gmail one-click popup login).
   - Turn on **Email/Password** (Gmail + password login/signup).
3. Enable **Firestore Database** (Create database in Production or Test mode).
4. In **Project Settings -> Your apps -> Web (`</>`)**, copy your `firebaseConfig` object (`apiKey`, `authDomain`, `projectId`, `appId`).
5. Inside the app, click **Sign In** (or **Settings -> Cloud & Firebase**) -> **Configure Firebase** and paste those values (or the JSON config snippet).

## Option B — `.env.local` File
Copy `.env.example` to `.env.local` and fill in your `VITE_FIREBASE_*` values, then restart `npm start`.

## Recommended Firestore Rules
```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    match /peers/{peerId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && request.auth.uid == peerId;
      match /nudges/{nudgeId} {
        allow read: if request.auth != null && request.auth.uid == peerId;
        allow create: if request.auth != null;
      }
    }
  }
}
```

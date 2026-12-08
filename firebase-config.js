// Copy the Firebase Web app config here; never place an Admin service-account key in this file.
export const firebaseConfig = {
  apiKey: "YOUR_FIREBASE_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  appId: "YOUR_FIREBASE_APP_ID"
};

export const firebaseConfigured = Object.values(firebaseConfig)
  .every((value) => Boolean(value) && !value.startsWith("YOUR_"));

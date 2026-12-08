import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import { firebaseConfig, firebaseConfigured } from "./firebase-config.js";

export { firebaseConfigured };

export const app = firebaseConfigured ? initializeApp(firebaseConfig) : null;
// Keep the Auth SDK's browser default so the sign-in form's Remember me choice is respected.
export const auth = app ? getAuth(app) : null;
export const db = app ? getFirestore(app) : null;

import {
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  updateProfile
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import { auth, firebaseConfigured } from "./firebase.js";
import { saveUserProfile } from "./task-store.js";

const page = document.body.dataset.authPage;
const message = document.querySelector("#auth-message");
let authFormInProgress = false;

function showMessage(text, type = "error") {
  message.textContent = text;
  message.className = `auth-message ${type}`;
  message.hidden = false;
}

function setBusy(form, busy, label) {
  const submit = form.querySelector('button[type="submit"]');
  submit.disabled = busy;
  submit.setAttribute("aria-busy", String(busy));
  submit.querySelector(".auth-spinner").hidden = !busy;
  submit.querySelector("[data-submit-label]").textContent = busy ? label : form.dataset.idleLabel;
}

function errorText(error) {
  switch (error.code) {
    case "auth/email-already-in-use": return "An account already uses this email. Sign in or reset your password.";
    case "auth/invalid-email": return "Enter a valid email address.";
    case "auth/weak-password": return "Choose a stronger password with at least 8 characters.";
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found": return "The email or password is incorrect.";
    case "auth/too-many-requests": return "Too many attempts. Wait a little and try again.";
    case "auth/network-request-failed": return "A network error interrupted the request. Check your connection and retry.";
    case "auth/operation-not-allowed": return "Enable Email/Password sign-in in Firebase Authentication settings.";
    case "auth/unauthorized-domain": return "Add this site to Firebase Authentication's authorized domains.";
    case "permission-denied":
    case "firestore/permission-denied": return "Firebase denied the profile write. Check that the Firestore security rules are published.";
    default: return "Authentication could not be completed. Check your Firebase setup and try again.";
  }
}

function validateEmail(input) {
  input.value = input.value.trim();
  return input.value.length > 0 && input.validity.valid;
}

function setConfiguredState() {
  if (firebaseConfigured) return true;
  showMessage("Firebase is not configured. Add your Firebase web app settings to firebase-config.js, then reload.", "error");
  document.querySelectorAll('button[type="submit"]').forEach((button) => { button.disabled = true; });
  return false;
}

function wirePasswordToggles() {
  document.querySelectorAll("[data-password-toggle]").forEach((button) => {
    button.addEventListener("click", () => {
      const input = document.getElementById(button.dataset.passwordToggle);
      const showing = input.type === "password";
      input.type = showing ? "text" : "password";
      button.textContent = showing ? "Hide" : "Show";
      button.setAttribute("aria-label", `${showing ? "Hide" : "Show"} password`);
    });
  });
}

function wireLogin() {
  const form = document.querySelector("#login-form");
  form.dataset.idleLabel = "Sign in";
  form.querySelector('button[type="submit"]').disabled = false;
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const email = document.querySelector("#login-email");
    const password = document.querySelector("#login-password");
    if (!validateEmail(email) || !password.value) {
      showMessage("Enter a valid email address and password.");
      return;
    }

    setBusy(form, true, "Signing in…");
    authFormInProgress = true;
    try {
      const persistence = document.querySelector("#remember-me").checked
        ? browserLocalPersistence
        : browserSessionPersistence;
      await setPersistence(auth, persistence);
      await signInWithEmailAndPassword(auth, email.value, password.value);
      window.location.replace("daylight.html");
    } catch (error) {
      showMessage(errorText(error));
    } finally {
      authFormInProgress = false;
      setBusy(form, false);
    }
  });
}

function wireRegistration() {
  const form = document.querySelector("#register-form");
  form.dataset.idleLabel = "Create account";
  form.querySelector('button[type="submit"]').disabled = false;
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const name = document.querySelector("#register-name").value.trim();
    const emailInput = document.querySelector("#register-email");
    const password = document.querySelector("#register-password").value;
    const confirmation = document.querySelector("#register-confirm-password").value;

    if (!name || name.length > 80 || !validateEmail(emailInput)) {
      showMessage("Enter your name and a valid email address.");
      return;
    }
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
      showMessage("Use at least 8 characters with at least one letter and one number.");
      return;
    }
    if (password !== confirmation) {
      showMessage("The passwords do not match.");
      document.querySelector("#register-confirm-password").focus();
      return;
    }

    setBusy(form, true, "Creating account…");
    authFormInProgress = true;
    try {
      const credential = await createUserWithEmailAndPassword(auth, emailInput.value, password);
      await updateProfile(credential.user, { displayName: name });
      try {
        await saveUserProfile(credential.user.uid, {
          name,
          email: credential.user.email,
          role: "",
          team: ""
        });
      } catch (error) {
        showMessage(`Your Firebase account was created, but its profile could not be saved: ${errorText(error)}`);
        return;
      }
      window.location.replace("daylight.html");
    } catch (error) {
      showMessage(errorText(error));
    } finally {
      authFormInProgress = false;
      setBusy(form, false);
    }
  });
}

function wirePasswordReset() {
  const form = document.querySelector("#forgot-form");
  form.dataset.idleLabel = "Send reset email";
  form.querySelector('button[type="submit"]').disabled = false;
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const email = document.querySelector("#forgot-email");
    if (!validateEmail(email)) {
      showMessage("Enter a valid email address.");
      return;
    }

    setBusy(form, true, "Sending…");
    try {
      await sendPasswordResetEmail(auth, email.value);
      showMessage("If an account exists for this address, a password reset email has been sent.", "success");
    } catch (error) {
      if (error.code === "auth/user-not-found") {
        showMessage("If an account exists for this address, a password reset email has been sent.", "success");
      } else {
        showMessage(errorText(error));
      }
    } finally {
      setBusy(form, false);
    }
  });
}

function initialize() {
  wirePasswordToggles();
  if (!setConfiguredState()) return;

  if (page !== "forgot") {
    onAuthStateChanged(auth, (user) => {
      if (user && !authFormInProgress) window.location.replace("daylight.html");
    });
  }
  if (page === "login") wireLogin();
  if (page === "register") wireRegistration();
  if (page === "forgot") wirePasswordReset();
}

initialize();

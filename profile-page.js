import {
  onAuthStateChanged,
  signOut,
  updateProfile
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import { auth, firebaseConfigured } from "./firebase.js";
import { getUserProfile, saveUserProfile } from "./task-store.js";

const message = document.querySelector("#profile-message");
const form = document.querySelector("#account-form");
const saveButton = document.querySelector("#profile-save");

function showMessage(text, type = "error") {
  message.textContent = text;
  message.className = `auth-message ${type}`;
  message.hidden = false;
}

function initials(name) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0] || "").join("").toUpperCase() || "U";
}

function errorText(error) {
  if (error.code === "permission-denied" || error.code === "firestore/permission-denied") {
    return "Firebase denied the profile operation. Check that your Firestore security rules are published.";
  }
  if (error.code === "auth/network-request-failed") return "A network error interrupted the request. Check your connection and retry.";
  return "Your profile could not be loaded or saved. Check your Firebase setup and try again.";
}

function setBusy(busy, label) {
  saveButton.disabled = busy;
  saveButton.setAttribute("aria-busy", String(busy));
  saveButton.querySelector(".auth-spinner").hidden = !busy;
  saveButton.querySelector("[data-submit-label]").textContent = busy ? label : "Save profile";
}

async function loadProfile(user) {
  try {
    const profile = await getUserProfile(user.uid);
    const name = profile?.name || user.displayName || user.email.split("@")[0];
    document.querySelector("#account-avatar").textContent = initials(name);
    document.querySelector("#account-name").textContent = name;
    document.querySelector("#account-email").textContent = user.email;
    document.querySelector("#account-name-input").value = name;
    document.querySelector("#account-email-input").value = user.email;
    document.querySelector("#account-role-input").value = profile?.role || "";
    document.querySelector("#account-team-input").value = profile?.team || "";
    document.querySelector("#account-summary").hidden = false;
    form.hidden = false;
  } catch (error) {
    showMessage(errorText(error));
  }
}

function initialize() {
  if (!firebaseConfigured) {
    showMessage("Firebase is not configured. Add your Firebase web app settings to firebase-config.js, then reload.", "error");
    document.querySelector("#profile-logout").disabled = true;
    return;
  }
  onAuthStateChanged(auth, (user) => {
    if (!user) {
      window.location.replace("login.html");
      return;
    }
    loadProfile(user);
  }, (error) => showMessage(errorText(error)));
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const user = auth.currentUser;
  const name = document.querySelector("#account-name-input").value.trim();
  if (!user || !name || name.length > 80) {
    showMessage("Enter a name of 1 to 80 characters.");
    return;
  }
  const profile = {
    name,
    email: user.email,
    role: document.querySelector("#account-role-input").value.trim().slice(0, 80),
    team: document.querySelector("#account-team-input").value.trim().slice(0, 80)
  };
  setBusy(true, "Saving…");
  try {
    await saveUserProfile(user.uid, profile);
    await updateProfile(user, { displayName: name });
    document.querySelector("#account-avatar").textContent = initials(name);
    document.querySelector("#account-name").textContent = name;
    showMessage("Your profile has been saved.", "success");
  } catch (error) {
    showMessage(errorText(error));
  } finally {
    setBusy(false);
  }
});

document.querySelector("#profile-logout").addEventListener("click", async () => {
  document.querySelector("#profile-logout").disabled = true;
  try {
    await signOut(auth);
    window.location.replace("login.html");
  } catch (error) {
    showMessage(errorText(error));
    document.querySelector("#profile-logout").disabled = false;
  }
});

initialize();
